create function public.wand_duplicar_treino(
  p_treino_id uuid, p_aluno_destino_id bigint, p_nome_novo text
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  copia uuid;
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin') then
    raise exception 'Acesso exclusivo ao treinador';
  end if;
  if nullif(btrim(p_nome_novo), '') is null then
    raise exception 'Informe o nome do novo treino';
  end if;
  if not exists (select 1 from public.alunos where id = p_aluno_destino_id) then
    raise exception 'Aluno de destino indisponível';
  end if;

  with treino as (
    insert into public.wand_treinos
      (aluno_id, treinador_id, nome, objetivo, observacoes, status, validade_inicio, validade_fim)
    select p_aluno_destino_id, t.treinador_id, btrim(p_nome_novo), t.objetivo, t.observacoes,
           'rascunho', t.validade_inicio, t.validade_fim
    from public.wand_treinos t
    where t.id = p_treino_id and t.treinador_id = (select auth.uid())
    returning id
  ), origem as materialized (
    select e.*, gen_random_uuid() as novo_id
    from public.wand_treino_exercicios e where e.treino_id = p_treino_id
  ), grupos as materialized (
    select grupo, gen_random_uuid() as novo_grupo
    from (
      select distinct configuracao_metodo->>'grupo_prescricao_id' as grupo from origem
    ) ids where nullif(grupo, '') is not null
  ), exercicios as (
    insert into public.wand_treino_exercicios
      (id, treino_id, exercicio_id, metodo_id, ordem, observacoes, configuracao_metodo)
    select e.novo_id, t.id, e.exercicio_id, e.metodo_id, e.ordem, e.observacoes,
      case when g.novo_grupo is null then e.configuracao_metodo
        else jsonb_set(e.configuracao_metodo, '{grupo_prescricao_id}', to_jsonb(g.novo_grupo)) end
    from origem e cross join treino t
    left join grupos g on g.grupo = e.configuracao_metodo->>'grupo_prescricao_id'
    returning id
  ), series as (
    insert into public.wand_treino_series (
      treino_exercicio_id, numero_serie, repeticoes, carga_kg, descanso_segundos,
      rir, rpe, cadencia, tempo_sob_tensao_segundos, observacoes
    )
    select e.id, s.numero_serie, s.repeticoes, s.carga_kg, s.descanso_segundos,
      s.rir, s.rpe, s.cadencia, s.tempo_sob_tensao_segundos, s.observacoes
    from exercicios e join origem o on o.novo_id = e.id
    join public.wand_treino_series s on s.treino_exercicio_id = o.id
  )
  select id into copia from treino;

  if copia is null then
    raise exception 'Treino de origem indisponível';
  end if;
  return copia;
end;
$$;
revoke all on function public.wand_duplicar_treino(uuid,bigint,text) from public, anon, authenticated, service_role;
grant execute on function public.wand_duplicar_treino(uuid,bigint,text) to authenticated;
