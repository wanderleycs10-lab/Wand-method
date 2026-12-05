create table public.wand_rascunhos_clinicos (
  titular uuid not null references auth.users(id) on delete cascade,
  etapa text not null check (etapa in ('triagem_saude','anamnese_personalizada','avaliacao_remota')),
  referencia bigint not null,
  campos jsonb not null check (jsonb_typeof(campos)='object' and octet_length(campos::text)<=32768),
  revisao uuid not null,
  atualizado_em timestamptz not null default now(),
  primary key (titular,etapa,referencia)
);
alter table public.wand_rascunhos_clinicos enable row level security;
revoke all on public.wand_rascunhos_clinicos from public,anon,authenticated,service_role;

create function public.wand_rascunho_clinico(
 p_titular uuid,p_etapa text,p_referencia bigint,p_acao text,p_campos jsonb default null,p_revisao uuid default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare atual public.wand_rascunhos_clinicos%rowtype;
declare proxima uuid;
begin
 if auth.uid() is null or auth.uid() is distinct from p_titular then
   raise exception 'Sessão indisponível' using errcode='42501';
 end if;
 if p_etapa='avaliacao_remota' then
   perform 1 from public.wand_solicitacoes_avaliacao_fisica s join public.alunos a on a.id=s.aluno_id
     where s.id=p_referencia and s.status='pendente' and a.user_id=p_titular for share of s,a;
 elsif p_etapa in ('triagem_saude','anamnese_personalizada') then
   perform 1 from public.anamneses s join public.alunos a on a.id=s.aluno_id
     where s.id=p_referencia and a.user_id=p_titular and not exists (
       select 1 from public.anamneses n where n.aluno_id=a.id and (n.created_at,n.id)>(s.created_at,s.id)
     ) for share of s,a;
 else
   raise exception 'Etapa inválida';
 end if;
 if not found then raise exception 'Formulário indisponível' using errcode='42501'; end if;

 if p_acao='ler' then
   select * into atual from public.wand_rascunhos_clinicos
     where titular=p_titular and etapa=p_etapa and referencia=p_referencia;
   if not found then return null; end if;
   return jsonb_build_object('revisao',atual.revisao,'campos',atual.campos);
 elsif p_acao='descartar' and p_revisao is not null then
   delete from public.wand_rascunhos_clinicos
    where titular=p_titular and etapa=p_etapa and referencia=p_referencia and revisao=p_revisao;
   if found then return jsonb_build_object('descartado',true); end if;
 elsif p_acao='salvar' then
   if p_campos is null or jsonb_typeof(p_campos)<>'object' then raise exception 'Rascunho inválido'; end if;
   if p_etapa='avaliacao_remota' and (p_campos-array['peso','cintura','quadril','braco_direito','braco_esquerdo','coxa_direita','coxa_esquerda'])<>'{}'::jsonb
     then raise exception 'Medida inválida'; end if;
   proxima:=gen_random_uuid();
   if p_revisao is null then
     insert into public.wand_rascunhos_clinicos(titular,etapa,referencia,campos,revisao)
       values(p_titular,p_etapa,p_referencia,p_campos,proxima) on conflict do nothing;
   else
     update public.wand_rascunhos_clinicos set campos=p_campos,revisao=proxima,atualizado_em=now()
       where titular=p_titular and etapa=p_etapa and referencia=p_referencia and revisao=p_revisao;
   end if;
   if found then return jsonb_build_object('revisao',proxima); end if;
 end if;
 raise exception 'Rascunho alterado em outra sessão. Reabra o formulário.' using errcode='40001';
end;
$$;
revoke all on function public.wand_rascunho_clinico(uuid,text,bigint,text,jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_rascunho_clinico(uuid,text,bigint,text,jsonb,uuid) to authenticated;

create function public.wand_limpar_rascunho_clinico()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='anamneses' then
   delete from public.wand_rascunhos_clinicos where referencia=new.id and (
     (etapa='triagem_saude' and (old.respostas->'triagem_saude') is distinct from (new.respostas->'triagem_saude'))
     or (etapa='anamnese_personalizada' and (old.respostas->'anamnese_personalizada') is distinct from (new.respostas->'anamnese_personalizada'))
   );
 elsif old.status='pendente' and new.status<>'pendente' then
   delete from public.wand_rascunhos_clinicos where etapa='avaliacao_remota' and referencia=new.id;
 end if;
 return new;
end;
$$;
revoke all on function public.wand_limpar_rascunho_clinico() from public,anon,authenticated,service_role;
create trigger wand_limpar_rascunho_anamnese after update of respostas on public.anamneses
for each row execute function public.wand_limpar_rascunho_clinico();
create trigger wand_limpar_rascunho_avaliacao after update of status on public.wand_solicitacoes_avaliacao_fisica
for each row execute function public.wand_limpar_rascunho_clinico();
