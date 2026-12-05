import { ajustarModalidade, escolhasNumericas, lerMoeda, mostrarMoeda, mascaraMonetaria, montarAgenda, frequenciaRegistrada, lerCondicoes, condicoesComAgenda, opcoesPagamento } from './wand-formulario-comercial.js';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const projeto = 'https://kvxdnreipuahoaostlle.supabase.co';
const db = createClient(projeto, 'sb_publishable_8DJWlBHFrh_cULSe3icwJg_t9ZqTBjo');
const $ = id => document.getElementById(id);
const parametros = new URLSearchParams(location.search);
const id = Number(parametros.get('solicitacao'));
const emProposta = parametros.get('etapa') === 'proposta';
const rotulosPreferencias = {
  frequencia: 'Frequência', dias: 'Dias de preferência', horarios: 'Horários e disponibilidade',
  flexibilidade: 'Flexibilidade', tipo_local: 'Tipo de local', local: 'Local de atendimento',
  bairro: 'Bairro', endereco: 'Endereço', encontros: 'Encontros presenciais',
  estrutura: 'Estrutura e equipamentos', observacoes: 'Observações',
};
const externa = $('preferencias-externas');
const rascunho = $('rascunho');
const agendaExterna = montarAgenda(externa.querySelector('[data-agenda]'), externa.elements.frequencia);
const agendaProposta = montarAgenda(rascunho.querySelector('[data-agenda]'), rascunho.elements.frequencia);
const duracao = escolhasNumericas(rascunho.elements.duracao_minutos, [30,45,50,60,90], n => n + ' minutos');
const desconto = escolhasNumericas(rascunho.elements.desconto, [0,5,10,15,20], n => n + '%');
mascaraMonetaria(rascunho.elements.mensalidade);
opcoesPagamento(rascunho.elements.forma_pagamento);
duracao();
desconto();
const camposNumericos = ['mensalidade', 'frequencia', 'duracao_minutos', 'desconto'];
const rotulos = { rascunho: 'Rascunho', enviado: 'Aguardando resposta', aceito: 'Aceito',
  recusado: 'Recusado', ajuste_solicitado: 'Ajuste solicitado' };
let pre, atual, estadoEnvio, ocupado = false;
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const valorFinal = (base, desconto) => Math.round(base * (100 - desconto)) / 100;

function dadosOrcamento(form) {
  const dados = Object.fromEntries([...new FormData(form)].map(([k, v]) =>
    ['p_' + k, camposNumericos.includes(k) ? Number(v) : v.trim()]));
  dados.p_mensalidade = lerMoeda(form.elements.mensalidade.value);
  dados.p_condicoes = condicoesComAgenda(dados.p_condicoes, agendaProposta.valores(), $('dia-orcamento').value);
  return dados;
}

function atualizarTotal(){
  const dados = dadosOrcamento($('rascunho'));
  $('total-comercial').textContent = dados.p_mensalidade > 0
    ? 'Mensalidade final: ' + moeda.format(valorFinal(dados.p_mensalidade, dados.p_desconto)) : '';
}


function conferir(resultado) {
  if (resultado.error) throw resultado.error;
  return resultado.data;
}

async function enviarEmail(finalidade, versao) {
  try {
    const { data, error } = await db.functions.invoke('wand-comunicacao-adesao', {
      body: { acao: 'enviar', solicitacao_id: id, finalidade, versao },
    });
    if (error || !['aceita', 'entregue'].includes(data?.estado)) throw Error();
    return 'Mensagem aceita pelo provedor. A entrega ainda precisa ser confirmada.';
  } catch {
    return 'Etapa salva. O envio por e-mail está pendente. Use o mesmo botão para tentar novamente.';
  }
}

