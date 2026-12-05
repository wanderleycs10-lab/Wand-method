import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import {diasSemana, montarAgenda, escolhasNumericas, lerCondicoes} from './wand-formulario-comercial.js';
import {somarDias,diaSemana,dataValida,intervalo,moverPeriodo,ocorre,horaFinal} from './wand-agenda-datas.js';

const db=createClient('https://kvxdnreipuahoaostlle.supabase.co','sb_publishable_8DJWlBHFrh_cULSe3icwJg_t9ZqTBjo');
const qs=new URLSearchParams(location.search);
const area=document.getElementById('agenda-conteudo');
const status=document.getElementById('agenda-status');
const voltar=document.querySelector('[data-wand-back]');
const normalizar=(valor, opcoes, padrao)=>opcoes.includes(valor)?valor:padrao;
const janela=normalizar(qs.get('vista'),['dia','semana','mes'],'semana');
const secao=normalizar(qs.get('tela'),['agenda','horarios','locais','disponibilidade','config','editar','detalhes'],'central');
const categorias={agenda:'Minha agenda',horarios:'Horários de atendimento',locais:'Locais de atendimento',disponibilidade:'Disponibilidade',config:'Configurações'};
const locaisTipo={academia:'Academia',condominio:'Condomínio',residencia:'Residência',externo:'Espaço externo',online:'Online',outro:'Outro'};
const tipos={atendimento:'Atendimento',bloqueio:'Bloqueado',disponibilidade:'Disponível'};
const situacoes={programado:'Programado',cancelado:'Cancelado',realizado:'Realizado'};
let fuso='America/Sao_Paulo', hoje, data, locais=[], contratos=[];
const criar=(tag, props={}, pai=area)=>{
  const no=document.createElement(tag);
  for(const [chave,valor] of Object.entries(props)){
    if(chave==='texto') no.textContent=valor;
    else if(chave.startsWith('aria-'))no.setAttribute(chave,valor);
    else no[chave]=valor;
  }
  pai.append(no);
  return no;
};
const url=(tela, extras={})=>{
  const p=new URLSearchParams({tela,vista:janela,data,...extras});
  return './wand-agenda.html?'+p;
};
const link=(texto, destino, pai, classe='secondary')=>criar('a',{texto,href:destino,className:'button '+classe},pai);
const titulo=texto=>{document.querySelector('[data-wand-heading]').textContent=texto;};
const textodata=(dia,opcoes={day:'numeric',month:'short',weekday:'short'})=>new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',...opcoes}).format(new Date(dia+'T00:00:00Z'));
function campo(pai,texto,tag,opcoes){
  return criar(tag,opcoes,criar('label',{texto},pai));
}
function selecionar(pai,texto,opcoes,valor, attrs={}){
  const select=campo(pai,texto,'select',attrs);
  for(const [key,label] of Object.entries(opcoes))criar('option',{value:key,texto:label},select);
  select.value=valor;
  return select;
}
const dados=resultado=>{if(resultado.error)throw Error(resultado.error.message);return resultado.data;};
const carregarLocais=async()=>{locais=dados(await db.from('wand_agenda_locais').select('*').order('nome'));};
const carregarContratos=async()=>{contratos=dados(await db.rpc('wand_agenda_contratos'));};
const localPorId=id=>locais.find(x=>x.id===id);
function listaLocais(){
  titulo(categorias.locais);
  for(const l of [null,...locais]){
    const form=criar('form',{className:'card'});
    criar('h2',{texto:l?.nome||'Novo local'},form);
    const nome=campo(form,'Nome (obrigatório)','input',{required:true,maxLength:100,placeholder:'Ex.: Academia do condomínio',value:l?.nome||''});
    const tipo=selecionar(form,'Tipo',locaisTipo,l?.tipo||'academia');
    const endereco=campo(form,'Endereço (opcional)','input',{maxLength:300,placeholder:'Ex.: Rua, número e bairro',value:l?.endereco||''});
    const notas=campo(form,'Observações (opcional)','textarea',{maxLength:500,placeholder:'Ex.: Acesso pela portaria principal',value:l?.observacoes||''});
    const cor=campo(form,'Cor de identificação','input',{type:'color',value:l?.cor||'#c79b41'});
    const ativo=campo(form,'Disponível para novos horários','input',{type:'checkbox',checked:l?.ativo??true});
    salvar(form,'Salvar local',async()=>dados(await db.rpc('wand_agenda_local',{p_id:l?.id||null,p_nome:nome.value,p_tipo:tipo.value,p_endereco:endereco.value,p_observacoes:notas.value,p_cor:cor.value,p_ativo:ativo.checked})),categorias.locais,url('locais'));
  }
}
function salvar(form, acao, executar, destino, href){
  const button=criar('button',{texto:acao,type:'submit',className:'primary'},form);
  const aviso=criar('p',{'aria-live':'polite'},form);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(button.disabled)return;
    button.disabled=true;
    aviso.textContent='Salvando…';
    try{
      await executar();
      await window.wandMostrarConclusao(destino+' atualizado.',{fullscreen:true,botao:'Concluir'});
      location.assign(href);
    }catch(error){aviso.textContent=error.message||'Não foi possível salvar. Confira os campos.';}
    finally{button.disabled=false;}
  };
}
async function calendario(disponibilidade=false){
  titulo(categorias[secao]);
  const barra=criar('div',{className:'wand-actions'});
  if(secao==='horarios'){
    link('Novo atendimento',url('editar',{origem:'horarios'}),barra,'primary');
    await carregarContratos();
    const caixa=criar('details',{className:'card'});
    criar('summary',{texto:'Configurar a partir de contrato ativo'},caixa);
    if(!contratos.length)criar('p',{texto:'Nenhum contrato ativo sob sua responsabilidade.'},caixa);
    for(const c of contratos){
      if(c.importado){criar('p',{texto:c.nome+' · configuração já registrada'},caixa);continue;}
      const acoes=criar('div',{className:'wand-actions'},caixa);
      link('Revisar horários de '+c.nome,url('editar',{contrato:c.id,origem:'horarios'}),acoes);
    }
  }
  if(disponibilidade){
    link('Adicionar horário livre',url('editar',{tipo:'disponibilidade',origem:'disponibilidade'}),barra,'primary');
    link('Adicionar bloqueio ou férias',url('editar',{tipo:'bloqueio',origem:'disponibilidade'}),barra);
  }
  const seletor=selecionar(barra,'Visualização',{dia:'Diária',semana:'Semanal',mes:'Mensal'},janela);
  seletor.onchange=()=>location.assign(url(secao,{vista:seletor.value}));
  const escolha=campo(barra,'Data','input',{type:'date',value:data});
  escolha.onchange=()=>{if(dataValida(escolha.value))location.assign(url(secao,{data:escolha.value}));};
  link('Período anterior',url(secao,{data:moverPeriodo(data,janela,-1)}),barra);
  link('Hoje',url(secao,{data:hoje}),barra);
  link('Próximo período',url(secao,{data:moverPeriodo(data,janela,1)}),barra);
  const [inicio,fim]=intervalo(data,janela);
  const consulta=await db.from('wand_agenda_regras').select('id,serie,tipo,titulo,modalidade,local_id,inicio,fim,hora,termina,situacao')
    .lte('inicio',fim).or('fim.is.null,fim.gte.'+inicio).neq('situacao','cancelado').order('hora').limit(1000);
  const regras=dados(consulta);
  if(regras.length>=1000)throw Error('Há muitos horários neste período. Consulte a visualização diária.');
  const grade=criar('div',{className:'agenda-grade'});
  for(let dia=inicio;dia<=fim;dia=somarDias(dia,1)){
    const coluna=criar('section',{className:'card'},grade);
    criar('h2',{texto:textodata(dia)},coluna);
    const ocorrencias=regras.filter(r=>ocorre(r,dia));
    if(!ocorrencias.length)criar('small',{texto:'Sem horários registrados'},coluna);
    for(const r of ocorrencias){
      const local=localPorId(r.local_id);
      const a=link(r.hora.slice(0,5)+'–'+r.termina.slice(0,5)+' '+r.titulo,url('detalhes',{id:r.id,dia,origem:secao}),coluna,'agenda-evento');
      if(local)a.style.setProperty('--agenda-cor',local.cor);
      criar('small',{texto:[tipos[r.tipo],r.tipo==='atendimento'?situacoes[r.situacao]:'',local?.nome,r.modalidade].filter(Boolean).join(' · ')},a);
    }
  }
}
async function regra(){
  const id=qs.get('id');
  if(!/^[0-9a-f-]{36}$/i.test(id||''))return null;
  return dados(await db.from('wand_agenda_regras').select('*').eq('id',id).maybeSingle());
}
async function detalhes(){
  const r=await regra();
  const dia=qs.get('dia');
  if(!r||!dataValida(dia)||!ocorre(r,dia))throw Error('Horário indisponível.');
  titulo(r.titulo);
  const painel=criar('section',{className:'card'});
  criar('p',{texto:textodata(dia)+' · '+r.hora.slice(0,5)+'–'+r.termina.slice(0,5)},painel);
  criar('p',{texto:[tipos[r.tipo],situacoes[r.situacao],localPorId(r.local_id)?.nome,r.modalidade].filter(Boolean).join(' · ')},painel);
  criar('p',{texto:r.inicio===r.fim?'Avulso':r.fim?'Recorrente até '+textodata(r.fim):'Recorrente contínuo'},painel);
  if(dia>=hoje&&r.situacao==='programado')link('Editar horário',url('editar',{id:r.id,dia,origem:qs.get('origem')||'agenda'}),painel,'primary');
}
async function editar(){
  const r=await regra();
  if(qs.has('id')&&!r)throw Error('Horário indisponível.');
  const tipo=r?.tipo||normalizar(qs.get('tipo'),['atendimento','bloqueio','disponibilidade'],'atendimento');
  if(tipo==='atendimento')await carregarContratos();
  const c=contratos.find(x=>x.id===qs.get('contrato')&&!x.importado);
  if(qs.has('contrato')&&!c)throw Error('Contrato indisponível ou já configurado.');
  const occ=qs.get('dia');
  if(r&&(!dataValida(occ)||!ocorre(r,occ)||occ<hoje))throw Error('Escolha um horário futuro.');
  const serie=r?.serie||crypto.randomUUID();
  titulo((r?'Editar ':'Novo horário · ')+tipos[tipo]);
  const form=criar('form',{className:'card'});
  if(c)criar('p',{texto:'Revise o contrato de '+c.nome+'. Salvaremos horários apenas após sua confirmação.'},form);
  if(c)criar('p',{texto:[c.modalidade,c.plano,c.frequencia?c.frequencia+' vezes por semana':null,c.duracao?c.duracao+' min':null].filter(Boolean).join(' · ')},form);
  if(c?.condicoes||c?.descricao)criar('p',{texto:c.condicoes||c.descricao},form);
  const nome=campo(form,'Título (obrigatório)','input',{required:true,maxLength:120,value:r?.titulo||c?.nome||'',placeholder:tipo==='atendimento'?'Ex.: Ana ou Grupo da manhã':'Ex.: Férias ou expediente'});
  const participantes=[];
  let modo;
  if(tipo==='atendimento'){
    const pessoas=criar('fieldset',{className:'agenda-pessoas'},form);
    criar('legend',{texto:'Participantes com contrato ativo'},pessoas);
    for(const contrato of contratos){
      const check=campo(pessoas,contrato.nome+' · '+contrato.modalidade,'input',{type:'checkbox',value:contrato.id,checked:r?.contratos.includes(contrato.id)||c?.id===contrato.id});
      participantes.push(check);
    }
    if(!contratos.length)criar('p',{texto:'Ative um contrato de aluno sob sua responsabilidade para registrar um atendimento.'},pessoas);
    modo=campo(form,'Modalidade','input',{value:r?.modalidade||c?.modalidade||'',maxLength:150,placeholder:'Ex.: Personal presencial'});
  }
  const destino=tipo==='atendimento'?'horarios':'disponibilidade';
  const local=selecionar(form,'Local (opcional)',{'':'Selecione',...Object.fromEntries(locais.filter(l=>l.ativo||l.id===r?.local_id).map(l=>[l.id,l.nome]))},r?.local_id||'');
  const escopo=r?selecionar(form,'Aplicar alterações',{ocorrencia:'Somente este dia',futuros:'Este dia e os futuros',serie:'Toda a recorrência futura'},'ocorrencia'):null;
  const repeticao=selecionar(form,'Repetição',{avulso:'Avulso',semanal:'Semanal até uma data',continua:'Semanal contínuo'},'avulso');
  const inicio=campo(form,'Data de início','input',{type:'date',min:hoje,value:r?occ:data>=hoje?data:hoje,required:true});
  const fim=campo(form,'Data de término','input',{type:'date'});
  const horario=campo(form,'Horário inicial','input',{type:'time',required:true,value:r?.hora.slice(0,5)||''});
  const duracao=campo(form,'Duração em minutos','input',{type:'number',id:'agenda-duracao',min:1,max:1440,step:1,required:true,value:r?String(minutos(r.hora,r.termina)):String(c?.duracao||'')});
  escolhasNumericas(duracao,[30,45,50,60,90],n=>n+' minutos')();
  const agendaBox=criar('fieldset',{},form);
  agendaBox.setAttribute('data-agenda','');
  criar('legend',{texto:'Dias e horários da recorrência'},agendaBox);
  const agenda=montarAgenda(agendaBox,null);
  const agendaContrato=lerCondicoes(c?.condicoes);
  if(agendaContrato.dias||agendaContrato.horarios){
    agenda.carregar({dias:agendaContrato.dias,horarios:agendaContrato.horarios});
    if(/^([01]\d|2[0-3]):[0-5]\d$/.test(agendaContrato.horarios))horario.value=agendaContrato.horarios;
    if(/\d{2}:\d{2}/.test(agendaContrato.horarios)&&diasSemana.some(d=>agendaContrato.dias.includes(d)))repeticao.value='semanal';
  }
  if(r){
    const nomeDia=diasSemana[(diaSemana(occ)+6)%7];
    agenda.carregar({dias:nomeDia,horarios:r.hora.slice(0,5)});
    if(r.fim&&r.fim>=occ)fim.value=r.fim;
  }
  let diasSerie=[];
  if(r && r.inicio!==r.fim){
    diasSerie=dados(await db.from('wand_agenda_regras').select('inicio,fim,hora,termina').eq('serie',r.serie)
      .eq('situacao','programado').or('fim.is.null,fim.gte.'+occ).order('inicio'));
  }
  const preencherRecorrencia=()=>{
    if(!diasSerie.length)return;
    const dias=new Map();
    for(const x of diasSerie){
      if(x.fim===x.inicio)continue;
      const nome=diasSemana[(diaSemana(x.inicio)+6)%7];
      if(!dias.has(nome))dias.set(nome,x.hora.slice(0,5));
    }
    if(dias.size)agenda.carregar({dias:[...dias.keys()].join(', '),horarios:[...dias].map(([dia,hora])=>dia+' '+hora).join('; ')});
    repeticao.value=r.fim?'semanal':'continua';
  };
  const refletir=()=>{
    if(escopo?.value==='ocorrencia')repeticao.value='avulso';
    repeticao.disabled=escopo?.value==='ocorrencia';
    fim.closest('label').hidden=repeticao.value!=='semanal';
    fim.required=repeticao.value==='semanal';
    agendaBox.hidden=repeticao.value==='avulso';
    for(const input of agendaBox.querySelectorAll('input,select'))input.disabled=agendaBox.hidden;
    horario.required=agendaBox.hidden;
    horario.closest('label').hidden=!agendaBox.hidden;
  };
  if(escopo)escopo.onchange=()=>{if(escopo.value!=='ocorrencia')preencherRecorrencia();refletir();};
  repeticao.onchange=refletir;
  refletir();
  salvar(form,'Salvar horário',async()=>{
    const horarios=[];
    if(agendaBox.hidden)horarios.push({inicio:inicio.value,fim:inicio.value,hora:horario.value,termina:horaFinal(horario.value,duracao.value)});
    else{
      const escolha=agenda.valores();
      const dias=escolha.dias.split(',').map(d=>diasSemana.indexOf(d.trim())).filter(d=>d>=0);
      const horas=new Map(escolha.horarios.split('; ').map(linha=>linha.split(' ')));
      for(const d of dias){
        const dia=somarDias(inicio.value,((d+1)%7-diaSemana(inicio.value)+7)%7);
        const hora=horas.get(diasSemana[d])||escolha.horarios;
        horarios.push({inicio:dia,fim:fim.required?fim.value:null,hora,termina:horaFinal(hora,duracao.value)});
      }
    }
    if(!horarios.length||horarios.some(x=>!x.termina))throw Error('Selecione os dias e informe horários concretos com duração dentro do mesmo dia.');
    const escolhidos=participantes.filter(x=>x.checked).map(x=>x.value);
    if(tipo==='atendimento'&&!escolhidos.length)throw Error('Selecione pelo menos um participante.');
    if(!await window.wandConfirmarAcao('Salvar horário','Confirme os participantes, os dias e os horários. Os conflitos serão verificados antes de gravar.','Salvar'))throw Error('Alteração cancelada. Você pode continuar editando.');
    return dados(await db.rpc('wand_agenda_gravar',{p_serie:serie,p_tipo:tipo,p_titulo:nome.value,p_modalidade:modo?.value||null,p_local:local.value||null,p_contratos:escolhidos,p_importacao:c?.id||null,p_horarios:horarios,p_editar:r?.id||null,p_escopo:escopo?.value||null,p_ocorrencia:r?occ:null}));
  },tipos[tipo],url(destino));
}
function minutos(a,b){
  const ler=x=>{const [h,m]=x.split(':').map(Number);return h*60+m;};
  return ler(b)-ler(a);
}
function config(){
  titulo(categorias.config);
  const form=criar('form',{className:'card'});
  criar('p',{texto:'Os horários são exibidos no fuso do profissional. Uma agenda em uso mantém o fuso para preservar seus horários.'},form);
  const campoFuso=campo(form,'Fuso IANA (obrigatório)','input',{required:true,value:fuso,placeholder:'Ex.: America/Sao_Paulo'});
  salvar(form,'Salvar configuração',async()=>dados(await db.rpc('wand_agenda_fuso',{p_fuso:campoFuso.value.trim()})),categorias.config,url('config'));
}

