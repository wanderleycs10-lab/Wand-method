"""Regressão da seleção rápida sem serviços externos."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origem = 'https://wand-campos.test'
raiz = Path(__file__).resolve().parent.parent
pagina = '''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/wand-premium.css">
<main><form><label>Repetições <input name="reps" placeholder="Ex.: 10"></label>
<label>Intervalo (s) <input name="intervalo" type="number" min="0" max="120" step="1" value="45"></label></form></main>
<script type=module>
import {adicionarOpcoesRapidas, orientarNumero} from '/wand-campos.js';
const form = document.querySelector('form');
adicionarOpcoesRapidas(form.elements.reps, [[8,'8 repetições'],[10,'10 repetições']], 'Repetições rápidas');
adicionarOpcoesRapidas(form.elements.intervalo, [[60,'1 minuto'],[180,'3 minutos']], 'Intervalo rápido');
orientarNumero(form.elements.intervalo,'75');
</script>'''
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for largura in (320, 390, 1280):
        for tema in ('dark', 'light'):
            page = browser.new_page(viewport={'width': largura, 'height': 720})
            page.add_init_script(f'document.addEventListener("DOMContentLoaded",()=>document.documentElement.toggleAttribute("data-wand-light",{str(tema=="light").lower()}));')
            def route(r):
                rota = r.request.url.removeprefix(origem)
                if rota == '/':
                    return r.fulfill(body=pagina, content_type='text/html; charset=utf-8')
                if rota in ('/wand-campos.js', '/wand-premium.css'):
                    return r.fulfill(path=raiz / rota[1:])
                return r.abort()
            page.route('**/*', route)
            page.goto(origem)
            reps = page.locator('[name=reps]')
            intervalo = page.locator('[name=intervalo]')
            expect(reps).to_have_value('')
            page.locator('select').nth(0).select_option('8')
            expect(reps).to_have_value('8')
            reps.fill('8–12')
            expect(page.locator('select').nth(0)).to_have_value('')
            page.locator('select').nth(1).select_option('60')
            expect(intervalo).to_have_value('60')
            page.locator('select').nth(1).select_option('180')
            expect(intervalo).to_have_value('60')
            assert page.evaluate("Object.fromEntries(new FormData(document.querySelector('form')))") == {'reps':'8–12','intervalo':'60'}
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.close()
    browser.close()
print('Opções rápidas e valores originais aprovados em 320, 390 e 1280 px nos dois temas.')