async function carregar() {
  pre = conferir(await db.from('wand_precontratacoes').select('origem,preferencias').eq('solicitacao_id', id).maybeSingle());
  $('inicio').hidden = Boolean(pre);
  $('principal').hidden = !pre;
  if (!pre) return;
  $('preferencias').replaceChildren();
  const preferencias = Object.entries(pre.preferencias);
  for (const [chave, dado] of preferencias) {
    const dt = document.createElement('dt');
    dt.textContent = rotulosPreferencias[chave] || 'Preferência';
    const dd = document.createElement('dd');
    dd.textContent = dado;
    $('preferencias').append(dt, dd);
  }
  $('convite').hidden = pre.origem !== 'aluno' || preferencias.length > 0;
  externa.hidden = pre.origem !== 'negociacao_externa';
  for (const campo of externa.elements) {
    if (!campo.name) continue;
    const valor = pre.preferencias[campo.name] || '';
    if (campo.name === 'frequencia') campo.value = frequenciaRegistrada(valor);
    else if (campo.tagName !== 'SELECT' || [...campo.options].some(o => o.value === valor)) campo.value = valor;
  }
  const legado = Object.fromEntries(['dias','horarios','flexibilidade'].filter(k => pre.preferencias[k]).map(k => [k, pre.preferencias[k]]));
  agendaExterna.carregar(legado);
  const versoes = conferir(await db.from('wand_orcamentos').select('*').eq('solicitacao_id', id).order('versao', { ascending: false }));
  atual = versoes[0];
  const resultadoEnvios = await db.rpc('wand_coach_envios_comerciais', {p_solicitacao_id:id});
  estadoEnvio = resultadoEnvios.data?.find?.(envio => envio.versao === atual?.versao)?.envio;
  const estados = { aceita: 'Aguardando resposta · e-mail aceito pelo provedor',
    processando: 'Envio em processamento', falhou: 'Falha no envio', pendente: 'Envio pendente de confirmação' };
  $('situacao-comercial').textContent = atual
    ? 'Versão ' + atual.versao + ' · ' + (atual.status === 'enviado' ? estados[estadoEnvio] || 'Verificando o envio' : rotulos[atual.status])
      + (atual.pedido_ajuste ? ' · ' + atual.pedido_ajuste : '')
    : 'Proposta comercial ainda não elaborada';
  $('historico').replaceChildren();
  for (const v of versoes) {
    const item = document.createElement('details');
    item.className = 'wand-accordion';
    const resumo = document.createElement('summary');
    resumo.textContent = 'Versão ' + v.versao + ' · ' + rotulos[v.status] + ' · ' + moeda.format(valorFinal(v.mensalidade, v.desconto));
    const condicoes = document.createElement('p');
    condicoes.textContent = [v.frequencia + ' por semana', v.duracao_minutos + ' min',
      v.forma_pagamento, v.vigencia, v.condicoes, v.pedido_ajuste].filter(Boolean).join(' · ');
    item.append(resumo, condicoes);
    $('historico').append(item);
  }
  const elaborar = $('elaborar-proposta');
  elaborar.hidden = emProposta || !preferencias.length || ['enviado','aceito'].includes(atual?.status);
  elaborar.textContent = atual?.status === 'ajuste_solicitado' ? 'Revisar proposta' : 'Elaborar proposta comercial';
  const proposta = new URLSearchParams({view:'nova',etapa:'proposta',solicitacao:id});
  if (parametros.has('retorno')) proposta.set('retorno', parametros.get('retorno'));
  elaborar.href = 'contratos-admin.html?' + proposta;
  const form = $('rascunho');
  form.hidden = !emProposta || !preferencias.length || ['enviado', 'aceito'].includes(atual?.status);
  if (atual && !form.hidden) {
    for (const campo of form.elements) {
      if (campo.name && campo.name !== 'forma_pagamento') campo.value = atual[campo.name];
    }
    const condicoes = lerCondicoes(atual.condicoes);
    form.elements.condicoes.value = condicoes.texto;
    form.elements.mensalidade.value = mostrarMoeda(atual.mensalidade);
    opcoesPagamento(form.elements.forma_pagamento, atual.forma_pagamento);
    $('dia-orcamento').value = condicoes.vencimento.match(/\d+/)?.[0] || '';
    agendaProposta.carregar(condicoes.dias || condicoes.horarios ? {dias:condicoes.dias,horarios:condicoes.horarios} : {});
  } else if (!atual && !form.hidden) {
    if (!form.elements.frequencia.value) form.elements.frequencia.value = frequenciaRegistrada(pre.preferencias.frequencia);
    const {dias, horarios} = pre.preferencias;
    if (dias || horarios) agendaProposta.carregar({dias, horarios});
  }
  duracao();
  desconto();
  atualizarTotal();
  $('enviar').hidden = atual?.status !== 'enviado' || !['pendente','falhou'].includes(estadoEnvio);
  $('enviar').textContent = 'Tentar envio novamente';
  $('contrato').hidden = atual?.status !== 'aceito' && pre.origem !== 'negociacao_externa';
}

function executar(fn) {
  return async evento => {
    evento.preventDefault();
    const botao = evento.submitter || evento.currentTarget;
    if (ocupado || botao.disabled) return;
    ocupado = true;
    botao.disabled = true;
    $('status-comercial').textContent = 'Processando…';
    try {
      const mensagem = await fn(evento);
      if (!mensagem.startsWith('Envio cancelado')) await carregar();
      $('status-comercial').textContent = mensagem;
    } catch (erro) {
      $('status-comercial').textContent = erro.message || 'Não foi possível concluir. Tente novamente.';
    } finally {
      ocupado = false;
      botao.disabled = false;
    }
  };
}

