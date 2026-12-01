-- Reaproveita o bucket de avatar público já usado pelo WandCoach.
-- Este bucket é independente das fotografias privadas de avaliação dos alunos.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-treinadores', 'fotos-treinadores', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy wand_avatar_coach_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fotos-treinadores'
    and name = auth.uid()::text || '/perfil.jpg'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy wand_avatar_coach_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos-treinadores'
    and name = auth.uid()::text || '/perfil.jpg'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy wand_avatar_coach_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fotos-treinadores'
    and name = auth.uid()::text || '/perfil.jpg'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    bucket_id = 'fotos-treinadores'
    and name = auth.uid()::text || '/perfil.jpg'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

commit;
