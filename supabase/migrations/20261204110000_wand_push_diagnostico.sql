-- Evidência técnica da entrega, sob as permissões existentes da fila.
alter table public.wand_fila_push_avisos
  add column comprovante_hash text,
  add column comprovante_expira_em timestamptz,
  add column worker_recebeu_em timestamptz,
  add column worker_versao text,
  add column exibicao_solicitada_em timestamptz,
  add column exibicao_resultado text check (
    exibicao_resultado in ('aceita_pelo_navegador','permissao_ou_bloqueio','erro_exibicao','rota_invalida')
  );
