-- Script operacional exclusivo de homologação (kcusxtfvcwqdflszqjes).
-- O canal autorizado continua configurado na Edge Function. Este RPC não retorna e-mails.
create or replace function public.wand_qa_fixture_comercial(p_identidade text, p_aluno_id bigint, p_solicitacao_id bigint)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.wand_solicitacoes_cadastro s
    join public.wand_precontratacoes p on p.solicitacao_id=s.id
    where s.id=7 and s.nome_completo='QA Comercial Integrada 27fcdca'
      and s.email='qa-comercial-27fcdca@wand.test' and s.email=p_identidade
      and ((p_solicitacao_id=s.id and p_aluno_id is null)
        or (p_solicitacao_id is null and s.aluno_id=p_aluno_id
          and exists (select 1 from public.alunos a where a.id=p_aluno_id and a.email=p_identidade)))
  );
$$;
revoke all on function public.wand_qa_fixture_comercial(text,bigint,bigint) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_fixture_comercial(text,bigint,bigint) to service_role;
