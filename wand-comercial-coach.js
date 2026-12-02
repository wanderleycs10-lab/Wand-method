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
const camposNumericos = ['mensalidade', 'frequencia', 'duracao_minutos', 'desconto'];
const rotulos = { rascunho: 'Rascunho', enviado: 'Aguardando resposta', aceito: 'Aceito',
  recusado: 'Recusado', ajuste_solicitado: 'Ajuste solicitado' };
let pre, atual;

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
  const externa = $('preferencias-externas');
  externa.hidden = pre.origem !== 'negociacao_externa';
  for (const campo of externa.elements) {
    if (campo.name) campo.value = pre.preferencias[campo.name] || '';
  }
  const versoes = conferir(await db.from('wand_orcamentos').select('*').eq('solicitacao_id', id).order('versao', { ascending: false }));
  atual = versoes[0];
  $('historico').replaceChildren();
  for (const v of versoes) {
    const item = document.createElement('li');
    item.textContent = 'Versão ' + v.versao + ' · ' + rotulos[v.status] + (v.pedido_ajuste ? ' · ' + v.pedido_ajuste : '');
    $('historico').append(item);
  }
  const elaborar = $('elaborar-proposta');
  elaborar.hidden = emProposta || !preferencias.length || ['enviado','aceito'].includes(atual?.status);
  elaborar.href = 'contratos-admin.html?view=nova&etapa=proposta&solicitacao=' + id;
  const form = $('rascunho');
  form.hidden = !emProposta || !preferencias.length || ['enviado', 'aceito'].includes(atual?.status);
  if (atual && !form.hidden) {
    for (const campo of form.elements) {
      if (campo.name) campo.value = atual[campo.name];
    }
  }
  $('enviar').hidden = (!emProposta && atual?.status !== 'enviado') || !['rascunho', 'enviado'].includes(atual?.status);
  $('enviar').textContent = atual?.status === 'enviado' ? 'Tentar envio novamente' : 'Enviar orçamento por e-mail';
  $('contrato').hidden = atual?.status !== 'aceito' && pre.origem !== 'negociacao_externa';
}

function executar(fn) {
  return async evento => {
    evento.preventDefault();
    const botao = evento.submitter || evento.currentTarget;
    if (botao.disabled) return;
    botao.disabled = true;
    $('status-comercial').textContent = 'Processando…';
    try {
      const mensagem = await fn(evento);
      await carregar();
      $('status-comercial').textContent = mensagem;
    } catch (erro) {
      $('status-comercial').textContent = erro.message || 'Não foi possível concluir. Tente novamente.';
    } finally {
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
  $('titulo-comercial').textContent = emProposta ? 'Nova proposta comercial' : 'Preferências de atendimento';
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
    conferir(await db.rpc('wand_salvar_preferencias_externas', { p_solicitacao_id: id, p_preferencias: preferencias }));
    return 'Preferências salvas.';
  }));
  $('rascunho').addEventListener('submit', executar(async evento => {
    const valores = Object.fromEntries([...new FormData(evento.target)].map(([k, v]) =>
      ['p_' + k, camposNumericos.includes(k) ? Number(v) : v.trim()]));
    conferir(await db.rpc('wand_salvar_rascunho_orcamento', { p_solicitacao_id: id, ...valores }));
    return 'Orçamento salvo como rascunho.';
  }));
  $('enviar').addEventListener('click', executar(async () => {
    if (atual.status === 'rascunho')
      conferir(await db.rpc('wand_enviar_orcamento', { p_solicitacao_id: id, p_versao: atual.versao }));
    return enviarEmail('orcamento', atual.versao);
  }));
  $('contrato').addEventListener('click', executar(async () => {
    const aluno = conferir(await db.rpc('wand_coach_iniciar_contratacao', { p_solicitacao_id: id }));
    const params = new URLSearchParams({ view: 'nova', aluno });
    if (atual?.status === 'aceito') params.set('orcamento', id);
    location.assign('contratos-admin.html?' + params);
    return 'Preparando contrato…';
  }));
  await carregar();
  if (pre) {
    const { data: interessado } = await db.rpc('wand_coach_solicitacoes_cadastro').eq('id', id).maybeSingle();
    const modalidades = { online: 'Consultoria online', presencial: 'Personal presencial', semipresencial: 'Semipresencial' };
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
