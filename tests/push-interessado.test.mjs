import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('o Worker de pré-conta só exibe aviso neutro e navega com identificador opaco', async () => {
  const events = {};
  const scope = 'https://www.wandmethod.com.br/';
  const id = 'd012b367-64e0-468b-9801-ae309566eeb3';
  const expected = scope + 'push-interessado.html?aviso=' + id;
  let received;
  let opened;
  let pending;
  const waitUntil = promise => { pending = promise; };
  runInNewContext(read('sw.js'), {
    URL, importScripts() {},
    self: {
      location: new URL(scope),
      addEventListener(name, fn) { events[name] = fn; },
      registration: { scope, async showNotification(title, options) { received = { title, options }; } },
      clients: { async matchAll() { return []; }, async openWindow(url) { opened = url; } },
    },
  });
  events.push({ waitUntil, data: { json: () => ({ type: 'wand_pre_conta', id, title: 'dado privado', token: 'segredo' }) } });
  await pending;
  assert.equal(received.title, 'WAND METHOD');
  assert.match(received.options.icon, /wand-oficial-192\.png$/);
  assert.match(received.options.badge, /wand-badge-push\.png$/);
  assert.doesNotMatch(JSON.stringify(received), /dado privado|segredo/);
  events.notificationclick({ waitUntil, notification: { data: received.options.data, close() {} } });
  await pending;
  assert.equal(opened, expected);
});

test('o consentimento de interessado valida a posse do canal antes de abrir o diálogo', async () => {
  const values = new Map();
  const chamadas = [];
  const context = {
    location: new URL('https://www.wandmethod.com.br/aluno.html'),
    crypto: { getRandomValues(array) { array.fill(1); return array; } },
    localStorage: {
      getItem(key) { return values.get(key); },
      setItem(key, val) { values.set(key, val); },
    },
    document: { getElementById() { return null; } },
    fetch: async (_, request) => {
      chamadas.push({ ...request, body: JSON.parse(request.body) });
      return { ok: true };
    },
  };
  runInNewContext(read('wand-push-pre-conta.js'), context);
  assert.equal(await context.wandPushInteressado.verificarProva('prova-exclusiva'), true);
  assert.equal(chamadas[0].body.acao, 'verificar_prova');
  assert.match(chamadas[0].body.chave, /^[a-f0-9]{64}$/);
  assert.equal(chamadas[0].cache, 'no-store');
  assert.match(read('wand-push-permissoes.js'), /await cliente\.verificarProva\(prova\)[\s\S]*?mostrar\(\{ ativar/);
});
