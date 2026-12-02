-- Cada convite está vinculado a uma finalidade e, para orçamento, a uma versão.
create table public.wand_links_comerciais (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id bigint not null references public.wand_precontratacoes(solicitacao_id),
  finalidade text not null check (finalidade in ('preferencias','orcamento')),
  versao integer not null default 0,
  expira_em timestamptz not null default now() + interval '48 hours',
  usado_em timestamptz,
  unique (solicitacao_id, finalidade, versao),
  check ((finalidade = 'preferencias' and versao = 0) or (finalidade = 'orcamento' and versao > 0))
);
alter table public.wand_links_comerciais enable row level security;
revoke all on public.wand_links_comerciais from public, anon, authenticated, service_role;
grant select on public.wand_links_comerciais to service_role;

alter table public.wand_orcamentos add column pedido_ajuste text
  check (length(pedido_ajuste) <= 1600);
alter table public.wand_orcamentos add column decidida_em timestamptz;

create function public.wand_enviar_orcamento(p_solicitacao_id bigint, p_versao integer)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if public.wand_contrato_admin() is not true or not exists (
    select 1 from public.wand_precontratacoes where solicitacao_id = p_solicitacao_id
      and treinador_id = auth.uid() for update
  ) then raise exception 'Pré-contratação indisponível'; end if;
  update public.wand_orcamentos set status = 'enviado'
    where solicitacao_id = p_solicitacao_id and versao = p_versao and status = 'rascunho';
  if not found then raise exception 'Orçamento indisponível para envio'; end if;
  insert into public.wand_links_comerciais(solicitacao_id, finalidade, versao)
    values (p_solicitacao_id, 'orcamento', p_versao);
end;
$$;
revoke all on function public.wand_enviar_orcamento(bigint, integer) from public, anon, authenticated, service_role;
grant execute on function public.wand_enviar_orcamento(bigint, integer) to authenticated;

create function public.wand_preparar_link_preferencias(p_solicitacao_id bigint)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare link uuid;
begin
  if public.wand_contrato_admin() is not true or not exists (
    select 1 from public.wand_precontratacoes where solicitacao_id = p_solicitacao_id
      and treinador_id = auth.uid() and origem = 'aluno' for update
  ) then raise exception 'Pré-contratação indisponível'; end if;
  insert into public.wand_links_comerciais(solicitacao_id, finalidade)
    values (p_solicitacao_id, 'preferencias') on conflict do nothing;
  select id into link from public.wand_links_comerciais
    where solicitacao_id = p_solicitacao_id and finalidade = 'preferencias' and versao = 0;
  return link;
end;
$$;
revoke all on function public.wand_preparar_link_preferencias(bigint) from public, anon, authenticated, service_role;
grant execute on function public.wand_preparar_link_preferencias(bigint) to authenticated;

