"""Testa criação e redefinição da senha em Chromium com Auth fictício."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

raiz = Path(__file__).resolve().parent.parent
origem = 'https://wand-senhas.test'
mock = """export function createClient(){
 return {auth:{
  verifyOtp:async()=>({}), getUser:async()=>({data:{user:{id:'fixture'}}}),
  signOut:async()=>({}), updateUser:async()=>{
   window.tentativas=(window.tentativas||0)+1;
   return window.tentativas===1 ? {error:{message:'Falha simulada'}} : {};
  }
 }};
}"""
with sync_playwright() as p:
    navegador=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for rota in ('criar-senha.html','nova-senha.html'):
        for largura, tema in ((320,'dark'),(390,'light'),(1280,'dark'),(1280,'light')):
            page=navegador.new_page(viewport={'width':largura,'height':750})
            page.add_init_script(f"localStorage.setItem('wand-appearance','{tema}')")
            def servir(route):
                url=urlparse(route.request.url)
                if url.hostname=='cdn.jsdelivr.net':
                    return route.fulfill(body=mock,headers={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'})
                arquivo=raiz/url.path.lstrip('/')
                if url.hostname=='wand-senhas.test' and arquivo.is_file():
                    return route.fulfill(path=arquivo)
                return route.abort()
            page.route('**/*',servir)
            page.goto(origem+'/'+rota+'#token_hash=fixture&type=recovery')
            nova=page.locator('#senha')
            confirma=page.locator('#confirmar')
            expect(nova).to_be_visible()
            assert nova.bounding_box()['height']>=48
            assert confirma.bounding_box()['height']>=48
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.get_by_role('button',name='Mostrar nova senha',exact=True).click()
            expect(nova).to_have_attribute('type','text')
            page.get_by_role('button',name='Ocultar nova senha',exact=True).click()
            nova.fill('curta')
            confirma.fill('diferente')
            expect(page.locator('.wand-senha-requisitos [data-estado=erro]')).to_have_count(2)
            page.locator('#salvar').click()
            assert page.evaluate('!window.tentativas')
            nova.fill('Senha-ficticia-123')
            confirma.fill('Senha-ficticia-123')
            expect(page.locator('.wand-senha-requisitos [data-estado=atendido]')).to_have_count(2)
            page.locator('#salvar').click()
            expect(page.locator('#mensagem')).to_contain_text('Falha simulada' if rota=='criar-senha.html' else 'Não foi possível')
            expect(page.get_by_role('dialog')).to_have_count(0)
            page.locator('#salvar').click()
            dialogo=page.get_by_role('dialog',name='Concluído com sucesso')
            expect(dialogo).to_be_visible()
            assert dialogo.bounding_box()['width']==largura
            expect(dialogo).to_contain_text('Sua senha foi criada com sucesso.' if rota=='criar-senha.html' else 'Sua senha foi alterada com sucesso.')
            dialogo.get_by_role('button',name='Concluir').click()
            page.wait_for_url('**/login.html')
            page.close()
    aluno=(raiz/'aluno.html').read_text()
    trecho=aluno.split('function fichaCampo(',1)[1].split('document.querySelectorAll("[data-ficha-tab]").forEach',1)[0]
    fixture="""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/wand-premium.css"><body data-wand-level="2"><main>
<button type="button" data-ficha-acao="senha">Alterar minha senha</button><div id="fichaGerenciarDetalhe"></div></main>
<script src="/wand-navigation.js" data-theme-only="true"></script><script type="module">
import {prepararCamposSenha} from '/wand-senha.js';
const $=id=>document.getElementById(id);
const supabase={auth:{updateUser:async()=>{window.pedidos=(window.pedidos||0)+1;return {};}}};
const rolarParaDetalheFicha=()=>{};
function fichaCampo("""+trecho+"""
document.querySelector('[data-ficha-acao=senha]').onclick=()=>abrirGerenciamentoFicha('senha');
</script>"""
    page=navegador.new_page(viewport={'width':390,'height':750})
    def servir_aluno(route):
        path=urlparse(route.request.url).path
        if path=='/aluno-fixture':
            return route.fulfill(body=fixture,content_type='text/html; charset=utf-8')
        if path in ('/wand-premium.css','/wand-navigation.js','/wand-senha.js'):
            return route.fulfill(path=raiz/path.lstrip('/'))
        return route.abort()
    page.route('**/*',servir_aluno)
    page.goto(origem+'/aluno-fixture')
    page.get_by_role('button',name='Alterar minha senha').click()
    page.locator('[name=senha]').fill('Senha-ficticia-123')
    page.locator('[name=confirmar]').fill('divergente')
    page.get_by_role('button',name='Atualizar senha').click()
    assert page.evaluate('!window.pedidos')
    page.locator('[name=confirmar]').fill('Senha-ficticia-123')
    page.get_by_role('button',name='Atualizar senha').click()
    dialogo=page.get_by_role('dialog',name='Concluído com sucesso')
    expect(dialogo).to_contain_text('Sua senha foi alterada com sucesso.')
    dialogo.get_by_role('button',name='Concluir').click()
    expect(page.locator('#fichaGerenciarDetalhe')).to_be_hidden()
    expect(page.get_by_role('button',name='Alterar minha senha')).to_be_focused()
    navegador.close()
print('Oito cenários de criação e redefinição e fluxo do aluno com retorno contextual aprovados.')
