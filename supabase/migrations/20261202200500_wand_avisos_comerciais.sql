-- Eventos comerciais têm como destinatário somente o treinador responsável.
alter table public.wand_notificacoes_internas add column solicitacao_comercial_id bigint
  references public.wand_solicitacoes_cadastro(id) on delete cascade;

alter table public.wand_notificacoes_internas drop constraint wand_notificacoes_internas_tipo_check;
alter table public.wand_notificacoes_internas add constraint wand_notificacoes_internas_tipo_check check (
  tipo in ('solicitacao_ajuste','adaptacao_aprovada','adaptacao_programada','adaptacao_cancelada',
    'treino_interrompido','fotografia_concluida','solicitacao_ciclo','fotografia_autorizada',
    'parecer_postural_publicado','preferencias_recebidas','orcamento_aceito',
    'orcamento_ajuste_solicitado','orcamento_recusado')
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
      'preferencias_recebidas', 'orcamento_aceito', 'orcamento_ajuste_solicitado', 'orcamento_recusado' then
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

create unique index wand_avisos_comerciais_unicos
  on public.wand_notificacoes_internas(destinatario_id, tipo, referencia_id)
  where solicitacao_comercial_id is not null;

create function public.wand_registrar_aviso_comercial()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare treinador uuid; evento text; titulo_aviso text; link_id uuid; numero_versao integer;
begin
  if tg_table_name = 'wand_precontratacoes' then
    if not (new.origem='aluno' and old.preferencias='{}'::jsonb and new.preferencias<>'{}'::jsonb)
      then return new; end if;
    evento := 'preferencias_recebidas'; titulo_aviso := 'Preferências de atendimento recebidas'; numero_versao := 0;
    treinador := new.treinador_id;
  else
    if old.status <> 'enviado' then return new; end if;
    case new.status
      when 'aceito' then evento := 'orcamento_aceito'; titulo_aviso := 'Orçamento aceito';
      when 'ajuste_solicitado' then evento := 'orcamento_ajuste_solicitado'; titulo_aviso := 'Ajuste de orçamento solicitado';
      when 'recusado' then evento := 'orcamento_recusado'; titulo_aviso := 'Orçamento recusado';
      else return new;
    end case;
    select treinador_id into treinador from public.wand_precontratacoes where solicitacao_id=new.solicitacao_id;
    numero_versao := new.versao;
  end if;
  select l.id into link_id from public.wand_links_comerciais l
    where l.solicitacao_id=new.solicitacao_id and l.versao=numero_versao;
  if treinador is null or link_id is null then return new; end if;
  insert into public.wand_notificacoes_internas(destinatario_id, tipo, referencia_id, titulo, solicitacao_comercial_id)
  values (treinador, evento, link_id, titulo_aviso, new.solicitacao_id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.wand_registrar_aviso_comercial() from public,anon,authenticated,service_role;
create trigger wand_preferencias_recebidas_aviso after update of preferencias on public.wand_precontratacoes
for each row execute function public.wand_registrar_aviso_comercial();
create trigger wand_decisao_orcamento_aviso after update of status on public.wand_orcamentos
for each row execute function public.wand_registrar_aviso_comercial();
