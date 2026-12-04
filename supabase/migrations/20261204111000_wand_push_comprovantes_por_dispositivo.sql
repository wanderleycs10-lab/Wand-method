-- Os comprovantes são consultáveis apenas pelo serviço e pelo suporte administrativo.
create table public.wand_push_entregas (
  aviso_id uuid not null references public.wand_fila_push_avisos(aviso_id) on delete cascade,
  inscricao_hash text not null,
  comprovante_hash text not null unique,
  comprovante_expira_em timestamptz not null,
  provedor_estado text not null default 'processando'
    check (provedor_estado in ('processando','aceita','falhou','expirada')),
  worker_recebeu_em timestamptz,
  worker_versao text,
  exibicao_solicitada_em timestamptz,
  exibicao_resultado text check (
    exibicao_resultado in ('aceita_pelo_navegador','permissao_ou_bloqueio','erro_exibicao','rota_invalida')
  ),
  primary key (aviso_id, inscricao_hash)
);
alter table public.wand_push_entregas enable row level security;
revoke all on public.wand_push_entregas from public, anon, authenticated, service_role;
grant select, insert, update on public.wand_push_entregas to service_role;
