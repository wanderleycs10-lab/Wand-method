// Rotas de push compartilhadas entre o PWA, o login e as duas centrais.
(() => {
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const telas = { coach: 'admin.html', aluno: 'aluno.html' };

  const comerciais = {
    preferencias_recebidas: ['Preferências de atendimento recebidas', 'Consulte as preferências e elabore a proposta.'],
    orcamento_aceito: ['Proposta comercial aceita', 'Confira o acordo e prepare o contrato.'],
    orcamento_ajuste_solicitado: ['Ajuste solicitado na proposta', 'Consulte o pedido antes de revisar a proposta.'],
    orcamento_recusado: ['Proposta comercial recusada', 'Consulte a decisão no histórico da proposta.'],
  };
  const mensagens = {
    ...comerciais,
    nova_solicitacao: ['Nova solicitação de cadastro', 'Abra o cadastro para revisar o interesse.'],
    contrato_aceito: ['Contrato aceito', 'Confira as etapas de liberação de acesso.'],
    interesse_aprovado: ['Solicitação aprovada', 'Acompanhe os próximos passos.'],
    preferencias_solicitadas: ['Preferências solicitadas', 'Informe suas preferências de atendimento.'],
    orcamento_enviado: ['Orçamento disponível', 'Consulte as condições do atendimento.'],
    orcamento_revisado: ['Orçamento revisado', 'Consulte as condições atualizadas.'],
    contrato_enviado: ['Contrato disponível', 'Confira o documento no aplicativo.'],
    contrato_confirmado: ['Aceite registrado', 'Consulte o contrato e as condições de pagamento.'],
    pagamento_confirmado: ['Pagamento confirmado', 'Confira a próxima etapa da contratação.'],
    acesso_liberado: ['Acesso liberado', 'Abra o aplicativo para continuar.'],
    primeiro_acesso: ['Primeiro acesso do aluno', 'Consulte a contratação.'],
    treino_publicado: ['Treino publicado', 'Consulte seus treinos disponíveis.'],
    treino_concluido: ['Treino concluído', 'Consulte a sessão no histórico.'],
    treino_interrompido: ['Treino interrompido', 'Abra os detalhes da sessão para acompanhar.'],
    checkin_recebido: ['Check-in recebido', 'Abra a área de acompanhamento para revisar.'],
    solicitacao_ajuste: ['Solicitação de ajuste de treino', 'Consulte a solicitação de acompanhamento.'],
    adaptacao_aprovada: ['Ajuste de treino aprovado', 'Consulte seu treino atualizado.'],
    adaptacao_programada: ['Ajuste de treino programado', 'Consulte a programação nos seus treinos.'],
    adaptacao_cancelada: ['Ajuste de treino cancelado', 'Consulte a programação atual nos seus treinos.'],
    fotografia_concluida: ['Acompanhamento atualizado', 'Abra o aplicativo para conferir os detalhes.'],
    fotografia_autorizada: ['Permissão atualizada', 'Abra o aplicativo para conferir os detalhes.'],
    parecer_postural_publicado: ['Novo resultado disponível', 'Abra o aplicativo para conferir os detalhes.'],
    solicitacao_ciclo: ['Solicitação de acompanhamento', 'Abra o aplicativo para conferir os detalhes.'],
  };
  const numero = v => /^[1-9][0-9]{0,15}$/.test(String(v || ''));

  function destinoEvento(perfil, aviso) {
    const tipo = aviso?.tipo;
    const solicitacao = aviso?.solicitacao_comercial_id;
    const aluno = aviso?.aluno_id;
    const ref = aviso?.referencia_id;
    if (perfil === 'coach') {
      if (Object.hasOwn(comerciais, tipo) && numero(solicitacao))
        return 'contratos-admin.html?view=nova&solicitacao=' + solicitacao + '&etapa=preferencias';
      if (tipo === 'nova_solicitacao' && numero(solicitacao))
        return 'admin.html#wc/notificacoes/solicitacoes/%23wc%2Falunos/' + solicitacao;
      if (['contrato_aceito','primeiro_acesso'].includes(tipo) && numero(aluno))
        return 'contratos-admin.html?view=lista&aluno=' + aluno + (uuid.test(ref || '') ? '&proposta=' + ref : '');
      if (numero(aluno) && ['treino_concluido', 'treino_interrompido'].includes(tipo) && uuid.test(ref || ''))
        return 'perfil-aluno.html?id=' + aluno + '&historico_execucao=1&origem=%23wc%2Fnotificacoes&sessao_id=' + ref;
      if (tipo === 'checkin_recebido' && numero(aluno))
        return 'bem-estar-coach.html?modo=checkins&aluno='+aluno+'&origem=%23wc%2Fnotificacoes';
      if (numero(aluno) && tipo === 'fotografia_concluida')
        return 'avaliacao-fotografica-painel.html?id=' + aluno + '&modo=consultar' + (uuid.test(ref || '') ? '&solicitacao=' + ref : '');
      if (numero(aluno) && tipo === 'fotografia_autorizada')
        return 'avaliacao-fotografica-painel.html?id=' + aluno + '&modo=autorizacoes';
      if (numero(aluno) && tipo === 'solicitacao_ajuste' && uuid.test(ref || ''))
        return 'perfil-aluno.html?id=' + aluno + '&aba=acompanhamento&ajuste=' + ref;
    }
    if (perfil === 'aluno') {
      if (['preferencias_solicitadas','orcamento_enviado','orcamento_revisado'].includes(tipo) && uuid.test(ref || ''))
        return 'preferencias-atendimento.html?link=' + ref;
      if (['contrato_enviado','contrato_confirmado','pagamento_confirmado','acesso_liberado'].includes(tipo) && uuid.test(ref || ''))
        return 'contratos-aluno.html?proposta=' + ref;
      if (tipo === 'interesse_aprovado') return 'aluno.html#jornada';
      if (tipo === 'treino_publicado' && uuid.test(ref || '')) return 'aluno.html#treinos/disponiveis/' + ref;
      if (tipo === 'parecer_postural_publicado' && uuid.test(ref || ''))
        return 'aluno.html#evolucao/postural/' + ref + '/notificacoes';
      if (tipo === 'solicitacao_ciclo') return 'aluno.html#bemestar';
      if (['adaptacao_aprovada','adaptacao_programada','adaptacao_cancelada'].includes(tipo))
        return 'aluno.html#treinos';
    }
    return null;
  }

  function parametrosAviso(perfil, id, aviso) {
    const params = new URLSearchParams({ push_perfil: perfil, push_aviso: id });
    for (const [nome, valor] of Object.entries(aviso || {}))
      if (['tipo','solicitacao_comercial_id','aluno_id','referencia_id'].includes(nome) && valor)
        params.set('push_' + nome, valor);
    return params;
  }

  function ler(search) {
    const params = new URLSearchParams(search);
    const perfil = params.get('push_perfil');
    const id = params.get('push_aviso');
    if (!Object.hasOwn(telas, perfil) || !uuid.test(id || '')) return null;
    const aviso = Object.fromEntries(['tipo','solicitacao_comercial_id','aluno_id','referencia_id']
      .map(nome => [nome, params.get('push_' + nome)]));
    return { perfil, id, aviso };
  }

  function destino(perfil, id, aviso) {
    if (!Object.hasOwn(telas, perfil) || !uuid.test(id || '')) return null;
    const params = parametrosAviso(perfil, id, aviso);
    if (aviso?.tipo) {
      const rota = destinoEvento(perfil, aviso);
      if (rota) {
        const [caminho, fragmento] = rota.split('#');
        return caminho + (caminho.includes('?') ? '&' : '?') + params + (fragmento ? '#' + fragmento : '');
      }
      const treinoSemSessao = perfil === 'coach' && ['treino_concluido', 'treino_interrompido'].includes(aviso.tipo)
        && !aviso.aluno_id && !aviso.referencia_id && !aviso.solicitacao_comercial_id;
      if (!treinoSemSessao) return null;
    }
    const hash = perfil === 'coach' ? '#wc/notificacoes' : '#notificacoes';
    return telas[perfil] + '?' + params + hash;
  }

  function login(perfil) {
    const aviso = ler(location.search);
    if (aviso?.perfil !== perfil) return 'login.html';
    return 'login.html?' + parametrosAviso(perfil, aviso.id, aviso.aviso);
  }

  function consumir(perfil, id) {
    const aviso = ler(location.search);
    if (aviso?.perfil !== perfil || aviso.id !== id) return false;
    const url = new URL(location.href);
    for (const key of parametrosAviso(perfil, id, aviso.aviso).keys()) url.searchParams.delete(key);
    history.replaceState(history.state, '', url);
    return true;
  }

  globalThis.wandPushRota = { ler, destino, destinoEvento, login, consumir,
    mensagem: tipo => Object.hasOwn(mensagens, tipo) ? mensagens[tipo] : ['WAND METHOD', 'Você tem uma nova notificação.'] };
})();
