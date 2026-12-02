-- Mantém inscrições existentes e permite ao titular remover a inscrição do dispositivo.
create table if not exists public.wand_push_inscricoes (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) <= 2048),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (length(p256dh) between 1 and 128),
  auth_key text not null check (length(auth_key) between 1 and 128)
);
create index if not exists wand_push_inscricoes_titular on public.wand_push_inscricoes(user_id);
alter table public.wand_push_inscricoes enable row level security;
revoke all on public.wand_push_inscricoes from public, anon;
grant select, insert, update, delete on public.wand_push_inscricoes to authenticated;
grant select on public.wand_push_inscricoes to service_role;

drop policy if exists wand_push_inscricao_leitura on public.wand_push_inscricoes;
create policy wand_push_inscricao_leitura on public.wand_push_inscricoes
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists wand_push_inscricao_insercao on public.wand_push_inscricoes;
create policy wand_push_inscricao_insercao on public.wand_push_inscricoes
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists wand_push_inscricao_atualizacao on public.wand_push_inscricoes;
create policy wand_push_inscricao_atualizacao on public.wand_push_inscricoes
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy wand_push_inscricao_remocao on public.wand_push_inscricoes
for delete to authenticated using (user_id = (select auth.uid()));
