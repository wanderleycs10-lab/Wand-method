export const diasSemana = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const combinacoes = [[0, 2, 4], [1, 3], [0, 2], [0, 1], [0, 1, 2, 3, 4]];
const horaValida = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const formatarMoeda = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const lerMoeda = texto => {
  const valor = String(texto).trim();
  if (!valor) return NaN;
  return /^\d+(\.\d{1,2})?$/.test(valor) ? Number(valor)
    : /^(?:\d{1,3}(?:\.\d{3})+|\d+),\d{1,2}$/.test(valor)
      ? Number(valor.replaceAll('.', '').replace(',', '.'))
      : NaN;
};
export const mostrarMoeda = valor => Number.isFinite(Number(valor)) && valor !== '' ? formatarMoeda.format(Number(valor)) : '';
export function mascaraMonetaria(campo) {
  campo.addEventListener('blur', () => {
    const valor = lerMoeda(campo.value);
    if (Number.isFinite(valor)) campo.value = mostrarMoeda(valor);
  });
}

const criar = (tag, texto = '') => {
  const node = document.createElement(tag);
  if (texto) node.textContent = texto;
  return node;
};
const opcao = (valor, rotulo) => {
  const option = criar('option', rotulo);
  option.value = valor;
  return option;
};
const rotular = (rotulo, campo) => {
  const label = criar('label', rotulo);
  label.append(campo);
  return label;
};
function selecionar(campo, valor) {
  if (valor && ![...campo.options].some(o => o.value === String(valor))) campo.add(opcao(valor, valor + ' (registrado)'));
  campo.value = valor ?? '';
}

export function escolhasNumericas(campo, valores, rotulo, tipo = 'number') {
  const seletor = criar('select');
  const label = campo.closest('label') || campo.labels?.[0];
  seletor.id = (campo.id || campo.name) + '-opcoes';
  seletor.setAttribute('aria-label', label?.textContent.trim() || 'Opções');
  if (campo.id) label?.setAttribute('for', seletor.id);
  seletor.append(opcao('', 'Selecione'), ...valores.map(n => opcao(n, rotulo(n))), opcao('personalizado', 'Personalizado'));
  campo.before(seletor);
  campo.type = 'hidden';
  const personalizado = criar('input');
  personalizado.type = tipo;
  for (const key of ['min', 'max', 'step']) if (campo[key]) personalizado[key] = campo[key];
  if (tipo === 'number') personalizado.inputMode = 'decimal';
  const caixa = rotular('Informe o valor personalizado', personalizado);
  (campo.closest('label') || campo).after(caixa);
  function atualizar() {
    caixa.hidden = seletor.value !== 'personalizado';
    personalizado.required = !caixa.hidden;
    campo.value = caixa.hidden ? seletor.value : personalizado.value;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  }
  seletor.addEventListener('change', atualizar);
  personalizado.addEventListener('input', atualizar);
  return (sincronizar = true) => {
    const registrado = campo.value;
    if (sincronizar) {
      seletor.value = !registrado || valores.some(n => String(n) === registrado) ? registrado : 'personalizado';
      personalizado.value = seletor.value === 'personalizado' ? registrado : '';
    }
    caixa.hidden = seletor.value !== 'personalizado';
    seletor.required = campo.required && !campo.disabled;
    seletor.disabled = campo.disabled;
    personalizado.disabled = campo.disabled;
    personalizado.required = !caixa.hidden && !campo.disabled;
  };
}
export const frequenciaRegistrada = texto => {
  const numeros = { uma:'1', duas:'2', três:'3', quatro:'4', cinco:'5', seis:'6', sete:'7' };
  const termo = String(texto || '').trim().toLowerCase().match(/^([1-7]|uma|duas|três|quatro|cinco|seis|sete)(?=\s|$)/)?.[1];
  return numeros[termo] || termo || '';
};

