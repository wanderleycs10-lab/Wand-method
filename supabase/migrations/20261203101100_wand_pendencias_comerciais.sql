-- Leitura do aviso e resolução da etapa comercial permanecem independentes.
create function public.wand_coach_pendencias_comerciais()
returns setof uuid language sql stable security definer set search_path = ''
as $$
  select n.id
  from public.wand_notificacoes_internas n
  join public.wand_precontratacoes p on p.solicitacao_id=n.solicitacao_comercial_id
  join public.wand_links_comerciais l on l.id=n.referencia_id and l.solicitacao_id=p.solicitacao_id
  left join lateral (
    select o.versao,o.status,o.proposta_id
    from public.wand_orcamentos o where o.solicitacao_id=p.solicitacao_id
    order by o.versao desc limit 1
  ) vigente on true
  where n.destinatario_id=auth.uid() and p.treinador_id=auth.uid() and public.wand_contrato_admin()
    and case n.tipo
      when 'preferencias_recebidas' then vigente.versao is null or (vigente.versao=1 and vigente.status='rascunho')
      when 'orcamento_ajuste_solicitado' then vigente.versao=l.versao and vigente.status='ajuste_solicitado'
      when 'orcamento_aceito' then vigente.versao=l.versao and vigente.status='aceito' and vigente.proposta_id is null
      else false end;
$$;
revoke all on function public.wand_coach_pendencias_comerciais() from public,anon,authenticated,service_role;
grant execute on function public.wand_coach_pendencias_comerciais() to authenticated;
