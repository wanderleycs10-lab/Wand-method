-- Cobertura por evento, sem replay. Só há destinatário push quando existe Auth vinculado.
alter table public.wand_fila_push_avisos add column motivo text;
alter table public.wand_notificacoes_internas drop constraint wand_notificacoes_internas_tipo_check;
alter table public.wand_notificacoes_internas add constraint wand_notificacoes_internas_tipo_check check (
  tipo in ('solicitacao_ajuste','adaptacao_aprovada','adaptacao_programada','adaptacao_cancelada',
  'treino_interrompido','fotografia_concluida','solicitacao_ciclo','fotografia_autorizada','parecer_postural_publicado',
  'preferencias_recebidas','orcamento_aceito','orcamento_ajuste_solicitado','orcamento_recusado',
  'nova_solicitacao','contrato_aceito','treino_concluido',
  'interesse_aprovado','preferencias_solicitadas','orcamento_enviado','orcamento_revisado',
  'contrato_enviado','contrato_confirmado','pagamento_confirmado','acesso_liberado','primeiro_acesso',
  'treino_publicado','checkin_recebido')
);

create unique index wand_push_evento_etapa_2_unico
on public.wand_notificacoes_internas(destinatario_id,tipo,referencia_id)
where tipo in ('interesse_aprovado','preferencias_solicitadas','orcamento_enviado','orcamento_revisado',
  'contrato_enviado','contrato_confirmado','pagamento_confirmado','acesso_liberado','primeiro_acesso',
  'treino_publicado','checkin_recebido');

create or replace function public.wand_enfileirar_push_aviso()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare perfil_destino text;
begin
  if new.atendida_em is not null then return new; end if;
  case new.tipo
    when 'fotografia_concluida','fotografia_autorizada','treino_interrompido','solicitacao_ajuste',
      'preferencias_recebidas','orcamento_aceito','orcamento_ajuste_solicitado','orcamento_recusado',
      'nova_solicitacao','contrato_aceito','treino_concluido','primeiro_acesso','checkin_recebido' then
      perfil_destino := 'coach';
    when 'parecer_postural_publicado','solicitacao_ciclo','adaptacao_aprovada','adaptacao_programada','adaptacao_cancelada',
      'interesse_aprovado','preferencias_solicitadas','orcamento_enviado','orcamento_revisado','contrato_enviado',
      'contrato_confirmado','pagamento_confirmado','acesso_liberado','treino_publicado' then
      perfil_destino := 'aluno';
    else return new;
  end case;
  if exists(select from public.profiles p where p.id=new.destinatario_id
    and p.role::text=case when perfil_destino='coach' then 'admin' else 'aluno' end) then
    insert into public.wand_fila_push_avisos(aviso_id,perfil) values(new.id,perfil_destino) on conflict do nothing;
  end if;
  return new;
end;
$$;

