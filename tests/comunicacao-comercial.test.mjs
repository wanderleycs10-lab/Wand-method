import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

test('convite comercial exige assinatura mesmo na origem de homologação', async () => {
  const origem = 'https://wand-method-homologacao.pages.dev';
  const segredo = 'segredo-sintetico-para-o-teste-comercial';
  const link = '10000000-0000-4000-8000-000000000001';
  const encoder = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', encoder.encode(segredo),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const assinatura = Buffer.from(await crypto.subtle.sign('HMAC', chave,
    encoder.encode('wand:comercial:v1:' + link))).toString('hex');
  const fonte = readFileSync('supabase/functions/wand-comunicacao-adesao/index.ts', 'utf8')
    .replace(/^import .*;$/m, '');
  let handler;
  let consultas = 0;
  const env = {
    SUPABASE_URL: 'https://kcusxtfvcwqdflszqjes.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'fixture',
    WAND_QA_APP_ORIGIN: origem,
    WAND_QA_LINK_COMERCIAL_SECRET: segredo,
  };
  runInNewContext(stripTypeScriptTypes(fonte), {
    Deno: { env: { get: nome => env[nome] }, serve: fn => { handler = fn; } },
    createClient: () => ({ rpc: async (nome, dados) => {
      consultas++;
      assert.equal(nome, 'wand_responder_link_comercial');
      assert.equal(dados.p_link, link);
      return { data: { finalidade: 'preferencias' } };
    } }),
    crypto, Headers, Response, TextEncoder,
  });
  const chamar = (token, Origin = origem) => handler(new Request(origem, {
    method: 'POST', headers: { Origin }, body: JSON.stringify({ acao: 'responder', operacao: 'consultar', token }),
  }));
  assert.equal((await chamar(link + '.' + '0'.repeat(64))).status, 404);
  assert.equal((await chamar(link + '.' + assinatura, 'https://fora.test')).status, 403);
  assert.equal(consultas, 0);
  const resultado = await chamar(link + '.' + assinatura);
  assert.equal(resultado.status, 200);
  assert.equal(resultado.headers.get('Cache-Control'), 'no-store');
  assert.equal(resultado.headers.get('Access-Control-Allow-Origin'), origem);
  assert.equal(consultas, 1);
  env.SUPABASE_URL = 'https://kvxdnreipuahoaostlle.supabase.co';
  assert.equal((await chamar(link + '.' + assinatura)).status, 503);
});
