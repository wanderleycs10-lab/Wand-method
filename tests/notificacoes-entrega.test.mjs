import { orientacaoContrato, wandEmail } from '../supabase/functions/_shared/wand-email.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

test('E-mail de proposta usa só o destinatário da ficha e salva a confirmação do provedor simulado', async () => {
  const fonte = readFileSync('supabase/functions/wand-enviar-contrato/index.ts', 'utf8')
    .replace(/^import .*;$/gm, '');
  const proposta = '00000000-0000-4000-8000-000000000001';
  const aluno = { nome_completo: 'Aluno QA', email: 'aluno@wand.test' };
  const dados = {
    profiles: { role: 'admin' },
    alunos: aluno,
    wand_propostas: { id: proposta, aluno_id: 1, status: 'enviada' },
  };
  const chamadas = [];
  let handler;
  let reserva = 'reservado';
  const banco = {
    auth: { getUser: async () => ({ data: { user: { id: 'coach-qa' } } }) },
    rpc: async (nome, args) => {
      if (nome === 'wand_reservar_envio_contrato') return { data: reserva };
      assert.equal(nome, 'wand_qa_fixture_comercial');
      return { data: args.p_aluno_id === 8 && args.p_identidade === 'qa-comercial-27fcdca@wand.test' };
    },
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
    orientacaoContrato, wandEmail, createClient: () => banco, Response, TextEncoder, crypto, console, URL, AbortSignal,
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

  env.WAND_QA_APP_ORIGIN = 'https://wand-method-homologacao.pages.dev';
  env.WAND_QA_EMAIL_DESTINO = 'outro@wand.test';
  assert.equal((await handler(requisicao())).status, 403);
  assert.equal(chamadas.length, 0);

  env.WAND_QA_EMAIL_DESTINO = aluno.email;
  assert.equal((await handler(requisicao())).status, 200);
  assert.match(chamadas[1][1].html, /https:\/\/wand-method-homologacao\.pages\.dev\/contrato-aceite\.html/);
  assert.doesNotMatch(chamadas[1][1].html, /href="https:\/\/[^"]*wandmethod\.com\.br/);

  chamadas.length = 0;
  env.WAND_QA_EMAIL_DESTINO = 'caixa-controlada@wand.test';
  aluno.email = 'qa-comercial-27fcdca@wand.test';
  assert.equal((await handler(requisicao())).status, 403);
  assert.equal(chamadas.length, 0);
  dados.wand_propostas.aluno_id = 8;
  assert.equal((await handler(requisicao())).status, 200);
  assert.equal(chamadas[0][1].email_destino, env.WAND_QA_EMAIL_DESTINO);
  assert.deepEqual(chamadas[1][1].to, [env.WAND_QA_EMAIL_DESTINO]);
  assert.equal(aluno.email, 'qa-comercial-27fcdca@wand.test');
  chamadas.length = 0;
  env.SUPABASE_URL = 'https://kvxdnreipuahoaostlle.supabase.co';
  assert.equal((await handler(requisicao())).status, 200);
  assert.deepEqual(chamadas[1][1].to, [aluno.email]);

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
  const contexto = { self, URL, URLSearchParams };
  runInNewContext([
    readFileSync('wand-push-rota.js', 'utf8'),
    readFileSync('sw.js', 'utf8').replace(/^importScripts\(.*\);$/m, ''),
  ].join('\n'), contexto);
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

test('Push da central preserva o destino contextual sem divulgar conteúdo na tela bloqueada', async () => {
  const listeners = new Map();
  const avisos = [];
  const navegacoes = [];
  const scope = 'https://qa.wand.test/';
  const id = '00000000-0000-4000-8000-000000000001';
  const self = {
    addEventListener: (nome, fn) => listeners.set(nome, fn),
    registration: { scope, showNotification: async (...args) => avisos.push(args) },
    location: { origin: new URL(scope).origin },
    clients: { matchAll: async () => [], openWindow: async url => navegacoes.push(url) },
  };
  const contexto = { self, URL, URLSearchParams };
  runInNewContext([
    readFileSync('wand-push-rota.js', 'utf8'),
    readFileSync('sw.js', 'utf8').replace(/^importScripts\(.*\);$/m, ''),
  ].join('\n'), contexto);
  let tarefa;
  const waitUntil = p => { tarefa = p; };
  listeners.get('push')({
    data: { json: () => ({ type: 'wand_aviso', perfil: 'coach', aviso_id: id, titulo: 'Dado clínico' }) },
    waitUntil,
  });
  await tarefa;
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0][0], 'WAND METHOD');
  assert.equal(avisos[0][1].body, 'Você tem uma nova notificação.');
  assert.doesNotMatch(JSON.stringify(avisos), /Dado clínico/);
  listeners.get('notificationclick')({ notification: { close() {}, data: avisos[0][1].data }, waitUntil });
  await tarefa;
  assert.deepEqual(navegacoes, [scope + 'admin.html?push_perfil=coach&push_aviso=' + id + '#wc/notificacoes']);
  assert.equal(contexto.wandPushRota.destino('https://fora.test', id), null);
  assert.equal(contexto.wandPushRota.destino('aluno', '../admin.html'), null);
  assert.match(contexto.wandPushRota.destino('aluno', id), /^aluno\.html\?.*#notificacoes$/);
});

test('Transporte QA limita o envio à inscrição autorizada e registra apenas aceite do provedor', async () => {
  const fonte = readFileSync('supabase/functions/wand-push-homologacao/index.ts', 'utf8')
    .replace(/^import .*;$/gm, '');
  const aviso = '10000000-0000-4000-8000-000000000001';
  const titular = '00000000-0000-4000-8000-000000000001';
  const endpoint = 'https://fcm.googleapis.com/fcm/send/ficticio';
  const env = {
    SUPABASE_URL: 'https://kcusxtfvcwqdflszqjes.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'somente-teste',
    WAND_QA_PUSH_USUARIO: titular,
    WAND_QA_PUSH_ENDPOINT: endpoint,
    WAND_QA_VAPID_PUBLIC_KEY: 'publica-teste',
    WAND_QA_VAPID_PRIVATE_KEY: 'privada-teste',
    WAND_QA_VAPID_CONTATO: 'mailto:qa@wand.test',
  };
  let handler, tentativas = 0, estado = 'pendente';
  const envios = [];
  const db = {
    rpc: async () => ({ data: false }),
    from(tabela) {
      const filtros = {};
      let alteracao;
      const q = {
        select: () => q, is: () => q, gte: () => q, lte: () => q,
        eq: (k, v) => { filtros[k] = v; return q; },
        update: dados => { alteracao = dados; return q; },
        async maybeSingle() {
          if (tabela === 'wand_notificacoes_internas')
            return { data: filtros.id === aviso && filtros.destinatario_id === titular ? { id: aviso } : null };
          if (tabela === 'wand_push_inscricoes')
            return { data: filtros.user_id === titular && filtros.endpoint === endpoint
              ? { endpoint, p256dh: 'qa', auth_key: 'qa' } : null };
          assert.equal(filtros.aviso_id, aviso);
          if (tentativas !== filtros.tentativas) return { data: null };
          tentativas = alteracao.tentativas;
          return { data: { perfil: 'aluno' } };
        },
        then(resolve) {
          estado = alteracao.estado;
          resolve({ error: null });
        },
      };
      return q;
    },
  };
  runInNewContext(stripTypeScriptTypes(fonte), {
    Deno: { env: { get: k => env[k] }, serve: fn => { handler = fn; } },
    createClient: () => db,
    webPush: { async sendNotification(inscricao, dados) { envios.push([inscricao, JSON.parse(dados)]); } },
    URL, Response, crypto, TextEncoder,
  });
  const chamada = (id = aviso, bearer = env.SUPABASE_SERVICE_ROLE_KEY) => handler(new Request(env.SUPABASE_URL, {
    method: 'POST', headers: { Authorization: 'Bearer ' + bearer }, body: JSON.stringify({ aviso_id: id }),
  }));
  assert.equal((await chamada(aviso, 'aluno-qa')).status, 401);
  assert.equal((await chamada(titular)).status, 404);
  env.WAND_QA_PUSH_ENDPOINT = 'https://fcm.googleapis.com.atacante.invalid/';
  assert.equal((await chamada()).status, 503);
  env.WAND_QA_PUSH_ENDPOINT = endpoint;
  const resultado = await chamada();
  assert.equal(resultado.status, 202);
  assert.deepEqual(await resultado.json(), { estado: 'aceita' });
  assert.equal(estado, 'aceita');
  assert.equal((await chamada()).status, 409);
  assert.equal(envios.length, 1);
  assert.match(envios[0][1].comprovante, /^[a-f0-9-]{36}$/);
  assert.deepEqual(envios[0][1], { type: 'wand_aviso', perfil: 'aluno', aviso_id: aviso, comprovante: envios[0][1].comprovante });
});

test('Push contextual leva ao atendimento ou à sessão sem passar pela central', async () => {
  const handlers = new Map();
  const avisos = [];
  const destinos = [];
  const scope = 'https://wand.test/';
  const id = '10000000-0000-4000-8000-000000000001';
  const self = {
    location: { origin: new URL(scope).origin },
    registration: { scope, showNotification: async (...args) => avisos.push(args) },
    clients: { matchAll: async () => [], openWindow: async url => destinos.push(url) },
    addEventListener: (nome, fn) => handlers.set(nome, fn),
  };
  const contexto = { self, URL, URLSearchParams };
  runInNewContext([
    readFileSync('wand-push-rota.js', 'utf8'),
    readFileSync('sw.js', 'utf8').replace(/^importScripts\(.*\);$/m, ''),
  ].join('\n'), contexto);
  let tarefa;
  const waitUntil = p => { tarefa = p; };
  const evento = { tipo: 'preferencias_recebidas', solicitacao_comercial_id: 42 };
  handlers.get('push')({
    data: { json: () => ({ type: 'wand_aviso', perfil: 'coach', aviso_id: id, evento, nome: 'Nome privado' }) },
    waitUntil,
  });
  await tarefa;
  assert.equal(avisos[0][0], 'Preferências de atendimento recebidas');
  assert.doesNotMatch(avisos[0][1].body, /Nome privado/);
  assert.match(avisos[0][1].badge, /wand-badge-push\.png$/);
  assert.match(avisos[0][1].icon, /wand-oficial-192\.png$/);
  handlers.get('notificationclick')({
    notification: { close() {}, data: avisos[0][1].data }, waitUntil,
  });
  await tarefa;
  const destino = new URL(destinos[0]);
  assert.equal(destino.pathname, '/contratos-admin.html');
  assert.equal(destino.searchParams.get('solicitacao'), '42');
  assert.equal(destino.hash, '');
  assert.equal(contexto.wandPushRota.destinoEvento('coach',
    { ...evento, solicitacao_comercial_id: '//host.invalido' }), null);
  assert.match(contexto.wandPushRota.destinoEvento('coach',
    { tipo: 'treino_concluido', aluno_id: 7, referencia_id: id }), /^perfil-aluno\.html\?.*sessao_id=/);
  const avisoParaLogin = contexto.wandPushRota.ler(destino.search);
  assert.equal(contexto.wandPushRota.destino(avisoParaLogin.perfil, avisoParaLogin.id, avisoParaLogin.aviso), destino.href.slice(scope.length));
});

test('Botões de envio comercial e contratual têm identificadores distintos', () => {
  const pagina = readFileSync('contratos-admin.html', 'utf8');
  for (const id of ['enviar', 'enviarContrato']) {
    assert.equal([...pagina.matchAll(new RegExp('id="' + id + '"', 'g'))].length, 1, id);
  }
  assert.match(pagina, /\$\('enviarContrato'\)\.onclick/);
});

test('Reemissão do primeiro acesso em QA ignora fallback localhost e preserva a conta', async () => {
  const fonte = readFileSync('supabase/functions/wand-enviar-contrato/index.ts', 'utf8').replace(/^import .*;$/gm, '');
  const proposta = 'adcd0967-2fed-412e-ae48-365cf5f4c5ea';
  const email = 'qa-comercial-27fcdca@wand.test';
  const destino = 'caixa-autorizada@wand.test';
  const origem = 'https://wand-method-homologacao.pages.dev';
  const conta = {id:10,user_id:'uid-preservado',email,nome_completo:'Aluno QA'};
  let handler;
  let reservado = false;
  const envios = [];
  const db = {
    rpc: async (nome, args) => nome === 'wand_qa_cron_autorizado'
      ? {data:args.p_segredo === 'cron-qa'} : {data:nome === 'wand_qa_fixture_comercial' && args.p_aluno_id === 10},
    auth: {admin:{generateLink:async args=>{
      assert.equal(args.email,email);
      assert.equal(args.type,'recovery');
      assert.equal(args.options.redirectTo,origem+'/criar-senha.html');
      return {data:{properties:{hashed_token:'a'.repeat(56),
        action_link:'https://qa.test/verify?redirect_to=http%3A%2F%2Flocalhost%3A3000'},user:{id:conta.user_id}}};
    }}},
    from(tabela){
      const q = {
        select:()=>q,eq:()=>q,is:()=>q,
        update:()=>{assert.equal(tabela,'wand_convites_acesso');return q;},
        upsert:dados=>{assert.equal(dados.auth_uid,conta.user_id);assert.equal(dados.email_destino,destino);return {};},
        maybeSingle:async()=>{
          if(tabela==='alunos')return {data:conta};
          if(tabela==='wand_propostas')return {data:{id:proposta,aluno_id:10,status:'aceita'}};
          const data = reservado ? null : {aluno_id:10};
          reservado = true;
          return {data};
        },
      };
      return q;
    },
  };
  const env={SUPABASE_URL:'https://kcusxtfvcwqdflszqjes.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fixture',
    WAND_QA_APP_ORIGIN:origem,WAND_QA_EMAIL_DESTINO:destino,RESEND_API_KEY:'fixture',WAND_EMAIL_FROM:'qa@wand.test'};
  runInNewContext(stripTypeScriptTypes(fonte),{
    Deno:{env:{get:k=>env[k]},serve:fn=>{handler=fn;}},createClient:()=>db,Response,URL,URLSearchParams,
    orientacaoContrato,wandEmail,TextEncoder,crypto,console,AbortSignal,
    fetch:async(_,payload)=>{envios.push(JSON.parse(payload.body));return new Response(null,{status:202});},
  });
  const chamar = bearer => handler(new Request(origem,{method:'POST',headers:{Authorization:'Bearer '+bearer},
    body:JSON.stringify({action:'qa_reemitir_primeiro_acesso',proposta_id:proposta})}));
  assert.equal((await chamar('visitante')).status,403);
  assert.deepEqual(await (await chamar('cron-qa')).json(),{ok:true,redirect_auth:'local'});
  assert.equal((await chamar('cron-qa')).status,409);
  assert.equal(envios.length,1);
  assert.deepEqual(envios[0].to,[destino]);
  assert.match(envios[0].html,/https:\/\/wand-method-homologacao\.pages\.dev\/criar-senha\.html#token_hash=a{56}&amp;type=recovery/);
  assert.doesNotMatch(envios[0].html,/localhost/);
});

test('E-mail transacional reutiliza a marca pública e o botão 3D com fallback e link escapado', () => {
  const html = wandEmail({
    titulo: 'Contrato <teste>', textos: ['Condições & aceite'],
    acao: { link: 'https://qa.test/contrato-aceite?proposta=1&chave=2', rotulo: 'Consultar' },
  });
  assert.match(html, /src="https:\/\/www\.wandmethod\.com\.br\/wand-logo-completa-oficial\.png"/);
  assert.match(html, /bgcolor="#d9ad48".*border-bottom:4px/);
  assert.match(html, /\?proposta=1&amp;chave=2/);
  assert.match(html, /Contrato &lt;teste&gt;/);
});

test('Orientação de pagamento usa somente a modalidade acordada e não confirma a quitação', () => {
  assert.match(orientacaoContrato('Forma de pagamento: PIX\nCondições específicas: negociado'), /confirme a chave e o titular/);
  assert.match(orientacaoContrato('Condições específicas: negociado · Forma de pagamento: Dinheiro'), /combine a entrega/);
  assert.equal(orientacaoContrato('Forma de pagamento: Cartão'), '');
  assert.equal(orientacaoContrato('Condições específicas: conversar por Pix ou dinheiro'), '');
});

test('Push em primeiro plano avisa somente a janela focada e conserva o alerta do dispositivo', async () => {
  const listeners = new Map();
  const avisos = [];
  const mensagens = [];
  const scope = 'https://qa.wand.test/';
  const id = '00000000-0000-4000-8000-000000000001';
  const self = {
    addEventListener: (nome, fn) => listeners.set(nome, fn),
    registration: { scope, showNotification: async (...args) => avisos.push(args) },
    location: { origin: new URL(scope).origin },
    clients: { matchAll: async () => [
      { url: scope + 'admin', focused: false, postMessage: () => assert.fail('janela em segundo plano') },
      { url: scope + 'admin', focused: true, postMessage: mensagem => mensagens.push(mensagem) },
    ] },
  };
  const contexto = { self, URL, URLSearchParams };
  runInNewContext([
    readFileSync('wand-push-rota.js', 'utf8'),
    readFileSync('sw.js', 'utf8').replace(/^importScripts\(.*\);$/m, ''),
  ].join('\n'), contexto);
  let tarefa;
  listeners.get('push')({
    data: { json: () => ({ type: 'wand_aviso', perfil: 'coach', aviso_id: id, evento: { tipo: 'treino_concluido', aluno_id: null, referencia_id: null }, titulo: 'Privado' }) },
    waitUntil: promise => { tarefa = promise; },
  });
  await tarefa;
  const evento = { tipo: 'treino_concluido', aluno_id: null, referencia_id: null };
  assert.match(contexto.wandPushRota.destino('coach', id, evento), /#wc\/notificacoes$/);
  assert.match(contexto.wandPushRota.destino('coach', id, { ...evento, aluno_id: 7, referencia_id: id }), /sessao_id=/);
  assert.equal(contexto.wandPushRota.destino('coach', id, { ...evento, referencia_id: 'malformada' }), null);
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0][0], 'Treino concluído');
  assert.deepEqual(Array.from(avisos[0][1].vibrate), [160, 80, 160]);
  assert.match(avisos[0][1].badge, /wand-badge-push\.png$/);
  assert.deepEqual(JSON.parse(JSON.stringify(mensagens)), [{ tipo: 'wand_aviso_exibido', perfil: 'coach', id }]);
});

test('Worker registra recebimento e erro de exibição sem repetir envio nem incluir o conteúdo', async () => {
  const listeners = new Map();
  const comprovantes = [];
  const origin = 'https://wand-method-homologacao.pages.dev';
  const id = '00000000-0000-4000-8000-000000000001';
  const token = '00000000-0000-4000-8000-000000000002';
  const self = {
    addEventListener: (nome, fn) => listeners.set(nome, fn),
    location: { origin },
    registration: {
      scope: origin + '/',
      showNotification: async () => { throw Object.assign(new Error('mensagem privada'), { name: 'NotAllowedError' }); },
    },
  };
  runInNewContext([
    readFileSync('wand-push-rota.js', 'utf8'),
    readFileSync('sw.js', 'utf8').replace(/^importScripts\(.*\);$/m, ''),
  ].join('\n'), { self, URL, URLSearchParams, AbortSignal,
    fetch: async (_url, options) => { comprovantes.push(JSON.parse(options.body)); },
  });
  let tarefa;
  listeners.get('push')({
    data: { json: () => ({ type: 'wand_aviso', perfil: 'coach', aviso_id: id, comprovante: token,
      evento: { tipo: 'treino_concluido' }, titulo: 'dados privados' }) },
    waitUntil: promise => { tarefa = promise; },
  });
  await tarefa;
  assert.deepEqual(comprovantes.map(({ etapa }) => etapa), ['recebido', 'permissao_ou_bloqueio']);
  assert.ok(comprovantes.every(c => c.comprovante === token && c.aviso_id === id));
  assert.doesNotMatch(JSON.stringify(comprovantes), /privad|treino_concluido|coach/);
});

test('Transporte oficial isola o destinatário e registra um comprovante por inscrição', async () => {
  const fonte = readFileSync('supabase/functions/wand-push-avisos/index.ts', 'utf8').replace(/^import .*;$/gm, '');
  const id = '10000000-0000-4000-8000-000000000001';
  const projeto = 'https://kvxdnreipuahoaostlle.supabase.co';
  const env = { SUPABASE_URL: projeto, SUPABASE_SERVICE_ROLE_KEY: 'fixture',
    VAPID_PUBLIC_KEY: 'publica', VAPID_PRIVATE_KEY: 'privada', VAPID_CONTACT_EMAIL: 'qa@wand.test' };
  const enviados = [], reservas = [];
  let handler, reservada = false;
  const db = { rpc: async (_, args) => ({data: args.p_segredo === 'cron'}),
    from(tabela) {
      const filtros = {};
      const q = {
        select: () => q, is: k => { assert.notEqual(k,'lida_em'); return q; }, lte: () => q, update: () => q,
        eq: (k,v) => { filtros[k]=v; return q; },
        async insert(registro) { reservas.push(registro); return {}; },
        async maybeSingle() {
          if (tabela === 'wand_notificacoes_internas') return {data:{destinatario_id:'aluno-qa',tipo:'solicitacao_ciclo'}};
          if (reservada) return {};
          reservada=true;
          return {data:{perfil:'aluno'}};
        },
        limit() {
          assert.equal(filtros.user_id,'aluno-qa');
          return {data:['https://fcm.googleapis.com/fcm/send/um','https://web.push.apple.com/dois','https://fora.test/três']
            .map(endpoint=>({endpoint,p256dh:'qa',auth_key:'qa'}))};
        },
        then(resolve) { resolve({}); }
      };
      return q;
    },
  };
  runInNewContext(stripTypeScriptTypes(fonte), {
    Deno:{env:{get:k=>env[k]},serve:fn=>{handler=fn;}},
    createClient:()=>db, crypto, TextEncoder, URL, Response,
    webPush:{sendNotification:async (_,payload)=>enviados.push(JSON.parse(payload))},
  });
  const rodar = segredo => handler(new Request(projeto,{method:'POST',headers:{Authorization:'Bearer '+segredo},
    body:JSON.stringify({aviso_id:id})}));
  assert.equal((await rodar('outro')).status,403);
  assert.equal((await rodar('cron')).status,202);
  assert.equal((await rodar('cron')).status,409);
  assert.equal(enviados.length,2);
  assert.equal(new Set(enviados.map(e=>e.comprovante)).size,2);
  assert.equal(new Set(reservas.map(r=>r.inscricao_hash)).size,2);
  assert.doesNotMatch(JSON.stringify(enviados),/aluno-qa|auth_key|endpoint/);
});

test('Eventos novos levam à etapa autorizada sem expor token de e-mail na rota push', () => {
  const contexto = {URL, URLSearchParams};
  runInNewContext(readFileSync('wand-push-rota.js','utf8'),contexto);
  const rota = contexto.wandPushRota;
  const id = '10000000-0000-4000-8000-000000000001';
  assert.match(rota.destino('aluno',id,{tipo:'orcamento_revisado',referencia_id:id}), /^preferencias-atendimento\.html\?link=/);
  assert.match(rota.destino('aluno',id,{tipo:'pagamento_confirmado',referencia_id:id}), /^contratos-aluno\.html\?proposta=/);
  assert.match(rota.destino('aluno',id,{tipo:'treino_publicado',referencia_id:id}), /#treinos\/disponiveis\//);
  assert.match(rota.destino('coach',id,{tipo:'checkin_recebido',aluno_id:7}), /^bem-estar-coach\.html\?modo=checkins&aluno=7/);
  assert.equal(rota.destino('aluno',id,{tipo:'orcamento_enviado',referencia_id:'https://fora.test'}),null);
});
