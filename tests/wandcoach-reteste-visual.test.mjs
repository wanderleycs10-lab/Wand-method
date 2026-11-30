import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const admin = readFileSync('admin.html', 'utf8');
const perfil = readFileSync('perfil-aluno.html', 'utf8');
const navegacao = readFileSync('wand-navigation.js', 'utf8');

test('A prévia do WandCoach mantém apenas as linhas completas que cabem', () => {
  const codigo = admin.slice(
    admin.indexOf('function wcAjustarPreviaAvisos('),
    admin.indexOf('let wcConsultaPainelAvisos')
  );
  const itens = Array.from({ length: 6 }, (_, indice) => ({
    hidden: false,
    getBoundingClientRect: () => ({ bottom: (indice + 1) * 48 }),
  }));
  const area = {
    clientHeight: 245,
    getBoundingClientRect: () => ({ bottom: 245 }),
    querySelectorAll: () => itens,
  };
  runInNewContext(codigo + '\nwcAjustarPreviaAvisos(area);', {
    area,
    matchMedia: () => ({ matches: true }),
  });
  assert.deepEqual(itens.map(item => item.hidden), [false, false, false, false, false, true]);
  assert.match(admin, /recentes\.slice\(0,6\)/);
  assert.doesNotMatch(admin, /Há mais notificações…/);
});

test('O menu do WandCoach tem uma única entrada de notificações', () => {
  assert.match(admin, /areasWandCoach\.push\(\['notificacoes'/);
  assert.match(navegacao, /const extras = coach \? \[\] : \[\.\.\.areas\.slice\(6\), notices\]/);
});

test('A sessão individual tem saída contextual e usa a consulta existente de histórico', () => {
  assert.match(admin, /params\.set\('sessao_id',sessaoId\)/);
  assert.match(admin, /sessionStorage\.setItem\('wand-notificacoes-scroll:'/);
  assert.match(perfil, /Voltar às notificações/);
  assert.match(perfil, /modoSessao\?'wandSessaoDetalhes':'wandHistoricoArea'/);
  assert.match(perfil, /s\.filter\(x=>String\(x\.id\)===sessaoSolicitada\)/);
  assert.match(perfil, /wand_coach_historico_aluno/);
});

test('Tema global e filtros do relatório têm controles identificáveis no perfil do WandCoach', () => {
  assert.match(perfil, /data-wand-theme-toggle/);
  assert.match(perfil, /destino\.searchParams\.set\('relatorio','1'\)/);
  assert.match(perfil, /label\.htmlFor=id;sel\.id=id/);
  assert.match(perfil, /Desempenho de treinos do aluno/);
});

test('Sessão dedicada conserva precisão e mostra unidades no padrão brasileiro', () => {
  const codigo = perfil.slice(
    perfil.indexOf('const cargaSessao ='),
    perfil.indexOf('const sessaoSolicitada=')
  );
  const resultado = runInNewContext(codigo + `
    [formatarCargaSessao(18.5), formatarCargaSessao(0), formatarCargaSessao(null),
      totalSessao(1, 'série concluída', 'séries concluídas'),
      totalSessao(0, 'série concluída', 'séries concluídas')]`);
  assert.deepEqual(Array.from(resultado), ['18,5 kg', '0 kg', '—', '1 série concluída', '0 séries concluídas']);
});

test('Ícones usam o tipo de origem do aviso e os filtros mantêm o mesmo Voltar', () => {
  assert.match(admin, /fotografia_concluida:'camera'/);
  assert.match(admin, /resgate:'legacy'/);
  assert.match(admin, /wcBackTop'\)\.textContent=daComunicacao\?'Voltar à Comunicação':'Voltar ao painel'/);
});
