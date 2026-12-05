// Os atalhos alteram o próprio campo, preservando validação e gravação existentes.
export function adicionarOpcoesRapidas(campo, opcoes, titulo) {
  const label = document.createElement('label');
  label.textContent = titulo;
  const select = document.createElement('select');
  select.add(new Option('Escolher ou preencher manualmente', ''));
  for (const [valor, texto] of opcoes) select.add(new Option(texto, valor));

  function sincronizar() {
    select.value = [...select.options].some(option => option.value === campo.value) ? campo.value : '';
    select.disabled = campo.disabled || campo.readOnly;
  }
  select.addEventListener('change', () => {
    if (!select.value || campo.disabled || campo.readOnly) return;
    const anterior = campo.value;
    campo.value = select.value;
    if (!campo.checkValidity()) {
      campo.value = anterior;
      sincronizar();
      return;
    }
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
  });
  campo.addEventListener('input', sincronizar);
  campo.addEventListener('change', sincronizar);
  sincronizar();
  label.append(select);
  (campo.closest('label') || campo).after(label);
  return sincronizar;
}

export function orientarNumero(campo, exemplo) {
  campo.inputMode = campo.step === '1' ? 'numeric' : 'decimal';
  if (exemplo) campo.placeholder = 'Ex.: ' + exemplo;
}
