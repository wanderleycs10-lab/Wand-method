import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const logoEmail='https://www.wandmethod.com.br/wand-logo-completa-oficial.png';
const productionOrigin="https://wandmethod.com.br";
const stagingHost="kcusxtfvcwqdflszqjes.supabase.co";
const origemQA="https://wand-method-homologacao.pages.dev";
const propostaReparoQA="adcd0967-2fed-412e-ae48-365cf5f4c5ea";
function stagingOrigin(value:string|undefined){
 return !value||value===origemQA ? origemQA : null;
}
function classificarRedirect(link:string|undefined,destino:string){
 try{
  const retorno=new URL(new URL(link ?? "").searchParams.get("redirect_to") ?? "");
  if(["localhost","127.0.0.1","[::1]"].includes(retorno.hostname))return "local";
  return retorno.origin===new URL(destino).origin ? "oficial" : "outra_origem";
 }catch{return "indisponivel";}
}
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...cors}});
const hex=(b:Uint8Array)=>Array.from(b).map(x=>x.toString(16).padStart(2,"0")).join("");
const random=(n=32)=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))));
const valid=(s:string)=>/^[0-9a-f-]{36}$/i.test(s);
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const errorMessage=(x:unknown)=>x instanceof Error?x.message:String(x);
async function prepararConvite(db:ReturnType<typeof createClient>,alunoId:number,propostaId:string,email:string,nome:string,canal:"email"|"whatsapp",resend:string|undefined,from:string|undefined,origin:string,emailEntrega=email,chaveEnvio?:string){
 const destino=origin+"/criar-senha.html";
 const {data:aluno,error:alunoErro}=await db.from("alunos").select("id,user_id,email").eq("id",alunoId).maybeSingle();
 if(alunoErro||!aluno||String(aluno.email||"").trim().toLowerCase()!==email)return {error:"E-mail do cadastro não corresponde ao contrato",status:409};
 const existente=Boolean(aluno.user_id);
 const tipo=existente?"recovery":"invite";
 const {data:linkData,error:linkError}=await db.auth.admin.generateLink({type:tipo,email,options:{redirectTo:destino,data:{nome_completo:nome}}});
 if(linkError||!linkData?.properties?.hashed_token||!linkData.user?.id){console.error("Falha ao gerar convite");return {error:"Não foi possível preparar o convite de acesso",status:502}}
 const uid=linkData.user.id;
 if(existente&&aluno.user_id!==uid)return {error:"Conta vinculada não corresponde ao e-mail",status:409};
 if(!existente){const {error:up}=await db.from("alunos").update({user_id:uid}).eq("id",alunoId).is("user_id",null);if(up){console.error("Falha ao vincular conta",up.message);return {error:"Não foi possível vincular a conta ao cadastro",status:500}}}
 const token=linkData.properties.hashed_token;
 if(!/^[a-f0-9]{32,128}$/i.test(token))return {error:"Token de convite inválido",status:502};
 const url=destino+"#"+new URLSearchParams({token_hash:token,type:tipo});
 const redirectAuth=classificarRedirect(linkData.properties.action_link,destino);
 const {error:trackError}=await db.from("wand_convites_acesso").upsert({aluno_id:alunoId,proposta_id:propostaId,email_destino:emailEntrega,auth_uid:uid,status:"pendente",atualizado_em:new Date().toISOString()},{onConflict:"aluno_id"});
 if(trackError){console.error("Falha ao registrar convite",trackError.message);return {error:"Não foi possível registrar o convite",status:500}}
 if(canal==="whatsapp")return {ok:true,url,email};
 if(!resend||!from)return {error:"E-mail de convite não configurado",status:503};
 const primeiro=esc(nome.trim().split(/\s+/)[0]||"aluno");
 const html='<div style="background:#0e0e0e;color:#f4e8d1;padding:36px 24px;font-family:Arial,sans-serif;max-width:620px;margin:auto"><img src="'+logoEmail+'" width="340" alt="WAND METHOD — Personal Training &amp; Consultoria Fitness" style="display:block;width:100%;max-width:340px;height:auto;margin:0 auto 24px;border:0"><h2 style="color:#f2d48f">Seu primeiro acesso está pronto</h2><p>Olá, '+primeiro+'!</p><p>Seu contrato foi aceito. Agora você pode definir sua senha e preparar seu acesso à plataforma WAND METHOD.</p><p>Seu login será o e-mail cadastrado. A senha será escolhida por você, em uma página segura.</p><table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:32px auto"><tr><td bgcolor="#d9ad48" style="background-color:#d9ad48;background-image:linear-gradient(115deg,#ad761b 0%,#e9b744 30%,#ffe6a3 50%,#e8b43e 72%,#ae761c 100%);border:1px solid #f5d58b;border-top:3px solid #fff0c1;border-bottom:3px solid #95641a;border-radius:12px;box-shadow:0 5px 12px rgba(0,0,0,.35);text-align:center"><a href="'+esc(url)+'" style="display:block;padding:17px 25px;color:#171109;font-size:15px;font-weight:bold;text-decoration:none">CRIAR MINHA SENHA</a></td></tr></table><p>O acesso aos treinos depende da confirmação de pagamento e da ativação pelo treinador.</p><p style="font-size:12px;color:#bcae90">Se você não reconhece esta solicitação, ignore a mensagem. Não compartilhe este link.</p></div>';
 const headers:Record<string,string>={"Authorization":"Bearer "+resend,"Content-Type":"application/json"};
 if(chaveEnvio)headers["Idempotency-Key"]=chaveEnvio;
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers,signal:AbortSignal.timeout(10000),body:JSON.stringify({from,to:[emailEntrega],subject:"WAND METHOD — crie sua senha de acesso",html})});
 if(!response.ok){console.error("Falha no envio de convite",response.status);return {error:"Não foi possível enviar o convite por e-mail",status:502}}
 const {error:erroRegistro}=await db.from("wand_convites_acesso").update({status:"enviado",enviado_em:new Date().toISOString(),erro_ultimo_envio:null}).eq("aluno_id",alunoId);
 if(erroRegistro)return {error:"Provedor aceitou o convite, mas o registro precisa de conferência",status:500};
 return {ok:true,redirectAuth};
}

Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"Método não permitido"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),resend=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("WAND_EMAIL_FROM");
 if(!url||!key)return json({error:"Serviço indisponível"},503);
 const isStaging=new URL(url).hostname===stagingHost;
 const origin=isStaging?stagingOrigin(Deno.env.get("WAND_QA_APP_ORIGIN")):productionOrigin;
 const destinoQA=Deno.env.get("WAND_QA_EMAIL_DESTINO")?.trim().toLowerCase();
 if(!origin||(isStaging&&(!destinoQA||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destinoQA))))return json({error:"Entrega de homologação não configurada"},503);
 const destinoPermitido=(email:string)=>!isStaging||email.trim().toLowerCase()===destinoQA;
 const db=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
 async function entregaPara(identidade:string, alunoId:number) {
  if(destinoPermitido(identidade))return identidade;
  if(!isStaging||identidade!=="qa-comercial-27fcdca@wand.test")return null;
  const {data,error}=await db.rpc("wand_qa_fixture_comercial",{p_identidade:identidade,p_aluno_id:alunoId,p_solicitacao_id:null});
  return !error&&data===true ? (destinoQA ?? null) : null;
 }

 let input:Record<string,unknown>;
 try{input=await req.json()}catch{return json({error:"Dados inválidos"},400)}
 const action=String(input.action||"enviar");
 const id=String(input.proposta_id||"");
 if(!valid(id))return json({error:"Proposta inválida"},400);
 try{
  if(action==="qa_reemitir_primeiro_acesso"){
   if(!isStaging||id!==propostaReparoQA)return json({},403);
   const bearer=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
   if(!bearer)return json({},401);
   const {data:autorizado,error:erroAuth}=await db.rpc("wand_qa_cron_autorizado",{p_segredo:bearer});
   if(erroAuth||autorizado!==true)return json({},403);
   if(!resend||!from||!destinoQA)return json({},503);
   const {data:conta}=await db.from("alunos").select("id,user_id,email,nome_completo").eq("id",10).maybeSingle();
   const {data:proposta}=await db.from("wand_propostas").select("id,aluno_id,status").eq("id",id).maybeSingle();
   if(!conta?.user_id||conta.email!=="qa-comercial-27fcdca@wand.test"||proposta?.aluno_id!==conta.id||proposta.status!=="aceita")
    return json({},409);
   const entrega=await entregaPara(conta.email,conta.id);
   if(entrega!==destinoQA)return json({},403);
   const {data:reserva,error:erroReserva}=await db.from("wand_convites_acesso").update({status:"pendente"})
    .eq("aluno_id",conta.id).eq("proposta_id",id).eq("auth_uid",conta.user_id).eq("status","enviado")
    .is("configurado_em",null).eq("enviado_em","2026-12-04T00:33:45.190Z").select("aluno_id").maybeSingle();
   if(erroReserva||!reserva)return json({error:"Convite já processado ou em conferência"},409);
   const result=await prepararConvite(db,conta.id,id,conta.email,conta.nome_completo,"email",resend,from,origin,entrega,"wand-qa-reparo-primeiro-acesso-20261204");
   return result.ok ? json({ok:true,redirect_auth:result.redirectAuth}) : json({error:result.error},result.status||500);
  }
  if(action==="convite_whatsapp"||action==="reenviar_convite"){
   const auth=req.headers.get("Authorization")||"";
   if(!auth.startsWith("Bearer "))return json({error:"Sessão necessária"},401);
   const {data:{user},error:authError}=await db.auth.getUser(auth.slice(7));
   if(authError||!user)return json({error:"Sessão inválida"},401);
   const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
   if(profile?.role!=="admin")return json({error:"Acesso não autorizado"},403);
   const {data:prop}=await db.from("wand_propostas").select("id,aluno_id,status").eq("id",id).maybeSingle();
   if(!prop||prop.status!=="aceita")return json({error:"Contrato ainda não aceito"},409);
   const {data:aluno}=await db.from("alunos").select("nome_completo,email").eq("id",prop.aluno_id).maybeSingle();
   const email=String(aluno?.email||"").trim().toLowerCase();
   if(!email)return json({error:"Aluno sem e-mail"},422);
   if(isStaging&&action==="convite_whatsapp")return json({error:"Canal desativado em homologação"},403);
   const entrega=await entregaPara(email,prop.aluno_id);
   if(!entrega)return json({error:"Destinatário de homologação não autorizado"},403);
   const result=await prepararConvite(db,prop.aluno_id,id,email,String(aluno?.nome_completo||""),action==="convite_whatsapp"?"whatsapp":"email",resend,from,origin,entrega);
   if(!result.ok)return json({error:result.error},result.status||500);
   return json(action==="convite_whatsapp"?{ok:true,url:result.url,email}:{ok:true,message:"Convite enviado por e-mail"});
  }
  if(action==="enviar"){
   const auth=req.headers.get("Authorization")||"";
   if(!auth.startsWith("Bearer "))return json({error:"Sessão necessária"},401);
   const {data:{user},error}=await db.auth.getUser(auth.slice(7));
   if(error||!user)return json({error:"Sessão inválida"},401);
   const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
   if(profile?.role!=="admin")return json({error:"Acesso não autorizado"},403);
   const {data:p,error:proposalError}=await db.from("wand_propostas").select("id,aluno_id,status").eq("id",id).maybeSingle();
   if(proposalError){console.error("Erro ao consultar proposta",proposalError.code,proposalError.message);return json({error:"Falha ao consultar a proposta no banco ("+(proposalError.code||"desconhecido")+")"},500)}
   if(!p)return json({error:"Proposta não localizada no banco consultado pela função"},404);
   if(p.status!=="enviada")return json({error:"Proposta com status incompatível para envio"},409);
   const {data:aluno}=await db.from("alunos").select("nome_completo,email").eq("id",p.aluno_id).maybeSingle();
   const email=String(aluno?.email||"").trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Interessado sem e-mail válido"},422);
   const entrega=await entregaPara(email,p.aluno_id);
   if(!entrega)return json({error:"Destinatário de homologação não autorizado"},403);
   if(!resend||!from)return json({error:"Envio por e-mail não configurado"},503);
   const {data:reserva,error:erroReserva}=await db.rpc("wand_reservar_envio_contrato",{p_id:id});
   if(erroReserva)return json({error:"Não foi possível reservar o envio"},500);
   if(reserva==="confirmado")return json({ok:true,confirmado:true,reaproveitado:true});
   if(reserva!=="reservado")return json({error:"Envio em conferência. Verifique o histórico antes de tentar novamente."},409);
   const liberar=()=>db.from("wand_envios_contrato").delete().eq("proposta_id",id);
   const token=random(),tokenHash=await hash(token);
   const {error:saveError}=await db.from("wand_contrato_verificacoes").upsert({proposta_id:id,email_destino:entrega,acesso_hash:tokenHash,acesso_expira_em:new Date(Date.now()+7*86400000).toISOString(),acesso_utilizado_em:null,codigo_hash:null,codigo_expira_em:null,codigo_tentativas:0,codigo_enviado_em:null,atualizado_em:new Date().toISOString()},{onConflict:"proposta_id"});
   if(saveError){await liberar();console.error("Erro ao registrar link",saveError.message);return json({error:"Não foi possível preparar o acesso seguro"},500)}
   const link=origin+"/contrato-aceite.html?proposta="+encodeURIComponent(id)+"&chave="+token;
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+resend,"Content-Type":"application/json","Idempotency-Key":"wand-contrato-"+id},signal:AbortSignal.timeout(10000),body:JSON.stringify({from,to:[entrega],subject:"Sua proposta WAND METHOD está disponível, "+(String(aluno?.nome_completo||"").trim().split(/\s+/)[0]||"aluno"),html:`<!doctype html><html lang="pt-BR"><body style="margin:0;padding:0;background:#0b0b0b;font-family:Arial,Helvetica,sans-serif;color:#f5f0e5"><div style="display:none;font-size:1px;color:#0b0b0b;max-height:0;overflow:hidden">Sua jornada de treinamento personalizado começa com uma escolha. Conheça sua proposta WAND METHOD.</div><table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#0b0b0b;padding:30px 12px"><tr><td align="center"><table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background:#101010;border:1px solid #b78c42;border-radius:16px;overflow:hidden"><tr><td align="center" style="padding:35px 28px 24px;background:#15120d;border-bottom:1px solid #80602d"><img src="${origin}/wand-logo-completa-oficial.png" width="340" alt="WAND METHOD — Personal Training &amp; Consultoria Fitness" style="display:block;width:100%;max-width:340px;height:auto;margin:0 auto 24px;border:0"></td></tr><tr><td style="padding:34px 32px 28px"><p style="font-size:15px;color:#e5c078;margin:0 0 14px;font-weight:bold">UMA NOVA ETAPA COMEÇA AQUI</p><h1 style="font-size:25px;line-height:1.3;color:#fff3d6;margin:0 0 22px">Olá, ${esc(String(aluno?.nome_completo||"").trim().split(/\s+/)[0]||"tudo bem")}!</h1><p style="font-size:16px;line-height:1.75;color:#eee5d5;margin:0 0 18px">Você está a um passo de começar uma experiência de treinamento pensada para respeitar sua individualidade, seus objetivos e sua evolução.</p><p style="font-size:16px;line-height:1.75;color:#eee5d5;margin:0 0 18px">No <strong style="color:#e9c577">WAND METHOD</strong>, acreditamos que treinar vai além de seguir exercícios: é contar com planejamento, acompanhamento profissional e atenção aos detalhes para construir uma rotina com propósito.</p><p style="font-size:16px;line-height:1.75;color:#eee5d5;margin:0 0 25px">Sua proposta personalizada já está disponível. Reserve alguns minutos para conhecer as condições do serviço e, se estiver de acordo, confirmar sua decisão com segurança.</p><table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="padding:9px 0 26px"><table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:32px auto"><tr><td bgcolor="#d9ad48" style="background-color:#d9ad48;background-image:linear-gradient(115deg,#ad761b 0%,#e9b744 30%,#ffe6a3 50%,#e8b43e 72%,#ae761c 100%);border:1px solid #f5d58b;border-top:3px solid #fff0c1;border-bottom:3px solid #95641a;border-radius:12px;box-shadow:0 5px 12px rgba(0,0,0,.35);text-align:center"><a href="${link}" style="display:block;padding:17px 25px;color:#171109;font-size:15px;font-weight:bold;text-decoration:none">VISUALIZAR MINHA PROPOSTA</a></td></tr></table></td></tr></table><div style="border-top:1px solid #66512d;padding-top:20px"><p style="font-size:14px;line-height:1.7;color:#d6c6a8;margin:0 0 10px"><strong style="color:#edcb83">Sua segurança é importante.</strong> Para consultar o documento, você receberá um código de confirmação no e-mail cadastrado.</p><p style="font-size:13px;line-height:1.6;color:#c8b898;margin:0">O link é individual, expira em 7 dias e não deve ser compartilhado. A leitura da proposta não significa aceite automático.</p></div><p style="font-size:15px;line-height:1.7;color:#f0e2c6;margin:27px 0 0">Será um prazer acompanhar você nessa jornada.<br><strong style="color:#e6bf6d">Equipe WAND METHOD</strong></p></td></tr><tr><td align="center" style="background:#0a0a0a;padding:21px 25px;border-top:1px solid #584425;color:#ab9c81;font-size:12px;line-height:1.7">WAND METHOD · Atendimento profissional e personalizado<br>Este e-mail foi enviado porque uma proposta foi preparada para você.<br>Se não reconhece esta solicitação, desconsidere a mensagem.</td></tr></table></td></tr></table></body></html>`})});
   if(!response.ok){
    if(response.status>=400&&response.status<500&&![408,409].includes(response.status))await liberar();
    console.error("Resend falhou",response.status);
    return json({error:"O provedor não confirmou o envio. Confira o histórico antes de reenviar."},502);
   }
   const {error:marked}=await db.from("wand_propostas").update({email_enviado_em:new Date().toISOString()}).eq("id",id);
   if(marked){console.error("E-mail entregue ao provedor, mas falhou registro do envio",marked.message);return json({error:"E-mail encaminhado, mas o histórico não foi atualizado. Verifique antes de reenviar."},500)}
   return json({ok:true,confirmado:true,message:"Envio aceito pelo provedor"});
  }
  const token=String(input.chave||"");
  if(!/^[a-f0-9]{64}$/.test(token))return json({error:"Link inválido ou incompleto"},400);
  const {data:v,error:ve}=await db.from("wand_contrato_verificacoes").select("*").eq("proposta_id",id).maybeSingle();
  if(ve||!v||v.acesso_hash!==await hash(token)||!v.acesso_expira_em||new Date(v.acesso_expira_em).getTime()<Date.now()||v.acesso_utilizado_em)return json({error:"Link inválido ou expirado. Solicite um novo envio."},403);
  const {data:p}=await db.from("wand_propostas").select("id,status,modalidade,plano,mensalidade,total,documento_texto,documento_sha256,versao_contrato").eq("id",id).maybeSingle();
  if(!p||p.status!=="enviada")return json({error:"Proposta não disponível para decisão"},409);
  if(action==="solicitar_codigo"){
   if(!destinoPermitido(v.email_destino))return json({error:"Destinatário de homologação não autorizado"},403);
   if(!resend||!from)return json({error:"Serviço de e-mail indisponível"},503);
   if(v.codigo_enviado_em&&Date.now()-new Date(v.codigo_enviado_em).getTime()<60000)return json({error:"Aguarde 1 minuto antes de pedir outro código"},429);
   const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");
   const now=new Date();
   const {error:ue}=await db.from("wand_contrato_verificacoes").update({codigo_hash:await hash(token+":"+code),codigo_expira_em:new Date(Date.now()+10*60000).toISOString(),codigo_tentativas:0,codigo_enviado_em:now.toISOString(),atualizado_em:now.toISOString()}).eq("proposta_id",id).eq("acesso_hash",v.acesso_hash);
   if(ue)return json({error:"Não foi possível gerar o código"},500);
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+resend,"Content-Type":"application/json"},body:JSON.stringify({from,to:[v.email_destino],subject:"Código de confirmação — WAND METHOD",html:'<div style="font-family:Arial,sans-serif;background:#101010;color:#f5e9cf;padding:28px"><img src="'+logoEmail+'" width="340" alt="WAND METHOD — Personal Training &amp; Consultoria Fitness" style="display:block;width:100%;max-width:340px;height:auto;margin:0 auto 24px;border:0"><h2 style="color:#d8ad52">Confirmação de identidade</h2><p>Seu código para consultar o contrato é:</p><p style="font-size:32px;letter-spacing:6px;text-align:center;padding:18px;border:1px solid #a7813d;border-radius:12px;background:#161616;color:#ffe6a3"><b>'+code+'</b></p><p>Válido por 10 minutos. Não compartilhe.</p></div>'})});
   if(!response.ok){console.error("Falha no código",response.status);return json({error:"Não foi possível enviar o código"},502)}
   return json({ok:true,message:"Código enviado ao e-mail cadastrado"});
  }
  const code=String(input.codigo||"");
  if(!/^\d{6}$/.test(code))return json({error:"Informe o código de 6 dígitos"},400);
  if(!v.codigo_hash||!v.codigo_expira_em||Date.now()>new Date(v.codigo_expira_em).getTime())return json({error:"Código expirado. Solicite outro."},403);
  if(v.codigo_tentativas>=5)return json({error:"Limite de tentativas. Solicite outro código."},429);
  const {error:attemptError}=await db.from("wand_contrato_verificacoes").update({codigo_tentativas:v.codigo_tentativas+1}).eq("proposta_id",id).eq("codigo_tentativas",v.codigo_tentativas);
  if(attemptError)return json({error:"Não foi possível validar o código"},500);
  if(v.codigo_hash!==await hash(token+":"+code))return json({error:"Código incorreto"},403);
  if(action==="consultar")return json({ok:true,proposta:p});
  if(action==="decidir"){
   const aceitar=input.aceitar===true;
   if(input.aceitar!==true&&input.aceitar!==false)return json({error:"Decisão inválida"},400);
   if(aceitar&&input.consentimento!==true)return json({error:"Confirme a leitura e concordância com o contrato"},400);
   const {error:insertError}=await db.from("wand_aceites_email").insert({proposta_id:id,email_confirmado:v.email_destino,decisao:aceitar?"aceito":"recusado",versao_contrato:p.versao_contrato,documento_sha256:p.documento_sha256,agente_usuario:(req.headers.get("user-agent")||"").slice(0,500)});
   if(insertError)return json({error:"Esta proposta já teve uma decisão registrada ou houve falha no registro"},409);
   const {error:updateError}=await db.from("wand_propostas").update({status:aceitar?"aceita":"recusada",decidida_em:new Date().toISOString()}).eq("id",id).eq("status","enviada");
   if(updateError){console.error("Erro no status",updateError.message);return json({error:"Decisão registrada; contate o treinador para confirmar o status"},500)}
   await db.from("wand_contrato_verificacoes").update({acesso_utilizado_em:new Date().toISOString(),codigo_hash:null}).eq("proposta_id",id);
   if(aceitar){
    const {data:aluno}=await db.from("alunos").select("nome_completo,email").eq("id",(await db.from("wand_propostas").select("aluno_id").eq("id",id).single()).data?.aluno_id).maybeSingle();
    const email=String(aluno?.email||"").trim().toLowerCase();
    const {data:propostaAluno}=await db.from("wand_propostas").select("aluno_id").eq("id",id).single();
    const entrega=propostaAluno?.aluno_id&&email ? await entregaPara(email,propostaAluno.aluno_id) : null;
    if(entrega){
     const invite=await prepararConvite(db,propostaAluno.aluno_id,id,email,String(aluno?.nome_completo||""),"email",resend,from,origin,entrega);
     if(!invite.ok){console.error("Aceite registrado; convite pendente:",invite.error);return json({ok:true,message:"Contrato aceito e registrado. O convite de acesso ainda não pôde ser enviado; o treinador poderá reenviar."})}
    }
   }
   return json({ok:true,message:aceitar?"Contrato aceito e convite de acesso enviado":"Proposta recusada e registrada"});
  }
  return json({error:"Operação inválida"},400);
 }catch(e){console.error("Falha no fluxo de contratos",errorMessage(e));return json({error:"Erro ao processar a solicitação"},500)}
});
