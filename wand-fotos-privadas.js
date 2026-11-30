const bucket = 'avaliacoes-fotograficas';
const imagens = new Map();
let observador;
let restaurar = [];

export function liberarFotoPrivada(imagem) {
  const ativa = imagens.get(imagem);
  if (!ativa) return;
  ativa.controller.abort();
  if (ativa.url) URL.revokeObjectURL(ativa.url);
  imagem.removeAttribute('src');
  imagens.delete(imagem);
  if (!imagens.size) observador?.disconnect();
}

export async function exibirFotoPrivada(db, caminho, imagem) {
  liberarFotoPrivada(imagem);
  if (!imagem.isConnected) return false;
  const controller = new AbortController();
  const ativa = { controller, url: null, db, caminho };
  imagens.set(imagem, ativa);
  if (!observador) {
    observador = new MutationObserver(() => {
      for (const alvo of imagens.keys()) {
        if (!alvo.isConnected) liberarFotoPrivada(alvo);
      }
    });
    window.addEventListener('pagehide', event => {
      restaurar = event.persisted ? [...imagens] : [];
      for (const alvo of imagens.keys()) liberarFotoPrivada(alvo);
    });
    window.addEventListener('pageshow', () => {
      const pendentes = restaurar;
      restaurar = [];
      for (const [alvo, foto] of pendentes) {
        exibirFotoPrivada(foto.db, foto.caminho, alvo).catch(() => {
          alvo.alt = 'Fotografia indisponível';
        });
      }
    });
  }
  if (imagens.size === 1) observador.observe(document.body, { childList: true, subtree: true });
  try {
    const { data, error } = await db.storage.from(bucket).download(caminho, {}, {
      cache: 'no-store', signal: controller.signal,
    });
    if (!imagem.isConnected || imagens.get(imagem) !== ativa) return false;
    if (error || !data) throw Error('Imagem indisponível.');
    ativa.url = URL.createObjectURL(data);
    imagem.src = ativa.url;
    return true;
  } catch (error) {
    if (controller.signal.aborted) return false;
    liberarFotoPrivada(imagem);
    throw error;
  }
}