create function public.wand_push_etapa_2_evento()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare ficha bigint; titular uuid; tipo_aviso text; titulo_aviso text; ref uuid; pedido bigint;
begin
  if tg_table_name='wand_solicitacoes_cadastro' then
    if new.status<>'aprovada' or old.status='aprovada' then return new; end if;
    ficha:=new.aluno_id; pedido:=new.id; ref:=md5('adesao:'||pedido::text)::uuid;
    tipo_aviso:='interesse_aprovado'; titulo_aviso:='Solicitação de atendimento aprovada';
  elsif tg_table_name='wand_links_comerciais' then
    if new.email_aceito_em is null or old.email_aceito_em is not null then return new; end if;
    pedido:=new.solicitacao_id; ref:=new.id;
    select s.aluno_id into ficha from public.wand_solicitacoes_cadastro s where s.id=pedido;
    if new.finalidade='preferencias' then
      tipo_aviso:='preferencias_solicitadas'; titulo_aviso:='Preferências de atendimento solicitadas';
    elsif new.versao>1 then
      tipo_aviso:='orcamento_revisado'; titulo_aviso:='Orçamento revisado disponível';
    else
      tipo_aviso:='orcamento_enviado'; titulo_aviso:='Orçamento disponível';
    end if;
  elsif tg_table_name='wand_propostas' then
    ficha:=new.aluno_id; ref:=new.id;
    if new.status='aceita' and old.status is distinct from new.status then
      tipo_aviso:='contrato_confirmado'; titulo_aviso:='Aceite do contrato registrado';
    elsif new.email_enviado_em is not null and old.email_enviado_em is null then
      tipo_aviso:='contrato_enviado'; titulo_aviso:='Contrato disponível';
    else return new; end if;
  elsif tg_table_name='wand_pagamentos_contrato' then
    ref:=new.proposta_id;
    select p.aluno_id into ficha from public.wand_propostas p where p.id=ref and p.status='aceita';
    tipo_aviso:='pagamento_confirmado'; titulo_aviso:='Pagamento confirmado';
  elsif tg_table_name='wand_convites_acesso' then
    if new.status<>'enviado' then return new; end if;
    ficha:=new.aluno_id; ref:=new.proposta_id;
    if not exists(select from public.wand_propostas p join public.wand_ativacoes_contrato a on a.proposta_id=p.id
      join public.alunos al on al.id=p.aluno_id where p.id=ref and p.aluno_id=ficha and al.user_id=new.auth_uid
      and p.status='aceita') then return new; end if;
    tipo_aviso:='acesso_liberado'; titulo_aviso:='Acesso liberado';
  elsif tg_table_name='wand_treinos' then
    if new.status<>'ativo' then return new; end if;
    if tg_op='UPDATE' and old.status='ativo' then return new; end if;
    ficha:=new.aluno_id; ref:=new.id;
    tipo_aviso:='treino_publicado'; titulo_aviso:='Novo treino disponível';
  elsif tg_table_name='wand_bemestar_registros' then
    if not exists(select from public.wand_bemestar_preferencias p where p.aluno_id=new.aluno_id and p.ativo)
      then return new; end if;
    insert into public.wand_notificacoes_internas(destinatario_id,aluno_id,tipo,referencia_id,titulo)
    select distinct t.treinador_id,new.aluno_id,'checkin_recebido',md5('checkin:'||new.id::text)::uuid,'Check-in recebido'
    from public.wand_treinos t join public.profiles p on p.id=t.treinador_id and p.role::text='admin'
    where t.aluno_id=new.aluno_id on conflict do nothing;
    return new;
  end if;
  select a.user_id into titular from public.alunos a join public.profiles p on p.id=a.user_id and p.role::text='aluno'
  where a.id=ficha;
  if titular is not null and ref is not null then
    insert into public.wand_notificacoes_internas(destinatario_id,aluno_id,tipo,referencia_id,titulo,solicitacao_comercial_id)
    values(titular,ficha,tipo_aviso,ref,titulo_aviso,pedido) on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.wand_push_etapa_2_evento() from public, anon, authenticated, service_role;

create trigger wand_push_etapa_2_aprovacao after update of status on public.wand_solicitacoes_cadastro
for each row execute function public.wand_push_etapa_2_evento();
create trigger wand_push_etapa_2_comercial after update of email_aceito_em on public.wand_links_comerciais
for each row execute function public.wand_push_etapa_2_evento();
create trigger wand_push_etapa_2_contrato after update of email_enviado_em,status on public.wand_propostas
for each row execute function public.wand_push_etapa_2_evento();
create trigger wand_push_etapa_2_pagamento after insert on public.wand_pagamentos_contrato
for each row execute function public.wand_push_etapa_2_evento();
create trigger wand_push_etapa_2_acesso after update of status on public.wand_convites_acesso
for each row execute function public.wand_push_etapa_2_evento();
create trigger wand_push_etapa_2_treino after insert or update of status on public.wand_treinos
for each row execute function public.wand_push_etapa_2_evento();
create trigger wand_push_etapa_2_checkin after insert on public.wand_bemestar_registros
for each row execute function public.wand_push_etapa_2_evento();

create function public.wand_push_primeiro_acesso()
returns void language sql security definer set search_path = ''
as $$
  insert into public.wand_notificacoes_internas(destinatario_id,aluno_id,tipo,referencia_id,titulo)
  select p.criado_por,a.id,'primeiro_acesso',p.id,'Primeiro acesso do aluno'
  from public.wand_convites_acesso c
  join public.alunos a on a.id=c.aluno_id and a.user_id=c.auth_uid
  join public.wand_propostas p on p.id=c.proposta_id and p.aluno_id=a.id and p.status='aceita'
  join public.wand_ativacoes_contrato ativ on ativ.proposta_id=p.id
  join public.profiles treinador on treinador.id=p.criado_por and treinador.role::text='admin'
  where c.auth_uid=auth.uid() and c.status in ('enviado','configurado')
  on conflict do nothing;
$$;
revoke all on function public.wand_push_primeiro_acesso() from public, anon, authenticated, service_role;
grant execute on function public.wand_push_primeiro_acesso() to authenticated;

-- A notificação transporta somente a referência. O link comercial é resolvido após login.
create function public.wand_push_link_comercial_proprio(p_id uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select l.id::text||'.'||public.wand_prod_link_assinatura(l.id)
  from public.wand_links_comerciais l
  join public.wand_solicitacoes_cadastro s on s.id=l.solicitacao_id
  join public.alunos a on a.id=s.aluno_id
  where l.id=p_id and a.user_id=auth.uid() and l.expira_em>now();
$$;
revoke all on function public.wand_push_link_comercial_proprio(uuid) from public, anon, authenticated, service_role;
grant execute on function public.wand_push_link_comercial_proprio(uuid) to authenticated;
