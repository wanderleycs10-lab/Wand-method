-- Uma solicitação concluída e consentida vincula o solicitante à avaliação.
-- Preserva o vínculo anterior por treino e executa sob a RLS da sessão.
create function public.wand_alunos_autorizados_postural()
returns setof bigint
language sql stable security invoker set search_path = ''
as $$
  select vinculo.aluno_id
  from (
    select t.aluno_id
    from public.wand_treinos t
    where t.treinador_id = (select auth.uid())

    union

    select s.aluno_id
    from public.wand_solicitacoes_fotograficas s
    where s.solicitado_por = (select auth.uid())
      and s.status = 'concluida'
      and s.concluida_em is not null
      and exists (
        select 1 from public.consentimentos_fotograficos c
        where c.aluno_id = s.aluno_id and c.status_avaliacao = 'autorizada'
      )
  ) vinculo
  where exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;
revoke all on function public.wand_alunos_autorizados_postural() from public, anon, authenticated, service_role;
grant execute on function public.wand_alunos_autorizados_postural() to authenticated;

alter policy wand_postural_coach_select on public.wand_avaliacoes_posturais
using (
  aluno_id in (select public.wand_alunos_autorizados_postural())
  and (status = 'publicado' or criado_por = (select auth.uid()))
);

alter policy wand_postural_coach_insert on public.wand_avaliacoes_posturais
with check (
  aluno_id in (select public.wand_alunos_autorizados_postural())
  and criado_por = (select auth.uid())
);

alter policy wand_postural_coach_update on public.wand_avaliacoes_posturais
using (
  aluno_id in (select public.wand_alunos_autorizados_postural())
  and criado_por = (select auth.uid())
  and status = 'rascunho'
) with check (
  aluno_id in (select public.wand_alunos_autorizados_postural())
  and criado_por = (select auth.uid())
);

alter policy wand_postural_coach_delete on public.wand_avaliacoes_posturais
using (
  aluno_id in (select public.wand_alunos_autorizados_postural())
  and criado_por = (select auth.uid())
  and status = 'rascunho'
);
