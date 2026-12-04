/* Central de notificações do aluno. Leitura e resolução são estados independentes. */
(async () => {
  const contador = document.getElementById('wandAlunoNotificacoesQtd');
  const lista = document.getElementById('wandAlunoNotificacoesLista');
  if (!contador || !lista) return;
  const filtros = { nao_lidas: 'Não lidas', pendencias: 'Pendências de ação', historico: 'Histórico' };
  const campos = 'id,tipo,referencia_id,criada_em,lida_em,atendida_em';
  const tipos = {
    interesse_aprovado: { titulo: 'Solicitação aprovada', icone: 'clipboard' },
    preferencias_solicitadas: { titulo: 'Preferências solicitadas', icone: 'clipboard' },
    orcamento_enviado: { titulo: 'Orçamento disponível', icone: 'clipboard' },
    orcamento_revisado: { titulo: 'Orçamento revisado', icone: 'clipboard' },
    contrato_enviado: { titulo: 'Contrato disponível', icone: 'clipboard' },
    contrato_confirmado: { titulo: 'Aceite registrado', icone: 'clipboard' },
    pagamento_confirmado: { titulo: 'Pagamento confirmado', icone: 'clipboard' },
    acesso_liberado: { titulo: 'Acesso liberado', icone: 'bell' },
    treino_publicado: { titulo: 'Treino publicado', icone: 'training' },
    parecer_postural_publicado: { titulo: 'Parecer postural publicado', icone: 'camera' },
    solicitacao_ciclo: { titulo: 'Solicitação de registro menstrual', icone: 'heart', pendente: true },
    adaptacao_aprovada: { titulo: 'Adaptação de treino aprovada', icone: 'training' },
    adaptacao_programada: { titulo: 'Adaptação de treino programada', icone: 'training' },
    adaptacao_cancelada: { titulo: 'Adaptação de treino cancelada', icone: 'training' },
  };
  const nav = document.createElement('nav');
  nav.className = 'wc-notificacoes-filtros';
  nav.setAttribute('aria-label', 'Filtrar notificações');
  lista.before(nav);
  let db, alunoId, usuarioId;
  let avisos = [], falhas = false, emConsulta = false, repetir = false, pronto = false;
  const elementos = (tag, texto, pai) => {
    const node = document.createElement(tag);
    if (texto) node.textContent = texto;
    pai?.append(node);
    return node;
  };
  const filtroAtual = () => {
    const filtro = location.hash.split('/')[1];
    return Object.hasOwn(filtros, filtro) ? filtro : 'nao_lidas';
  };
  const rotaFiltro = filtro => '#notificacoes' + (filtro === 'nao_lidas' ? '' : '/' + filtro);
  const contexto = 'wand-aluno-notificacoes-contexto';

  function guardarOrigem(destino, fonte) {
    try {
      sessionStorage.setItem(contexto, JSON.stringify({
        usuarioId, origem: rotaFiltro(filtroAtual()), destino, fonte, y: scrollY,
      }));
    } catch { /* A navegação continua disponível sem armazenamento. */ }
  }
  window.wandOrigemNotificacaoAluno = (vista, fonte) => {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(contexto));
      return salvo?.usuarioId === usuarioId && salvo.destino === vista && (!fonte || salvo.fonte === fonte) &&
        Object.keys(filtros).some(filtro => rotaFiltro(filtro) === salvo.origem) ? salvo.origem : null;
    } catch { return null; }
  };
  function restaurarRolagem() {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(contexto));
      if (salvo?.usuarioId !== usuarioId || salvo.origem !== location.hash) return;
      sessionStorage.removeItem(contexto);
      requestAnimationFrame(() => scrollTo(0, Number(salvo.y) || 0));
    } catch { /* Plataforma sem armazenamento. */ }
  }

  function criarCartao(item) {
    const card = elementos('article', '', lista);
    card.className = 'wand-notificacao-compacta';
    card.dataset.wandLevel = '2';
    const link = elementos('a', '', card);
    link.className = 'wand-notificacao-destino';
    link.href = item.href;
    const icone = window.wandIconeNavegacao?.(item.icone);
    if (icone) link.append(icone);
    const texto = elementos('div', '', link);
    texto.className = 'wand-notificacao-texto';
    elementos('strong', item.titulo, texto);
    const meta = elementos('small', '', texto);
    if (item.data && Number.isFinite(Date.parse(item.data))) {
      const data = new Date(item.data);
      const hora = elementos('time', data.toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
      }), meta);
      hora.dateTime = data.toISOString();
    }
    if (item.pendente) meta.append(meta.childNodes.length ? ' · Ação pendente' : 'Ação pendente');
    if (item.resolvida) meta.append(meta.childNodes.length ? ' · ' : '', item.estado);
    if (!meta.childNodes.length) meta.remove();
    if (naoLida(item)) {
      const ponto = elementos('span', '', link);
      ponto.className = 'wand-notificacao-ponto';
      ponto.setAttribute('role', 'img');
      ponto.setAttribute('aria-label', 'Não lida');
    }
    const seta = elementos('span', '›', link);
    seta.className = 'wand-notificacao-seta';
    seta.setAttribute('aria-hidden', 'true');
    link.addEventListener('click', async event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      guardarOrigem(item.vista, item.pendente ? item.fonte : null);
      if (item.vista==='avaliacao-fisica') {
        const destino=new URL(link.href);destino.searchParams.set('origem',rotaFiltro(filtroAtual()));
        link.href=destino.href;
      }
      if (item.marcar && naoLida(item)) {
        event.preventDefault();
        if (botao?.disabled) return;
        if (!await confirmarLeitura()) return;
        atualizarContador();
        if (item.abrir) item.abrir();
        else location.assign(link.href);
        return;
      }
      if (item.abrir) {
        event.preventDefault();
        item.abrir();
      }
    });
    let botao;
    async function confirmarLeitura() {
      botao.disabled = true;
      try {
        await registrarLeitura(item);
        item.lida = true;
        return true;
      } catch (error) {
        console.warn('[WAND] Falha ao marcar leitura.', error);
        const msg = card.querySelector('[role="status"]') || elementos('p', '', card);
        msg.className = 'error';
        msg.setAttribute('role', 'status');
        msg.textContent = 'Não foi possível registrar a leitura. Tente novamente.';
        return false;
      } finally {
        botao.disabled = false;
      }
    }
    if (item.marcar && naoLida(item)) {
      botao = elementos('button', '', card);
      botao.type = 'button';
      botao.className = 'wand-notificacao-ler';
      botao.title = 'Marcar como lida';
      botao.setAttribute('aria-label', 'Marcar como lida: ' + item.titulo);
      const check = window.wandIconeNavegacao?.('check');
      if (check) botao.append(check);
      botao.onclick = async () => {
        if (await confirmarLeitura()) {
          render();
          (lista.querySelector('a') || nav.querySelector('[aria-current]'))?.focus();
          atualizar();
        }
      };
    }
  }
  async function registrarLeitura(item) {
    if (item.fonte) {
      const { data, error } = await db.rpc('wand_aluno_ler_aviso', { p_fonte: item.fonte, p_id: item.id });
      if (error || data !== true) throw error || new Error('Leitura não confirmada.');
    } else {
      const { error } =await db.rpc('wand_ler_notificacao', { p_id: item.id });
      if(error)throw error;
    }
  }
  const naoLida = item => !item.lida && !item.resolvida;
  function atualizarContador() {
    const total = avisos.filter(naoLida).length;
    contador.textContent = String(total);
    contador.hidden = !pronto || total === 0;
  }
  function render() {
    atualizarContador();
    const atual = filtroAtual();
    nav.replaceChildren();
    for (const [filtro, rotulo] of Object.entries(filtros)) {
      const link = elementos('a', rotulo, nav);
      link.href = rotaFiltro(filtro);
      if (filtro === atual) link.setAttribute('aria-current', 'page');
    }
    lista.replaceChildren();
    const visiveis = avisos.filter(item => atual === 'historico' ? item.lida || item.resolvida :
      atual === 'pendencias' ? item.pendente : naoLida(item));
    if (!pronto) elementos('p', 'Carregando notificações…', lista);
    else if (!visiveis.length) elementos('p', falhas ? 'Alguns avisos estão indisponíveis.' : 'Nenhuma notificação neste filtro.', lista).className = 'muted';
    const push = location.hash.startsWith('#notificacoes') && window.wandPushRota.ler(location.search);
    const avisoPush = push?.perfil === 'aluno' && avisos.find(item => item.interna && item.id === push.id);
    if (avisoPush && !visiveis.includes(avisoPush)) visiveis.unshift(avisoPush);
    for (const item of visiveis) criarCartao(item);
    if (avisoPush && window.wandPushRota.consumir('aluno', avisoPush.id)) {
      lista.querySelectorAll('.wand-notificacao-destino')[visiveis.indexOf(avisoPush)]?.click();
    }
    if (pronto) restaurarRolagem();
  }

  async function carregarPaginas(consulta) {
    const resultado = [];
    for (let inicio = 0; ; inicio += 100) {
      const { data, error } = await consulta().range(inicio, inicio + 99);
      if (error) return { error };
      resultado.push(...data);
      if (data.length < 100) return { data: resultado };
    }
  }
  const fontesPedidos = {
    fotografia: { titulo: 'Fotografias solicitadas pelo treinador', icone: 'camera' },
    autorizacao_foto: { titulo: 'Autorização fotográfica solicitada', icone: 'camera' },
    avaliacao_fisica: { titulo: 'Avaliação física solicitada', icone: 'activity' },
  };
  const estadosPedidos = {
    concluida: 'Concluída', cancelada: 'Cancelada', autorizada: 'Autorizada',
    recusada: 'Recusada', enviada: 'Medidas enviadas', validada: 'Avaliação validada',
  };
  function montarAviso(p) {
    const item = {
      fonte: p.fonte, id: p.id, data: p.criada_em, lida: p.lida, marcar: true,
      pendente: p.status === 'pendente',
      resolvida: Boolean(p.status) && p.status !== 'pendente',
      estado: estadosPedidos[p.status] || '',
    };
    if (p.fonte === 'legacy') return {
      ...item, titulo: p.titulo, icone: 'legacy', href: '#coins', vista: 'coins',
      abrir: () => window.wandAbrirLegacy?.(p.destino),
    };
    const aviso = { ...item, ...fontesPedidos[p.fonte] };
    if (p.fonte !== 'avaliacao_fisica') return { ...aviso, href: '#fotografica', vista: 'fotografica' };
    if (!item.pendente) return { ...aviso, href: '#avaliacoes', vista: 'avaliacoes' };
    const parametros = new URLSearchParams({ pedido: p.id, origem: rotaFiltro(filtroAtual()) });
    return { ...aviso, vista: 'avaliacao-fisica', href: 'minha-avaliacao-fisica.html?' + parametros };
  }
  async function atualizar() {
    if (!alunoId) return;
    if (emConsulta) { repetir = true; return; }
    emConsulta = true;
    try {
      const [internas, historico] = await Promise.all([
        carregarPaginas(() => db.from('wand_notificacoes_internas').select(campos)
          .eq('destinatario_id', usuarioId).in('tipo', Object.keys(tipos))
          .order('criada_em', { ascending: false }).order('id')),
        carregarPaginas(() => db.rpc('wand_aluno_historico_avisos')
          .order('criada_em', { ascending: false, nullsFirst: false }).order('fonte').order('id')),
      ]);
      falhas = Boolean(internas.error || historico.error);
      const itens = (historico.data || []).map(montarAviso);
      for (const p of internas.data || []) {
        const tipo = tipos[p.tipo];
        const item = { ...tipo, interna: true, id: p.id, data: p.criada_em, lida: !!p.lida_em, marcar: true, pendente: tipo.pendente && !p.atendida_em };
        if (p.tipo === 'parecer_postural_publicado') {
          if (!p.referencia_id) continue;
          item.href = '#evolucao/postural/' + encodeURIComponent(p.referencia_id) + '/notificacoes';
          item.vista = 'evolucao';
        } else if (p.tipo === 'solicitacao_ciclo') {
          item.href = '#bemestar';
          item.vista = 'bemestar';
          item.abrir = () => window.wandAbrirRegistroMenstrual?.();
        } else if (window.wandPushRota.destinoEvento('aluno',p)) {
          item.href = window.wandPushRota.destinoEvento('aluno',p).replace(/^aluno\.html(?=#)/,'');
          item.vista = item.href.startsWith('#') ? item.href.slice(1).split('/')[0] : 'contratos';
        } else {
          item.href = '#treinos';
          item.vista = 'treinos';
        }
        itens.push(item);
      }
      avisos = itens.sort((a, b) => (Date.parse(b.data) || 0) - (Date.parse(a.data) || 0));
      pronto = true;
      render();
    } catch (error) {
      console.warn('[WAND] Central do aluno indisponível.', error);
      falhas = pronto = true;
      render();
    } finally {
      emConsulta = false;
      if (repetir) { repetir = false; atualizar(); }
    }
  }
  window.addEventListener('hashchange', () => {
    if (!location.hash.startsWith('#notificacoes')) return;
    render();
    atualizar();
  });
  for (const evento of ['wand:solicitacao-fotografica', 'wand:fotografias-atualizadas', 'wand:autorizacao-fotografica-atualizada']) {
    document.addEventListener(evento, atualizar);
  }
  document.getElementById('wandAlunoNotificacoesAbrir')?.addEventListener('click', atualizar);
  window.addEventListener('focus', () => { if (!document.hidden) atualizar(); });
  render();
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    db = createClient('https://kvxdnreipuahoaostlle.supabase.co', 'sb_publishable_8DJWlBHFrh_cULSe3icwJg_t9ZqTBjo');
    const { data: { user }, error } = await db.auth.getUser();
    if (error || !user) return;
    usuarioId = user.id;
    const permissoes = document.createElement('div');
    nav.after(permissoes);
    window.wandMontarPermissoesPush(permissoes, db).catch(() => {});
    document.dispatchEvent(new Event('wand:notificacoes-identificadas'));
    const { data: aluno } = await db.from('alunos').select('id').eq('user_id', usuarioId).single();
    if (aluno) { alunoId = aluno.id; await atualizar(); }
    else { falhas = pronto = true; render(); }
  } catch (error) {
    falhas = pronto = true;
    render();
  }
})();
