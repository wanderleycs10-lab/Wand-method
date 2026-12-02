alter table public.wand_notificacoes_internas drop constraint wand_notificacoes_internas_tipo_check;
alter table public.wand_notificacoes_internas add constraint wand_notificacoes_internas_tipo_check check (
  tipo in ('solicitacao_ajuste','adaptacao_aprovada','adaptacao_programada','adaptacao_cancelada',
    'treino_interrompido','fotografia_concluida','solicitacao_ciclo','fotografia_autorizada',
    'parecer_postural_publicado','preferencias_recebidas','orcamento_aceito',
    'orcamento_ajuste_solicitado','orcamento_recusado','nova_solicitacao','contrato_aceito','treino_concluido')
);

create or replace function public.wand_enfileirar_push_aviso()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare perfil_destino text;
begin
  if new.lida_em is not null or new.atendida_em is not null then return new; end if;

  case new.tipo
    when 'fotografia_concluida', 'fotografia_autorizada', 'treino_interrompido', 'solicitacao_ajuste',
      'preferencias_recebidas', 'orcamento_aceito', 'orcamento_ajuste_solicitado', 'orcamento_recusado', 'nova_solicitacao', 'contrato_aceito', 'treino_concluido' then
      perfil_destino := 'coach';
    when 'parecer_postural_publicado', 'solicitacao_ciclo', 'adaptacao_aprovada', 'adaptacao_programada', 'adaptacao_cancelada' then
      perfil_destino := 'aluno';
    else
      return new;
  end case;

  if not exists (
    select 1 from public.profiles p
    where p.id = new.destinatario_id
      and ((perfil_destino = 'coach' and p.role::text = 'admin')
        or (perfil_destino = 'aluno' and p.role::text = 'aluno'))
  ) then return new; end if;

  insert into public.wand_fila_push_avisos (aviso_id, perfil)
  values (new.id, perfil_destino) on conflict (aviso_id) do nothing;
  return new;
end;
$$;

create function public.wand_registrar_aviso_operacional()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare treinador uuid; tipo_aviso text; titulo_aviso text; ficha bigint; solicitacao bigint; referencia uuid;
begin
  if tg_table_name='wand_solicitacoes_cadastro' then
    if new.status <> 'pendente' then return new; end if;
    -- O cadastro não tem proprietário até o atendimento inicial. Não distribua candidatos entre treinadores.
    select p.id into treinador from public.profiles p where p.role::text='admin'
      and (select count(*) from public.profiles outros where outros.role::text='admin')=1;
    tipo_aviso:='nova_solicitacao'; titulo_aviso:='Nova solicitação de cadastro'; solicitacao:=new.id;
  elsif tg_table_name='wand_propostas' then
    if new.status <> 'aceita' or old.status='aceita' then return new; end if;
    treinador:=new.criado_por; ficha:=new.aluno_id; referencia:=new.id;
    tipo_aviso:='contrato_aceito'; titulo_aviso:='Contrato aceito';
  elsif tg_table_name='wand_sessoes_treino' then
    if new.situacao <> 'concluido' or old.situacao='concluido' then return new; end if;
    select t.treinador_id into treinador from public.wand_treinos t where t.id=new.treino_id;
    ficha:=new.aluno_id; referencia:=new.id;
    tipo_aviso:='treino_concluido'; titulo_aviso:='Treino concluído';
  end if;
  if not exists(select 1 from public.profiles where id=treinador and role::text='admin') then return new; end if;
  if exists(select 1 from public.wand_notificacoes_internas
    where destinatario_id=treinador and tipo=tipo_aviso
      and referencia_id is not distinct from referencia
      and solicitacao_comercial_id is not distinct from solicitacao) then return new; end if;
  insert into public.wand_notificacoes_internas(destinatario_id, aluno_id, tipo, referencia_id, titulo, solicitacao_comercial_id)
    values(treinador, ficha, tipo_aviso, referencia, titulo_aviso, solicitacao);
  return new;
end;
$$;
revoke all on function public.wand_registrar_aviso_operacional() from public,anon,authenticated,service_role;
create trigger wand_push_novo_cadastro after insert on public.wand_solicitacoes_cadastro
for each row execute function public.wand_registrar_aviso_operacional();
create trigger wand_push_contrato_aceito after update of status on public.wand_propostas
for each row execute function public.wand_registrar_aviso_operacional();
create trigger wand_push_treino_concluido after update of situacao on public.wand_sessoes_treino
for each row execute function public.wand_registrar_aviso_operacional();
