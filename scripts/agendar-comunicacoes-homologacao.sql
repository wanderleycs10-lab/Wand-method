-- Executar somente no Supabase de homologação kcusxtfvcwqdflszqjes.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.wand_qa_despachar_filas()
returns void language plpgsql security definer set search_path = ''
as $$
declare
  credencial text;
  cabecalhos jsonb;
  tarefa record;
  destino constant text := 'https://kcusxtfvcwqdflszqjes.supabase.co/functions/v1/';
begin
  select decrypted_secret into credencial from vault.decrypted_secrets where name='wand_qa_cron_auth';
  if credencial is null then return; end if;
  cabecalhos := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||credencial);
  if not exists (select 1 from vault.secrets where name='wand_qa_vapid') then
    perform net.http_post(url:=destino||'wand-push-homologacao', headers:=cabecalhos,
      body:=jsonb_build_object('acao','provisionar'), timeout_milliseconds:=10000);
  end if;
  for tarefa in select solicitacao_id,evento from public.wand_fila_adesao
    where estado in ('pendente','falhou') and criada_em > now() - interval '6 hours'
    order by criada_em desc limit 10
  loop
    perform net.http_post(url:=destino||'wand-comunicacao-adesao', headers:=cabecalhos, timeout_milliseconds:=10000,
      body:=jsonb_build_object('acao','processar','solicitacao_id',tarefa.solicitacao_id,
        'finalidade',case when tarefa.evento='solicitacao_recebida' then 'recebimento' else 'preferencias' end));
  end loop;
  for tarefa in select aviso_id from public.wand_fila_push_avisos
    where estado='pendente' and tentativas=0 and processar_em <= now() and criada_em > now() - interval '15 minutes'
    order by criada_em desc limit 10
  loop
    perform net.http_post(url:=destino||'wand-push-homologacao', headers:=cabecalhos, timeout_milliseconds:=10000,
      body:=jsonb_build_object('aviso_id',tarefa.aviso_id));
  end loop;
end;
$$;
revoke all on function public.wand_qa_despachar_filas() from public,anon,authenticated,service_role;
select cron.schedule('wand-qa-despachar-filas','*/2 * * * *','select public.wand_qa_despachar_filas()');
