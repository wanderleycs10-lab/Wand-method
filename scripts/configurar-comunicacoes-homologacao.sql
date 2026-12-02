-- Aplicar somente em kcusxtfvcwqdflszqjes. Nenhum valor secreto entra neste arquivo.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'wand_qa_link_hmac') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'), 'wand_qa_link_hmac');
  end if;
  if not exists (select 1 from vault.secrets where name = 'wand_qa_cron_auth') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'), 'wand_qa_cron_auth');
  end if;
end;
$$;

create or replace function public.wand_qa_link_assinatura(p_id uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select encode(extensions.hmac('wand:comercial:v1:' || p_id::text, decrypted_secret, 'sha256'),'hex')
  from vault.decrypted_secrets where name = 'wand_qa_link_hmac';
$$;
revoke all on function public.wand_qa_link_assinatura(uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_link_assinatura(uuid) to service_role;

create or replace function public.wand_qa_cron_autorizado(p_segredo text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(length(p_segredo) = 64 and exists (
    select 1 from vault.decrypted_secrets where name='wand_qa_cron_auth'
      and extensions.digest(p_segredo,'sha256') = extensions.digest(decrypted_secret,'sha256')
  ),false);
$$;
revoke all on function public.wand_qa_cron_autorizado(text) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_cron_autorizado(text) to service_role;

create or replace function public.wand_qa_vapid(p_par jsonb default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare chaves jsonb;
begin
  perform pg_advisory_xact_lock(92418024);
  select decrypted_secret::jsonb into chaves from vault.decrypted_secrets where name='wand_qa_vapid';
  if chaves is null and p_par is not null then
    if not coalesce(p_par->>'publicKey' ~ '^[A-Za-z0-9_-]{87}$' and p_par->>'privateKey' ~ '^[A-Za-z0-9_-]{43}$',false)
      then raise exception 'Par VAPID inválido'; end if;
    perform vault.create_secret(p_par::text, 'wand_qa_vapid');
    chaves := p_par;
  end if;
  return chaves;
end;
$$;
revoke all on function public.wand_qa_vapid(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_vapid(jsonb) to service_role;

create or replace function public.wand_qa_push_destino(p_email text)
returns table(user_id uuid, endpoint text)
language sql stable security definer set search_path = ''
as $$
  select i.user_id,i.endpoint from public.wand_push_inscricoes i
  join auth.users u on u.id=i.user_id
  where lower(u.email)=lower(p_email) or exists (
    select 1 from public.profiles p where p.id=u.id and p.role::text='admin' and u.email like '%@wand.test'
    and 1=(select count(*) from public.profiles q join auth.users a on a.id=q.id
      where q.role::text='admin' and a.email like '%@wand.test')
  )
  order by i.endpoint limit 2;
$$;
revoke all on function public.wand_qa_push_destino(text) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_push_destino(text) to service_role;

create or replace function public.wand_qa_destinatario_autorizado(p_email text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select case when count(*) = 0 then null else
    bool_or(decrypted_secret=encode(extensions.digest(lower(trim(p_email)),'sha256'),'hex')) end
  from vault.decrypted_secrets where name='wand_qa_email_destino_hash';
$$;
revoke all on function public.wand_qa_destinatario_autorizado(text) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_destinatario_autorizado(text) to service_role;

-- O gateway lê somente os campos usados para conferir o destinatário e o estado.
grant select (id,email,status) on public.wand_solicitacoes_cadastro to service_role;
grant select (solicitacao_id,treinador_id) on public.wand_precontratacoes to service_role;
grant select (id,destinatario_id,lida_em,atendida_em,criada_em,tipo,referencia_id,aluno_id,solicitacao_comercial_id) on public.wand_notificacoes_internas to service_role;
