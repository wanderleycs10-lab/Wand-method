-- O vínculo segue a prática aprovada da avaliação postural: prescrição
-- do treinador ou solicitação fotográfica própria concluída pelo fluxo existente.
create function public.wand_vinculo_fotografico(p_aluno_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) and (
    exists (
      select 1 from public.wand_treinos t
      where t.aluno_id = p_aluno_id and t.treinador_id = (select auth.uid())
    ) or exists (
      select 1 from public.wand_solicitacoes_fotograficas s
      where s.aluno_id = p_aluno_id and s.solicitado_por = (select auth.uid())
        and s.status = 'concluida' and s.concluida_em is not null
    )
  );
$$;
revoke all on function public.wand_vinculo_fotografico(bigint) from public, anon, authenticated, service_role;
grant execute on function public.wand_vinculo_fotografico(bigint) to authenticated;

-- Consultar o estado de um consentimento é distinto de acessar suas imagens.
alter policy foto_consentimento_select on public.consentimentos_fotograficos
using (
  exists (
    select 1 from public.alunos a
    where a.id = consentimentos_fotograficos.aluno_id and a.user_id = (select auth.uid())
  ) or public.wand_vinculo_fotografico(aluno_id)
);

-- A função já é utilizada por fotos_avaliacao e pelo bucket privado.
create or replace function public.pode_acessar_fotos(p_aluno_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.alunos a
    where a.id = p_aluno_id and a.user_id = (select auth.uid())
  ) or (
    public.wand_vinculo_fotografico(p_aluno_id)
    and exists (
      select 1 from public.consentimentos_fotograficos c
      where c.aluno_id = p_aluno_id and c.status_avaliacao = 'autorizada'
    )
  );
$$;
revoke all on function public.pode_acessar_fotos(bigint) from public, anon, authenticated, service_role;
grant execute on function public.pode_acessar_fotos(bigint) to authenticated;
