import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createRequire } from 'node:module';

const pacote = process.env.WAND_LEGACY_PGLITE;
test('rascunho clínico isolado, revisões, descarte e conclusão', { skip: !pacote && 'PGlite não configurado' }, async () => {
  const {PGlite} = createRequire(import.meta.url)(pacote);
  const db = new PGlite();
  const A = '10000000-0000-4000-8000-000000000001';
  const B = '10000000-0000-4000-8000-000000000002';
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table public.alunos(id bigint primary key,user_id uuid);
      create table public.anamneses(id bigint primary key,aluno_id bigint,respostas jsonb,status text,created_at timestamptz);
      create table public.wand_solicitacoes_avaliacao_fisica(id bigint primary key,aluno_id bigint,status text);
      insert into auth.users values('${A}'),('${B}');
      insert into public.alunos values (1,'${A}'),(2,'${B}');
      insert into public.anamneses values (7,1,'{"triagem_saude":{"anterior":1}}','pendente',now());
      insert into public.wand_solicitacoes_avaliacao_fisica values(9,1,'pendente');
    `);
    await db.exec(readFileSync('supabase/migrations/20261205091000_wand_rascunhos_clinicos.sql','utf8'));
    const rpc = async (titular, etapa, referencia, acao, campos = null, revisao = null) => (
      await db.query('select public.wand_rascunho_clinico($1,$2,$3,$4,$5,$6) as valor',
        [titular,etapa,referencia,acao,campos,revisao])
    ).rows[0].valor;
    const entrar = async id => db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    await db.exec('set role anon');
    await assert.rejects(rpc(A,'triagem_saude',7,'ler'), {code:'42501'});
    await db.exec('set role authenticated');
    await entrar(A);
    const r = await rpc(A,'triagem_saude',7,'salvar',{resposta:'sintética'});
    assert.equal((await rpc(A,'triagem_saude',7,'ler')).campos.resposta,'sintética');
    await assert.rejects(rpc(A,'triagem_saude',7,'salvar',{stale:true}), {code:'40001'});
    await assert.rejects(db.query('select * from public.wand_rascunhos_clinicos'), {code:'42501'});
    await entrar(B);
    await assert.rejects(rpc(A,'triagem_saude',7,'ler'), {code:'42501'});
    await assert.rejects(rpc(B,'triagem_saude',7,'ler'), {code:'42501'});
    await assert.rejects(rpc(B,'avaliacao_remota',9,'salvar',{peso:'70'}), {code:'42501'});
    await entrar(A);
    assert.equal((await rpc(A,'triagem_saude',7,'descartar',null,r.revisao)).descartado,true);
    assert.equal(await rpc(A,'triagem_saude',7,'ler'),null);
    await rpc(A,'triagem_saude',7,'salvar',{resposta:'sintética'});
    await rpc(A,'anamnese_personalizada',7,'salvar',{objetivo:'sintético'});
    await rpc(A,'avaliacao_remota',9,'salvar',{peso:'70'});
    await db.exec('reset role');
    const antes = (await db.query('select respostas,status from public.anamneses')).rows[0];
    assert.deepEqual(antes,{respostas:{triagem_saude:{anterior:1}},status:'pendente'});
    assert.equal((await db.query('select status from public.wand_solicitacoes_avaliacao_fisica')).rows[0].status,'pendente');
    await db.exec(`update public.anamneses set respostas='{"triagem_saude":{"confirmado":1}}'; update public.wand_solicitacoes_avaliacao_fisica set status='enviada';`);
    assert.equal(await rpc(A,'triagem_saude',7,'ler'),null);
    assert.equal((await rpc(A,'anamnese_personalizada',7,'ler')).campos.objetivo,'sintético');
    await assert.rejects(rpc(A,'avaliacao_remota',9,'ler'), {code:'42501'});
    assert.equal((await db.query("select count(*)::int as n from public.wand_rascunhos_clinicos where etapa='avaliacao_remota'")).rows[0].n,0);
  } finally { await db.close(); }
});
