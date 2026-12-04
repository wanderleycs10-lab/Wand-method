-- Preparar sem ativar o pg_cron até confirmar o transportador e o Worker oficiais.
create function public.wand_prod_despachar_push_pre_conta()
returns void language plpgsql security definer set search_path='' as $$
declare segredo text; tarefa uuid; cabecalhos jsonb;
begin
  select decrypted_secret into segredo from vault.decrypted_secrets where name='wand_prod_cron_auth';
  if segredo is null then return; end if;
  cabecalhos:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||segredo);
  for tarefa in select f.id from public.wand_push_pre_conta_entregas f
    join public.wand_push_pre_conta_eventos e on e.id=f.evento_id
    join public.wand_push_pre_conta i on i.id=f.inscricao_id
    where f.estado='pendente' and e.criado_em>now()-interval '15 minutes' and i.revogado_em is null
      and i.migrado_em is null and i.expira_em>now()
    order by e.criado_em limit 30
  loop
    perform net.http_post(url:='https://kvxdnreipuahoaostlle.supabase.co/functions/v1/wand-push-interessado',
      headers:=cabecalhos,body:=jsonb_build_object('acao','despachar','id',tarefa),timeout_milliseconds:=15000);
  end loop;
end;
$$;
revoke all on function public.wand_prod_despachar_push_pre_conta() from public,anon,authenticated,service_role;
-- Depois do corte:
-- select cron.schedule('wand-prod-push-pre-conta','*/2 * * * *','select public.wand_prod_despachar_push_pre_conta()');
