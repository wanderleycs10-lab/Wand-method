-- Consulta exclusiva do destinatário. As RPCs existentes continuam responsáveis pela leitura.
create function public.wand_coach_historico_avisos()
returns table (
  fonte text, id text, aluno_id bigint, titulo text, tipo text, destino text,
  referencia_id uuid, criada_em timestamptz, lida boolean, acao_pendente boolean
)
language sql stable security definer set search_path = ''
as $$
  with destinatario as (
    select p.id from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
  select 'interna', n.id::text, n.aluno_id, n.titulo, n.tipo, null::text,
    n.referencia_id, n.criada_em, n.lida_em is not null,
    n.atendida_em is null and case n.tipo
      when 'treino_interrompido' then true
      when 'solicitacao_ajuste' then coalesce(
        (select s.status = 'pendente'
         from public.wand_solicitacoes_ajuste s
         where s.id = n.referencia_id and s.aluno_id = n.aluno_id), true)
      when 'fotografia_concluida' then not exists (
        select 1 from public.wand_avaliacoes_posturais p
        where p.aluno_id = n.aluno_id and p.criado_por = n.destinatario_id and p.status = 'publicado'
          and n.referencia_id = (
            select s.id from public.wand_solicitacoes_fotograficas s
            where s.aluno_id = p.aluno_id and s.solicitado_por = p.criado_por
              and s.status = 'concluida' and s.concluida_em <= p.criado_em
            order by s.concluida_em desc, s.id desc limit 1
          )
      )
      else false
    end
  from public.wand_notificacoes_internas n join destinatario d on d.id = n.destinatario_id
  where n.tipo in ('fotografia_concluida','fotografia_autorizada','treino_interrompido','solicitacao_ajuste')

  union all

  select 'legacy', a.id::text, a.aluno_id, a.titulo,
    case when a.destino = 'treinos' then 'treino_concluido'
      when a.destino = 'recompensas' and a.titulo = 'Nova solicitação de resgate' then 'resgate'
      else 'legacy' end,
    a.destino, s.id, coalesce(a.criada_em, s.finalizada_em), a.lido,
    a.destino = 'recompensas' and a.titulo = 'Nova solicitação de resgate' and exists (
      select 1 from wand_legacy.resgate r
      where r.aluno_id = a.aluno_id and r.estado in ('solicitado','aprovado')
    )
  from wand_legacy.aviso a join destinatario d on d.id = a.destinatario
  left join public.wand_sessoes_treino s on s.id = a.sessao_id and s.aluno_id = a.aluno_id
  order by 8 desc nulls last, 1, 2;
$$;

revoke all on function public.wand_coach_historico_avisos() from public, anon, authenticated, service_role;
grant execute on function public.wand_coach_historico_avisos() to authenticated;
