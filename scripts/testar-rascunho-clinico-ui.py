"""Exercita rascunho, atualização, descarte e mudança de conta contra servidor simulado."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

raiz = Path(__file__).resolve().parent.parent
url = 'https://wand-rascunho.test'
fixture = '''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/wand-premium.css">
<body data-wand-level="2"><main><form><label>Peso (kg)<input name="peso" type="number"></label></form></main>
<script src="/wand-navigation.js" data-theme-only="true"></script>
<script type="module">
import {montarRascunho} from '/wand-rascunhos.js';
const form=document.querySelector('form');
const titular=new URL(location.href).searchParams.get('titular');
const db={rpc:async (_,params)=>(await fetch('/rpc',{method:'POST',body:JSON.stringify(params)})).json(),
auth:{onAuthStateChange(fn){window.trocar=fn;return {data:{subscription:{unsubscribe(){}}}}}}};
await montarRascunho({db,titular,etapa:'avaliacao_remota',referencia:1,form});
</script>'''
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for largura, tema in ((320,'dark'),(390,'light'),(1280,'dark')):
        page=browser.new_page(viewport={'width':largura,'height':720})
        page.add_init_script("localStorage.setItem('wand-appearance','"+tema+"')")
        rascunhos={}
        def tratar(route):
            path=urlparse(route.request.url).path
            if path=='/':
                return route.fulfill(body=fixture,content_type='text/html; charset=utf-8')
            if path=='/rpc':
                params=route.request.post_data_json
                titular=params['p_titular']
                if params['p_acao']=='salvar':
                    rascunhos[titular]={'revisao':'r1','campos':params['p_campos']}
                if params['p_acao']=='descartar':
                    rascunhos.pop(titular,None)
                    return route.fulfill(json={'data':{'descartado':True}})
                return route.fulfill(json={'data':rascunhos.get(titular)})
            if path in ('/wand-rascunhos.js','/wand-premium.css','/wand-navigation.js'):
                return route.fulfill(path=raiz/path[1:])
            return route.abort()
        page.route('**/*',tratar)
        page.goto(url+'/?titular=A')
        peso=page.get_by_label('Peso (kg)')
        expect(page.get_by_text('O preenchimento será salvo como rascunho.')).to_be_visible()
        peso.fill('72')
        expect(page.get_by_text('Rascunho salvo.')).to_be_visible()
        page.reload()
        expect(peso).to_have_value('72')
        assert '72' not in page.evaluate('JSON.stringify({...localStorage,...sessionStorage})')
        page.get_by_role('button',name='Descartar rascunho').click()
        page.get_by_role('button',name='Cancelar').click()
        expect(peso).to_have_value('72')
        page.evaluate("trocar('SIGNED_IN',{user:{id:'B'}})")
        expect(peso).to_be_hidden()
        page.goto(url+'/?titular=B')
        expect(peso).to_have_value('')
        page.goto(url+'/?titular=A')
        expect(peso).to_have_value('72')
        page.get_by_role('button',name='Descartar rascunho').click()
        page.get_by_role('button',name='Descartar',exact=True).click()
        expect(peso).to_have_value('')
        page.reload()
        expect(peso).to_have_value('')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.close()
    browser.close()
print('Rascunho: três tamanhos, armazenamento remoto, recuperação, troca de conta e descarte aprovados.')
