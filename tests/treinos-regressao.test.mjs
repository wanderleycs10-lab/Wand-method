import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

test('Cronômetro retoma a contagem pelo prazo e dispara no limite', () => {
  const fonte = readFileSync('aluno.html', 'utf8').split('function wtAtualizarTimer(){')[1].split('function wtDispararAlarme(){')[0];
  let agora = 1000;
  let alarmes = 0;
  const context = createContext({
    Date: { now: () => agora }, wtTimerFim: 31000,
    wtClock: {}, wtAlarmAtivo: false, wtDispararAlarme: () => { alarmes++; },
  });
  const atualizar = () => runInContext('function wtAtualizarTimer(){' + fonte + '\nwtAtualizarTimer();', context);
  atualizar();
  assert.equal(context.wtClock.textContent, '00:30');
  agora = 28001;
  atualizar();
  assert.equal(context.wtClock.textContent, '00:03');
  agora = 31000;
  atualizar();
  assert.equal(context.wtClock.textContent, '00:00');
  assert.equal(alarmes, 1);
  context.wtAlarmAtivo = true;
  atualizar();
  assert.equal(alarmes, 1);
});

test('Métodos conjugados respeitam o identificador e a ordem prescrita', () => {
  const fonte = readFileSync('aluno.html', 'utf8').split('function wtBlocos(){')[1].split('function wtCompleto(')[0];
  const exercicios = ['a', 'b', 'c', 'd'].map(id => ({ id, metodo: 'Bi-set' }));
  const meta = Object.fromEntries([['a','g1',2], ['b','g2',1], ['c','g1',1], ['d','g2',2]]
    .map(([id, grupo_prescricao_id, grupo_posicao]) => [id, { grupo_prescricao_id, grupo_posicao }]));
  const blocos = runInContext('function wtBlocos(){' + fonte + '\nwtBlocos();',
    createContext({ wtTreino: { exercicios }, wtGruposMeta: meta }));
  assert.deepEqual(Array.from(blocos, b => Array.from(b.exercicios, x => x.ex.id)), [['c', 'a'], ['b', 'd']]);
});

test('WAND FORCE mantém o cálculo e rejeita estimativa após mudança nos dados', () => {
  const html = readFileSync('treino-presencial.html', 'utf8');
  const trecho = html.slice(html.indexOf("$('calcular').onclick="), html.indexOf("$('salvar').onclick="));
  const elementos = Object.fromEntries(Object.entries({
    carga: '40', reps: '10', rir: '1', faixa: '8-12', exercicio: 'ex-qa', treino: 'tr-qa',
    resultado: '', salvar: '', calcular: '',
  }).map(([id, value]) => [id, { value, addEventListener: (_, fn) => { elementos[id].alterar = fn; } }]));
  const ctx = createContext({ $: id => elementos[id], series: [{}], msg() {}, estimativa: null });
  runInContext(trecho, ctx);
  elementos.calcular.onclick();
  assert.equal(ctx.estimativa.rm.toFixed(1), '54.7');
  assert.equal(ctx.estimativa.sugerida, 41);
  assert.equal(elementos.salvar.disabled, false);
  elementos.rir.alterar();
  assert.equal(ctx.estimativa, null);
  assert.equal(elementos.salvar.disabled, true);
});

test('Migrações de duplicação preservam a RPC existente e o nome opcional', () => {
  for (const nome of ['20261130230300_wand_duplicar_treino.sql', '20261130230400_wand_duplicar_treino_rls.sql']) {
    const sql = readFileSync('supabase/migrations/' + nome, 'utf8');
    assert.match(sql, /create or replace function public\.wand_duplicar_treino\(/i);
    assert.match(sql, /p_nome_novo text default null\s*\)\s*returns uuid/i);
    assert.match(sql, /coalesce\(nullif\(btrim\(p_nome_novo\), ''\), t\.nome \|\| ' \(cópia\)'\)/);
    assert.match(sql, /security invoker/i);
    assert.match(sql, /grant execute on function public\.wand_duplicar_treino\(uuid,bigint,text\) to authenticated/);
    assert.doesNotMatch(sql, /drop function/i);
  }
});
