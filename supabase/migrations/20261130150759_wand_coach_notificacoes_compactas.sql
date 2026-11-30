-- Registros antigos sem data continuam sem data. Novos avisos recebem a data real.
alter table wand_legacy.aviso add column criada_em timestamptz;
alter table wand_legacy.aviso alter column criada_em set default now();

create function public.wand_coach_avisos_contextuais()
returns table (id bigint, aluno_id bigint, titulo text, destino text, sessao_id uuid, criada_em timestamptz)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.aluno_id, a.titulo, a.destino, s.id,
    coalesce(a.criada_em, s.finalizada_em)
  from wand_legacy.aviso a
  left join public.wand_sessoes_treino s on s.id = a.sessao_id and s.aluno_id = a.aluno_id
  where a.destinatario = (select auth.uid()) and not a.lido
    and exists (
      select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'
    )
  order by coalesce(a.criada_em, s.finalizada_em) desc nulls last, a.id desc
  limit 100;
$$;

revoke all on function public.wand_coach_avisos_contextuais() from public, anon, authenticated, service_role;
grant execute on function public.wand_coach_avisos_contextuais() to authenticated;
