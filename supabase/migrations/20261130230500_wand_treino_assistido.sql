-- Usa a própria sessão unificada como registro de presença do atendimento.
create function public.wand_treino_assistido(
  p_treino_id uuid, p_acao text, p_sessao_id uuid default null,
  p_serie_id uuid default null, p_repeticoes integer default null, p_carga numeric default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  ator uuid := auth.uid();
  aluno bigint;
  titular uuid;
  dia date := (now() at time zone 'America/Sao_Paulo')::date;
  sessao public.wand_sessoes_treino%rowtype;
begin
  select t.aluno_id, a.user_id into aluno, titular
  from public.wand_treinos t join public.alunos a on a.id = t.aluno_id
  join public.profiles p on p.id = t.treinador_id and p.role = 'admin'
  where t.id = p_treino_id and t.treinador_id = ator
    and lower(coalesce(a."Status", '')) = 'ativo'
    and t.status = 'ativo'
    and (t.validade_inicio is null or t.validade_inicio <= dia)
    and (t.validade_fim is null or t.validade_fim >= dia)
  for update of t;
  if titular is null then raise exception 'Prescrição ativa e aluno vinculado são necessários'; end if;

  if p_acao = 'iniciar' then
    select * into sessao from public.wand_sessoes_treino
    where user_id = titular and finalizada_em is null for update;
    if not found then
      if not exists (
        select 1 from public.wand_treino_series s
        join public.wand_treino_exercicios e on e.id = s.treino_exercicio_id where e.treino_id = p_treino_id
      ) then raise exception 'A prescrição não possui séries'; end if;
      if exists (
        select 1 from public.wand_adaptacoes_programadas a
        where a.aluno_id = aluno and a.dia = dia and a.status = 'programada' and a.treino_original_id = p_treino_id
      ) then raise exception 'Existe uma alternativa autorizada para esta sessão'; end if;
      insert into public.wand_sessoes_treino (treino_id, aluno_id, user_id, modalidade_execucao, conduzida_por)
      values (p_treino_id, aluno, titular, 'assistido', ator) returning * into sessao;
    end if;
    if sessao.treino_id <> p_treino_id or sessao.modalidade_execucao <> 'assistido'
      or sessao.conduzida_por is distinct from ator or sessao.situacao <> 'em_andamento'
      then raise exception 'Existe outra sessão em andamento'; end if;
  elsif p_acao in ('serie','concluir') then
    select * into sessao from public.wand_sessoes_treino
    where id = p_sessao_id and treino_id = p_treino_id and aluno_id = aluno
      and modalidade_execucao = 'assistido' and conduzida_por = ator for update;
    if not found then raise exception 'Sessão assistida indisponível'; end if;
    if sessao.situacao = 'concluido' and p_acao = 'concluir' then
      return jsonb_build_object('id',sessao.id,'situacao',sessao.situacao);
    end if;
    if sessao.finalizada_em is not null or sessao.situacao <> 'em_andamento'
      then raise exception 'Sessão assistida já encerrada'; end if;
    if p_acao = 'serie' then
      if p_repeticoes is null or p_repeticoes not between 0 and 10000
        or p_carga is null or p_carga not between 0 and 100000
        then raise exception 'Repita a série com repetições e carga válidas'; end if;
      if not exists (
        select 1 from public.wand_treino_series s join public.wand_treino_exercicios e on e.id = s.treino_exercicio_id
        where s.id = p_serie_id and e.treino_id = sessao.treino_id
      ) then raise exception 'Série não pertence ao treino'; end if;
      insert into public.wand_series_executadas (sessao_id,serie_id,repeticoes_realizadas,carga_realizada_kg,concluida)
      values (sessao.id,p_serie_id,p_repeticoes,p_carga,true)
      on conflict (sessao_id,serie_id) do update set repeticoes_realizadas = excluded.repeticoes_realizadas,
        carga_realizada_kg = excluded.carga_realizada_kg, concluida = true, registrada_em = now();
    else
      if exists (
        select 1 from public.wand_treino_series s join public.wand_treino_exercicios e on e.id = s.treino_exercicio_id
        where e.treino_id = sessao.treino_id and not exists (
          select 1 from public.wand_series_executadas x where x.sessao_id = sessao.id and x.serie_id = s.id and x.concluida
        )
      ) then raise exception 'Registre todas as séries antes de concluir'; end if;
      update public.wand_sessoes_treino set situacao = 'concluido', finalizada_em = now()
      where id = sessao.id returning * into sessao;
    end if;
  else
    raise exception 'Ação inválida';
  end if;
  return jsonb_build_object('id',sessao.id,'situacao',sessao.situacao,'presenca_em',sessao.iniciada_em,'series',
    coalesce((select jsonb_agg(jsonb_build_object('id',x.serie_id,'repeticoes',x.repeticoes_realizadas,'carga',x.carga_realizada_kg))
      from public.wand_series_executadas x where x.sessao_id = sessao.id), '[]'::jsonb));
end $$;
revoke all on function public.wand_treino_assistido(uuid,text,uuid,uuid,integer,numeric) from public, anon, authenticated, service_role;
grant execute on function public.wand_treino_assistido(uuid,text,uuid,uuid,integer,numeric) to authenticated;

-- As rotas remotas antigas continuam válidas para suas próprias sessões.
create function private.wand_guardar_edicao_assistida()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare coach uuid;
begin
  if tg_table_name = 'wand_sessoes_treino' then
    if old.modalidade_execucao = 'assistido' then coach := old.conduzida_por; end if;
  else
    select conduzida_por into coach from public.wand_sessoes_treino
    where id = new.sessao_id and modalidade_execucao = 'assistido';
  end if;
  if coach is not null and coach is distinct from auth.uid() then
    raise exception 'Sessão conduzida pelo treinador';
  end if;
  return new;
end $$;
revoke all on function private.wand_guardar_edicao_assistida() from public, anon, authenticated, service_role;
create trigger wand_guardar_edicao_assistida before update on public.wand_sessoes_treino
for each row execute function private.wand_guardar_edicao_assistida();
create trigger wand_guardar_serie_assistida before insert or update on public.wand_series_executadas
for each row execute function private.wand_guardar_edicao_assistida();
