-- Somente no Supabase de homologação kcusxtfvcwqdflszqjes.
create table public.wand_qa_recuperacoes (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  reservada_em timestamptz not null
);
alter table public.wand_qa_recuperacoes enable row level security;
revoke all on public.wand_qa_recuperacoes from public,anon,authenticated,service_role;

create function public.wand_qa_reservar_recuperacao(p_email text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare conta uuid;
begin
  if lower(trim(p_email)) is distinct from 'coach@wand.test' then return false; end if;
  select u.id into conta from auth.users u join public.profiles p on p.id=u.id
  where lower(u.email)='coach@wand.test' and p.role::text='admin';
  if conta is null then return false; end if;
  insert into public.wand_qa_recuperacoes(usuario_id,reservada_em) values(conta,now())
   on conflict(usuario_id) do update set reservada_em=excluded.reservada_em
   where wand_qa_recuperacoes.reservada_em < now()-interval '15 minutes';
  return found;
end;
$$;
revoke all on function public.wand_qa_reservar_recuperacao(text) from public,anon,authenticated,service_role;
grant execute on function public.wand_qa_reservar_recuperacao(text) to service_role;
