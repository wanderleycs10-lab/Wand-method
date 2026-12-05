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
def proteger_rede(page, base):
    page.route('https://**/*', lambda route: route.abort())
    page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(
        body='export function createClient(){return {auth:{getUser:async()=>({data:{user:null}})}}}',
        content_type='text/javascript', headers={'Access-Control-Allow-Origin':'*'}))
    conteudo = (DIRETORIO / 'wand-comercial-aluno.js').read_text(encoding='utf-8')
    conteudo = conteudo.replace("const projetosComerciais = {",
        "const projetosComerciais = { '127.0.0.1': 'https://fixture.wand.test',", 1)
    page.route(base + '/wand-comercial-aluno.js', lambda route: route.fulfill(
        body=conteudo, content_type='text/javascript'))


with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=DIRETORIO)) as servidor:
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:' + str(servidor.server_port)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=argumentos.chromium, args=['--no-sandbox'])
        for largura in (320, 390, 1280):
            page = browser.new_page(viewport={'width': largura, 'height': 900})
            proteger_rede(page, base)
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

            page.get_by_label('Frequência desejada').select_option('2')
            page.get_by_label('Combinação de dias').select_option('1')
            page.get_by_label('Disponibilidade de horário').select_option('individual')
            page.get_by_label('Horário de terça').fill('08:30')
            page.get_by_label('Horário de quinta').fill('17:00')
            page.get_by_label('Sábado', exact=True).check()
            expect(page.get_by_role('group',name='Dias e horários de preferência').get_by_role('status')).to_contain_text('diferentes')
            page.get_by_label('Sábado', exact=True).uncheck()
            with page.expect_request(lambda req: req.method=='POST' and req.post_data_json.get('operacao')=='preferencias') as envio:
                page.get_by_role('button', name='Enviar preferências').click()
            dados=envio.value.post_data_json['dados']
            assert dados['frequencia']=='2' and dados['dias']=='Terça, Quinta'
            assert dados['horarios']=='Terça 08:30; Quinta 17:00'
            assert not dados.get('observacoes') and not dados.get('endereco')
            expect(page.locator('#status')).to_contain_text('Preferências enviadas')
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
                proteger_rede(page, base)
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
   if(fn==='wand_orcamento_para_contrato') return ok({vigencia:'mensal',mensalidade:350,desconto:0,frequencia:2,duracao_minutos:50,
    condicoes:'Treino online\\n\\nDias de atendimento: Terça, Quinta\\nHorários de atendimento: Terça 08:30; Quinta 17:00\\nVencimento: Dia 10',forma_pagamento:'Cartão'});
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
            proteger_rede(page, base)
            page.on('dialog', lambda dialog: dialog.accept())
            page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(body=mock, content_type='text/javascript', headers={'Access-Control-Allow-Origin':'*'}))
            page.route(base + '/contratos-admin.html?view=nova&aluno=7', lambda route: route.fulfill(body='Contrato existente'))
            page.goto(base + '/precontratacao-coach.html?solicitacao=2')
            expect(page.locator('[data-wand-back]')).to_have_count(1)
            page.get_by_role('button', name='Registrar negociação externa').click()
            form=page.locator('#preferencias-externas')
            form.get_by_label('Frequência desejada').select_option('2')
            form.get_by_label('Disponibilidade de horário').select_option('flexivel')
            form.get_by_role('button', name='Salvar preferências').click()
            page.get_by_role('link', name='Elaborar proposta comercial').click()
            expect(page.get_by_role('heading', name='Nova proposta comercial')).to_be_visible()
            rascunho=page.locator('#rascunho')
            for nome, valor in {'Mensalidade (R$)':'350','Frequência semanal':'2','Duração em minutos':'50',
                                'Condições adicionais (obrigatório)':'Treino online','Forma de pagamento':'Pix'}.items():
                campo = rascunho.get_by_label(nome,exact=True)
                if nome == 'Frequência semanal':
                    expect(rascunho.locator('select[name="frequencia"]')).to_have_value('2')
                elif nome in ('Duração em minutos','Forma de pagamento'):
                    campo.select_option(valor)
                else:
                    campo.fill(valor)
            tema=page.locator('[data-wand-theme-toggle]')
            tema.click()
            assert page.evaluate("document.documentElement.hasAttribute('data-wand-light')")
            expect(rascunho.get_by_label('Mensalidade (R$)',exact=True)).to_have_value('350,00')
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
        proteger_rede(page, base)
        page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(body=mock, content_type='text/javascript', headers={'Access-Control-Allow-Origin':'*'}))
        page.goto(base + '/contratos-admin.html?view=nova&aluno=7&orcamento=2')
        expect(page.locator('#valor')).to_have_value('350,00')
        expect(page.locator('#valor')).to_be_disabled()
        expect(page.locator('#modalidade')).to_have_value('Online')
        expect(page.locator('#vencimento')).to_have_value('10')
        expect(page.locator('#vencimento')).to_be_disabled()
        expect(page.locator('#formaContrato')).to_have_value('Cartão')
        expect(page.locator('#formaContrato')).to_be_disabled()
        page.locator('#gerar').click()
        expect(page.locator('#previa')).to_contain_text('Treino online')
        expect(page.locator('#previa')).to_contain_text('350,00')
        expect(page.locator('#previa')).to_contain_text('Terça 08:30; Quinta 17:00')
        expect(page.locator('#previa')).to_contain_text('Forma de pagamento: Cartão')
        expect(page.get_by_role('heading',name='Revisar contrato',exact=True)).to_be_visible()
        expect(page.locator('#secaoNova')).to_be_hidden()
        page.reload()
        expect(page.get_by_role('heading',name='Revisar contrato',exact=True)).to_be_visible()
        page.get_by_role('button', name='Enviar contrato',exact=True).click()
        expect(page.locator('#statusRevisao')).to_contain_text('Leia e confirme a revisão')
        page.locator('#revisado').check()
        page.get_by_role('button', name='Enviar contrato',exact=True).click()
        page.get_by_role('button', name='Confirmar envio do contrato').click()
        expect(page.locator('#statusRevisao')).to_contain_text('O envio ainda não foi confirmado')
        expect(page.locator('.wand-completion')).to_have_count(0)
        page.get_by_role('button', name='Enviar contrato',exact=True).click()
        page.get_by_role('button', name='Confirmar envio do contrato').click()
        expect(page.locator('.wand-completion')).to_contain_text('O provedor de e-mail aceitou')
        page.get_by_role('button', name='OK',exact=True).click()
        page.wait_for_url('**/contratos-admin.html?view=lista&proposta=*')
        page.close()
        for largura in (320, 390, 1280):
            for tema in ('dark', 'light'):
                page = browser.new_page(viewport={'width':largura,'height':720})
                proteger_rede(page, base)
                page.add_init_script("localStorage.setItem('wand-appearance', " + repr(tema) + ")")
                for rota in ('solicitar-cadastro.html','criar-senha.html'):
                    page.goto(base + '/' + rota)
                    expect(page.get_by_role('heading', level=1)).to_have_count(1)
                    expect(page.locator('[data-wand-theme-toggle]')).to_have_count(1)
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (rota, largura, tema)
                    assert not page.locator('.wand-navigation-dock').count()
                    if rota == 'solicitar-cadastro.html':
                        voltar = page.locator('[data-wand-back]')
                        expect(voltar).to_have_count(1)
                        expect(voltar).to_have_text('Voltar ao login')
                        assert voltar.bounding_box()['height'] >= 44

                page.route(base + '/regressao-notificacoes', lambda route: route.fulfill(
                    content_type='text/html', body="""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
                    <link rel="stylesheet" href="./wand-premium.css"><body data-wand-level="2"><main>
                    <nav class="wc-notificacoes-filtros"><a href="#historico">Histórico</a></nav>
                    <article class="wand-notificacao-compacta">
                    <a class="wand-notificacao-destino" href="#aviso"><span></span>
                    <div class="wand-notificacao-texto"><strong>""" + 'Identificador' * 50 +
                    """</strong></div><span class="wand-notificacao-ponto"></span><span class="wand-notificacao-seta">›</span></a>
                    <button class="wand-notificacao-ler" aria-label="Marcar como lida"></button>
                    </article></main><script src="./wand-navigation.js" data-theme-only="true"></script>"""))
                page.goto(base + '/regressao-notificacoes')
                link = page.locator('.wand-notificacao-destino').bounding_box()
                ler = page.get_by_role('button',name='Marcar como lida').bounding_box()
                assert link['x'] + link['width'] <= ler['x']
                assert ler['width'] >= 44 and ler['height'] >= 44
                assert page.get_by_role('link',name='Histórico').bounding_box()['height'] >= 44
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.close()
        browser.close()
    print('Chromium: 13 cenários em 320/390/1280 px, incluindo confirmações e pagamento nos dois temas.')
    print('Chromium: cadastro, criação de senha e controles compartilhados em seis pares de largura e tema.')