export function montarAgenda(container, frequencia) {
  if (!container) return null;
  const dias = criar('select');
  dias.append(opcao('', 'Dias a combinar'),
    ...combinacoes.map((c, i) => opcao(String(i), i === 4 ? 'Segunda a sexta' : c.map(d => diasSemana[d]).join(', '))),
    opcao('manual','Seleção personalizada'));
  const grade = criar('div');
  grade.className = 'wand-agenda-form-dias';
  const marcados = diasSemana.map(dia => {
    const item = criar('input');
    item.type = 'checkbox';
    grade.append(rotular(dia, item));
    return item;
  });
  const modo = criar('select');
  modo.append(opcao('', 'Horário a combinar'), opcao('fixo','Mesmo horário'), opcao('individual','Horário por dia'), opcao('flexivel','Horário flexível'));
  const relogio = () => { const input = criar('input'); input.type = 'time'; return input; };
  const fixo = relogio();
  const linhaFixa = rotular('Hora de atendimento', fixo);
  const individuais = diasSemana.map(dia => {
    const input = relogio();
    return {input, item: rotular('Horário de ' + dia.toLowerCase(), input)};
  });
  const registro = criar('p');
  const aviso = criar('p');
  aviso.setAttribute('role', 'status');
  const legenda = criar('p','As escolhas indicam disponibilidade. O atendimento depende de confirmação.');
  container.append(rotular('Combinação de dias', dias), grade, rotular('Disponibilidade de horário', modo),
    linhaFixa, ...individuais.map(x => x.item), registro, aviso, legenda);
  let editado = false, antigo = {};
  const selecionarDias = () => marcados.flatMap((item,i) => item.checked ? [i] : []);
  function apresentar() {
    const selecionados = selecionarDias();
    linhaFixa.hidden = modo.value !== 'fixo';
    fixo.required = !linhaFixa.hidden && !container.hidden;
    for (const [i, campo] of individuais.entries()) {
      campo.item.hidden = modo.value !== 'individual' || !selecionados.includes(i);
      campo.input.required = !campo.item.hidden && !container.hidden;
    }
    const n = Number(frequenciaRegistrada(frequencia?.value));
    aviso.textContent = n && selecionados.length && n !== selecionados.length
      ? 'A frequência e a quantidade de dias são diferentes. Confira se são dias alternativos.' : '';
    modo.setCustomValidity(modo.value === 'individual' && !selecionados.length && !container.hidden
      ? 'Selecione os dias antes de informar um horário para cada dia.' : '');
  }
  dias.addEventListener('change', () => {
    if (dias.value !== 'manual') {
      const indices = dias.value === '' ? [] : combinacoes[Number(dias.value)];
      marcados.forEach((item,i) => { item.checked = indices.includes(i); });
    }
  });
  marcados.forEach(item => item.addEventListener('change', () => { dias.value = 'manual'; }));
  container.addEventListener('change', () => { editado = true; registro.textContent = ''; apresentar(); });
  frequencia?.addEventListener('change', apresentar);
  function carregar(dados = {}) {
    antigo = dados;
    editado = false;
    const escolhidos = String(dados.dias || '').split(',').map(d => d.trim().toLowerCase());
    marcados.forEach((item,i) => { item.checked = escolhidos.includes(diasSemana[i].toLowerCase()); });
    registro.textContent = [dados.dias, dados.horarios].filter(Boolean).join(' · ');
    const horario = String(dados.horarios || '');
    const porDia = new Map(horario.split('; ').map(x => x.split(' ')));
    individuais.forEach(({input},i) => {
      const hora = porDia.get(diasSemana[i]);
      input.value = horaValida(hora) ? hora : '';
    });
    fixo.value = horaValida(horario) ? horario : '';
    dias.value = marcados.some(item => item.checked) ? 'manual' : '';
    modo.value = fixo.value ? 'fixo' : individuais.some(x => x.input.value) ? 'individual'
      : /flexível/i.test(horario) ? 'flexivel' : '';
    apresentar();
  }
  function valores() {
    if (container.hidden) return {};
    if (!editado && Object.values(antigo).some(Boolean)) return antigo;
    const selecionados = selecionarDias();
    const horarios = modo.value === 'fixo' ? fixo.value : modo.value === 'individual'
      ? selecionados.map(i => diasSemana[i] + ' ' + individuais[i].input.value).join('; ')
      : modo.value === 'flexivel' ? 'Horário flexível' : 'Horário a combinar';
    return {dias: selecionados.map(i => diasSemana[i]).join(', ') || 'Dias a combinar', horarios};
  }
  carregar();
  return { carregar, valores };
}

export const lerCondicoes = texto => {
  const match = String(texto || '').match(/\n\nDias de atendimento: ([^\n]*)\nHorários de atendimento: ([^\n]*)\nVencimento: (Dia (?:[1-9]|[12]\d|3[01])|A combinar)$/);
  return match ? { texto: texto.slice(0, match.index), dias:match[1], horarios:match[2], vencimento:match[3] }
    : { texto: texto || '', dias:'', horarios:'', vencimento:'' };
};
export function condicoesComAgenda(texto, agenda, vencimento) {
  return texto + '\n\nDias de atendimento: ' + (agenda.dias || 'Dias a combinar') +
    '\nHorários de atendimento: ' + (agenda.horarios || 'Horário a combinar') +
    '\nVencimento: ' + (vencimento ? 'Dia ' + vencimento : 'A combinar');
}
export function opcoesPagamento(campo, registrado) {
  campo.replaceChildren(opcao('', 'Selecione'), opcao('Pix', 'Pix'), opcao('Dinheiro', 'Dinheiro'));
  selecionar(campo, registrado);
}

export function ajustarModalidade(form, modalidade) {
  const perfil = /semi/i.test(modalidade) ? 'semipresencial' : /online/i.test(modalidade) ? 'online' : 'presencial';
  for (const grupo of form.querySelectorAll('[data-modalidades]')) {
    grupo.hidden = !grupo.dataset.modalidades.split(' ').includes(perfil);
    for (const campo of grupo.querySelectorAll('input, select, textarea')) campo.disabled = grupo.hidden;
  }
}
