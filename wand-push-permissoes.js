// O pedido nativo sempre depende de uma ação explícita do usuário.
(() => {
  const chamado = new Set();
  const compativel = () => window.isSecureContext && 'Notification' in window
    && 'serviceWorker' in navigator && 'PushManager' in window;
  const iphoneSemInstalar = () => (/iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
  const instrucaoIOS = 'No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início. Abra o WAND METHOD pelo novo ícone para ativar.';
  const instrucaoBloqueio = 'As notificações estão bloqueadas. Abra as permissões deste site no navegador e permita Notificações. Depois, volte ao aplicativo.';
  const preferencia = id => 'wand-push-convite-v1:' + id;
  const ignorado = id => {
    try { return localStorage.getItem(preferencia(id)) === 'adiado'; }
    catch { return false; }
  };
  function adiar(id) {
    try { localStorage.setItem(preferencia(id), 'adiado'); }
    catch { /* O convite permanece adiado na página atual. */ }
  }

  async function preparar() {
    let registro = await navigator.serviceWorker.getRegistration(location.href);
    if (!registro?.active) {
      registro = await new Promise(resolve => {
        const timeout = setTimeout(() => resolve(null), 4000);
        navigator.serviceWorker.ready.then(pronto => { clearTimeout(timeout); resolve(pronto); });
      });
    }
    await window.wandCarregarChavePush;
    if (!registro?.active || !window.WAND_PUSH_PUBLIC_KEY) return null;
    const publica = window.WAND_PUSH_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/');
    const chave = Uint8Array.from(atob(publica), c => c.charCodeAt(0));
    if (chave.length !== 65 || chave[0] !== 4) return null;
    return { registro, chave };
  }
  function compativelComChave(inscricao, chave) {
    if (!inscricao || (inscricao.expirationTime != null && inscricao.expirationTime <= Date.now())) return false;
    const bytes = inscricao.options.applicationServerKey && new Uint8Array(inscricao.options.applicationServerKey);
    return Boolean(bytes && bytes.length === chave.length && bytes.every((byte, i) => byte === chave[i]));
  }
  async function consultar(db, id, inscricao) {
    if (!inscricao) return null;
    const { data, error } = await db.from('wand_push_inscricoes').select('endpoint,p256dh,auth_key')
      .eq('user_id', id).eq('endpoint', inscricao.endpoint).maybeSingle();
    if (error) throw error;
    return data;
  }
  function mesmasChaves(local, servidor) {
    const keys = local?.toJSON().keys;
    return Boolean(keys?.p256dh && keys?.auth && keys.p256dh === servidor?.p256dh && keys.auth === servidor?.auth_key);
  }
  async function remover(db, id, endpoint) {
    const { error } = await db.from('wand_push_inscricoes').delete().eq('user_id', id).eq('endpoint', endpoint);
    if (error) throw error;
  }
  async function registrar(db, id, dispositivo, inscricao, servidor) {
    const { registro, chave } = dispositivo;
    let local = inscricao;
    // Não desfaz uma inscrição local se ela não pertence comprovadamente à conta.
    if (local && !compativelComChave(local, chave)) {
      if (!servidor) throw Error('Inscrição local de titularidade indisponível');
      const anterior = local.endpoint;
      await local.unsubscribe();
      local = null;
      await remover(db, id, anterior);
    }
    local ??= await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
    const { endpoint, keys } = local.toJSON();
    if (!endpoint || !keys?.p256dh || !keys?.auth) throw Error('Inscrição incompleta');
    const { error } = await db.from('wand_push_inscricoes').upsert({
      endpoint, user_id: id, p256dh: keys.p256dh, auth_key: keys.auth,
    }, { onConflict: 'endpoint' });
    if (error) throw error;
    if (!mesmasChaves(local, await consultar(db, id, local))) throw Error('Inscrição não confirmada');
  }

  function mostrarConvite({ ativar, aviso, aoFechar }) {
    if (document.querySelector('dialog[data-wand-push-convite]')) return;
    const dialogo = document.createElement('dialog');
    dialogo.className = 'wand-completion';
    dialogo.dataset.wandPushConvite = '';
    dialogo.setAttribute('aria-label', 'Ative suas notificações');
    const titulo = document.createElement('h2');
    titulo.textContent = 'Ative suas notificações';
    const descricao = document.createElement('p');
    descricao.textContent = 'Receba avisos importantes e acompanhe cada etapa da sua jornada no WAND METHOD.';
    const estado = document.createElement('p');
    estado.setAttribute('role', 'status');
    estado.textContent = aviso || '';
    const acoes = document.createElement('form');
    acoes.addEventListener('submit', evento => evento.preventDefault());
    const aceitar = document.createElement('button');
    aceitar.type = 'button';
    aceitar.className = 'primary';
    aceitar.textContent = 'Ativar notificações';
    aceitar.hidden = !ativar;
    const depois = document.createElement('button');
    depois.type = 'button';
    depois.className = 'secondary';
    depois.textContent = 'Agora não';
    acoes.append(aceitar, depois);
    dialogo.append(titulo, descricao, estado, acoes);
    let confirmado = false;
    depois.onclick = () => dialogo.close();
    aceitar.onclick = async () => {
      aceitar.disabled = true;
      depois.disabled = true;
      estado.textContent = 'Confirmando a inscrição deste dispositivo…';
      try {
        const permissao = Notification.permission === 'default'
          ? await Notification.requestPermission() : Notification.permission;
        if (permissao !== 'granted') {
          estado.textContent = permissao === 'denied' ? instrucaoBloqueio : 'Você pode ativar os avisos mais tarde na central de notificações.';
          if (permissao === 'denied') aceitar.hidden = true;
          return;
        }
        await ativar();
        confirmado = true;
        dialogo.close();
      } catch {
        estado.textContent = 'Não foi possível confirmar a inscrição. Você pode tentar novamente ou continuar.';
      } finally {
        aceitar.disabled = false;
        depois.disabled = false;
      }
    };
    dialogo.addEventListener('cancel', evento => {
      if (aceitar.disabled) evento.preventDefault();
    });
    dialogo.addEventListener('close', () => {
      dialogo.remove();
      aoFechar(confirmado);
      if (confirmado) void window.wandMostrarConclusao?.('Notificações ativadas neste dispositivo.');
    }, { once: true });
    document.body.append(dialogo);
    dialogo.showModal();
  }

  globalThis.wandConvidarPushNaEntrada = async function (db, id) {
    if (!id || chamado.has(id)) return;
    chamado.add(id);
    const mostrar = opcoes => !location.hash && !location.search && mostrarConvite({ ...opcoes, aoFechar: confirmado => { if (!confirmado) adiar(id); } });
    if (ignorado(id)) return;
    if (iphoneSemInstalar()) { mostrar({ aviso: instrucaoIOS }); return; }
    if (!compativel()) return;
    if (Notification.permission === 'denied') { mostrar({ aviso: instrucaoBloqueio }); return; }
    const dispositivo = await preparar();
    if (!dispositivo) return;
    const local = await dispositivo.registro.pushManager.getSubscription();
    if (Notification.permission === 'granted' && local && compativelComChave(local, dispositivo.chave)) {
      try { await window.wandMigrarPushInteressado?.(db, local); } catch { /* O acesso à conta continua disponível. */ }
    }
    const servidor = await consultar(db, id, local);
    if (Notification.permission === 'granted' && servidor) {
      if (!compativelComChave(local, dispositivo.chave) || !mesmasChaves(local, servidor)) {
        // A inscrição anterior já pertence a esta conta. Renovação sem novo pedido nativo.
        try { await registrar(db, id, dispositivo, local, servidor); return; }
        catch { /* A pessoa pode tentar novamente pelo convite. */ }
      } else return;
    }
    mostrar({ ativar: () => registrar(db, id, dispositivo, local, servidor) });
  };

  globalThis.wandConvidarPushInteressado = async function (prova, cliente) {
    const id = 'interessado:' + prova.split('.')[0];
    if (chamado.has(id) || ignorado(id)) return;
    if (!await cliente.verificarProva(prova)) return;
    chamado.add(id);
    const mostrar = opcoes => mostrarConvite({ ...opcoes, aoFechar: confirmado => { if (!confirmado) adiar(id); } });
    if (iphoneSemInstalar()) { mostrar({ aviso: instrucaoIOS }); return; }
    if (!compativel()) return;
    if (Notification.permission === 'denied') { mostrar({ aviso: instrucaoBloqueio }); return; }
    const dispositivo = await preparar();
    if (!dispositivo) return;
    const atual = await dispositivo.registro.pushManager.getSubscription();
    if (atual && await cliente.ativa(atual.endpoint)) return;
    mostrar({ ativar: async () => {
      let local = await dispositivo.registro.pushManager.getSubscription();
      if (local && !compativelComChave(local, dispositivo.chave)) throw Error('Inscrição incompatível');
      local ??= await dispositivo.registro.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: dispositivo.chave,
      });
      await cliente.inscrever(prova, local.toJSON());
    } });
  };

  globalThis.wandMontarPermissoesPush = async function (container, db) {
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    if (iphoneSemInstalar() || !compativel()) {
      status.textContent = iphoneSemInstalar() ? instrucaoIOS : 'Este navegador não oferece notificações neste modo de acesso.';
      container.append(status);
      return;
    }
    container.append(status);
    const dispositivo = await preparar();
    if (!dispositivo) { status.textContent = 'Notificações indisponíveis neste momento.'; return; }
    const { data: {user}, error } = await db.auth.getUser();
    if (error || !user) return;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'secondary';
    container.append(botao);
    let ativa = false, local, servidor;
    async function atualizar() {
      local = await dispositivo.registro.pushManager.getSubscription();
      servidor = await consultar(db, user.id, local);
      ativa = compativelComChave(local, dispositivo.chave) && mesmasChaves(local, servidor);
      botao.hidden = Notification.permission === 'denied' && !servidor;
      botao.textContent = servidor ? 'Desativar notificações neste dispositivo' : 'Ativar notificações';
      status.textContent = Notification.permission === 'denied' ? instrucaoBloqueio
        : ativa && Notification.permission === 'granted' ? 'Notificações ativadas neste dispositivo.'
        : 'Notificações ainda não confirmadas neste dispositivo.';
    }
    botao.onclick = async () => {
      if (!servidor) {
        mostrarConvite({
          aviso: Notification.permission === 'denied' ? instrucaoBloqueio : '',
          ativar: Notification.permission !== 'denied' ? () => registrar(db, user.id, dispositivo, local, servidor) : null,
          aoFechar: () => { void atualizar().catch(() => {}); },
        });
        return;
      }
      botao.disabled = true;
      try {
        await remover(db, user.id, local.endpoint);
        await local.unsubscribe();
        adiar(user.id);
        await atualizar();
      } catch {
        status.textContent = 'Não foi possível desativar as notificações. Tente novamente.';
      } finally {
        botao.disabled = false;
      }
    };
    try { await atualizar(); }
    catch { status.textContent = 'Não foi possível verificar as notificações deste dispositivo.'; }
  };
})();
