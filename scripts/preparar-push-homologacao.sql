-- Instala somente as tabelas do cliente. Nenhum agendamento ou envio é ativado.
begin;
create table public.wand_push_inscricoes (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) <= 2048),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (length(p256dh) between 1 and 128),
  auth_key text not null check (length(auth_key) between 1 and 128)
);
create index wand_push_inscricoes_titular on public.wand_push_inscricoes(user_id);

create table public.wand_descansos_push (
  id uuid primary key default gen_random_uuid(),
  sessao_id uuid not null references public.wand_sessoes_treino(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  disparar_em timestamptz not null,
  status text not null default 'pendente' check (status in ('pendente','cancelado','enviado','falhou'))
);
create unique index wand_descanso_pendente_sessao on public.wand_descansos_push(sessao_id) where status = 'pendente';
create index wand_descanso_pendente_horario on public.wand_descansos_push(disparar_em) where status = 'pendente';

create function public.wand_push_sessao_propria_aberta(p_sessao_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.wand_sessoes_treino
    where id = p_sessao_id and user_id = (select auth.uid())
      and finalizada_em is null and situacao = 'em_andamento' and modalidade_execucao = 'aluno'
  );
$$;
revoke all on function public.wand_push_sessao_propria_aberta(uuid) from public, anon, authenticated, service_role;
grant execute on function public.wand_push_sessao_propria_aberta(uuid) to authenticated;

alter table public.wand_push_inscricoes enable row level security;
alter table public.wand_descansos_push enable row level security;
revoke all on public.wand_push_inscricoes, public.wand_descansos_push from public, anon, authenticated;

grant select, insert, update on public.wand_push_inscricoes to authenticated;
create policy wand_push_inscricao_leitura on public.wand_push_inscricoes
for select to authenticated using (user_id = (select auth.uid()));
create policy wand_push_inscricao_insercao on public.wand_push_inscricoes
for insert to authenticated with check (user_id = (select auth.uid()));
create policy wand_push_inscricao_atualizacao on public.wand_push_inscricoes
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select (id,status), insert (sessao_id,disparar_em), update (status) on public.wand_descansos_push to authenticated;
create policy wand_push_descanso_leitura on public.wand_descansos_push
for select to authenticated using (user_id = (select auth.uid()));
create policy wand_push_descanso_insercao on public.wand_descansos_push
for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'pendente'
  and public.wand_push_sessao_propria_aberta(sessao_id)
  and disparar_em > now() and disparar_em <= now() + interval '1 hour'
);
create policy wand_push_descanso_cancelamento on public.wand_descansos_push
for update to authenticated using (user_id = (select auth.uid()) and status = 'pendente')
with check (user_id = (select auth.uid()) and status = 'cancelado');
rollback;
