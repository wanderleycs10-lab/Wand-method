-- Reativa a inserção já prevista pela RLS, sem alterar catálogos existentes.
grant insert (nome, ativo, personalizado, criado_por, estrutura)
on public.wand_metodos to authenticated;
