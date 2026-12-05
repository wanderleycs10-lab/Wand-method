"""Valida controles de check-in e sintomas, usando transporte simulado."""
from pathlib import Path
from playwright.sync_api import sync_playwright

raiz=Path(__file__).resolve().parent.parent
fonte=(raiz/'aluno.html').read_text()
fluxos=fonte.split('async function wbSaveDay(){',1)[1].split('function wbRenderHistorico(',1)[0]
preferencias=fonte.split('async function wbSavePref(){',1)[1].split('function wbRenderCheckin()',1)[0]
fixture='''<!doctype html><meta charset="utf-8">
<input type=date id=wbDia max=2026-12-05><button id=wbSalvarDia></button>
<input type=date id=wbDiaSaude max=2026-12-05><button id=wbSalvarSaudeDia></button>
<input id=wbEnergia value=4><input id=wbSono value=3><input id=wbDisposicao value=5><input id=wbDor value=1>
<input id=wbObs value=""><input type=checkbox id=wbAjuste>
<input type=checkbox id=wbCiclo checked><input type=checkbox id=wbCompartilhar checked><input id=wbSituacao value=regular>
<input id=wbMenstruando value=true><input id=wbColica value=2><input id=wbInicio>
<script>
const $w=id=>document.getElementById(id);
const pedidos=[];
let wbArea,wbSub,feedback,continuar,autorizar=false;
const wbSaudeFeminina=()=>true;
const wbData={preferencias:{ativo:false,ciclo_ativo:false}};
const wandConfirmarLocal=async()=>autorizar;
const wbRegistro=()=>({});
const wbLoad=async()=>{};
const wbStatus=(msg)=>{feedback=msg};
const wbRpc=(nome,dados)=>{
 pedidos.push({nome,dados});
 return new Promise(resolve=>{continuar=resolve;});
};
async function wbSaveDay(){'''+fluxos+'async function wbSavePref(){'+preferencias+'</script>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page()
    page.set_content(fixture)
    page.evaluate('wbSaveDay()')
    assert page.evaluate('pedidos.length')==0
    page.locator('#wbDia').fill('2026-12-06')
    page.evaluate('wbSaveDay()')
    assert page.evaluate('pedidos.length')==0
    page.locator('#wbDia').fill('2026-12-04')
    page.evaluate('()=>{wbSaveDay();wbSaveDay();}')
    assert page.evaluate('pedidos.length')==1
    assert page.evaluate("pedidos[0].dados.p_observacoes === null && pedidos[0].dados.p_dor_muscular === 1")
    page.evaluate('continuar()')
    assert page.evaluate("wbArea === 'adaptacao' && wbSub === 'menu'")
    page.locator('#wbDiaSaude').fill('2026-12-04')
    page.evaluate('()=>{wbSaveSaudeDia();wbSaveSaudeDia();}')
    assert page.evaluate('pedidos.length')==2
    assert page.evaluate("pedidos[1].dados.p_colica === 2 && pedidos[1].dados.p_menstruando === true")
    page.evaluate('continuar()')
    assert page.evaluate("wbArea === 'saude' && wbSub === 'menu'")
    page.evaluate('wbSavePref()')
    assert page.evaluate('pedidos.length')==2
    page.evaluate('()=>{autorizar=true;wbSavePref();}')
    page.wait_for_function('pedidos.length===3')
    assert page.evaluate('pedidos[2].dados.p_ativo && pedidos[2].dados.p_ciclo_ativo && pedidos[2].dados.p_compartilhar_ciclo')
    page.evaluate('continuar()')
    browser.close()
print('Check-in e sintomas: data inválida, clique duplicado, payload, cancelamento e ativação do consentimento aprovados.')
