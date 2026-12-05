"""Regressão dos campos da Anamnese sem serviços externos."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent.parent
origem='https://wand-formularios.test'
s=(root/'anamnese.html').read_text()
funcoes=s.split('    const camposAnamnese = [',1)[1].split('    function atualizarTriagem()',1)[0]
fixture='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link href="/wand-premium.css" rel="stylesheet"><form id="campos_anamnese"></form><script>const $=id=>document.getElementById(id);const camposAnamnese = ['+funcoes+'montarAnamnese();</script>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for largura in (320,390,1280):
        for tema in ('dark','light'):
            page=browser.new_page(viewport={'width':largura,'height':720})
            page.add_init_script('document.addEventListener("DOMContentLoaded",()=>document.documentElement.toggleAttribute("data-wand-light",'+str(tema=='light').lower()+'));')
            def route(r):
                path=r.request.url.removeprefix(origem)
                if path=='/':return r.fulfill(body=fixture,content_type='text/html; charset=utf-8')
                if path=='/wand-premium.css':return r.fulfill(path=root/path[1:])
                return r.abort()
            page.route('**/*',route)
            page.goto(origem)
            dor=page.locator('[name=descricao_dor]')
            expect(dor).to_have_value('')
            expect(dor).to_have_attribute('placeholder','Ex.: Região anterior do ombro, 4 de 10, ao levantar o braço.')
            expect(page.locator('[name=objetivo_principal]')).to_have_value('')
            assert not page.locator('input:checked').count()
            assert page.evaluate("new FormData(document.querySelector('form')).get('descricao_dor')")== ''
            dor.fill('Observação fictícia preenchida')
            assert page.evaluate("new FormData(document.querySelector('form')).get('descricao_dor')")== 'Observação fictícia preenchida'
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.close()
    browser.close()
print('Anamnese: seis verificações de placeholders, respostas vazias, payload e largura em fixture local.')
