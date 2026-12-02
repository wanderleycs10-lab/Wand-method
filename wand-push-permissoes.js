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
  async function atualizar() {
    inscricao = await registro.pushManager.getSubscription();
    const resultado = inscricao && await db.from('wand_push_inscricoes')
      .select('endpoint').eq('user_id', user.id).eq('endpoint', inscricao.endpoint).maybeSingle();
    if (resultado?.error) throw resultado.error;
    ativa = Boolean(resultado?.data);
    botao.hidden = Notification.permission === 'denied' && !ativa;
    botao.textContent = ativa ? 'Desativar notificações neste dispositivo' : 'Ativar notificações neste dispositivo';
    status.textContent = Notification.permission === 'denied'
      ? 'Notificações bloqueadas pelo navegador. Você pode alterar essa permissão nas configurações do site.'
      : ativa ? 'Notificações ativadas neste dispositivo.' : 'Notificações desativadas neste dispositivo.';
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
          const publica = window.WAND_PUSH_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/');
          inscricao ??= await registro.pushManager.subscribe({
            userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(publica), c => c.charCodeAt(0)),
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
