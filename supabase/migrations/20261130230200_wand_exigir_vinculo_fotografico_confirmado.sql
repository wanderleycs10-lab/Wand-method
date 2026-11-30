-- Prescrição criada somente pelo administrador não comprova vínculo.
create or replace function public.wand_vinculo_fotografico(p_aluno_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) and (
    exists (
      select 1 from public.wand_treinos t
      join public.wand_sessoes_treino sessao
        on sessao.treino_id = t.id and sessao.aluno_id = t.aluno_id
      where t.aluno_id = p_aluno_id and t.treinador_id = (select auth.uid())
        and sessao.situacao = 'concluido' and sessao.finalizada_em is not null
    ) or exists (
      select 1 from public.wand_solicitacoes_fotograficas s
      where s.aluno_id = p_aluno_id and s.solicitado_por = (select auth.uid())
        and s.status = 'concluida' and s.concluida_em is not null
    )
  );
$$;
revoke all on function public.wand_vinculo_fotografico(bigint) from public, anon, authenticated, service_role;
grant execute on function public.wand_vinculo_fotografico(bigint) to authenticated;
