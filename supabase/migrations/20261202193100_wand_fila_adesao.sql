-- Eventos de adesão gerados na mesma transação que altera a solicitação.
-- Sem backfill, sem e-mail na fila e sem disparos automáticos nesta etapa.
create table public.wand_fila_adesao (
  solicitacao_id bigint not null references public.wand_solicitacoes_cadastro(id) on delete cascade,
  evento text not null check (evento in ('solicitacao_recebida','solicitacao_aprovada')),
  criada_em timestamptz not null default now(),
  estado text not null default 'pendente' check (estado in ('pendente','aceita','entregue','falhou','ignorada')),
  primary key (solicitacao_id, evento)
);

alter table public.wand_fila_adesao enable row level security;
revoke all on public.wand_fila_adesao from public, anon, authenticated, service_role;
grant select, update on public.wand_fila_adesao to service_role;

create function public.wand_enfileirar_adesao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare evento_adesao text;
begin
  if tg_op = 'INSERT' and new.status = 'pendente' then
    evento_adesao := 'solicitacao_recebida';
  elsif tg_op = 'UPDATE' and old.status in ('pendente', 'em_contato') and new.status = 'aprovada' then
    evento_adesao := 'solicitacao_aprovada';
  else
    return new;
  end if;
  insert into public.wand_fila_adesao (solicitacao_id, evento)
  values (new.id, evento_adesao) on conflict do nothing;
  return new;
end;
$$;

revoke all on function public.wand_enfileirar_adesao() from public, anon, authenticated, service_role;
create trigger wand_enfileirar_adesao
after insert or update of status on public.wand_solicitacoes_cadastro
for each row execute function public.wand_enfileirar_adesao();
