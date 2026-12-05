"""Valida as rotas e um atendimento da WAND AGENDA com serviços simulados."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

raiz = Path(__file__).resolve().parent.parent
origem = 'https://wand-agenda.test'
mock = """export function createClient() {
 const id='a1000000-0000-4000-8000-000000000000';
 return {
  auth:{getUser:async()=>({data:{user:{id}}})},
  from(t){
   const q={select:()=>q,lte:()=>q,or:()=>q,neq:()=>q,eq:()=>q,order:()=>q,
    async maybeSingle(){return {data:null}},
    async limit(){return {data:JSON.parse(sessionStorage.getItem('agenda-fixture-regras')||'[]')}},
    then(resolve){resolve({data:[]});}};
   return q;
  },
  async rpc(nome,p){
   if(nome==='wand_agenda_profissional')return {data:true};
   if(nome==='wand_agenda_contratos')return {data:[{id,nome:'Pessoa fictícia',modalidade:'Online',plano:'mensal',frequencia:2,duracao:50,condicoes:'Dias a combinar'}]};
   if(nome==='wand_agenda_gravar'){
    sessionStorage.setItem('agenda-fixture-regras',JSON.stringify(p.p_horarios.map(x=>({...x,id,serie:p.p_serie,tipo:p.p_tipo,titulo:p.p_titulo,situacao:'programado',modalidade:p.p_modalidade}))));
    sessionStorage.setItem('agenda-fixture-pedido',JSON.stringify(p));return {data:p.p_serie};
   }
   return {data:null};
  }
 };
}"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,theme in ((320,'dark'),(390,'light'),(1280,'dark')):
        page=browser.new_page(viewport={'width':width,'height':800})
        page.add_init_script(f"localStorage.setItem('wand-appearance','{theme}');")
        def tratar(r):
            url=urlparse(r.request.url)
            if url.hostname=='cdn.jsdelivr.net':
                return r.fulfill(body=mock,headers={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'})
            arquivo=raiz/url.path.lstrip('/')
            if url.hostname=='wand-agenda.test' and arquivo.is_file():
                return r.fulfill(path=arquivo)
            return r.abort()
        page.route('**/*',tratar)
        page.goto(origem+'/wand-agenda.html?data=2099-01-04')
        expect(page.get_by_role('link',name='Minha agenda')).to_be_visible()
        page.get_by_role('link',name='Minha agenda').click()
        expect(page.locator('.agenda-grade section')).to_have_count(7)
        page.locator('select').first.select_option('mes')
        expect(page.locator('.agenda-grade section')).to_have_count(31)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.goto(origem+'/wand-agenda.html?tela=horarios&data=2099-01-04')
        page.get_by_text('Configurar a partir de contrato ativo').click()
        page.get_by_role('link',name='Revisar horários de Pessoa fictícia').click()
        campo=page.get_by_label('Horário inicial')
        expect(campo).to_have_value('')
        campo.fill('08:30')
        page.get_by_role('button',name='Salvar horário').click()
        dialogo=page.get_by_role('dialog',name='Salvar horário')
        dialogo.get_by_role('button',name='Cancelar').click()
        assert page.evaluate("sessionStorage.getItem('agenda-fixture-pedido') === null")
        page.get_by_role('button',name='Salvar horário').click()
        dialogo.get_by_role('button',name='Salvar',exact=True).click()
        page.get_by_role('dialog',name='Concluído com sucesso').get_by_role('button',name='Concluir').click()
        expect(page.get_by_text('08:30–09:20 Pessoa fictícia',exact=False)).to_be_visible()
        assert page.evaluate("JSON.parse(sessionStorage.getItem('agenda-fixture-pedido')).p_importacao !== null")
        page.reload()
        expect(page.get_by_text('08:30–09:20 Pessoa fictícia',exact=False)).to_be_visible()
        page.close()
    browser.close()
print('Agenda: três larguras, temas claro e escuro, calendário, revisão, cancelamento e persistência simulada.')
