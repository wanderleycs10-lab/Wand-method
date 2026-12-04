"""Regressão de interface do convite push com inscrição e servidor simulados."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = 'https://wand-push-convite.test'

MOCK = """
const conta = 'aluno-qa';
const outro = 'coach-qa';
let atual = null;
let falharGravacao = false;
window.sucessos = 0;
window.pedidos = 0;
const chave = new Uint8Array(65);
chave[0] = 4;
window.WAND_PUSH_PUBLIC_KEY = btoa(String.fromCharCode(...chave));
window.wandMostrarConclusao = () => { window.sucessos++; };
const endpoint = 'https://fcm.googleapis.com/fcm/send/sintetico';
const chaves = {p256dh:'p256-qa',auth:'auth-qa'};
window.integra = {endpoint,user_id:conta,p256dh:chaves.p256dh,auth_key:chaves.auth};
const inscricao = {endpoint,options:{applicationServerKey:chave.buffer},toJSON:()=>({endpoint,keys:chaves}),
  unsubscribe:async()=>{atual=null;return true;}};
const db = {
  from(){
    const filtros = {};
    const query={
      select:()=>query,eq:(k,v)=>{filtros[k]=v;return query;},
      maybeSingle:async()=>({data:window.remota?.user_id===filtros.user_id?window.remota:null}),
      upsert:async dados=>{
        if(falharGravacao || (window.remota && window.remota.user_id!==dados.user_id)) return {error:Error()};
        window.remota=dados;return {};
      },
    };
    return query;
  },
};
window.configurar = modo => {
  atual = ['valida','outra','regularizar'].includes(modo) ? inscricao : null;
  window.remota = modo==='valida'?window.integra:modo==='outra'?{...window.integra,user_id:outro}:
    modo==='regularizar'?{...window.integra,auth_key:'antiga'}:null;
  falharGravacao = modo==='erro';
  let permissao = modo==='bloqueada'?'denied':
    ['valida','outra','regularizar'].includes(modo)?'granted':'default';
  Object.defineProperty(window.Notification,'permission',{configurable:true,get:()=>permissao});
  Object.defineProperty(window.Notification,'requestPermission',{configurable:true,
    value:async()=>{window.pedidos++;permissao='granted';return permissao;}});
  Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{getRegistration:async()=>({
    active:{},pushManager:{getSubscription:async()=>atual,subscribe:async()=>{atual=inscricao;return atual;}},
  })}});
};
window.verificar = () => window.wandConvidarPushNaEntrada(db,conta);
"""

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for modo in ('aceitar', 'adiar', 'valida', 'outra', 'regularizar', 'bloqueada', 'erro', 'ios'):
        viewport = {'width': 320 if modo in ('ios', 'aceitar') else 1280, 'height': 720}
        args = {'viewport': viewport}
        if modo == 'ios':
            args['user_agent'] = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'
        page = browser.new_page(**args)

        def route(r):
            rota = r.request.url.removeprefix(ORIGIN)
            if rota in ['', '/']:
                return r.fulfill(body='<meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/wand-premium.css"><body data-wand-level="2"><script src="/wand-push-permissoes.js"></script>',
                                 content_type='text/html')
            if rota in ('/wand-premium.css','/wand-push-permissoes.js'):
                return r.fulfill(path=ROOT / rota[1:])
            return r.abort()

        page.route('**/*', route)
        page.goto(ORIGIN)
        page.add_script_tag(content=MOCK)
        page.evaluate('(modo)=>{configurar(modo);return verificar();}', modo)
        caixa = page.get_by_role('dialog', name='Ative suas notificações')
        page.set_default_timeout(3000)
        if modo in ('valida', 'regularizar'):
            expect(caixa).to_have_count(0)
            assert page.evaluate('remota.auth_key === "auth-qa"')
        else:
            expect(caixa).to_be_visible()
            if modo in ('bloqueada', 'ios'):
                expect(caixa.get_by_role('button', name='Ativar notificações')).to_be_hidden()
                expect(caixa.get_by_role('status')).to_contain_text('bloqueadas' if modo=='bloqueada' else 'Adicionar à Tela de Início')
            elif modo == 'adiar':
                caixa.get_by_role('button',name='Agora não').click()
                expect(caixa).to_have_count(0)
                page.wait_for_function('localStorage.getItem("wand-push-convite-v1:aluno-qa") === "adiado"')
            else:
                caixa.get_by_role('button',name='Ativar notificações').click()
                if modo in ('erro','outra'):
                    expect(caixa.get_by_role('status')).to_contain_text('Não foi possível confirmar')
                    assert page.evaluate('sucessos') == 0
                    if modo == 'outra':
                        assert page.evaluate('remota.user_id') == 'coach-qa'
                else:
                    expect(caixa).to_have_count(0)
                    page.wait_for_function('sucessos === 1')
        assert page.evaluate('pedidos') == (1 if modo in ('aceitar','erro') else 0)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.close()
    browser.close()
print('8 cenários Chromium de convite, inscrição, falha e compatibilidade simulada.')
