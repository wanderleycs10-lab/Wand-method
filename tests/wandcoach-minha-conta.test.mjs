import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const admin = readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const inicio = admin.indexOf('function wcAlterarSenha()');
const fim = admin.indexOf('function wcAction(', inicio);

function montarFormulario({ usuario = 'coach-qa', erroAcesso, erroGravacao } = {}) {
  const elementos = [];
  const chamadas = [];
  const contexto = {
    supabaseUrl: 'https://kcusxtfvcwqdflszqjes.supabase.co',
    supabaseKey: 'chave-publicavel-fixture',
    supabase: { auth: { getUser: async () => ({
      data: { user: { id: 'coach-qa', email: 'coach@wand.test' } }
    }) } },
    createClient: (url, _key, { auth }) => {
      assert.equal(url, contexto.supabaseUrl);
      assert.equal(auth.persistSession, false);
      assert.equal(auth.autoRefreshToken, false);
      assert.equal(auth.detectSessionInUrl, false);
      assert.equal(auth.storageKey, 'wand-coach-verificacao-senha');
      return { auth: {
        signInWithPassword: async ({ email, password }) => {
          chamadas.push(['verificar', email, password]);
          return erroAcesso
            ? { error: { code: erroAcesso } }
            : { data: { user: { id: usuario }, session: {} } };
        },
        updateUser: async ({ password }) => {
          chamadas.push(['atualizar', password]);
          return { error: erroGravacao ? { code: erroGravacao } : null };
        },
        signOut: async ({ scope }) => { chamadas.push(['encerrar', scope]); }
      } };
    },
    wcSetRoute: partes => { assert.equal(partes.join('/'), 'conta/item/0'); },
    wcOpen: () => {},
    prepararCamposSenha: () => {},
    wcContent: { append() {} },
    wcMenu: chave => { chamadas.push(['retornar', chave]); },
    window: { wandMostrarConclusao: async (texto, opcoes) => { chamadas.push(['confirmar', texto, opcoes.fullscreen, opcoes.botao]); } },
    criar(tag, classe, texto) {
      const elemento = {
        tag, className: classe, textContent: texto, isConnected: true, value: '',
        append() {}, setAttribute() {}, focus() {},
        reset() { elementos.filter(e => e.tag === 'input').forEach(e => { e.value = ''; }); },
        addEventListener(_nome, handler) { this.enviar = handler; }
      };
      elementos.push(elemento);
      return elemento;
    }
  };
  runInNewContext(admin.slice(inicio, fim) + '\nwcAlterarSenha();', contexto);
  return {
    chamadas, elementos,
    feedback: () => elementos.filter(e => e.tag === 'p').at(-1).textContent,
    async enviar(atual, nova, confirmacao) {
      elementos.filter(e => e.tag === 'input').forEach((e, i) => { e.value = [atual, nova, confirmacao][i]; });
      await elementos.find(e => e.tag === 'form').enviar({ preventDefault() {} });
    }
  };
}

test('Minha Conta registra a rota no menu protegido e mantém o retorno contextual', () => {
  assert.match(admin, /conta:\{name:'Minha Conta'[\s\S]*?'conta-senha'/);
  assert.match(admin, /dest==='conta-senha'\)\{wcAlterarSenha\(\);return\}/);
  assert.match(admin, /data\?\.role!=='admin'/);
  assert.match(admin, /partes\.length>1&&wcMenus\[partes\[0\]\].*wcMenu\(partes\[0\]\)/);
});

test('alteração bloqueia senha fraca localmente, divergência e reutilização', async () => {
  const tela = montarFormulario();
  await tela.enviar('senha-atual', 'curta', 'curta');
  assert.match(tela.feedback(), /8 caracteres/);
  await tela.enviar('senha-atual', 'senha-diferente', 'outra-senha');
  assert.match(tela.feedback(), /confirmação/);
  await tela.enviar('senha-atual', 'senha-atual', 'senha-atual');
  assert.match(tela.feedback(), /diferente da atual/);
  assert.deepEqual(tela.chamadas, []);
});

test('senha atual inválida ou identidade divergente impede atualização', async () => {
  const invalida = montarFormulario({ erroAcesso: 'invalid_credentials' });
  await invalida.enviar('senha-errada', 'senha-nova-qa', 'senha-nova-qa');
  assert.match(invalida.feedback(), /senha atual está incorreta/);
  assert.deepEqual(invalida.chamadas.map(([acao]) => acao), ['verificar']);
  const outra = montarFormulario({ usuario: 'outra-conta' });
  await outra.enviar('senha-atual', 'senha-nova-qa', 'senha-nova-qa');
  assert.deepEqual(outra.chamadas.map(([acao]) => acao), ['verificar', 'encerrar']);
});

test('protege a sessão principal e confirma somente após gravação bem-sucedida', async () => {
  const rejeitada = montarFormulario({ erroGravacao: 'weak_password' });
  await rejeitada.enviar('senha-atual', 'senha-nova-qa', 'senha-nova-qa');
  assert.match(rejeitada.feedback(), /requisitos de segurança/);
  assert.deepEqual(rejeitada.chamadas.map(([acao]) => acao), ['verificar', 'atualizar', 'encerrar']);
  const tela = montarFormulario();
  await tela.enviar('senha-atual', 'senha-nova-qa', 'senha-nova-qa');
  assert.deepEqual(tela.chamadas, [
    ['verificar', 'coach@wand.test', 'senha-atual'], ['atualizar', 'senha-nova-qa'],
    ['encerrar', 'local'], ['confirmar', 'Sua senha foi alterada com sucesso.', true, 'Concluir'], ['retornar', 'conta']
  ]);
  assert.ok(tela.elementos.filter(e => e.tag === 'input').every(e => e.value === ''));
});
