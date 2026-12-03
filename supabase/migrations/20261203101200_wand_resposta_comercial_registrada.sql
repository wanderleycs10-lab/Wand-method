-- A Edge Function verifica a assinatura antes de chamar esta consulta.
-- Um convite consumido pode consultar o estado, mas não alterar sua decisão.
create function public.wand_consultar_resposta_comercial(p_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('finalidade','resposta','estado',
    case when l.finalidade='preferencias' then 'preferencias' else o.status end)
  from public.wand_links_comerciais l
  left join public.wand_orcamentos o on o.solicitacao_id=l.solicitacao_id and o.versao=l.versao
  where l.id=p_id and l.usado_em is not null and l.expira_em>now()
    and (l.finalidade='preferencias' or o.status in ('aceito','recusado','ajuste_solicitado'));
$$;
revoke all on function public.wand_consultar_resposta_comercial(uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_consultar_resposta_comercial(uuid) to service_role;
