// Controle acionado pelo usuário. Reler o estado não dispara pedido de permissão.
globalThis.wandMontarPermissoesPush = async function (container, db) {
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'secundario';
  botao.hidden = true;
  container.append(status, botao);
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    status.textContent = 'Este navegador não oferece notificações push neste modo de acesso.';
    return;
  }

  await window.wandCarregarChavePush;
  const registro = await navigator.serviceWorker.getRegistration(location.href).catch(() => null);
  if (!registro?.active || !window.WAND_PUSH_PUBLIC_KEY) {
    status.textContent = 'Notificações push ainda indisponíveis neste ambiente.';
    return;
  }
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return;

  let inscricao;
  let ativa = false;
  const publica = window.WAND_PUSH_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/');
  const chaveAtual = Uint8Array.from(atob(publica), c => c.charCodeAt(0));
  let precisaRenovar = false;
  const versao = await new Promise(resolve => {
    const canal = new MessageChannel();
    const finalizar = valor => { clearTimeout(limite); canal.port1.close(); resolve(valor); };
    const limite = setTimeout(() => finalizar('sem diagnóstico de versão'), 600);
    canal.port1.onmessage = evento => finalizar(/^push-[0-9]{8}-[0-9]{2}$/.test(evento.data)
      ? evento.data : 'sem diagnóstico de versão');
    (navigator.serviceWorker.controller || registro.active).postMessage('wand-push-versao', [canal.port2]);
  });
  async function atualizar() {
    inscricao = await registro.pushManager.getSubscription();
    const resultado = inscricao && await db.from('wand_push_inscricoes')
      .select('endpoint,p256dh,auth_key').eq('user_id', user.id).eq('endpoint', inscricao.endpoint).maybeSingle();
    if (resultado?.error) throw resultado.error;
    const local = inscricao?.toJSON().keys;
    const chaveLocal = inscricao?.options.applicationServerKey;
    const bytes = chaveLocal && new Uint8Array(chaveLocal);
    precisaRenovar = Boolean(inscricao && ((bytes && (bytes.length !== chaveAtual.length
      || bytes.some((byte, indice) => byte !== chaveAtual[indice])))
      || (inscricao.expirationTime != null && inscricao.expirationTime <= Date.now())));
    const chavesIguais = Boolean(local?.p256dh && local?.auth
      && local.p256dh === resultado?.data?.p256dh && local.auth === resultado?.data?.auth_key);
    ativa = chavesIguais && !precisaRenovar;
    botao.hidden = Notification.permission === 'denied' && !ativa;
    botao.textContent = ativa ? 'Desativar notificações neste dispositivo'
      : inscricao ? 'Regularizar inscrição neste dispositivo' : 'Ativar notificações neste dispositivo';
    status.textContent = Notification.permission === 'denied'
      ? 'Notificações bloqueadas pelo navegador. Você pode alterar essa permissão nas configurações do site.'
      : !inscricao ? 'Nenhuma inscrição push neste dispositivo.'
      : precisaRenovar ? 'A inscrição expirou ou usa outra chave. Regularize a inscrição.'
      : !chavesIguais ? 'A inscrição local ainda não coincide com a conta no servidor.'
      : Notification.permission === 'granted' ? 'Permissão concedida e inscrição confirmada neste dispositivo.'
      : 'Permissão de notificação ainda não concedida.';
    if (location.hostname === 'wand-method-homologacao.pages.dev') status.textContent += ' Worker: ' + versao + '.';
  }
  botao.addEventListener('click', async () => {
    if (botao.disabled) return;
    botao.disabled = true;
    try {
      if (ativa) {
        const { error } = await db.from('wand_push_inscricoes').delete()
          .eq('user_id', user.id).eq('endpoint', inscricao.endpoint);
        if (error) throw error;
        await inscricao.unsubscribe();
      } else if (Notification.permission !== 'denied') {
        const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
        if (perm === 'granted') {
          if (precisaRenovar) {
            const { error } = await db.from('wand_push_inscricoes').delete()
              .eq('user_id', user.id).eq('endpoint', inscricao.endpoint);
            if (error) throw error;
            await inscricao.unsubscribe();
            inscricao = null;
          }
          inscricao ??= await registro.pushManager.subscribe({
            userVisibleOnly: true, applicationServerKey: chaveAtual,
          });
          const { endpoint, keys } = inscricao.toJSON();
          const { error } = await db.from('wand_push_inscricoes').upsert({
            endpoint, user_id: user.id, p256dh: keys.p256dh, auth_key: keys.auth,
          }, { onConflict: 'endpoint' });
          if (error) throw error;
        }
      }
      await atualizar();
    } catch {
      status.textContent = 'Não foi possível atualizar as notificações. Tente novamente.';
    } finally {
      botao.disabled = false;
    }
  });
  try {
    await atualizar();
  } catch {
    status.textContent = 'Não foi possível consultar as notificações deste dispositivo.';
  }
};
