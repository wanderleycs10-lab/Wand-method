import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { cadastroHandler } from '../supabase/functions/wand-cadastro-seguro/handler.mjs';

const official = 'https://www.wandmethod.com.br';
const apex = 'https://wandmethod.com.br';
const legacy = 'https://wanderleycs10-lab.github.io';
const qa = 'https://wand-method-homologacao.pages.dev';
const prodDB = 'https://kvxdnreipuahoaostlle.supabase.co';
const qaDB = 'https://kcusxtfvcwqdflszqjes.supabase.co';
const data = { nome: 'Pessoa fictícia', email: ' Pessoa@wand.test ', whatsapp: '11900000000', modalidade: 'online', turnstileToken: 'fixture' };
function submit(origin, method = 'POST', body = data) {
  return new Request('https://edge.invalid/cadastro', {
    method, headers: origin ? { Origin: origin, 'Content-Type': 'application/json' } : {},
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}
function fixture({ projectUrl = prodDB, result, failure, registerError } = {}) {
  const calls = [];
  return { calls, execute: cadastroHandler({
    projectUrl, secret: 'test-only',
    async verify(form) {
      calls.push(['verify', form.get('response')]);
      if (failure) throw new Error('timeout');
      return result ?? { success: true, hostname: 'www.wandmethod.com.br', action: 'solicitar_cadastro' };
    },
    async register(values) {
      calls.push(['register', values]);
      return { error: registerError };
    },
  }) };
}
test('preflight responde exclusivamente às origens autorizadas de cada ambiente', async () => {
  for (const [db, origin, foreign] of [[prodDB, official, qa], [prodDB, apex, qa], [qaDB, qa, official]]) {
    const { execute, calls } = fixture({ projectUrl: db });
    const ok = await execute(submit(origin, 'OPTIONS'));
    assert.equal(ok.status, 204);
    assert.equal(ok.headers.get('access-control-allow-origin'), origin);
    assert.equal(ok.headers.get('vary'), 'Origin');
    for (const disallowed of [foreign, null, 'https://www.wandmethod.com.br.example.test']) {
      const blocked = await execute(submit(disallowed));
      assert.equal(blocked.status, 403);
      assert.equal(blocked.headers.has('access-control-allow-origin'), false);
    }
    assert.deepEqual(calls, []);
  }
});

test('grava apenas com token válido, ação esperada e hostname da origem', async () => {
  for (const result of [
    { success: false, 'error-codes': ['timeout-or-duplicate'] },
    { success: true, hostname: 'other.test', action: 'solicitar_cadastro' },
    { success: true, hostname: 'www.wandmethod.com.br', action: 'outro' },
    { success: true, hostname: 'www.wandmethod.com.br' },
  ]) {
    const { execute, calls } = fixture({ result });
    assert.equal((await execute(submit(official))).status, 403);
    assert.deepEqual(calls, [['verify', 'fixture']]);
  }
  const { execute, calls } = fixture();
  assert.equal((await execute(submit(official, 'POST', { ...data, turnstileToken: '' }))).status, 400);
  assert.deepEqual(calls, []);
  assert.equal((await execute(submit(official))).status, 200);
  assert.equal(calls[1][1].p_email, 'pessoa@wand.test');
});

test('preserva compatibilidade com a origem legada e limita repetição de pedidos', async () => {
  const { execute } = fixture({
    result: { success: true, hostname: 'wanderleycs10-lab.github.io' },
    registerError: { message: 'Já existe uma solicitação recente' },
  });
  const response = await execute(submit(legacy));
  assert.equal(response.status, 429);
  assert.equal((await response.json()).code, 'duplicate');
  assert.equal((await fixture({ failure: true }).execute(submit(official))).status, 503);
});

test('formulário restringe script, frame e conexões às dependências do cadastro', () => {
  const html = readFileSync(new URL('../solicitar-cadastro.html', import.meta.url), 'utf8');
  assert.match(html, /script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
  assert.match(html, /frame-src https:\/\/challenges\.cloudflare\.com;/);
  assert.match(html, /connect-src 'self' https:\/\/challenges\.cloudflare\.com https:\/\/kvxdnreipuahoaostlle\.supabase\.co\/functions\/v1\/wand-cadastro-seguro;/);
  assert.match(html, /id="enviar" type="submit" disabled/);
});

test('aceita o domínio sem www apenas com hostname idêntico ao Origin', async () => {
  const { execute, calls } = fixture({
    result: { success: true, hostname: 'wandmethod.com.br', action: 'solicitar_cadastro' },
  });
  assert.equal((await execute(submit(official))).status, 403);
  assert.equal((await execute(submit(apex))).status, 200);
  assert.deepEqual(calls.map(([kind]) => kind), ['verify', 'verify', 'register']);
});

test('a recuperação manual fica oculta no início e quando o desafio é resolvido', async () => {
  const { runInNewContext } = await import('node:vm');
  const html = readFileSync(new URL('../solicitar-cadastro.html', import.meta.url), 'utf8');
  assert.match(html, /#tentar-verificacao\[hidden\]\{display:none!important\}/);
  const js = readFileSync(new URL('../cadastro-turnstile.js', import.meta.url), 'utf8');
  const form = { addEventListener() {} };
  const retryButton = { hidden: true, addEventListener() {} };
  const elements = {
    pedido: form, status: {}, enviar: {}, 'verificacao-cadastro': { dataset: {} },
    'tentar-verificacao': retryButton, 'cadastro-sucesso': {},
  };
  let options;
  const pending = [];
  runInNewContext(js, {
    document: { getElementById: id => elements[id] },
    window: { turnstile: { render(_, settings) { options = settings; return 'fixture'; }, reset() {} } },
    setTimeout(fn) { pending.push(fn); return pending.length; },
    clearTimeout() {},
  });
  assert.equal(retryButton.hidden, true);
  for (let i = 0; i < 2; i++) {
    options['error-callback']();
    pending.shift()();
  }
  options['error-callback']();
  assert.equal(retryButton.hidden, false);
  options.callback('token-válido-de-teste');
  assert.equal(retryButton.hidden, true);
  assert.equal(elements.enviar.disabled, false);
});

test('carregamento explícito renderiza no evento load sem chamar ready de script assíncrono', async () => {
  const { runInNewContext } = await import('node:vm');
  const js = readFileSync(new URL('../cadastro-turnstile.js', import.meta.url), 'utf8');
  const elements = new Map();
  const browser = {};
  let script;
  let renders = 0;
  runInNewContext(js, {
    document: {
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, { addEventListener() {}, dataset: {} });
        return elements.get(id);
      },
      createElement() { return {}; },
      head: { append(node) { script = node; } },
    },
    window: browser,
    setTimeout() { return 1; },
    clearTimeout() {},
  });
  browser.turnstile = {
    ready() { assert.fail('ready() rejeita script carregado de forma assíncrona'); },
    render() { renders++; return 'widget'; },
  };
  script.onload();
  assert.equal(renders, 1);
});
