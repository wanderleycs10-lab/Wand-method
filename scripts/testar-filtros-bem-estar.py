"""Regressão do filtro contextual do WandCoach com lista fictícia."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parent.parent
base='https://wand-filtros.test'
mock="""export function createClient() {
 return {auth:{getUser:async()=>({data:{user:{id:'coach'}}})},from(t){
  const q={select:()=>q,eq:()=>q,single:async()=>({data:{role:'admin'}}),
   order:async()=>({data:[{id:1,nome_completo:'Perfil presencial fictício',modalidade:'presencial',Status:'ativo'},
    {id:2,nome_completo:'Perfil online fictício',modalidade:'online',Status:'ativo'}]})};
  return q;
 },rpc:async()=>({data:{registros:[]}})};
}"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':720})
    def tratar(r):
        u=urlparse(r.request.url)
        if u.hostname=='cdn.jsdelivr.net':
            return r.fulfill(body=mock,headers={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'})
        if u.hostname=='wand-filtros.test' and (root/u.path.lstrip('/')).is_file():
            return r.fulfill(path=root/u.path.lstrip('/'))
        return r.abort()
    page.route('**/*',tratar)
    page.goto(base+'/bem-estar-coach.html')
    page.get_by_role('button',name='Todos Filtrar alunos por modalidade').click()
    page.get_by_role('button',name='Online',exact=True).click()
    expect(page.get_by_role('button',name='Perfil presencial fictício',exact=False)).to_have_count(0)
    expect(page.get_by_role('button',name='Perfil online fictício',exact=False)).to_be_visible()
    assert 'filtro=online' in page.url
    page.reload()
    expect(page.get_by_role('button',name='Perfil online fictício',exact=False)).to_be_visible()
    expect(page.get_by_role('button',name='Perfil presencial fictício',exact=False)).to_have_count(0)
    page.get_by_role('button',name='Perfil online fictício',exact=False).click()
    page.get_by_role('button',name='Voltar à lista de alunos').click()
    expect(page.get_by_role('button',name='Perfil online fictício',exact=False)).to_be_visible()
    expect(page.get_by_role('button',name='Perfil presencial fictício',exact=False)).to_have_count(0)
    browser.close()
print('Filtro contextual preservado após abertura, retorno e atualização.')
