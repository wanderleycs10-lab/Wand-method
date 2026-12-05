"""Verifica decisões de contrato e avaliação remota com Supabase simulado."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

raiz = Path(__file__).resolve().parent.parent
origem = 'https://wand-acoes.test'
mock = """export function createClient(){
 return {auth:{getUser:async()=>({data:{user:{id:'qa'}}})},rpc:async(nome,dados)=>{
  if(nome==='wand_aluno_avaliacoes_pendentes')return {data:[{id:7}]};
  if(nome==='wand_rascunho_clinico')return {data:null};
  if(nome==='wand_contrato_minhas_propostas')return {data:[{id:5,status:'enviada',modalidade:'Online',mensalidade:200,documento_texto:'Contrato de teste',versao_contrato:'teste'}]};
  window._ultima = {nome,dados};
  return {data:true};
 }};}"""
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for largura, claro in ((320, False),(390, True),(1280, False)):
        page = browser.new_page(viewport={'width':largura,'height':720})
        page.add_init_script("localStorage.setItem('wand-appearance', '"+('light' if claro else 'dark')+"')")
        def tratar(route):
            url = urlparse(route.request.url)
            if url.hostname == 'cdn.jsdelivr.net':
                return route.fulfill(body=mock, headers={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'})
            if url.hostname == 'wand-acoes.test':
                arquivo = raiz / url.path.lstrip('/')
                if arquivo.is_file():
                    return route.fulfill(path=arquivo)
            return route.abort()
        page.route('**/*', tratar)
        page.goto(origem+'/minha-avaliacao-fisica.html')
        expect(page.get_by_text('Preencha pelo menos uma medida.',exact=False)).to_be_visible()
        page.get_by_role('button',name='Enviar medidas para o treinador').click()
        expect(page.get_by_text('Preencha ao menos uma medida.')).to_be_visible()
        assert page.evaluate('window._ultima == null')
        page.get_by_label('Peso (kg)',exact=True).fill('70.5')
        page.get_by_role('button',name='Enviar medidas para o treinador').click()
        expect(page.get_by_role('dialog',name='Concluído com sucesso')).to_be_visible()
        assert page.evaluate('window._ultima.dados.p_medidas') == {'peso':70.5}
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.goto(origem+'/contratos-aluno.html')
        page.get_by_text('Visualizar contrato completo').click()
        page.get_by_role('checkbox').check()
        page.get_by_role('button',name='Li e aceito os termos').click()
        page.get_by_role('dialog',name='Confirmar aceite').get_by_role('button',name='Cancelar').click()
        assert page.evaluate('window._ultima == null')
        page.get_by_role('button',name='Li e aceito os termos').click()
        page.get_by_role('button',name='Registrar aceite').click()
        expect(page.get_by_role('dialog',name='Concluído com sucesso')).to_be_visible()
        assert page.evaluate('window._ultima') == {'nome':'wand_contrato_decidir','dados':{'p_proposta_id':5,'p_aceitar':True}}
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.close()
    browser.close()
print('Avaliação e contrato do aluno: estados, validação, cancelamento e payload aprovados.')
