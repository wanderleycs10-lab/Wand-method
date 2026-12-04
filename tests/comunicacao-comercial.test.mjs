import { wandEmail } from '../supabase/functions/_shared/wand-email.mjs';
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
    .replace(/^import .*;$/gm, '');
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
    wandEmail,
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
  assert.equal((await chamar(link + '.' + assinatura)).status, 403);
  env.WAND_LINK_COMERCIAL_SECRET = segredo;
  for (const oficial of ['https://wandmethod.com.br','https://www.wandmethod.com.br']) {
    const retorno = await chamar(link + '.' + assinatura, oficial);
    assert.equal(retorno.status, 200);
    assert.equal(retorno.headers.get('Access-Control-Allow-Origin'), oficial);
  }
  env.SUPABASE_URL = 'https://projeto-desconhecido.invalid';
  assert.equal((await chamar(link + '.' + assinatura)).status, 503);
});

test('Recuperação QA envia apenas para a caixa autorizada e respeita a reserva', async () => {
  const origem = 'https://wand-method-homologacao.pages.dev';
  const destino = 'caixa-autorizada@wand.test';
  const env = {
    SUPABASE_URL: 'https://kcusxtfvcwqdflszqjes.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'fixture',
    WAND_QA_APP_ORIGIN: origem,
    WAND_QA_EMAIL_DESTINO: destino,
    WAND_EMAIL_FROM: 'qa@wand.test',
    RESEND_API_KEY: 'fixture',
  };
  const fonte = readFileSync('supabase/functions/wand-comunicacao-adesao/index.ts', 'utf8')
    .replace(/^import .*;$/gm, '');
  let handler;
  let reservado = true;
  const envios = [];
  const banco = {
    rpc: async (nome, args) => {
      if (nome === 'wand_qa_destinatario_autorizado') return { data: args.p_email === destino };
      assert.equal(nome, 'wand_qa_reservar_recuperacao');
      assert.equal(args.p_email, 'coach@wand.test');
      const data = reservado;
      reservado = false;
      return { data };
    },
    auth: { admin: { generateLink: async args => {
      assert.equal(args.email, 'coach@wand.test');
      assert.equal(args.type, 'recovery');
      return { data: { properties: { hashed_token: 'token-ficticio' } } };
    } } },
  };
  runInNewContext(stripTypeScriptTypes(fonte), {
    Deno: { env: { get: nome => env[nome] }, serve: fn => { handler = fn; } },
    wandEmail,
    createClient: () => banco, crypto, Headers, Response, TextEncoder, AbortSignal,
    fetch: async (url, req) => {
      assert.equal(url, 'https://api.resend.com/emails');
      envios.push(JSON.parse(req.body));
      return new Response(null, { status: 202 });
    },
  });
  const chamar = (email, Origin = origem) => handler(new Request(origem, {
    method: 'POST', headers: { Origin }, body: JSON.stringify({ acao: 'recuperar_coach_qa', email, destino: 'terceiro@wand.test' }),
  }));
  assert.equal((await chamar('aluno@wand.test')).status, 202);
  assert.equal((await chamar('coach@wand.test', 'https://fora.test')).status, 403);
  assert.equal(envios.length, 0);
  assert.equal((await chamar('coach@wand.test')).status, 202);
  assert.equal((await chamar('coach@wand.test')).status, 202);
  assert.equal(envios.length, 1);
  assert.deepEqual(envios[0].to, [destino]);
  assert.match(envios[0].html, /nova-senha\.html#token_hash=token-ficticio/);
});

test('O hook de QA bloqueia todo envio nativo sem ler ou repetir o payload', async () => {
  const fonte = readFileSync('supabase/functions/wand-bloquear-email-nativo-qa/index.ts', 'utf8');
  let executar;
  let ambiente = 'https://kcusxtfvcwqdflszqjes.supabase.co';
  runInNewContext(fonte, {
    Response,
    Deno: { serve: fn => { executar = fn; }, env: { get: () => ambiente } },
  });
  const pedido = { method: 'POST', json() { assert.fail('O hook não deve ler OTPs nem destinatários'); } };
  const bloqueado = executar(pedido);
  assert.equal(bloqueado.status, 403);
  assert.equal((await bloqueado.json()).error.http_code, 403);
  assert.equal(executar({ method: 'GET' }).status, 405);
  ambiente = 'https://kvxdnreipuahoaostlle.supabase.co';
  assert.equal(executar(pedido).status, 404);
});
