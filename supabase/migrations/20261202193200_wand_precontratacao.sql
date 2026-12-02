-- Base comercial independente. Fichas, propostas e contratos atuais mantêm seu fluxo.
create table public.wand_precontratacoes (
  solicitacao_id bigint primary key references public.wand_solicitacoes_cadastro(id),
  treinador_id uuid not null references auth.users(id),
  origem text not null check (origem in ('aluno','negociacao_externa')),
  preferencias jsonb not null default '{}',
  atualizada_em timestamptz not null default now(),
  check (jsonb_typeof(preferencias) = 'object' and octet_length(preferencias::text) <= 8192),
  check ((preferencias - array['frequencia','dias','horarios','flexibilidade','tipo_local','local',
    'bairro','endereco','encontros','estrutura','observacoes']) = '{}'::jsonb)
);

create table public.wand_orcamentos (
  solicitacao_id bigint not null references public.wand_precontratacoes(solicitacao_id),
  versao integer not null check (versao > 0),
  mensalidade numeric(12,2) not null check (mensalidade >= 0 and mensalidade < 10000000000),
  frequencia integer not null check (frequencia between 1 and 7),
  duracao_minutos integer not null check (duracao_minutos between 1 and 1440),
  desconto numeric(5,2) not null default 0 check (desconto between 0 and 100),
  condicoes text not null check (length(condicoes) between 1 and 4000),
  forma_pagamento text not null check (length(forma_pagamento) between 1 and 240),
  vigencia text not null check (length(vigencia) between 1 and 240),
  status text not null default 'rascunho' check (status in ('rascunho','enviado','aceito','recusado','ajuste_solicitado')),
  criado_em timestamptz not null default now(),
  primary key (solicitacao_id, versao)
);

create unique index wand_orcamento_um_aberto on public.wand_orcamentos(solicitacao_id)
  where status in ('rascunho','enviado','aceito');

alter table public.wand_precontratacoes enable row level security;
alter table public.wand_orcamentos enable row level security;
revoke all on public.wand_precontratacoes, public.wand_orcamentos from public, anon, authenticated, service_role;
grant select on public.wand_precontratacoes, public.wand_orcamentos to authenticated;
create policy wand_precontratacao_treinador on public.wand_precontratacoes
  for select to authenticated using (treinador_id = (select auth.uid()));
create policy wand_orcamento_treinador on public.wand_orcamentos
  for select to authenticated using (exists (select 1 from public.wand_precontratacoes p
    where p.solicitacao_id = wand_orcamentos.solicitacao_id and p.treinador_id = (select auth.uid())));

create function public.wand_iniciar_precontratacao(p_solicitacao_id bigint, p_origem text)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare treinador uuid := auth.uid();
begin
  if treinador is null or public.wand_contrato_admin() is not true then raise exception 'Acesso não autorizado'; end if;
  if not exists (select 1 from public.wand_solicitacoes_cadastro
    where id = p_solicitacao_id and status = 'aprovada' and aluno_id is null for update) then
    raise exception 'Solicitação indisponível para pré-contratação';
  end if;
  insert into public.wand_precontratacoes(solicitacao_id, treinador_id, origem)
  values (p_solicitacao_id, treinador, p_origem) on conflict do nothing;
  if not exists (select 1 from public.wand_precontratacoes
    where solicitacao_id = p_solicitacao_id and treinador_id = treinador) then
    raise exception 'Pré-contratação indisponível para este treinador';
  end if;
  return p_solicitacao_id;
end;
$$;

revoke all on function public.wand_iniciar_precontratacao(bigint, text) from public, anon, authenticated, service_role;
grant execute on function public.wand_iniciar_precontratacao(bigint, text) to authenticated;

create function public.wand_salvar_preferencias_externas(p_solicitacao_id bigint, p_preferencias jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.wand_precontratacoes
  set preferencias = p_preferencias, atualizada_em = now()
  where solicitacao_id = p_solicitacao_id and treinador_id = auth.uid()
    and origem = 'negociacao_externa' and public.wand_contrato_admin();
  if not found then raise exception 'Pré-contratação indisponível para este treinador'; end if;
end;
$$;
revoke all on function public.wand_salvar_preferencias_externas(bigint, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.wand_salvar_preferencias_externas(bigint, jsonb) to authenticated;

create function public.wand_salvar_rascunho_orcamento(
  p_solicitacao_id bigint, p_mensalidade numeric, p_frequencia integer, p_duracao_minutos integer,
  p_desconto numeric, p_condicoes text, p_forma_pagamento text, p_vigencia text
)
returns integer language plpgsql security definer set search_path = ''
as $$
declare versao_atual integer;
begin
  if public.wand_contrato_admin() is not true or not exists (
    select 1 from public.wand_precontratacoes where solicitacao_id = p_solicitacao_id
      and treinador_id = auth.uid() for update
  ) then raise exception 'Pré-contratação indisponível para este treinador'; end if;

  select versao into versao_atual from public.wand_orcamentos
  where solicitacao_id = p_solicitacao_id and status = 'rascunho';
  if versao_atual is null then
    if exists (select 1 from public.wand_orcamentos
      where solicitacao_id = p_solicitacao_id and status in ('enviado','aceito')) then
      raise exception 'Já existe orçamento enviado ou aceito';
    end if;
    select coalesce(max(versao), 0) + 1 into versao_atual from public.wand_orcamentos
    where solicitacao_id = p_solicitacao_id;
  end if;

  insert into public.wand_orcamentos(solicitacao_id, versao, mensalidade, frequencia, duracao_minutos,
    desconto, condicoes, forma_pagamento, vigencia)
  values (p_solicitacao_id, versao_atual, p_mensalidade, p_frequencia, p_duracao_minutos, p_desconto,
    p_condicoes, p_forma_pagamento, p_vigencia)
  on conflict (solicitacao_id, versao) do update
  set mensalidade = excluded.mensalidade, frequencia = excluded.frequencia,
    duracao_minutos = excluded.duracao_minutos, desconto = excluded.desconto,
    condicoes = excluded.condicoes, forma_pagamento = excluded.forma_pagamento, vigencia = excluded.vigencia
  where wand_orcamentos.status = 'rascunho';
  if not found then raise exception 'Orçamento disponível apenas para consulta'; end if;
  return versao_atual;
end;
$$;
revoke all on function public.wand_salvar_rascunho_orcamento(bigint, numeric, integer, integer, numeric, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.wand_salvar_rascunho_orcamento(bigint, numeric, integer, integer, numeric, text, text, text)
  to authenticated;
