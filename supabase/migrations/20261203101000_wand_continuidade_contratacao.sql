-- Mantém a identidade da ficha ancorada no vínculo da solicitação.
create function public.wand_continuar_contratacao_comercial(p_solicitacao_id bigint)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare pre public.wand_precontratacoes%rowtype; pedido public.wand_solicitacoes_cadastro%rowtype;
begin
  if public.wand_contrato_admin() is not true then raise exception 'Acesso não autorizado'; end if;
  select * into pre from public.wand_precontratacoes
    where solicitacao_id=p_solicitacao_id and treinador_id=auth.uid() for update;
  if not found then raise exception 'Atendimento indisponível para este treinador'; end if;
  if pre.origem <> 'negociacao_externa' and not exists (
    select 1 from public.wand_orcamentos where solicitacao_id=p_solicitacao_id and status='aceito'
  ) then raise exception 'A proposta comercial precisa estar aceita'; end if;
  select * into strict pedido from public.wand_solicitacoes_cadastro where id=p_solicitacao_id for update;
  if pedido.aluno_id is null and exists (
    select 1 from public.alunos where lower(trim(email))=lower(trim(pedido.email))
  ) then
    raise exception 'Este e-mail pertence a uma ficha sem vínculo com esta solicitação. Confirme a identidade e o e-mail do interessado antes de formalizar o contrato. A proposta aceita foi preservada.';
  end if;
  return public.wand_coach_iniciar_contratacao(p_solicitacao_id);
end;
$$;
revoke all on function public.wand_continuar_contratacao_comercial(bigint) from public,anon,authenticated,service_role;
grant execute on function public.wand_continuar_contratacao_comercial(bigint) to authenticated;

alter table public.wand_links_comerciais
  add column email_tentado_em timestamptz,
  add column email_falhou_em timestamptz;
grant update (email_tentado_em,email_falhou_em) on public.wand_links_comerciais to service_role;

create function public.wand_coach_envios_comerciais(p_solicitacao_id bigint)
returns table(versao integer, envio text)
language sql stable security definer set search_path = ''
as $$
  select l.versao,case when l.email_aceito_em is not null then 'aceita'
    when l.email_falhou_em is not null and l.email_falhou_em>=l.email_tentado_em then 'falhou'
    when l.email_tentado_em > now()-interval '1 minute' then 'processando'
    else 'pendente' end
  from public.wand_links_comerciais l join public.wand_precontratacoes p using(solicitacao_id)
  where l.solicitacao_id=p_solicitacao_id and l.finalidade='orcamento'
    and p.treinador_id=auth.uid() and public.wand_contrato_admin();
$$;
revoke all on function public.wand_coach_envios_comerciais(bigint) from public,anon,authenticated,service_role;
grant execute on function public.wand_coach_envios_comerciais(bigint) to authenticated;