try{
  const {data:{user}}=await db.auth.getUser();
  if(!user)location.replace('./login.html');
  else{
    if(!dados(await db.rpc('wand_agenda_profissional')))throw Error('Acesso restrito ao WandCoach.');
    const conf=dados(await db.from('wand_agenda_config').select('fuso').maybeSingle());
    if(conf)fuso=conf.fuso;
    const partes=new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts();
    const parcela=tipo=>partes.find(p=>p.type===tipo).value;
    hoje=[parcela('year'),parcela('month'),parcela('day')].join('-');
    data=dataValida(qs.get('data'))?qs.get('data'):hoje;
    status.textContent='';
    area.hidden=false;
    if(secao!=='central'){
      document.body.dataset.wandLevel='2';
      voltar.href=qs.has('origem')?url(normalizar(qs.get('origem'),['agenda','horarios','disponibilidade'],'agenda')):'./wand-agenda.html';
      voltar.textContent='Voltar';
    }
    if(secao==='central'){
      const menu=criar('nav',{className:'wand-primary-menu'});
      for(const [rota,nome] of Object.entries(categorias)){
        const a=link(nome,url(rota),menu,'primary');
        a.setAttribute('data-wand-route-card','');
        a.classList.add('wand-primary-row');
      }
    }else if(secao==='config')config();
    else{
      await carregarLocais();
      if(secao==='locais')listaLocais();
      else if(secao==='editar')await editar();
      else if(secao==='detalhes')await detalhes();
      else await calendario(secao==='disponibilidade');
    }
  }
}catch(error){status.textContent=error.message||'Não foi possível abrir a WAND AGENDA.';}
