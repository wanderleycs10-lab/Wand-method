-- Ativar somente após validar as funções oficiais, chaves, permissões e plano de reversão.
-- Não altera o cron já existente de descanso.
create function public.wand_prod_despachar_filas()
returns void language plpgsql security definer set search_path = ''
as $$
declare
  credencial text;
  cabecalhos jsonb;
  tarefa record;
  destino constant text := 'https://kvxdnreipuahoaostlle.supabase.co/functions/v1/';
begin
  select decrypted_secret into credencial from vault.decrypted_secrets where name='wand_prod_cron_auth';
  if credencial is null then return; end if;
  cabecalhos := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||credencial);
  for tarefa in select solicitacao_id,evento from public.wand_fila_adesao
    where estado in ('pendente','falhou') and criada_em > now() - interval '6 hours'
    order by criada_em limit 10
  loop
    perform net.http_post(url:=destino||'wand-comunicacao-adesao',headers:=cabecalhos,timeout_milliseconds:=20000,
      body:=jsonb_build_object('acao','processar','solicitacao_id',tarefa.solicitacao_id,
      'finalidade',case when tarefa.evento='solicitacao_recebida' then 'recebimento' else 'preferencias' end));
  end loop;
  for tarefa in select aviso_id from public.wand_fila_push_avisos
    where estado='pendente' and tentativas=0 and processar_em<=now() and criada_em>now()-interval '15 minutes'
    order by criada_em limit 10
  loop
    perform net.http_post(url:=destino||'wand-push-avisos',headers:=cabecalhos,timeout_milliseconds:=25000,
      body:=jsonb_build_object('aviso_id',tarefa.aviso_id));
  end loop;
end;
$$;
revoke all on function public.wand_prod_despachar_filas() from public, anon, authenticated, service_role;
-- Ativação controlada, após as verificações do corte:
-- select cron.schedule('wand-prod-despachar-filas','*/2 * * * *','select public.wand_prod_despachar_filas()');
