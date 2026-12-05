export async function montarRascunho({db, titular, etapa, referencia, form, aoRestaurar}) {
  const campos = [...form.elements].filter(campo => campo.name && ['textarea','input','select'].includes(campo.localName)
    && !['file','password','submit','hidden'].includes(campo.type));
  const ler = () => Object.fromEntries(campos
    .filter(campo => !['radio','checkbox'].includes(campo.type) || campo.checked)
    .map(campo => [campo.name,campo.value]));
  const aplicar = valores => {
    for (const campo of campos) {
      if (campo.type === 'radio' || campo.type === 'checkbox') campo.checked = valores[campo.name] === campo.value;
      else campo.value = valores[campo.name] ?? '';
    }
    aoRestaurar?.();
  };
  const original = ler();
  const linha = document.createElement('div');
  linha.className = 'wand-actions';
  const aviso = document.createElement('p');
  aviso.setAttribute('role','status');
  aviso.textContent='Consultando rascunho…';
  const descartar = document.createElement('button');
  descartar.type='button';
  descartar.className='secondary';
  descartar.textContent='Descartar rascunho';
  descartar.hidden=true;
  const salvarAgora=document.createElement('button');
  salvarAgora.type='button';
  salvarAgora.className='secondary';
  salvarAgora.textContent='Salvar rascunho agora';
  salvarAgora.hidden=true;
  salvarAgora.onclick=()=>{clearTimeout(timer);void salvar();};
  linha.append(salvarAgora,descartar,aviso);
  form.append(linha);

  let revisao = null, timer, pendente = null, ativa = true, pronta = false, antesDaPausa = false;
  let gravado = JSON.stringify(original);
  const chamar = (acao, dados = null) => db.rpc('wand_rascunho_clinico', {
    p_titular:titular, p_etapa:etapa, p_referencia:referencia, p_acao:acao, p_campos:dados, p_revisao:revisao
  });
  function desligar() {
    ativa=false;
    clearTimeout(timer);
    form.removeEventListener('input', agendar);
    window.removeEventListener('pagehide', descarregar);
    window.removeEventListener('beforeunload', confirmarSaida);
    document.removeEventListener('visibilitychange', aoOcultar);
    assinatura?.unsubscribe();
  }
  const assinatura = db.auth.onAuthStateChange?.((evento, sessao) => {
    if (evento === 'SIGNED_OUT' || (evento === 'SIGNED_IN' && sessao?.user.id !== titular)) {
      desligar();
      form.reset();
      form.hidden=true;
    }
  })?.data.subscription;
  async function salvar() {
    if (!ativa || !pronta || pendente) return pendente;
    const valores = ler();
    const estado = JSON.stringify(valores);
    if (gravado === estado) return;
    aviso.textContent='Salvando rascunho…';
    pendente = (async () => {
      try {
        const {data,error}=await chamar('salvar', valores);
        if (!ativa) return;
        if (error || !data?.revisao) {
          if (error?.code === '40001') pronta=false;
          throw Error();
        }
        revisao=data.revisao;
        gravado=estado;
        descartar.hidden=false;
        aviso.textContent='Rascunho salvo.';
        if (estado !== JSON.stringify(ler())) agendar();
      } catch {
        if (ativa) aviso.textContent=pronta
          ? 'Rascunho não salvo. Confira a conexão e continue a edição para tentar novamente.'
          : 'Rascunho alterado em outra sessão. Reabra o formulário antes de continuar.';
      } finally { pendente=null; }
    })();
    return pendente;
  }
  function agendar() {
    if (!ativa || !pronta) return;
    clearTimeout(timer);
    aviso.textContent='Alterações aguardando salvamento…';
    timer=setTimeout(salvar, 500);
  }
  function descarregar() { clearTimeout(timer); void salvar(); }
  function aoOcultar() { if (document.hidden) descarregar(); }
  function confirmarSaida(evento) {
    if (ativa && gravado !== JSON.stringify(ler())) {
      evento.preventDefault();
      evento.returnValue=true;
    }
  }

  descartar.onclick=async () => {
    if (!await window.wandConfirmarAcao('Descartar rascunho','O preenchimento em andamento será removido. Respostas enviadas serão mantidas.','Descartar')) return;
    clearTimeout(timer);
    pronta=false;
    descartar.disabled=true;
    await pendente;
    if (!ativa) return;
    try {
      const {data,error}=await chamar('descartar');
      if (error || !data?.descartado) throw Error();
      revisao=null;
      aplicar(original);
      gravado=JSON.stringify(ler());
      descartar.hidden=true;
      pronta=true;
      aviso.textContent='Rascunho descartado.';
    } catch {
      aviso.textContent='Não foi possível descartar. Reabra o formulário para conferir o rascunho.';
    } finally { descartar.disabled=false; }
  };

  try {
    const {data,error}=await chamar('ler');
    if (!ativa) return null;
    if (error) throw Error();
    if (data?.revisao) {
      revisao=data.revisao;
      aplicar(data.campos);
      descartar.hidden=false;
    }
    gravado=JSON.stringify(ler());
    pronta=true;
    aviso.textContent=revisao?'Rascunho recuperado. Revise antes de enviar.':'O preenchimento será salvo como rascunho.';
    form.addEventListener('input', agendar);
    salvarAgora.hidden=false;
    window.addEventListener('pagehide', descarregar);
    window.addEventListener('beforeunload', confirmarSaida);
    document.addEventListener('visibilitychange', aoOcultar);
  } catch {
    aviso.textContent='Rascunho indisponível. Confira a conexão antes de sair.';
  }
  return {
    async pausar() { clearTimeout(timer); antesDaPausa=pronta; pronta=false; await pendente; },
    retomar() { if(ativa && antesDaPausa){pronta=true;agendar();} },
    async concluir() {
      desligar();
      if (revisao) await chamar('descartar').catch(()=>{});
      linha.remove();
    },
  };
}
