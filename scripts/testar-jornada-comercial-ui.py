"""Regressão Chromium contra uma pasta de frontend preparada para homologação."""
import argparse
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('assets', type=Path, help='Pasta do frontend isolado.')
parser.add_argument('--chromium', default='/usr/bin/chromium')
argumentos = parser.parse_args()
DIRETORIO = argumentos.assets.resolve(strict=True)
TOKEN = '10000000-0000-4000-8000-000000000001.' + ('a' * 64)
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=DIRETORIO)) as servidor:
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:' + str(servidor.server_port)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=argumentos.chromium, args=['--no-sandbox'])
        for largura in (320, 390, 1280):
            page = browser.new_page(viewport={'width': largura, 'height': 900})
            page.on('dialog', lambda dialog: dialog.accept())
            page.route('https://**/functions/v1/wand-comunicacao-adesao', lambda route:
                route.fulfill(json={'finalidade': 'preferencias', 'modalidade': 'online'}
                    if route.request.post_data_json['operacao'] == 'consultar' else {'concluido': True}))
            page.goto(base + '/preferencias-atendimento.html#' + TOKEN)
            expect(page.get_by_label('Frequência desejada')).to_be_visible()
            expect(page.get_by_label('Endereço, se necessário para atendimento presencial')).to_be_hidden()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            expect(page.locator('[data-wand-theme-toggle]')).to_have_count(1)
            page.get_by_role('button', name='Alternar para o tema claro').click()
            assert page.evaluate("document.documentElement.hasAttribute('data-wand-light')")
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert not page.locator('.wand-navigation-dock').count()
            page.get_by_role('button', name='Alternar para o tema escuro').click()

            page.get_by_label('Frequência desejada').fill('Duas vezes por semana')
            page.get_by_label('Horários e disponibilidade').fill('Manhã')
            page.get_by_role('button', name='Enviar preferências').click()
            expect(page.get_by_role('status')).to_contain_text('Preferências enviadas')
            assert '#' not in page.url
            page.unroute('https://**/functions/v1/wand-comunicacao-adesao')
            respostas = []
            def negociar(route):
                dados = route.request.post_data_json
                respostas.append(dados['operacao'])
                if dados['operacao'] == 'consultar':
                    return route.fulfill(json={'finalidade':'orcamento','versao':2,'mensalidade':350,
                        'frequencia':2,'duracao_minutos':50,'desconto':0,'condicoes':'Treino online',
                        'forma_pagamento':'PIX','vigencia':'mensal'})
                return route.fulfill(json={'concluido':True})
            page.route('https://**/functions/v1/wand-comunicacao-adesao', negociar)
            page.goto(base + '/preferencias-atendimento.html?caso=2#' + TOKEN)
            expect(page.get_by_role('heading', name='Seu orçamento')).to_be_visible()
            page.get_by_role('button', name='Solicitar ajuste').click()
            expect(page.get_by_role('status')).to_contain_text('Descreva o ajuste')
            page.get_by_label('Ajuste desejado, se necessário').fill('Outro horário')
            page.get_by_role('button', name='Solicitar ajuste').click()
            page.get_by_role('dialog', name='Confirmar decisão').get_by_role('button', name='Cancelar').click()
            assert respostas == ['consultar']
            page.get_by_role('button', name='Solicitar ajuste').click()
            page.get_by_role('dialog', name='Confirmar decisão').get_by_role('button', name='Confirmar', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('Ajuste solicitado')
            assert respostas == ['consultar','ajuste_solicitado']
            page.goto(base + '/preferencias-atendimento.html?caso=3#' + TOKEN)
            page.get_by_role('button', name='Aceitar orçamento').click()
            page.get_by_role('dialog', name='Confirmar decisão').get_by_role('button', name='Confirmar', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('Proposta aceita')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.unroute('https://**/functions/v1/wand-comunicacao-adesao')
            page.route('https://**/functions/v1/wand-comunicacao-adesao', lambda route:
                route.fulfill(json={'finalidade':'resposta','estado':'aceito'}))
            page.goto(base + '/preferencias-atendimento.html?caso=4#' + TOKEN)
            expect(page.get_by_role('heading', name='Resposta registrada')).to_be_visible()
            expect(page.get_by_role('button', name='Aceitar orçamento')).to_be_hidden()
            page.close()

        for largura in (320, 390, 1280):
            for tema_claro, pagamento in ((False, 'Pix'), (True, 'Dinheiro')):
                page = browser.new_page(viewport={'width': largura, 'height': 900})
                decisoes = []
                def contrato(route):
                    acao = route.request.post_data_json['action']
                    if acao == 'consultar':
                        return route.fulfill(json={'ok': True, 'proposta': {
                            'modalidade': 'Online', 'plano': 'mensal', 'mensalidade': 350,
                            'total': 350, 'documento_texto': 'Contrato fictício', 'versao_contrato': '1',
                            'documento_sha256': 'sintético'}})
                    if acao == 'decidir':
                        decisoes.append(acao)
                        return route.fulfill(json={'ok': True, 'pagamento': 'Pagamento por ' + pagamento})
                    return route.fulfill(json={'ok': True, 'message': 'Código enviado'})
                page.route('https://**/functions/v1/wand-enviar-contrato', contrato)
                page.goto(base + '/contrato-aceite.html?proposta=' + TOKEN.replace('.', '&chave='))
                if tema_claro:
                    page.get_by_role('button', name='Alternar para o tema claro').click()
                page.get_by_role('button', name='Enviar código de confirmação').click()
                page.get_by_label('Código de 6 dígitos').fill('123456')
                page.get_by_role('button', name='Confirmar código').click()
                page.get_by_text('Declaro que li o documento').click()
                page.get_by_role('button', name='Li e aceito os termos').click()
                page.get_by_role('button', name='Cancelar').click()
                assert decisoes == []
                page.get_by_role('button', name='Li e aceito os termos').click()
                page.get_by_role('button', name='Confirmar aceite').click()
                page.get_by_role('button', name='OK', exact=True).click()
                expect(page.locator('#notaFinal')).to_have_text('Pagamento por ' + pagamento)
                page.get_by_role('button', name='Concluir').click()
                expect(page.locator('#notaFinal')).to_have_text('Pagamento por ' + pagamento)
                assert decisoes == ['decidir'] and not '?' in page.url
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.close()

        mock = """
export function createClient(){
 let pre = JSON.parse(sessionStorage.getItem('qa.pre') || 'null');
 let versao = null;
 const ok = data => ({data,error:null});
 return {
  auth: {getUser:async()=>ok({user:{id:'qa'}})},
  from(t){
   const q={select:()=>q,eq:()=>q,single:async()=>ok({role:'admin'}),
    maybeSingle:async()=>ok(pre),order:async()=>ok(t==='alunos'?[{id:7,nome_completo:'Aluno QA'}]:versao?[versao]:[])};
   return q;
  },
  rpc(fn,p){
   if(fn==='wand_coach_solicitacoes_cadastro') return {eq:()=>({maybeSingle:async()=>ok({nome_completo:'Interessado QA',modalidade:'online'})})};
   return (async()=>{

   if(fn==='wand_iniciar_precontratacao') pre={origem:p.p_origem,preferencias:{}};
   if(fn==='wand_salvar_preferencias_externas') pre.preferencias=p.p_preferencias;
   if(pre)sessionStorage.setItem('qa.pre',JSON.stringify(pre));
   if(fn==='wand_salvar_rascunho_orcamento')
    versao={...Object.fromEntries(Object.entries(p).map(([k,v])=>[k.slice(2),v])),status:'rascunho',versao:1};
   if(fn==='wand_enviar_orcamento') versao.status='enviado';
   if(fn==='wand_continuar_contratacao_comercial') return ok(7);
   if(fn==='wand_coach_envios_comerciais') return ok(versao?.status==='enviado'?[{versao:1,envio:'aceita'}]:[]);
   if(fn==='wand_criar_contrato_orcado'){
    if(!p.p_documento.includes('350,00'))return {error:{message:'Valor divergiu'}};
    sessionStorage.setItem('qa.contrato','1');return ok('00000000-0000-4000-8000-000000000001');
   }
   if(fn==='wand_orcamento_para_contrato') return ok({vigencia:'mensal',mensalidade:350,desconto:0,frequencia:2,duracao_minutos:50,condicoes:'Treino online',forma_pagamento:'PIX'});
   return ok(1);
   })();
  },
  functions:{invoke:async(fn,p)=>{
   if(fn!=='wand-enviar-contrato')return ok({estado:'aceita'});
   if(!p.body.proposta_id||sessionStorage.getItem('qa.contrato')!=='1')return {error:{message:'Contrato ausente'}};
   const falhou=sessionStorage.getItem('qa.envio')==='falhou';
   if(!falhou){sessionStorage.setItem('qa.envio','falhou');return {error:{message:'Falha simulada de envio'}};}
   return ok({confirmado:true});
  }}
 };
}
"""
        for largura in (320, 390, 1280):
            page = browser.new_page(viewport={'width': largura, 'height': 900})
            page.on('dialog', lambda dialog: dialog.accept())
            page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(body=mock, content_type='text/javascript', headers={'Access-Control-Allow-Origin':'*'}))
            page.route(base + '/contratos-admin.html?view=nova&aluno=7', lambda route: route.fulfill(body='Contrato existente'))
            page.goto(base + '/precontratacao-coach.html?solicitacao=2')
            expect(page.locator('[data-wand-back]')).to_have_count(1)
            page.get_by_role('button', name='Registrar negociação externa').click()
            form=page.locator('#preferencias-externas')
            form.get_by_label('Frequência desejada').fill('2')
            form.get_by_label('Horários e disponibilidade').fill('Manhã')
            form.get_by_role('button', name='Salvar preferências').click()
            page.get_by_role('link', name='Elaborar proposta comercial').click()
            expect(page.get_by_role('heading', name='Nova proposta comercial')).to_be_visible()
            rascunho=page.locator('#rascunho')
            for nome, valor in {'Mensalidade (R$)':'350','Frequência semanal':'2','Duração em minutos':'50',
                                'Condições':'Treino online','Forma de pagamento':'PIX'}.items():
                campo = rascunho.get_by_label(nome,exact=True)
                if nome == 'Frequência semanal':
                    expect(rascunho.locator('select[name="frequencia"]')).to_have_value('2')
                else:
                    campo.fill(valor)
            tema=page.locator('[data-wand-theme-toggle]')
            tema.click()
            assert page.evaluate("document.documentElement.hasAttribute('data-wand-light')")
            expect(rascunho.get_by_label('Mensalidade (R$)',exact=True)).to_have_value('350')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            tema.click()
            rascunho.get_by_role('button', name='Revisar e enviar orçamento').click()
            page.get_by_role('button', name='Confirmar envio').click()
            expect(page.locator('#situacao-comercial')).to_contain_text('Aguardando resposta')
            expect(page.get_by_role('button', name='Tentar envio novamente')).to_be_hidden()
            expect(page.get_by_role('button', name='OK', exact=True)).to_be_visible()
            page.get_by_role('button', name='OK', exact=True).click()
            page.get_by_role('button', name='Continuar para o contrato').click()
            page.wait_for_url('**/contratos-admin.html?view=nova&aluno=7')
            page.close()
        page = browser.new_page(viewport={'width':390,'height':900})
        page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(body=mock, content_type='text/javascript', headers={'Access-Control-Allow-Origin':'*'}))
        page.goto(base + '/contratos-admin.html?view=nova&aluno=7&orcamento=2')
        expect(page.locator('#valor')).to_have_value('350')
        expect(page.locator('#valor')).to_be_disabled()
        page.locator('#modalidade').select_option('Online')
        page.locator('#vencimento').select_option('10')
        page.locator('#gerar').click()
        expect(page.locator('#previa')).to_contain_text('Treino online')
        expect(page.locator('#previa')).to_contain_text('350,00')
        expect(page.get_by_role('heading',name='Revisar contrato',exact=True)).to_be_visible()
        expect(page.locator('#secaoNova')).to_be_hidden()
        page.reload()
        expect(page.get_by_role('heading',name='Revisar contrato',exact=True)).to_be_visible()
        page.get_by_role('button', name='Enviar contrato',exact=True).click()
        expect(page.locator('#status')).to_contain_text('Leia e confirme a revisão')
        page.locator('#revisado').check()
        page.get_by_role('button', name='Enviar contrato',exact=True).click()
        page.get_by_role('button', name='Confirmar envio do contrato').click()
        expect(page.locator('#status')).to_contain_text('O envio ainda não foi confirmado')
        expect(page.locator('.wand-completion')).to_have_count(0)
        page.get_by_role('button', name='Enviar contrato',exact=True).click()
        page.get_by_role('button', name='Confirmar envio do contrato').click()
        expect(page.locator('.wand-completion')).to_contain_text('O provedor de e-mail aceitou')
        page.get_by_role('button', name='OK',exact=True).click()
        page.wait_for_url('**/contratos-admin.html?view=lista&proposta=*')
        page.close()
        browser.close()
    print('Chromium: 13 cenários em 320/390/1280 px, incluindo confirmações e pagamento nos dois temas.')
