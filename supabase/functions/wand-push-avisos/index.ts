import { createClient } from 'npm:@supabase/supabase-js@2.89.0';
import webPush from 'npm:web-push@3.6.7';

const projeto = 'https://kvxdnreipuahoaostlle.supabase.co';
const origens = new Set(['https://wandmethod.com.br', 'https://www.wandmethod.com.br']);
const hosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const resultados = ['aceita_pelo_navegador','permissao_ou_bloqueio','erro_exibicao','rota_invalida'];

async function sha256(valor: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(valor));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function endpointPermitido(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password
      && !url.hash && hosts.has(url.hostname);
  } catch {
    return false;
  }
}

Deno.serve(async request => {
  const origem = request.headers.get('Origin') ?? '';
  const headers: Record<string,string> = { 'Cache-Control':'no-store', Vary:'Origin' };
  if (origens.has(origem)) headers['Access-Control-Allow-Origin'] = origem;
  const vazio = (status: number) => new Response(null, { status, headers });
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const publica = Deno.env.get('VAPID_PUBLIC_KEY');
  const privada = Deno.env.get('VAPID_PRIVATE_KEY');
  const contato = Deno.env.get('VAPID_CONTACT_EMAIL');
  if (Deno.env.get('SUPABASE_URL') !== projeto || !chave) return vazio(503);
  if (request.method === 'GET') {
    if (!origens.has(origem)) return vazio(403);
    if (!publica || !privada || !contato) return vazio(503);
    return Response.json({ chavePublica: publica }, { headers });
  }
  if (request.method !== 'POST') return vazio(405);
  const corpo = await request.json().catch(() => null);
  if (!uuid.test(corpo?.aviso_id ?? '')) return vazio(400);
  const db = createClient(projeto,chave,{auth:{persistSession:false,autoRefreshToken:false}});
  const agora = new Date().toISOString();
  if (corpo.acao === 'comprovar') {
    if (!origens.has(origem) || !uuid.test(corpo.comprovante ?? '')
      || typeof corpo.versao !== 'string' || !/^push-[0-9]{8}-[0-9]{2}$/.test(corpo.versao)) return vazio(403);
    const recebido = corpo.etapa === 'recebido';
    if (!recebido && !resultados.includes(corpo.etapa)) return vazio(400);
    const campos = recebido ? { worker_recebeu_em: agora, worker_versao: corpo.versao }
      : { exibicao_resultado: corpo.etapa,
          exibicao_solicitada_em: corpo.etapa === 'rota_invalida' ? null : agora };
    const {error} = await db.from('wand_push_entregas').update(campos).eq('aviso_id',corpo.aviso_id)
      .eq('comprovante_hash',await sha256(corpo.comprovante)).gt('comprovante_expira_em',agora)
      .is(recebido ? 'worker_recebeu_em' : 'exibicao_resultado',null);
    return vazio(error ? 500 : 204);
  }
  const bearer = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!bearer || origem) return vazio(403);
  const {data: autorizado,error: erroAuth} = await db.rpc('wand_prod_cron_autorizado',{p_segredo:bearer});
  if (erroAuth || autorizado !== true) return vazio(403);
  if (!publica || !privada || !contato) return vazio(503);

  const {data: aviso,error: erroAviso} = await db.from('wand_notificacoes_internas')
    .select('destinatario_id,tipo,referencia_id,aluno_id,solicitacao_comercial_id')
    .eq('id',corpo.aviso_id).is('atendida_em',null).maybeSingle();
  if (erroAviso) return vazio(500);
  const {data: fila,error: erroFila} = await db.from('wand_fila_push_avisos')
    .update({tentativas:1}).eq('aviso_id',corpo.aviso_id).eq('estado','pendente').eq('tentativas',0)
    .lte('processar_em',agora).select('perfil').maybeSingle();
  if (erroFila || !fila) return vazio(erroFila ? 500 : 409);

  let estado = 'ignorada';
  let motivo = 'aviso_resolvido_ou_ausente';
  if (aviso) {
    const {data: inscricoes,error} = await db.from('wand_push_inscricoes')
      .select('endpoint,p256dh,auth_key').eq('user_id',aviso.destinatario_id).limit(12);
    if (error) {
      estado = 'falhou';
      motivo = 'consulta_de_inscricao_falhou';
    } else {
      const validas = (inscricoes || []).filter(i => endpointPermitido(i.endpoint));
      motivo = validas.length ? 'sem_aceite_do_provedor'
        : inscricoes?.length ? 'endpoint_incompativel' : 'sem_inscricao';
      const {destinatario_id: _titular,...evento} = aviso;
      const entregas = await Promise.all(validas.map(async i => {
        const comprovante = crypto.randomUUID();
        const inscricaoHash = await sha256(i.endpoint);
        const {error: reserva} = await db.from('wand_push_entregas').insert({
          aviso_id:corpo.aviso_id,inscricao_hash:inscricaoHash,comprovante_hash:await sha256(comprovante),
          comprovante_expira_em:new Date(Date.now()+900_000).toISOString(),
        });
        if (reserva) return 'falhou';
        let provedor = 'aceita';
        try {
          await webPush.sendNotification({endpoint:i.endpoint,keys:{p256dh:i.p256dh,auth:i.auth_key}},
            JSON.stringify({type:'wand_aviso',perfil:fila.perfil,aviso_id:corpo.aviso_id,comprovante,evento}),
            {vapidDetails:{subject:'mailto:'+contato,publicKey:publica,privateKey:privada},TTL:300,timeout:8000});
        } catch (erro) {
          provedor = [404,410].includes(Number((erro as {statusCode?:number})?.statusCode)) ? 'expirada' : 'falhou';
        }
        const {error: registro} = await db.from('wand_push_entregas').update({provedor_estado:provedor})
          .eq('aviso_id',corpo.aviso_id).eq('inscricao_hash',inscricaoHash);
        return registro ? 'falhou' : provedor;
      }));
      if (entregas.includes('aceita')) { estado = 'aceita'; motivo = 'aceite_do_provedor'; }
      else if (entregas.includes('falhou')) estado = 'falhou';
    }
  }
  const {error} = await db.from('wand_fila_push_avisos').update({estado,motivo}).eq('aviso_id',corpo.aviso_id).eq('tentativas',1);
  return vazio(error ? 500 : estado === 'falhou' ? 502 : 202);
});
