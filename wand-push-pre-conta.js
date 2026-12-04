(() => {
  if (!['https://wandmethod.com.br','https://www.wandmethod.com.br'].includes(location.origin)) return;
  const chaveLocal = 'wand-push-pre-conta-v1';
  const revogadaLocal = chaveLocal + ':revogada';
  const uri = 'https://kvxdnreipuahoaostlle.supabase.co/functions/v1/wand-push-interessado';
  const ler = () => localStorage.getItem(chaveLocal);
  const gerar = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
  async function chamar(acao, campos = {}) {
    const chave = ler();
    if (!chave) return null;
    const r = await fetch(uri,{
      method: 'POST', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', cache:'no-store',
      headers: {'Content-Type':'text/plain'},
      body: JSON.stringify({acao,chave,...campos}),
    });
    return r;
  }
  globalThis.wandPushInteressado = {
    possuiChave: () => Boolean(ler()) && !localStorage.getItem(revogadaLocal),
    ativa: async endpoint => (await chamar('conferir',{endpoint}))?.ok === true,
    async verificarProva(prova) {
      if (!ler()) localStorage.setItem(chaveLocal,gerar());
      return (await chamar('verificar_prova',{prova}))?.ok === true;
    },
    async inscrever(prova,local) {
      if (!ler()) localStorage.setItem(chaveLocal,gerar());
      const r = await chamar('inscrever',{prova,endpoint:local.endpoint,p256dh:local.keys?.p256dh,auth:local.keys?.auth});
      if (!r?.ok || !await this.ativa(local.endpoint)) throw Error('Inscrição não confirmada');
      localStorage.removeItem(revogadaLocal);
      const revogar = document.getElementById('wandInteressadoRevogarPush');
      if(revogar) revogar.hidden=false;
    },
    async revogar() {
      const r = await chamar('revogar');
      if (r && !r.ok) throw Error('Revogação não confirmada');
      // Não cancela a inscrição física que pode já pertencer a uma conta.
      localStorage.setItem(revogadaLocal,'1');
    },
    async resolver(id) {
      const r=await chamar('resolver',{id});
      return r?.ok ? r.json() : null;
    },
  };
  globalThis.wandMigrarPushInteressado = async (db, local) => {
    const chave=ler();
    if (!chave) return false;
    const { data,error } = await db.rpc('wand_push_pre_migrar',{
      p_chave:chave,p_endpoint:local.endpoint,p_origem:location.origin,
    });
    if (!error && data===true) { localStorage.removeItem(chaveLocal); localStorage.removeItem(revogadaLocal); }
    return !error && data===true;
  };
  const status = document.getElementById('wandPushInteressadoStatus');
  if (!status) return;
  const revogar = document.getElementById('wandInteressadoRevogarPush');
  try { revogar.hidden = !window.wandPushInteressado.possuiChave(); } catch { revogar.hidden = true; }
  revogar.onclick = async () => {
    try { await window.wandPushInteressado.revogar(); revogar.hidden = true; status.textContent='Notificações desativadas.'; }
    catch { status.textContent='Não foi possível desativar as notificações. Tente novamente.'; }
  };
  const prova = location.hash.slice(1);
  const id = new URLSearchParams(location.search).get('aviso');
  const mensagens = {
    aprovacao:'Sua solicitação foi aprovada. Aguarde o convite para informar suas preferências.',
    pagamento:'O pagamento foi confirmado. O WandCoach vai liberar seu acesso.',
    acesso:'O acesso foi liberado. Se já definiu sua senha, entre no aplicativo.',
  };
  function destinoSeguro(valor) {
    if (typeof valor !== 'string' || !valor.startsWith('/')) return null;
    const url = new URL(valor,location.origin);
    if (url.origin !== location.origin || url.username || url.password) return null;
    return ['/preferencias-atendimento.html','/contrato-aceite.html','/criar-senha.html'].includes(url.pathname) ? url : null;
  }
  if (/^[a-f0-9-]{36}$/i.test(id || '')) {
    window.wandPushInteressado.resolver(id).then(retorno=>{
      const destino = destinoSeguro(retorno?.destino);
      if (destino) { location.replace(destino.href); return; }
      const orientacao = retorno?.tipo==='orientacoes'
        ? retorno.pagamento==='pix' ? 'Combine e confirme a chave Pix e o titular com o WandCoach antes de pagar.'
          : retorno.pagamento==='dinheiro' ? 'Combine a entrega do pagamento em dinheiro com o WandCoach.'
          : 'O aceite foi registrado. Confira com o WandCoach as condições acordadas.'
        : mensagens[retorno?.tipo];
      status.textContent=orientacao || 'Este aviso não está mais disponível neste dispositivo. Seu e-mail continua sendo o canal alternativo.';
    }).catch(()=>{status.textContent='Aviso indisponível. Confira as orientações enviadas pelo WAND METHOD.';});
  } else if (/^[a-f0-9-]{36}\.[a-f0-9]{64}$/i.test(prova)) {
    status.textContent='Você pode acompanhar sua solicitação por notificações neste dispositivo.';
    const abrir = () => window.wandConvidarPushInteressado?.(prova,window.wandPushInteressado)?.catch(()=>{});
    if(document.readyState==='complete')abrir();
    else window.addEventListener('load',abrir,{once:true});
  } else status.textContent='Abra o link enviado ao seu e-mail para acompanhar a solicitação.';
})();
