-- Reconstitui o provisionamento automático em ambientes sem o gatilho legado.
create function public.wand_criar_perfil_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'nome_completo'),
    'aluno'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.wand_criar_perfil_auth() from public, anon, authenticated, service_role;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'auth.users'::regclass and tgname = 'on_auth_user_created'
      and not tgisinternal and tgenabled in ('O', 'A')
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.wand_criar_perfil_auth();
  end if;
end;
$$;
