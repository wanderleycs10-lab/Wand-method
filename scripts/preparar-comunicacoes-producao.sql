-- Pré-requisito: lote comercial testado. Este arquivo não ativa agendamento.
do $$
begin
  if not exists (select 1 from vault.secrets where name='wand_prod_link_hmac') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'wand_prod_link_hmac');
  end if;
  if not exists (select 1 from vault.secrets where name='wand_prod_cron_auth') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'wand_prod_cron_auth');
  end if;
end;
$$;

create function public.wand_prod_link_assinatura(p_id uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select encode(extensions.hmac('wand:comercial:v1:' || p_id::text,decrypted_secret,'sha256'),'hex')
  from vault.decrypted_secrets where name='wand_prod_link_hmac';
$$;
revoke all on function public.wand_prod_link_assinatura(uuid) from public, anon, authenticated, service_role;
grant execute on function public.wand_prod_link_assinatura(uuid) to service_role;

create function public.wand_prod_cron_autorizado(p_segredo text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(length(p_segredo) = 64 and exists (
    select from vault.decrypted_secrets where name='wand_prod_cron_auth'
      and extensions.digest(p_segredo,'sha256') = extensions.digest(decrypted_secret,'sha256')
  ),false);
$$;
revoke all on function public.wand_prod_cron_autorizado(text) from public, anon, authenticated, service_role;
grant execute on function public.wand_prod_cron_autorizado(text) to service_role;

grant select (id,email,status) on public.wand_solicitacoes_cadastro to service_role;
grant select (solicitacao_id,treinador_id) on public.wand_precontratacoes to service_role;
grant select (id,destinatario_id,lida_em,atendida_em,criada_em,tipo,referencia_id,aluno_id,solicitacao_comercial_id)
  on public.wand_notificacoes_internas to service_role;
