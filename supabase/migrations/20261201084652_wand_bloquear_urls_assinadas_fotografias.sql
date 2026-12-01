-- As políticas permissivas existentes continuam exigindo titularidade ou
-- vínculo e consentimento. A política restritiva também se aplica a elas.
create policy wand_fotos_impedir_assinatura
on storage.objects
as restrictive
for select
to public
using (
  bucket_id <> 'avaliacoes-fotograficas'
  or not storage.allow_any_operation(array[
    'storage.object.sign',
    'storage.object.sign_many',
    'storage.render.image_sign'
  ])
);

comment on policy wand_fotos_impedir_assinatura on storage.objects is
  'Bloqueia nova assinatura de leitura no bucket privado. Preserva as regras existentes de download e não invalida URLs já emitidas.';