-- Chamado somente pela Edge Function após validar a assinatura do convite.
create function public.wand_responder_link_comercial(p_link uuid, p_acao text, p_dados jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare vinculo public.wand_links_comerciais%rowtype; resultado jsonb;
begin
  select * into vinculo from public.wand_links_comerciais
    where id = p_link and usado_em is null and expira_em > now() for update;
  if not found then raise exception 'Convite expirado ou já utilizado'; end if;

  if p_acao = 'consultar' then
    if vinculo.finalidade = 'preferencias' then
      return (select jsonb_build_object('finalidade','preferencias','modalidade',s.modalidade)
        from public.wand_solicitacoes_cadastro s where s.id = vinculo.solicitacao_id);
    end if;
    select (to_jsonb(o) - array['solicitacao_id','pedido_ajuste','decidida_em'])
      || jsonb_build_object('finalidade','orcamento') into resultado
      from public.wand_orcamentos o where o.solicitacao_id = vinculo.solicitacao_id
        and o.versao = vinculo.versao and o.status = 'enviado';
    if resultado is null then raise exception 'Orçamento indisponível'; end if;
    return resultado;
  end if;

  if vinculo.finalidade = 'preferencias' and p_acao = 'preferencias' then
    if p_dados is null or p_dados = '{}' then raise exception 'Informe as preferências'; end if;
    update public.wand_precontratacoes set preferencias = p_dados, atualizada_em = now()
      where solicitacao_id = vinculo.solicitacao_id and origem = 'aluno';
  elsif vinculo.finalidade = 'orcamento' and p_acao in ('aceito','recusado','ajuste_solicitado') then
    if p_acao = 'ajuste_solicitado' and nullif(trim(p_dados->>'pedido_ajuste'),'') is null then
      raise exception 'Informe o ajuste desejado';
    end if;
    update public.wand_orcamentos set status = p_acao, decidida_em = now(),
      pedido_ajuste = case when p_acao = 'ajuste_solicitado' then trim(p_dados->>'pedido_ajuste') end
      where solicitacao_id = vinculo.solicitacao_id and versao = vinculo.versao and status = 'enviado';
  else
    raise exception 'Ação indisponível para este convite';
  end if;
  if not found then raise exception 'Etapa comercial indisponível'; end if;
  update public.wand_links_comerciais set usado_em = now() where id = p_link;
  return jsonb_build_object('concluido',true);
end;
$$;
revoke all on function public.wand_responder_link_comercial(uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.wand_responder_link_comercial(uuid, text, jsonb) to service_role;

alter table public.wand_links_comerciais add column email_aceito_em timestamptz;
grant update (email_aceito_em) on public.wand_links_comerciais to service_role;

alter table public.wand_orcamentos add column proposta_id uuid unique references public.wand_propostas(id);
alter table public.wand_orcamentos add constraint wand_orcamento_compativel_contrato
  check (mensalidade > 0 and mensalidade <= 1000000 and desconto < 100
    and vigencia in ('mensal','trimestral','semestral') and (vigencia <> 'mensal' or desconto = 0)
    and char_length(condicoes) <= 1300 and char_length(forma_pagamento) <= 180);

create function public.wand_orcamento_para_contrato(p_solicitacao_id bigint, p_aluno_id bigint)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select to_jsonb(o) from public.wand_orcamentos o
    join public.wand_precontratacoes p using (solicitacao_id)
    join public.wand_solicitacoes_cadastro s on s.id = p.solicitacao_id
  where p.solicitacao_id = p_solicitacao_id and p.treinador_id = auth.uid()
    and public.wand_contrato_admin() and s.aluno_id = p_aluno_id and o.status = 'aceito';
$$;
revoke all on function public.wand_orcamento_para_contrato(bigint,bigint) from public,anon,authenticated,service_role;
grant execute on function public.wand_orcamento_para_contrato(bigint,bigint) to authenticated;

create function public.wand_criar_contrato_orcado(
  p_solicitacao_id bigint, p_aluno_id bigint, p_modalidade text, p_descricao text, p_documento text, p_versao text
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare orcamento jsonb; contrato uuid;
begin
  orcamento := public.wand_orcamento_para_contrato(p_solicitacao_id,p_aluno_id);
  if orcamento is null then raise exception 'Orçamento aceito indisponível'; end if;
  select proposta_id into contrato from public.wand_orcamentos
    where solicitacao_id = p_solicitacao_id and versao = (orcamento->>'versao')::integer for update;
  if contrato is not null then return contrato; end if;
  contrato := public.wand_contrato_criar(p_aluno_id,p_modalidade,orcamento->>'vigencia',p_descricao,
    (orcamento->>'mensalidade')::numeric,(orcamento->>'desconto')::numeric,0,p_documento,p_versao);
  update public.wand_orcamentos set proposta_id = contrato
    where solicitacao_id = p_solicitacao_id and versao = (orcamento->>'versao')::integer;
  return contrato;
end;
$$;
revoke all on function public.wand_criar_contrato_orcado(bigint,bigint,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wand_criar_contrato_orcado(bigint,bigint,text,text,text,text) to authenticated;
