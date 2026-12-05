export function prepararCamposSenha(form, nova, confirmacao, atual) {
  form.classList.add('wand-senha-form');
  const olhos = [];
  for (const [campo, nome] of [[atual,'senha atual'],[nova,'nova senha'],[confirmacao,'confirmação da senha']]) {
    if (!campo) continue;
    campo.required = true;
    campo.autocomplete = campo === atual ? 'current-password' : 'new-password';
    const linha = document.createElement('div');
    linha.className = 'wand-senha-campo';
    const rotulo = campo.closest('label');
    (rotulo || campo).after(linha);
    if (rotulo) {
      campo.id ||= 'wand-senha-' + campo.name;
      rotulo.htmlFor = campo.id;
    }
    const mostrar = document.createElement('button');
    mostrar.type = 'button';
    mostrar.className = 'secondary wand-senha-visibilidade';
    mostrar.setAttribute('aria-controls',campo.id);
    mostrar.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/><path data-senha-risco d="m3 3 18 18"/></svg>';
    const exibir = visivel => {
      campo.type = visivel ? 'text' : 'password';
      mostrar.setAttribute('aria-pressed',String(visivel));
      mostrar.setAttribute('aria-label',(visivel ? 'Ocultar ' : 'Mostrar ') + nome);
      mostrar.querySelector('[data-senha-risco]').style.display = visivel ? '' : 'none';
    };
    mostrar.onclick = () => { if (!campo.disabled) exibir(campo.type === 'password'); };
    olhos.push(exibir);
    exibir(false);
    linha.append(campo,mostrar);
  }

  const requisitos = document.createElement('ul');
  requisitos.id = nova.id + '-requisitos';
  requisitos.className = 'wand-senha-requisitos';
  requisitos.setAttribute('aria-live','polite');
  const minimo = document.createElement('li');
  const iguais = document.createElement('li');
  requisitos.append(minimo,iguais);
  confirmacao.closest('.wand-senha-campo').after(requisitos);
  for (const campo of [nova,confirmacao]) campo.setAttribute('aria-describedby',requisitos.id);

  function indicar(item, atendido, erro, texto) {
    item.dataset.estado = atendido ? 'atendido' : erro ? 'erro' : 'pendente';
    if (item.textContent !== texto) item.textContent = texto;
  }
  function atualizar() {
    const oito = nova.value.length >= 8;
    const coincidencia = Boolean(nova.value && confirmacao.value && nova.value === confirmacao.value);
    const divergencia = Boolean(confirmacao.value && !coincidencia);
    indicar(minimo,oito,Boolean(nova.value),oito ? 'Mínimo de oito caracteres atendido.' : 'Use pelo menos oito caracteres.');
    indicar(iguais,coincidencia,divergencia,coincidencia ? 'Nova senha e confirmação coincidem.'
      : divergencia ? 'A confirmação precisa ser igual à nova senha.' : 'Repita a nova senha para confirmar.');
    confirmacao.setCustomValidity(divergencia ? iguais.textContent : '');
    confirmacao.setAttribute('aria-invalid',String(divergencia));
  }
  form.addEventListener('input',atualizar);
  form.addEventListener('reset',()=>{olhos.forEach(exibir=>exibir(false));queueMicrotask(atualizar);});
  atualizar();
}
