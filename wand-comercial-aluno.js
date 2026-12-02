const projeto = 'https://kcusxtfvcwqdflszqjes.supabase.co';
const token = location.hash.slice(1);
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
    Versão: dados.versao, Mensalidade: moeda.format(dados.mensalidade), Frequência: dados.frequencia + ' por semana',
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

try {
  if (!/^[a-f0-9-]{36}\.[a-f0-9]{64}$/i.test(token)) throw Error('Abra o link do convite recebido por e-mail.');
  const dados = await responder('consultar');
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
      status.textContent = 'Descreva o ajuste desejado.';
      return;
    }
    if (form.ariaBusy === 'true') return;
    form.ariaBusy = 'true';
    try {
      await responder(acao, valores);
      form.hidden = true;
      history.replaceState(null, '', location.pathname);
      const proxima = {
        preferencias: 'Preferências enviadas. O WandCoach vai analisar suas informações e enviar a proposta comercial por e-mail.',
        aceito: 'Proposta aceita. O WandCoach vai preparar o contrato.',
        ajuste_solicitado: 'Ajuste solicitado. O WandCoach vai analisar o pedido e poderá enviar uma nova proposta.',
        recusado: 'Recusa registrada. O WandCoach poderá consultar sua decisão.',
      }[acao];
      status.textContent = proxima;
      document.querySelector('#proxima-etapa').textContent = proxima;
      document.querySelector('#conclusao').showModal();
    } catch (erro) {
      status.textContent = erro.message;
    } finally {
      form.ariaBusy = 'false';
    }
  });
} catch (erro) {
  status.textContent = erro.message;
}
