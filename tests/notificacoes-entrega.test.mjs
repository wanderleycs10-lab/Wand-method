import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

test('E-mail de proposta usa só o destinatário da ficha e salva a confirmação do provedor simulado', async () => {
  const fonte = readFileSync('supabase/functions/wand-enviar-contrato/index.ts', 'utf8')
    .replace(/^import .*;\r?\n/, '');
  const proposta = '00000000-0000-4000-8000-000000000001';
  const aluno = { nome_completo: 'Aluno QA', email: 'aluno@wand.test' };
  const dados = {
    profiles: { role: 'admin' },
    alunos: aluno,
    wand_propostas: { id: proposta, aluno_id: 1, status: 'enviada' },
  };
  const chamadas = [];
  let handler;
  const banco = {
    auth: { getUser: async () => ({ data: { user: { id: 'coach-qa' } } }) },
    from(tabela) {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: dados[tabela] }),
        upsert: async registro => { chamadas.push(['acesso', registro]); return {}; },
        update: registro => { chamadas.push(['confirmação', registro]); return query; },
      };
      return query;
    },
  };
  const env = {
    SUPABASE_URL: 'https://homologacao.invalid',
    SUPABASE_SERVICE_ROLE_KEY: 'simulado',
    RESEND_API_KEY: 'simulado',
    WAND_EMAIL_FROM: 'WAND QA <coach@wand.test>',
  };
  runInNewContext(stripTypeScriptTypes(fonte), {
    Deno: { env: { get: nome => env[nome] }, serve: fn => { handler = fn; } },
    createClient: () => banco, Response, TextEncoder, crypto, console, URL,
    fetch: async (url, options) => {
      assert.equal(url, 'https://api.resend.com/emails');
      chamadas.push(['entrega simulada', JSON.parse(options.body)]);
      return new Response('{}', { status: 202 });
    },
  });

  const requisicao = () => new Request('https://homologacao.invalid/enviar', {
    method: 'POST',
    headers: { Authorization: 'Bearer sessao-ficticia' },
    body: JSON.stringify({ action: 'enviar', proposta_id: proposta, email: 'terceiro@wand.test' }),
  });
  assert.equal((await handler(requisicao())).status, 200);
  assert.deepEqual(chamadas.map(([tipo]) => tipo), ['acesso', 'entrega simulada', 'confirmação']);
  assert.equal(chamadas[0][1].email_destino, aluno.email);
  assert.match(chamadas[0][1].acesso_hash, /^[a-f0-9]{64}$/);
  assert.deepEqual(chamadas[1][1].to, [aluno.email]);
  assert.ok(chamadas[2][1].email_enviado_em);

  delete env.RESEND_API_KEY;
  chamadas.length = 0;
  assert.equal((await handler(requisicao())).status, 503);
  assert.equal(chamadas.length, 0);

  env.SUPABASE_URL = 'https://kcusxtfvcwqdflszqjes.supabase.co';
  env.RESEND_API_KEY = 'simulado';
  env.WAND_QA_APP_ORIGIN = 'https://www.wandmethod.com.br';
  env.WAND_QA_EMAIL_DESTINO = aluno.email;
  assert.equal((await handler(requisicao())).status, 503);
  assert.equal(chamadas.length, 0);

  env.WAND_QA_APP_ORIGIN = 'https://preview.wand.test';
  env.WAND_QA_EMAIL_DESTINO = 'outro@wand.test';
  assert.equal((await handler(requisicao())).status, 403);
  assert.equal(chamadas.length, 0);

  env.WAND_QA_EMAIL_DESTINO = aluno.email;
  assert.equal((await handler(requisicao())).status, 200);
  assert.match(chamadas[1][1].html, /https:\/\/preview\.wand\.test\/contrato-aceite\.html/);
  assert.doesNotMatch(chamadas[1][1].html, /wandmethod\.com\.br/);
});

test('Push simulado exibe o aviso de descanso e abre Treinos na origem da homologação', async () => {
  const handlers = new Map();
  const notificacoes = [];
  const destinos = [];
  const origin = 'http://127.0.0.1:4180';
  const self = {
    addEventListener: (nome, handler) => handlers.set(nome, handler),
    registration: { scope: origin + '/', showNotification: async (...args) => notificacoes.push(args) },
    location: { origin },
    clients: { matchAll: async () => [], openWindow: async url => destinos.push(url) },
  };
  runInNewContext(readFileSync('sw.js', 'utf8'), { self, URL });
  let resultado;
  const waitUntil = promise => { resultado = promise; };
  handlers.get('push')({ data: { json: () => ({ type: 'outro' }) }, waitUntil });
  assert.equal(notificacoes.length, 0);
  handlers.get('push')({ data: { json: () => ({ type: 'wand_descanso', alert_id: 'qa' }) }, waitUntil });
  await resultado;
  assert.equal(notificacoes[0][1].tag, 'wand-descanso-qa');
  assert.equal(notificacoes[0][1].data.url, origin + '/aluno.html#treinos');
  handlers.get('notificationclick')({ notification: { close() {} }, waitUntil });
  await resultado;
  assert.deepEqual(destinos, [origin + '/aluno.html#treinos']);
});
