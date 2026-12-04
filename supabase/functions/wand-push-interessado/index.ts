import { createClient } from 'npm:@supabase/supabase-js@2.89.0';
import webPush from 'npm:web-push@3.6.7';

const projeto = 'https://kvxdnreipuahoaostlle.supabase.co';
const origens = new Set(['https://wandmethod.com.br','https://www.wandmethod.com.br']);
const hosts = new Set(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const chaveValida = (valor: unknown) => typeof valor === 'string' && /^[a-f0-9]{64}$/.test(valor);
function endpointValido(valor: unknown) {
  if (typeof valor !== 'string' || valor.length > 2048) return false;
  try {
    const u = new URL(valor);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && !u.hash && hosts.has(u.hostname);
  } catch { return false; }
}

Deno.serve(async req => {
  const origem = req.headers.get('Origin') || '';
  const headers: Record<string,string> = { 'Cache-Control':'no-store', Vary:'Origin' };
  if (origens.has(origem)) headers['Access-Control-Allow-Origin'] = origem;
  const vazio = (status: number) => new Response(null,{status,headers});
  if (Deno.env.get('SUPABASE_URL') !== projeto) return vazio(503);
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!service || req.method !== 'POST') return vazio(405);
  if (origem && !origens.has(origem)) return vazio(403);
  if (Number(req.headers.get('Content-Length') || 0) > 6000) return vazio(413);
  const bruto = await req.text();
  if (bruto.length > 6000) return vazio(413);
  let corpo;
  try { corpo = JSON.parse(bruto); } catch { return vazio(400); }
  const db = createClient(projeto,service,{auth:{persistSession:false,autoRefreshToken:false}});
  if (corpo?.acao === 'despachar') {
    const bearer = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer || origem || !uuid.test(corpo.id || '')) return vazio(403);
    const {data: autorizado} = await db.rpc('wand_prod_cron_autorizado',{p_segredo:bearer});
    if (autorizado !== true) return vazio(403);
    const publica = Deno.env.get('VAPID_PUBLIC_KEY');
    const privada = Deno.env.get('VAPID_PRIVATE_KEY');
    const contato = Deno.env.get('VAPID_CONTACT_EMAIL');
    if (!publica || !privada || !contato) return vazio(503);
    const {data,error} = await db.rpc('wand_push_pre_reservar',{p_id:corpo.id});
    if (error) return vazio(500);
    if (!data?.length) return vazio(409);
    const {endpoint,p256dh,auth_key} = data[0];
    let estado = 'ignorada';
    if (endpointValido(endpoint)) {
      try {
        await webPush.sendNotification({endpoint,keys:{p256dh,auth:auth_key}},
          JSON.stringify({type:'wand_pre_conta',id:corpo.id}),
          {vapidDetails:{subject:'mailto:'+contato,publicKey:publica,privateKey:privada},TTL:300,timeout:8000});
        estado = 'aceita';
      } catch (erro) {
        if (![404,410].includes(Number((erro as {statusCode?:number})?.statusCode))) estado='falhou';
      }
    }
    const {error: registro}=await db.from('wand_push_pre_conta_entregas').update({estado})
      .eq('id',corpo.id).eq('estado','reservada');
    return vazio(registro ? 500 : 204);
  }
  if (!origens.has(origem) || !chaveValida(corpo?.chave)) return vazio(403);
  const base = {p_chave:corpo.chave,p_origem:origem};
  if (corpo.acao === 'resolver' && uuid.test(corpo.id || '')) {
    const {data,error} = await db.rpc('wand_push_pre_resolver',{...base,p_entrega:corpo.id});
    return error || !data ? vazio(404) : Response.json(data,{headers});
  }
  if (corpo.acao === 'revogar') {
    const {error} = await db.rpc('wand_push_pre_revogar',base);
    return vazio(error ? 500 : 204);
  }
  if (corpo.acao === 'conferir') {
    if (!endpointValido(corpo.endpoint)) return vazio(400);
    const {data,error} = await db.rpc('wand_push_pre_ativo',{...base,p_endpoint:corpo.endpoint});
    return error || data !== true ? vazio(404) : vazio(204);
  }
  if (!['inscrever','verificar_prova'].includes(corpo.acao)) return vazio(400);
  const match = typeof corpo.prova === 'string' && corpo.prova.match(/^([a-f0-9-]{36})\.([a-f0-9]{64})$/i);
  if (!match || !uuid.test(match[1])) return vazio(403);
  const {data: assinatura} = await db.rpc('wand_prod_link_assinatura',{p_id:match[1]});
  if (typeof assinatura !== 'string' || assinatura.length!==64) return vazio(403);
  const recebida = match[2].toLowerCase();
  let diferenca=0;
  for(let i=0;i<64;i++) diferenca|=assinatura.charCodeAt(i)^recebida.charCodeAt(i);
  if(diferenca) return vazio(403);
  if (corpo.acao === 'verificar_prova') {
    const {data,error} = await db.rpc('wand_push_pre_pedido',{p_prova:match[1]});
    return !error && data != null ? vazio(204) : vazio(403);
  }
  if (!endpointValido(corpo.endpoint) || typeof corpo.p256dh !== 'string' || typeof corpo.auth !== 'string') return vazio(400);
  const {data,error} = await db.rpc('wand_push_pre_inscrever',{...base,p_prova:match[1],p_endpoint:corpo.endpoint,
    p_p256dh:corpo.p256dh,p_auth:corpo.auth});
  return error || data !== true ? vazio(409) : vazio(204);
});
