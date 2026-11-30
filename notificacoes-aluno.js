/* Central de notificações do aluno. Leitura e resolução são estados independentes. */
(async () => {
  const contador = document.getElementById('wandAlunoNotificacoesQtd');
  const lista = document.getElementById('wandAlunoNotificacoesLista');
  if (!contador || !lista) return;
  const filtros = { nao_lidas: 'Não lidas', pendencias: 'Pendências de ação', historico: 'Histórico' };
  const campos = 'id,tipo,referencia_id,criada_em,lida_em,atendida_em';
  const tipos = {
    parecer_postural_publicado: { titulo: 'Parecer postural publicado', icone: 'clipboard' },
    solicitacao_ciclo: { titulo: 'Solicitação de registro menstrual', icone: 'heart', pendente: true },
    adaptacao_aprovada: { titulo: 'Adaptação de treino aprovada', icone: 'training' },
    adaptacao_programada: { titulo: 'Adaptação de treino programada', icone: 'training' },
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

  function guardarOrigem(destino) {
    try {
      sessionStorage.setItem(contexto, JSON.stringify({
        usuarioId, origem: rotaFiltro(filtroAtual()), destino, y: scrollY,
      }));
    } catch { /* A navegação continua disponível sem armazenamento. */ }
  }
  window.wandOrigemNotificacaoAluno = vista => {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(contexto));
      return salvo?.usuarioId === usuarioId && salvo.destino === vista &&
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
    if (!meta.childNodes.length) meta.remove();
    if (!item.lida) {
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
      guardarOrigem(item.vista);
      if (item.marcar && !item.lida && !item.pendente) {
        event.preventDefault();
        try {
          const { error } = await db.rpc('wand_ler_notificacao', { p_id: item.id });
          if (error) throw error;
          item.lida = true;
          contador.textContent = String(avisos.filter(aviso => !aviso.lida).length);
        } catch (error) { console.warn('[WAND] Falha ao registrar visualização.', error); }
        location.assign(link.href);
        return;
      }
      if (item.vista==='avaliacao-fisica') {
        const destino=new URL(link.href);destino.searchParams.set('origem',rotaFiltro(filtroAtual()));
        link.href=destino.href;
      }
      if (item.abrir) {
        event.preventDefault();
        item.abrir();
      }
    });
    if (item.marcar && !item.lida) {
      const botao = elementos('button', '', card);
      botao.type = 'button';
      botao.className = 'wand-notificacao-ler';
      botao.title = 'Marcar como lida';
      botao.setAttribute('aria-label', 'Marcar como lida: ' + item.titulo);
      const check = window.wandIconeNavegacao?.('check');
      if (check) botao.append(check);
      botao.onclick = async () => {
        botao.disabled = true;
        try {
          const { error } = await db.rpc('wand_ler_notificacao', { p_id: item.id });
          if (error) throw error;
          item.lida = true;
          render();
          (lista.querySelector('a') || nav.querySelector('[aria-current]'))?.focus();
          atualizar();
        } catch (error) {
          console.warn('[WAND] Falha ao marcar leitura.', error);
          const msg = card.querySelector('[role="status"]') || elementos('p', '', card);
          msg.className = 'error';
          msg.setAttribute('role', 'status');
          msg.textContent = 'Não foi possível registrar a leitura. Tente novamente.';
          botao.disabled = false;
        }
      };
    }
  }
  function render() {
    contador.textContent = String(avisos.filter(item => !item.lida).length);
    contador.hidden = !pronto;
    const atual = filtroAtual();
    nav.replaceChildren();
    for (const [filtro, rotulo] of Object.entries(filtros)) {
      const link = elementos('a', rotulo, nav);
      link.href = rotaFiltro(filtro);
      if (filtro === atual) link.setAttribute('aria-current', 'page');
    }
    lista.replaceChildren();
    const visiveis = avisos.filter(item => atual === 'historico' ? item.lida :
      atual === 'pendencias' ? item.pendente : !item.lida);
    if (!pronto) elementos('p', 'Carregando notificações…', lista);
    else if (!visiveis.length) elementos('p', falhas ? 'Alguns avisos estão indisponíveis.' : 'Nenhuma notificação neste filtro.', lista).className = 'muted';
    for (const item of visiveis) criarCartao(item);
    if (pronto) restaurarRolagem();
  }

  async function carregarInternas() {
    const resultado = [];
    for (let inicio = 0; ; inicio += 100) {
      const { data, error } = await db.from('wand_notificacoes_internas').select(campos)
        .eq('destinatario_id', usuarioId).in('tipo', Object.keys(tipos))
        .order('criada_em', { ascending: false }).order('id').range(inicio, inicio + 99);
      if (error) return { error };
      resultado.push(...data);
      if (data.length < 100) return { data: resultado };
    }
  }
  async function atualizar() {
    if (!alunoId) return;
    if (emConsulta) { repetir = true; return; }
    emConsulta = true;
    try {
      const [fotos, autorizacoes, fisica, internas, legacy] = await Promise.all([
        db.from('wand_solicitacoes_fotograficas').select('id,criada_em').eq('aluno_id', alunoId).eq('status', 'pendente'),
        db.from('wand_pedidos_autorizacao_foto').select('id,solicitado_em').eq('aluno_id', alunoId).eq('status', 'pendente'),
        db.rpc('wand_aluno_avaliacoes_pendentes'), carregarInternas(), db.rpc('wand_legacy_avisos'),
      ]);
      falhas = [fotos, autorizacoes, fisica, internas, legacy].some(fonte => fonte.error);
      const itens = [];
      for (const p of fotos.data || []) itens.push({
        titulo: 'Fotografias solicitadas pelo treinador', data: p.criada_em, icone: 'camera',
        href: '#fotografica', vista: 'fotografica', pendente: true,
      });
      for (const p of autorizacoes.data || []) itens.push({
        titulo: 'Autorização fotográfica solicitada', data: p.solicitado_em, icone: 'camera',
        href: '#fotografica', vista: 'fotografica', pendente: true,
      });
      for (const p of fisica.data || []) itens.push({
        titulo: 'Avaliação física solicitada', data: p.criada_em, icone: 'activity',
        href: 'minha-avaliacao-fisica.html?' + new URLSearchParams({ pedido: p.id, origem: rotaFiltro(filtroAtual()) }),
        vista: 'avaliacao-fisica', pendente: true,
      });
      for (const p of internas.data || []) {
        const tipo = tipos[p.tipo];
        const item = { ...tipo, id: p.id, data: p.criada_em, lida: !!p.lida_em, marcar: true, pendente: tipo.pendente && !p.atendida_em };
        if (p.tipo === 'parecer_postural_publicado') {
          if (!p.referencia_id) continue;
          item.href = '#evolucao/postural/' + encodeURIComponent(p.referencia_id) + '/notificacoes';
          item.vista = 'evolucao';
        } else if (p.tipo === 'solicitacao_ciclo') {
          item.href = '#bemestar';
          item.vista = 'bemestar';
          item.abrir = () => window.wandAbrirRegistroMenstrual?.();
        } else {
          item.href = '#treinos';
          item.vista = 'treinos';
        }
        itens.push(item);
      }
      for (const p of legacy.data || []) itens.push({
        titulo: p.titulo, data: p.criada_em, icone: 'legacy', href: '#coins', vista: 'coins',
        abrir: () => window.wandAbrirLegacy?.(p.destino),
      });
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
    document.dispatchEvent(new Event('wand:notificacoes-identificadas'));
    const { data: aluno } = await db.from('alunos').select('id').eq('user_id', usuarioId).single();
    if (aluno) { alunoId = aluno.id; await atualizar(); }
    else { falhas = pronto = true; render(); }
  } catch (error) {
    falhas = pronto = true;
    render();
  }
})();
