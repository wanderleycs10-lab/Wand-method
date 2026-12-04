import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const projetosComerciais = {
  'wandmethod.com.br': 'https://kvxdnreipuahoaostlle.supabase.co',
  'www.wandmethod.com.br': 'https://kvxdnreipuahoaostlle.supabase.co',
  'wand-method-homologacao.pages.dev': 'https://kcusxtfvcwqdflszqjes.supabase.co',
};
const projeto = projetosComerciais[location.hostname];
let token = location.hash.slice(1);
const status = document.querySelector('#status');

async function responder(operacao, dados) {
  const resposta = await fetch(projeto + '/functions/v1/wand-comunicacao-adesao', {
    method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ acao: 'responder', token, operacao, dados }),
  });
  if (!resposta.ok) throw Error('Não foi possível continuar. Confira os campos ou solicite um convite válido ao WandCoach.');
  return resposta.json();
}

function mostrarOrcamento(dados) {
  const lista = document.querySelector('#condicoes');
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const campos = {
    'Proposta': 'Versão ' + dados.versao,
    'Mensalidade final': moeda.format(Math.round(dados.mensalidade * (100 - dados.desconto)) / 100), Frequência: dados.frequencia + ' por semana',
    Duração: dados.duracao_minutos + ' min', Desconto: dados.desconto + '%', Condições: dados.condicoes,
    Pagamento: dados.forma_pagamento, Vigência: dados.vigencia,
  };
  for (const [rotulo, valor] of Object.entries(campos)) {
    const titulo = document.createElement('dt');
    titulo.textContent = rotulo;
    const item = document.createElement('dd');
    item.textContent = valor;
    lista.append(titulo, item);
  }
}

function mostrarResposta(estado) {
  const respostas = {
    preferencias: 'Preferências enviadas. O WandCoach vai analisar suas informações e enviar a proposta comercial por e-mail.',
    aceito: 'Proposta aceita. O WandCoach vai preparar o contrato.',
    ajuste_solicitado: 'Ajuste solicitado. O WandCoach vai analisar o pedido e poderá enviar uma nova proposta.',
    recusado: 'Recusa registrada. O WandCoach poderá consultar sua decisão.',
  };
  if (!Object.hasOwn(respostas, estado)) throw Error('Resposta indisponível.');
  document.querySelector('#titulo').textContent = 'Resposta registrada';
  status.textContent = respostas[estado];
}

try {
  if (!projeto) throw Error('Abra o convite no endereço oficial indicado no e-mail.');
  const linkAutenticado = new URLSearchParams(location.search).get('link');
  if (!token && /^[a-f0-9-]{36}$/i.test(linkAutenticado || '')) {
    const db = createClient(projeto,'sb_publishable_8DJWlBHFrh_cULSe3icwJg_t9ZqTBjo');
    const {data:{session}} = await db.auth.getSession();
    if (!session) {
      const aviso = window.wandPushRota?.ler(location.search);
      location.replace(aviso?.perfil === 'aluno' ? window.wandPushRota.login('aluno') : './login.html');
      throw Error('Entre na sua conta para continuar.');
    }
    const {data,error} = await db.rpc('wand_push_link_comercial_proprio',{p_id:linkAutenticado});
    if (error || !data) throw Error('Esta etapa não está mais disponível neste link.');
    token = data;
  }
  if (!/^[a-f0-9-]{36}\.[a-f0-9]{64}$/i.test(token)) throw Error('Abra o link do convite recebido por e-mail.');
  const dados = await responder('consultar');
  const push = window.wandPushInteressado;
  const revogar = document.getElementById('wandInteressadoRevogarPush');
  if(push && revogar) {
    revogar.hidden = !push.possuiChave();
    revogar.onclick = async () => {
      try { await push.revogar(); revogar.hidden=true; status.textContent='Notificações desativadas neste dispositivo.'; }
      catch { status.textContent='Não foi possível desativar as notificações. Tente novamente.'; }
    };
    const oferecerPush = () => window.wandConvidarPushInteressado?.(token, push)?.catch(()=>{});
    if(document.readyState==='complete') oferecerPush();
    else window.addEventListener('load',oferecerPush,{once:true});
  }
  if (dados.finalidade === 'resposta') mostrarResposta(dados.estado);
  else {
    const form = document.getElementById(dados.finalidade);
    if (!(form instanceof HTMLFormElement)) throw Error('Convite indisponível.');
    status.textContent = '';
    form.hidden = false;
    if (dados.finalidade === 'preferencias') {
      const modalidades = { online: 'Consultoria online', presencial: 'Personal presencial', semipresencial: 'Semipresencial' };
      document.querySelector('#modalidade').textContent = modalidades[dados.modalidade] || 'Atendimento personalizado';
      const online = /online/i.test(dados.modalidade);
      const semipresencial = /semi/i.test(dados.modalidade);
      for (const campo of ['tipo_local', 'bairro', 'endereco', 'encontros']) {
        const ocultar = online || (semipresencial ? campo !== 'encontros' : campo === 'encontros');
        form.elements[campo].closest('label').hidden = ocultar;
        form.elements[campo].disabled = ocultar;
      }
    } else {
      document.querySelector('#titulo').textContent = 'Seu orçamento';
      mostrarOrcamento(dados);
    }
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const acao = dados.finalidade === 'preferencias' ? 'preferencias' : event.submitter?.value;
      if (!acao) return;
      const valores = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      if (acao === 'ajuste_solicitado' && !valores.pedido_ajuste) {
        document.querySelector('#campo-ajuste').hidden = false;
        form.elements.pedido_ajuste.focus();
        status.textContent = 'Descreva o ajuste desejado.';
        return;
      }
      const confirmar = { aceito: 'Confirma o aceite comercial desta proposta?',
        recusado: 'Confirma que deseja recusar esta proposta?',
        ajuste_solicitado: 'Confirma o envio deste pedido de ajuste?' }[acao];
      if (form.ariaBusy === 'true') return;
      form.ariaBusy = 'true';
      try {
        if (confirmar && !await window.wandConfirmarAcao('Confirmar decisão', confirmar, 'Confirmar')) return;
        await responder(acao, valores);
        form.hidden = true;
        history.replaceState(null, '', location.pathname);
        mostrarResposta(acao);
        await window.wandMostrarConclusao?.(status.textContent);
      } catch (erro) {
        status.textContent = erro.message;
      } finally {
        form.ariaBusy = 'false';
      }
    });
  }
} catch (erro) {
  status.textContent = erro.message;
}
