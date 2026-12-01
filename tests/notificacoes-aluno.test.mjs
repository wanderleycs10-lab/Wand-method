import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync('notificacoes-aluno.js', 'utf8');
const aluno = readFileSync('aluno.html', 'utf8');
const menu = readFileSync('wand-navigation.js', 'utf8');

test('Central do aluno filtra o destinatário e separa leitura da ação', () => {
  assert.match(js, /\.eq\('destinatario_id', usuarioId\)/);
  assert.match(js, /lida: !!p\.lida_em/);
  assert.match(js, /pendente: tipo\.pendente && !p\.atendida_em/);
  assert.match(js, /db\.rpc\('wand_ler_notificacao', \{ p_id: item\.id \}\)/);
  assert.match(js, /atual === 'historico' \? item\.lida/);
  assert.doesNotMatch(js, /wand_legacy_ler_aviso/);
});

test('Parecer direto e retorno usam o contexto autenticado e o identificador original', () => {
  assert.match(js, /encodeURIComponent\(p\.referencia_id\) \+ '\/notificacoes'/);
  assert.match(js, /salvo\?\.usuarioId === usuarioId/);
  assert.match(aluno, /titulo\.before\(voltar\)/);
  assert.match(aluno, /wandOrigemNotificacaoAluno\?\.\('evolucao'\)/);
});

test('Apresentação pessoal fica no painel e os itens adicionais do menu usam nav-tile', () => {
  assert.match(aluno, /wandAlunoIntro"\)\.hidden=Boolean\(valido\)\|\|!alunoAtual/);
  assert.match(aluno, /wandAlunoIntro"\)\.hidden=\$\("homeView"\)\.hidden/);
  assert.match(menu, /rootAluno \? 'nav-tile wand-primary-row' : 'wand-navigation-tile'/);
});

test('Histórico usa os ícones oficiais e preserva a distinção entre leitura e resolução', () => {
  assert.match(js, /parecer_postural_publicado: .*icone: 'camera'/);
  assert.match(js, /p\.fonte === 'legacy'[\s\S]+icone: 'legacy'/);
  assert.match(js, /wand_aluno_ler_aviso.*p_fonte: item\.fonte, p_id: item\.id/);
  assert.match(js, /pendente: p\.status === 'pendente'/);
  assert.match(js, /filter\(naoLida\)/);
  assert.match(js, /\.range\(inicio, inicio \+ 99\)/);
});

test('Histórico do aluno restringe leitura e marcação ao destinatário autenticado', () => {
  const sql = readFileSync('supabase/migrations/20261130175302_wand_aluno_historico_notificacoes.sql', 'utf8');
  assert.match(sql, /primary key \(destinatario_id, fonte, referencia\)/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /where a\.user_id = \(select auth\.uid\(\)\)/);
  assert.match(sql, /where a\.destinatario = \(select auth\.uid\(\)\)/);
  assert.match(sql, /if not exists \([\s\S]+where a\.fonte = p_fonte and a\.id = p_id/);
  assert.match(sql, /on conflict do nothing/);
  assert.equal((sql.match(/security definer set search_path = ''/g) || []).length, 2);
});

test('O painel usa o cartão de Notificações como terceiro indicador', () => {
  const indicadores = aluno.match(/<div class="wand-overview"[^>]*>([\s\S]+?)<\/div>/)[1];
  assert.deepEqual([...indicadores.matchAll(/data-view="([^"]+)"/g)].map(([, vista]) => vista),
    ['treinos', 'coins', 'notificacoes']);
  assert.match(indicadores, /id="wandAlunoNotificacoesAbrir"[\s\S]+id="wandAlunoNotificacoesQtd"/);
  assert.equal([...aluno.matchAll(/id="wandAlunoNotificacoesAbrir"/g)].length, 1);
  assert.match(js, /contador\.hidden = !pronto \|\| total === 0/);
});

test('O painel reúne o total mensal e usa apenas os dias prescritos para preencher a barra', () => {
  const fonte = aluno.match(/function wandAtualizarResumo\(\)\{[\s\S]*?\n\}/)[0];
  const elementos = new Map(['wandMetricMes', 'wandMetricMesNota', 'wandMetricMeta', 'wandMetricBarra']
    .map(id => [id, { style: {} }]));
  const historico = [
    { situacao: 'concluido', finalizada_em: '2026-11-01' },
    { situacao: 'concluido', finalizada_em: '2026-10-31' },
    { situacao: 'interrompido', finalizada_em: '2026-11-02' },
  ];
  const renderizar = new Function('document', 'wtHistorico', 'wtHoje', 'wtDiaSP', 'wtProgramas',
    fonte + '\nwandAtualizarResumo();');
  const render = programas => renderizar({ getElementById: id => elementos.get(id) }, historico,
    () => '2026-11-30', dia => dia, programas);
  render([]);
  assert.equal(elementos.get('wandMetricMes').textContent, '1');
  assert.equal(elementos.get('wandMetricMeta').textContent, 'Sem meta mensal');
  assert.equal(elementos.get('wandMetricBarra').style.width, '0%');
  render([
    { id: 'a', status: 'ativo', criado_em: '2026-10-01', dias_preferenciais: [1, 3] },
    { id: 'b', status: 'ativo', criado_em: '2026-11-01', dias_preferenciais: [0, 0, 8] },
    { id: 'c', status: 'rascunho', criado_em: '2026-11-02', dias_preferenciais: [0, 1, 2] },
  ]);
  assert.equal(elementos.get('wandMetricMeta').textContent, 'Meta mensal: 5 treinos');
  assert.equal(elementos.get('wandMetricBarra').style.width, '20%');
  assert.doesNotMatch(aluno, /id="wandProgressoTitulo"/);
});

test('As centrais internas usam rotas próprias com cartões e controle de tema compartilhados', () => {
  const anamnese = readFileSync('anamnese.html', 'utf8');
  assert.match(aluno, /wandCartaoRota\(\['Histórico de treinos','history','#treinos\/historico'/);
  assert.match(aluno, /wtHistorico\.find\(s=>String\(s\.id\)===wtRegistroSelecionado&&s\.finalizada_em\)/);
  assert.match(aluno, /insigniasEmConquistas:true/);
  assert.match(anamnese, /wandCartaoRota\(\['Triagem de saúde', 'heart', '#triagem'/);
  assert.match(anamnese, /voltar\.href = interna \? location\.pathname \+ location\.search : inicio/);
  assert.equal([...anamnese.matchAll(/data-wand-back>/g)].length, 1);
  assert.match(menu, /if \(!themeToggle && document\.body\.hasAttribute\('data-wand-level'\)\)/);
  assert.match(menu, /\['Meus contratos', 'contract'/);
  assert.match(menu, /\['Minha jornada', 'journey'/);
});

test('Abrir uma solicitação registra a leitura sem resolver a pendência', () => {
  assert.match(js, /if \(item\.marcar && naoLida\(item\)\) \{/);
  assert.match(js, /if \(!await confirmarLeitura\(\)\) return;/);
  assert.doesNotMatch(js, /item\.(pendente|resolvida)\s*=/);
});
