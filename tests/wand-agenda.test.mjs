import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { intervalo, ocorre, horaFinal } from '../wand-agenda-datas.js';

test('agenda agrupa a semana de segunda a domingo, inclui bissexto e preserva a duração',()=>{
  assert.deepEqual(intervalo('2028-02-29','mes'),['2028-02-01','2028-02-29']);
  assert.deepEqual(intervalo('2026-12-06','semana'),['2026-11-30','2026-12-06']);
  assert.equal(ocorre({inicio:'2028-02-03',fim:null},'2028-02-10'),true);
  assert.equal(ocorre({inicio:'2028-02-03',fim:'2028-02-03'},'2028-02-10'),false);
  assert.equal(horaFinal('23:30',30),'24:00');
  assert.equal(horaFinal('23:30',31),'');
});

const pacote=process.env.WAND_LEGACY_PGLITE;
test('agenda verifica conflitos, edição de ocorrência, importação e isolamento', {skip:!pacote}, async()=>{
  const {PGlite}=createRequire(import.meta.url)(pacote);
  const db=new PGlite();
  const A='a0000000-0000-4000-8000-000000000000';
  const B='b0000000-0000-4000-8000-000000000000';
  const C='c0000000-0000-4000-8000-000000000000';
  const contrato='a1000000-0000-4000-8000-000000000000';
  const serie='a2000000-0000-4000-8000-000000000000';
  const segunda='a3000000-0000-4000-8000-000000000000';
  const terceira='a4000000-0000-4000-8000-000000000000';
  try{
    await db.exec(`
      create role anon;create role authenticated;create role service_role;
      create schema auth;create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to authenticated;
      create table public.profiles(id uuid,role text);
      create table public.alunos(id bigint, nome_completo text, "Status" text);
      create table public.wand_propostas(id uuid primary key, aluno_id bigint, criado_por uuid,status text, modalidade text,plano text,descricao text);
      create table public.wand_ativacoes_contrato(proposta_id uuid);
      create table public.wand_orcamentos(proposta_id uuid,status text,frequencia integer,duracao_minutos integer,condicoes text);
      insert into auth.users values('${A}'),('${B}'),('${C}');
      insert into public.profiles values('${A}','admin'),('${B}','admin'),('${C}','aluno');
      insert into public.alunos values(1,'Aluno de teste','Ativo');
      insert into public.wand_propostas values('${contrato}',1,'${A}','aceita','Online','mensal','A combinar');
      insert into public.wand_ativacoes_contrato values('${contrato}');
    `);
    await db.exec(readFileSync('supabase/migrations/20261205120000_wand_agenda.sql','utf8'));
    const entrar=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
    const gravar=async(id,tipo,slots,contratos=[],imp=null,edit=null,escopo=null,oc=null)=>(await db.query(
      'select public.wand_agenda_gravar($1,$2,$3,null,null,$4,$5,$6,$7,$8,$9) as id',
      [id,tipo,'Horário de teste',contratos,imp,JSON.stringify(slots),edit,escopo,oc])).rows[0].id;
    const slot=(inicio,fim=null,hora='08:00',termina='09:00')=>({inicio,fim,hora,termina});
    const inicial='2099-01-01', outra='2099-01-08';
    await db.exec('set role authenticated');
    await entrar(A);
    assert.equal(await gravar(serie,'atendimento',[slot(inicial)],[contrato],contrato),serie);
    assert.equal(await gravar(segunda,'atendimento',[slot(inicial)],[contrato],contrato),serie);
    await assert.rejects(gravar(segunda,'bloqueio',[slot(outra,outra,'08:45','10:00')]),/cruza/);
    const primeira=(await db.query('select id from public.wand_agenda_regras')).rows[0].id;
    await gravar(serie,'atendimento',[slot(outra,outra,'10:00','11:00')],[contrato],null,primeira,'ocorrencia',outra);
    const regras=(await db.query("select inicio::text as inicio,fim::text as fim,hora::text as hora from public.wand_agenda_regras order by inicio")).rows;
    assert.deepEqual(regras.map(r=>r.hora),['08:00:00','10:00:00','08:00:00']);
    assert.equal(regras[0].fim,'2099-01-07');
    assert.equal((await db.query('select count(*)::int as n from public.wand_agenda_historico')).rows[0].n,4);
    const restante=(await db.query("select id from public.wand_agenda_regras where inicio='2099-01-15'")).rows[0].id;
    await gravar(serie,'atendimento',[slot('2099-01-22',null,'12:00','13:00')],[contrato],null,restante,'futuros','2099-01-22');
    assert.equal((await db.query("select fim::text as fim from public.wand_agenda_regras where id=$1",[restante])).rows[0].fim,'2099-01-21');
    const novo=(await db.query("select id from public.wand_agenda_regras where inicio='2099-01-22'")).rows[0].id;
    await gravar(serie,'atendimento',[slot('2099-02-05',null,'13:00','14:00')],[contrato],null,novo,'serie','2099-02-05');
    assert.equal((await db.query("select count(*)::int as n from public.wand_agenda_regras where situacao='programado'")).rows[0].n,1);
    await entrar(B);
    assert.equal((await db.query('select count(*)::int as n from public.wand_agenda_regras')).rows[0].n,0);
    await assert.rejects(gravar(terceira,'atendimento',[slot(outra)],[contrato]),/Vincule/);
    await gravar(terceira,'bloqueio',[slot(outra)]);
    await entrar(C);
    assert.equal((await db.query('select count(*)::int as n from public.wand_agenda_regras')).rows[0].n,0);
    await assert.rejects(gravar(terceira,'bloqueio',[slot(outra)]),{code:'42501'});
    await db.exec('set role anon');
    await assert.rejects(db.query('select * from public.wand_agenda_historico'),{code:'42501'});
  }finally{await db.close();}
});
