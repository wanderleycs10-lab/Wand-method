-- A extensão pgcrypto de produção e de QA está no schema extensions.
-- Troca somente a resolução da chamada, preservando assinatura, ACL e regras.
do $$
declare
  rotina regprocedure := 'public.wand_contrato_criar(bigint,text,text,text,numeric,numeric,numeric,text,text)'::regprocedure;
  original text;
  corrigida text;
  trecho constant text := 'encode(digest(convert_to(p_documento,''UTF8''),''sha256''),''hex'')';
  destino constant text := 'encode(extensions.digest(convert_to(p_documento,''UTF8''),''sha256''),''hex'')';
begin
  if to_regprocedure('extensions.digest(bytea,text)') is null then
    raise exception 'pgcrypto.digest(bytea,text) indisponível em extensions';
  end if;
  original := pg_get_functiondef(rotina);
  corrigida := replace(original, trecho, destino);
  if corrigida = original then
    if strpos(original, destino) > 0 then return; end if;
    raise exception 'A fórmula instalada do hash do contrato diverge da versão revisada';
  end if;
  execute corrigida;
end;
$$;