try {
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Abra a pré-contratação pela solicitação aprovada.');
  const { data } = await db.auth.getUser();
  if (!data.user) {
    const login = window.wandPushRota.login('coach');
    location.replace(login !== 'login.html' ? login : login + '?comercial=' + id + '&etapa=' + (emProposta ? 'proposta' : 'preferencias'));
    throw Error('Entre pelo painel do WandCoach para continuar.');
  }
  document.querySelector('[data-wand-heading]').textContent = emProposta ? 'Nova proposta comercial' : 'Preferências de atendimento';
  const perfil = conferir(await db.from('profiles').select('role').eq('id', data.user.id).single());
  if (perfil.role !== 'admin') throw Error('Acesso exclusivo ao WandCoach.');
  for (const botao of document.querySelectorAll('[data-origem]')) {
    botao.addEventListener('click', executar(async () => {
      conferir(await db.rpc('wand_iniciar_precontratacao', { p_solicitacao_id: id, p_origem: botao.dataset.origem }));
      return 'Pré-contratação iniciada.';
    }));
  }
  $('convite').addEventListener('click', executar(async () => {
    conferir(await db.rpc('wand_preparar_link_preferencias', { p_solicitacao_id: id }));
    return enviarEmail('preferencias');
  }));
  $('preferencias-externas').addEventListener('submit', executar(async evento => {
    const preferencias = Object.fromEntries([...new FormData(evento.target)].map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    for (const k of ['tipo_local','bairro']) {
      if (!preferencias[k] && pre.preferencias[k] && !evento.target.elements[k]?.value) preferencias[k] = pre.preferencias[k];
    }
    Object.assign(preferencias, agendaExterna.valores());
    conferir(await db.rpc('wand_salvar_preferencias_externas', { p_solicitacao_id: id, p_preferencias: preferencias }));
    return 'Preferências salvas.';
  }));
  $('rascunho').addEventListener('input', atualizarTotal);
  $('rascunho').addEventListener('submit', executar(async evento => {
    const valores = dadosOrcamento(evento.target);
    if (!(valores.p_mensalidade > 0 && valores.p_mensalidade <= 1000000))
      throw Error('Informe a mensalidade em reais, por exemplo, 350,00.');
    const revisar = evento.submitter?.value === 'revisar';
    if (valores.p_vigencia === 'mensal' && valores.p_desconto !== 0)
      throw Error('O contrato mensal não admite desconto de prazo. Use o valor final na mensalidade.');
    if (revisar && !await window.wandConfirmarEnvioComercial('Revisar proposta comercial',
      'Mensalidade final: ' + moeda.format(valorFinal(valores.p_mensalidade, valores.p_desconto)) + '. ' +
      valores.p_frequencia + ' sessões por semana de ' + valores.p_duracao_minutos +
      ' min. Vigência: ' + valores.p_vigencia + '. Pagamento: ' + valores.p_forma_pagamento +
      '. Condições: ' + valores.p_condicoes, 'Confirmar envio'))
      return 'Envio cancelado. Seus dados continuam no formulário.';
    const versao = conferir(await db.rpc('wand_salvar_rascunho_orcamento', { p_solicitacao_id: id, ...valores }));
    if (!revisar) return 'Orçamento salvo como rascunho.';
    conferir(await db.rpc('wand_enviar_orcamento', { p_solicitacao_id: id, p_versao: versao }));
    const mensagem = await enviarEmail('orcamento', versao);
    if (mensagem.startsWith('Mensagem aceita')) void window.wandMostrarConclusao?.(mensagem);
    return mensagem;
  }));
  $('enviar').addEventListener('click', executar(async () => enviarEmail('orcamento', atual.versao)));
  $('contrato').addEventListener('click', executar(async () => {
    const aluno = conferir(await db.rpc('wand_continuar_contratacao_comercial', { p_solicitacao_id: id }));
    const params = new URLSearchParams({ view: 'nova', aluno });
    if (atual?.status === 'aceito') params.set('orcamento', id);
    location.assign('contratos-admin.html?' + params);
    return 'Preparando contrato…';
  }));
  await carregar();
  {
    const { data: interessado } = await db.rpc('wand_coach_solicitacoes_cadastro').eq('id', id).maybeSingle();
    const modalidades = { online: 'Consultoria online', presencial: 'Personal presencial', semipresencial: 'Semipresencial' };
    if (interessado) ajustarModalidade(externa, interessado.modalidade);
    if (interessado) $('interessado-comercial').textContent =
      [interessado.nome_completo, modalidades[interessado.modalidade]].filter(Boolean).join(' · ');
    const aviso = window.wandPushRota.ler(location.search);
    if (aviso?.perfil === 'coach' && Number(aviso.aviso?.solicitacao_comercial_id) === id) {
      const {error} = await db.rpc('wand_ler_notificacao', {p_id: aviso.id});
      if (!error) window.wandPushRota.consumir('coach', aviso.id);
    }
  }
  $('status-comercial').textContent = '';
} catch (erro) {
  $('status-comercial').textContent = erro.message;
}
