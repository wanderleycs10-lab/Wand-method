// Rotas de push compartilhadas entre o PWA, o login e as duas centrais.
(() => {
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const telas = { coach: 'admin.html', aluno: 'aluno.html' };

  function ler(search) {
    const params = new URLSearchParams(search);
    const perfil = params.get('push_perfil');
    const id = params.get('push_aviso');
    return Object.hasOwn(telas, perfil) && uuid.test(id || '') ? { perfil, id } : null;
  }

  function destino(perfil, id) {
    if (!Object.hasOwn(telas, perfil) || !uuid.test(id || '')) return null;
    const params = new URLSearchParams({ push_perfil: perfil, push_aviso: id });
    const hash = perfil === 'coach' ? '#wc/notificacoes' : '#notificacoes';
    return telas[perfil] + '?' + params + hash;
  }

  function login(perfil) {
    const aviso = ler(location.search);
    if (aviso?.perfil !== perfil) return 'login.html';
    return 'login.html?' + new URLSearchParams({ push_perfil: perfil, push_aviso: aviso.id });
  }

  function consumir(perfil, id) {
    const aviso = ler(location.search);
    if (aviso?.perfil !== perfil || aviso.id !== id) return false;
    const url = new URL(location.href);
    url.searchParams.delete('push_perfil');
    url.searchParams.delete('push_aviso');
    history.replaceState(history.state, '', url);
    return true;
  }

  globalThis.wandPushRota = { ler, destino, login, consumir };
})();
