-- Dados de consentimento pré-conta, separados do Auth e do perfil definitivo.
create table public.wand_push_pre_conta_provas (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id bigint not null unique references public.wand_solicitacoes_cadastro(id),
  expira_em timestamptz not null default now()+interval '24 hours'
);
alter table public.wand_push_pre_conta_provas enable row level security;
revoke all on public.wand_push_pre_conta_provas from public,anon,authenticated,service_role;

create function public.wand_push_pre_prova(p_id bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare prova uuid;
begin
  if not exists(select from public.wand_fila_adesao where solicitacao_id=p_id and evento='solicitacao_recebida') then return null; end if;
  insert into public.wand_push_pre_conta_provas(solicitacao_id) values(p_id) on conflict do nothing;
  select id into prova from public.wand_push_pre_conta_provas where solicitacao_id=p_id and expira_em>now();
  return prova;
end;
$$;
revoke all on function public.wand_push_pre_prova(bigint) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_prova(bigint) to service_role;

create table public.wand_push_pre_conta (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id bigint not null references public.wand_solicitacoes_cadastro(id),
  prova_id uuid not null unique,
  chave_hash text not null unique,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  origem text not null check (origem in ('https://wandmethod.com.br','https://www.wandmethod.com.br')),
  consentido_em timestamptz not null default now(),
  expira_em timestamptz not null default now()+interval '30 days',
  revogado_em timestamptz,
  migrado_em timestamptz
);
create table public.wand_push_pre_conta_eventos (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id bigint not null references public.wand_solicitacoes_cadastro(id),
  tipo text not null check (tipo in ('aprovacao','preferencias','orcamento','revisao','contrato','orientacoes','pagamento','acesso')),
  referencia uuid not null,
  destino_cifrado bytea,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now()+interval '7 days',
  unique(solicitacao_id,tipo,referencia)
);
create table public.wand_push_pre_conta_entregas (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.wand_push_pre_conta_eventos(id),
  inscricao_id uuid not null references public.wand_push_pre_conta(id),
  estado text not null default 'pendente' check(estado in ('pendente','reservada','aceita','falhou','ignorada')),
  unique(evento_id,inscricao_id)
);
alter table public.wand_push_pre_conta enable row level security;
alter table public.wand_push_pre_conta_eventos enable row level security;
alter table public.wand_push_pre_conta_entregas enable row level security;
revoke all on public.wand_push_pre_conta,public.wand_push_pre_conta_eventos,public.wand_push_pre_conta_entregas from public,anon,authenticated,service_role;
grant select,update on public.wand_push_pre_conta_entregas to service_role;

create function public.wand_push_hash_dispositivo(p_chave text)
returns text language sql immutable set search_path='' as $$
  select encode(pg_catalog.sha256(convert_to(p_chave,'UTF8')),'hex')
$$;
revoke all on function public.wand_push_hash_dispositivo(text) from public,anon,authenticated,service_role;

create function public.wand_push_pre_pedido(p_prova uuid)
returns bigint language plpgsql stable security definer set search_path='' as $$
declare pedido bigint;
begin
  select s.id into pedido from public.wand_links_comerciais l
  join public.wand_solicitacoes_cadastro s on s.id=l.solicitacao_id
  where l.id=p_prova and l.expira_em>now() and l.email_aceito_em is not null and s.status='aprovada'
    and not exists(select from public.alunos a join auth.users u on a.user_id=u.id
      where a.id=s.aluno_id and u.last_sign_in_at is not null);
  if pedido is null then
    select c.solicitacao_id into pedido from public.wand_push_pre_conta_provas c
    join public.wand_fila_adesao f on f.solicitacao_id=c.solicitacao_id and f.evento='solicitacao_recebida'
    join public.wand_solicitacoes_cadastro s on s.id=c.solicitacao_id
    where c.id=p_prova and c.expira_em>now() and f.estado in ('aceita','entregue')
      and s.aluno_id is null and s.status in ('pendente','em_contato','aprovada');
  end if;
  return pedido;
end;
$$;
revoke all on function public.wand_push_pre_pedido(uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_pedido(uuid) to service_role;

-- A Edge Function prova a posse do link assinado antes de chamar esta RPC reservada.
create function public.wand_push_pre_inscrever(p_prova uuid,p_chave text,p_endpoint text,p_p256dh text,p_auth text,p_origem text)
returns boolean language plpgsql security definer set search_path='' as $$
declare pedido bigint; ok uuid;
begin
  if p_chave !~ '^[a-f0-9]{64}$' or p_endpoint is null or length(p_endpoint)>2048
    or coalesce(p_p256dh,'') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_auth,'') !~ '^[A-Za-z0-9_-]{22}$'
    or p_origem not in ('https://wandmethod.com.br','https://www.wandmethod.com.br') then return false; end if;
  pedido:=public.wand_push_pre_pedido(p_prova);
  perform pg_advisory_xact_lock(hashtextextended(p_endpoint,0));
  if pedido is null or exists(select from public.wand_push_inscricoes where endpoint=p_endpoint) then return false; end if;
  insert into public.wand_push_pre_conta(solicitacao_id,prova_id,chave_hash,endpoint,p256dh,auth_key,origem)
  values(pedido,p_prova,public.wand_push_hash_dispositivo(p_chave),p_endpoint,p_p256dh,p_auth,p_origem)
  on conflict(endpoint) do update set p256dh=excluded.p256dh,auth_key=excluded.auth_key,
    revogado_em=null,consentido_em=now(),expira_em=now()+interval '30 days'
  where wand_push_pre_conta.solicitacao_id=pedido and wand_push_pre_conta.chave_hash=excluded.chave_hash
    and wand_push_pre_conta.origem=p_origem and wand_push_pre_conta.migrado_em is null
  returning id into ok;
  return ok is not null;
exception when unique_violation then return false;
end;
$$;
revoke all on function public.wand_push_pre_inscrever(uuid,text,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_inscrever(uuid,text,text,text,text,text) to service_role;

create function public.wand_push_pre_revogar(p_chave text,p_origem text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update public.wand_push_pre_conta set revogado_em=now()
  where chave_hash=public.wand_push_hash_dispositivo(p_chave) and origem=p_origem and migrado_em is null;
  return found;
end;
$$;
revoke all on function public.wand_push_pre_revogar(text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_revogar(text,text) to service_role;

create function public.wand_push_pre_ativo(p_chave text,p_origem text,p_endpoint text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select from public.wand_push_pre_conta i where i.chave_hash=public.wand_push_hash_dispositivo(p_chave)
    and i.origem=p_origem and i.endpoint=p_endpoint and i.expira_em>now() and i.revogado_em is null and i.migrado_em is null)
$$;
revoke all on function public.wand_push_pre_ativo(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_ativo(text,text,text) to service_role;

create function public.wand_push_pre_evento(p_id bigint,p_tipo text,p_ref uuid,p_destino text default null)
returns void language plpgsql security definer set search_path='' as $$
declare evento uuid; segredo text;
begin
  if not exists(select from public.wand_push_pre_conta where solicitacao_id=p_id and revogado_em is null
    and migrado_em is null and expira_em>now()) then return; end if;
  if p_destino is not null then
    select encode(extensions.hmac('wand:push:pre-conta:encryption:v1',decrypted_secret,'sha256'),'hex') into strict segredo from vault.decrypted_secrets where name='wand_prod_link_hmac';
  end if;
  insert into public.wand_push_pre_conta_eventos(solicitacao_id,tipo,referencia,destino_cifrado)
  values(p_id,p_tipo,p_ref,case when p_destino is not null then extensions.pgp_sym_encrypt(p_destino,segredo) end)
  on conflict do nothing returning id into evento;
  if evento is null and p_destino is not null then
    update public.wand_push_pre_conta_eventos
      set destino_cifrado=extensions.pgp_sym_encrypt(p_destino,segredo), expira_em=now()+interval '7 days'
      where solicitacao_id=p_id and tipo=p_tipo and referencia=p_ref;
  end if;
  if evento is not null then
    insert into public.wand_push_pre_conta_entregas(evento_id,inscricao_id)
    select evento,id from public.wand_push_pre_conta where solicitacao_id=p_id and revogado_em is null
      and migrado_em is null and expira_em>now() on conflict do nothing;
  end if;
end;
$$;
revoke all on function public.wand_push_pre_evento(bigint,text,uuid,text) from public,anon,authenticated,service_role;

create function public.wand_push_pre_evento_contrato(p_proposta uuid,p_tipo text,p_destino text default null)
returns void language plpgsql security definer set search_path='' as $$
declare pedido bigint;
begin
  if p_tipo not in ('contrato','orientacoes','pagamento','acesso') then return; end if;
  if p_tipo='contrato' and (p_destino is null or p_destino !~ ('^/contrato-aceite\.html\?proposta='||p_proposta::text||'&chave=[a-f0-9]{64}$')) then return; end if;
  if p_tipo='acesso' and (p_destino is null or p_destino !~ '^/criar-senha\.html#token_hash=[a-f0-9]{32,128}&type=(invite|recovery)$') then return; end if;
  if p_tipo in ('orientacoes','pagamento') and p_destino is not null then return; end if;
  select o.solicitacao_id into pedido from public.wand_orcamentos o where o.proposta_id=p_proposta;
  if pedido is null then
    select case when count(*)=1 then min(s.id) end into pedido
    from public.wand_solicitacoes_cadastro s join public.wand_propostas p on p.aluno_id=s.aluno_id
    join public.wand_precontratacoes pre on pre.solicitacao_id=s.id and pre.treinador_id=p.criado_por
    where p.id=p_proposta and s.status='aprovada';
  end if;
  if pedido is not null then perform public.wand_push_pre_evento(pedido,p_tipo,p_proposta,p_destino); end if;
end;
$$;
revoke all on function public.wand_push_pre_evento_contrato(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_evento_contrato(uuid,text,text) to service_role;

create function public.wand_push_pre_evento_banco()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='wand_links_comerciais' then
    if new.email_aceito_em is not null and old.email_aceito_em is null then
      perform public.wand_push_pre_evento(new.solicitacao_id,case when new.finalidade='preferencias' then 'preferencias'
        when new.versao>1 then 'revisao' else 'orcamento' end,new.id);
    end if;
  elsif tg_table_name='wand_solicitacoes_cadastro' then
    if new.status='aprovada' and old.status is distinct from new.status then
      perform public.wand_push_pre_evento(new.id,'aprovacao',md5('aprovacao:'||new.id::text)::uuid);
    elsif new.status='recusada' and old.status is distinct from new.status then
      update public.wand_push_pre_conta set revogado_em=now() where solicitacao_id=new.id and revogado_em is null and migrado_em is null;
    end if;
  elsif tg_table_name='wand_pagamentos_contrato' then
    perform public.wand_push_pre_evento_contrato(new.proposta_id,'pagamento');
  end if;
  return new;
exception when others then
  raise log 'wand_push_pre_evento_banco: operação % falhou com SQLSTATE %',tg_table_name,sqlstate;
  return new;
end;
$$;
revoke all on function public.wand_push_pre_evento_banco() from public,anon,authenticated,service_role;
create trigger wand_push_pre_email after update of email_aceito_em on public.wand_links_comerciais
for each row execute function public.wand_push_pre_evento_banco();
create trigger wand_push_pre_aprovacao after update of status on public.wand_solicitacoes_cadastro
for each row execute function public.wand_push_pre_evento_banco();
create trigger wand_push_pre_pagamento after insert on public.wand_pagamentos_contrato
for each row execute function public.wand_push_pre_evento_banco();

create function public.wand_push_pre_resolver(p_entrega uuid,p_chave text,p_origem text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare evento record; segredo text; destino text; estado text;
begin
  select e.* into evento from public.wand_push_pre_conta_entregas f
    join public.wand_push_pre_conta i on i.id=f.inscricao_id
    join public.wand_push_pre_conta_eventos e on e.id=f.evento_id and e.solicitacao_id=i.solicitacao_id
    where f.id=p_entrega and i.chave_hash=public.wand_push_hash_dispositivo(p_chave) and i.origem=p_origem
      and i.expira_em>now() and i.revogado_em is null and i.migrado_em is null and e.expira_em>now();
  if not found then return null; end if;
  if evento.tipo in ('preferencias','orcamento','revisao') then
    if not exists(select from public.wand_links_comerciais l where l.id=evento.referencia and l.expira_em>now()
      and l.solicitacao_id=evento.solicitacao_id and l.email_aceito_em is not null) then return null; end if;
    destino:='/preferencias-atendimento.html#'||evento.referencia::text||'.'||public.wand_prod_link_assinatura(evento.referencia);
  elsif evento.destino_cifrado is not null then
    if evento.tipo='contrato' and not exists(select from public.wand_contrato_verificacoes
      where proposta_id=evento.referencia and acesso_expira_em>now() and acesso_utilizado_em is null)
      then return jsonb_build_object('tipo','orientacoes'); end if;
    if evento.tipo='acesso' and not exists(select from public.wand_convites_acesso c join auth.users u on u.id=c.auth_uid
      where c.proposta_id=evento.referencia and c.status='enviado' and c.enviado_em>now()-interval '1 hour'
        and u.last_sign_in_at is null) then return jsonb_build_object('tipo','acesso'); end if;
    select encode(extensions.hmac('wand:push:pre-conta:encryption:v1',decrypted_secret,'sha256'),'hex') into strict segredo from vault.decrypted_secrets where name='wand_prod_link_hmac';
    destino:=extensions.pgp_sym_decrypt(evento.destino_cifrado,segredo);
  elsif evento.tipo='orientacoes' then
    select case when p.documento_texto ~* 'forma de pagamento:[[:blank:]]*pix([[:blank:]\r\n·]|$)' then 'pix'
      when p.documento_texto ~* 'forma de pagamento:[[:blank:]]*dinheiro([[:blank:]\r\n·]|$)' then 'dinheiro' end into estado
    from public.wand_propostas p where p.id=evento.referencia and p.status='aceita';
  end if;
  return jsonb_build_object('tipo',evento.tipo,'destino',destino,'pagamento',estado);
end;
$$;
revoke all on function public.wand_push_pre_resolver(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_resolver(uuid,text,text) to service_role;

create function public.wand_push_pre_reservar(p_id uuid)
returns table(endpoint text,p256dh text,auth_key text)
language sql security definer set search_path='' as $$
  update public.wand_push_pre_conta_entregas f set estado='reservada'
    from public.wand_push_pre_conta i,public.wand_push_pre_conta_eventos e
    where f.id=p_id and f.estado='pendente' and i.id=f.inscricao_id and e.id=f.evento_id
      and e.solicitacao_id=i.solicitacao_id and i.revogado_em is null and i.migrado_em is null
      and i.expira_em>now() and e.criado_em>now()-interval '15 minutes'
      and not exists(select from public.wand_push_inscricoes a where a.endpoint=i.endpoint)
    returning i.endpoint,i.p256dh,i.auth_key
$$;
revoke all on function public.wand_push_pre_reservar(uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_reservar(uuid) to service_role;

-- Só o titular autenticado, com a credencial do dispositivo e a ficha vinculada, transfere.
create function public.wand_push_pre_migrar(p_chave text,p_endpoint text,p_origem text)
returns boolean language plpgsql security definer set search_path='' as $$
declare ins public.wand_push_pre_conta%rowtype;
begin
  select i.* into ins from public.wand_push_pre_conta i
    join public.wand_solicitacoes_cadastro s on s.id=i.solicitacao_id
    join public.alunos a on a.id=s.aluno_id
    where i.chave_hash=public.wand_push_hash_dispositivo(p_chave) and i.endpoint=p_endpoint and i.origem=p_origem
      and i.expira_em>now() and i.revogado_em is null and i.migrado_em is null and a.user_id=auth.uid()
      and exists(select from public.profiles p where p.id=auth.uid() and p.role='aluno')
      and exists(select from public.wand_ativacoes_contrato v
        join public.wand_propostas p on p.id=v.proposta_id
        where p.aluno_id=a.id and p.status='aceita')
    for update of i;
  if not found then return false; end if;
  insert into public.wand_push_inscricoes(endpoint,user_id,p256dh,auth_key)
  values(ins.endpoint,auth.uid(),ins.p256dh,ins.auth_key)
  on conflict(endpoint) do update set p256dh=excluded.p256dh, auth_key=excluded.auth_key
  where wand_push_inscricoes.user_id=auth.uid();
  if not found then return false; end if;
  update public.wand_push_pre_conta set migrado_em=now() where id=ins.id;
  if not exists(select from public.wand_push_inscricoes a where a.user_id=auth.uid() and a.endpoint<>ins.endpoint) then
    update public.wand_fila_push_avisos q set estado='ignorada',motivo='acesso_anunciado_pre_conta'
    from public.wand_notificacoes_internas n
    where q.aviso_id=n.id and q.estado='pendente' and q.tentativas=0 and n.destinatario_id=auth.uid()
      and n.tipo='acesso_liberado' and exists(select from public.wand_push_pre_conta_entregas f
        join public.wand_push_pre_conta_eventos e on e.id=f.evento_id
        where f.inscricao_id=ins.id and e.tipo='acesso' and e.referencia=n.referencia_id
          and f.estado in ('reservada','aceita'));
  end if;
  return true;
end;
$$;
revoke all on function public.wand_push_pre_migrar(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_push_pre_migrar(text,text,text) to authenticated;
