import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const admin=readFileSync('admin.html','utf8');
const sql=readFileSync('supabase/migrations/20261130154254_wand_coach_historico_estados_notificacoes.sql','utf8');
test('A consulta de histórico filtra papel e destinatário e mantém estados separados',()=>{
 assert.match(sql,/p\.id = \(select auth\.uid\(\)\) and p\.role = 'admin'/);
 assert.match(sql,/d\.id = n\.destinatario_id/);
 assert.match(sql,/d\.id = a\.destinatario/);
 assert.match(sql,/n\.lida_em is not null/);
 assert.match(sql,/n\.atendida_em is null/);
 assert.match(admin,/wand_coach_historico_avisos/);
});
test('Notificacao abre fotografias do aluno correto',()=>{
 assert.match(admin,/n\.tipo==='fotografia_concluida'\?'fotografia':n\.fonte/);
 assert.match(admin,/avaliacao-fotografica-painel\.html\?id=/);
 assert.match(admin,/modo=consultar/);
 assert.match(admin,/Ver fotografias/);
});
test('Falha na fonte fotografica nao oculta as outras notificacoes',()=>{
 assert.match(admin,/Falha ao consultar notificações persistidas/);
 assert.match(admin,/falhas\+\+/);
});

test('Treinador marca notificacao fotografica como lida por RPC segura',()=>{
 assert.match(admin,/notificacaoId:n\.id/);
 assert.match(admin,/wand_marcar_notificacao_fotografica_lida/);
 assert.match(admin,/p_notificacao_id:n\.notificacaoId/);
 assert.match(admin,/data!==true/);
 assert.match(admin,/done\.disabled=true/);
});

test('Contador reconsulta notificacoes ao retornar à aba com limite de frequencia',()=>{
 assert.match(admin,/window\.addEventListener\('focus'/);
 assert.match(admin,/agora-wcUltimaConsultaNotificacoes<30000/);
 assert.match(admin,/if\(document\.hidden/);
 assert.match(admin,/wcAtualizarNotificacoes\(\)/);
});

test('A consulta de notificacoes nao marca avisos automaticamente como lidos',()=>{
 const consulta=admin.slice(admin.indexOf('async function wcBuscarNotificacoes()'),admin.indexOf('async function wcAtualizarNotificacoes()'));
 assert.doesNotMatch(consulta,/wand_marcar_notificacao_fotografica_lida/);
 assert.doesNotMatch(consulta,/\.update\(/);
});
test('Botao de leitura nao confirma sucesso quando RPC falha',()=>{
 assert.match(admin,/if\(error\)throw error;/);
 assert.match(admin,/if\(data!==true\)throw new Error/);
 assert.match(admin,/done\.disabled=false/);
});

test('Abrir a notificação aguarda o mesmo registro de leitura do botão', () => {
 const cartao=admin.slice(admin.indexOf('function wcCriarCartaoNotificacao'),admin.indexOf('async function wcCentralNotificacoes'));
 assert.match(cartao,/done\.onclick=confirmarLeitura/);
 assert.match(cartao,/if\(await confirmarLeitura\(\)\)location\.assign\(destino\)/);
 assert.doesNotMatch(cartao,/acaoPendente\s*=/);
});
