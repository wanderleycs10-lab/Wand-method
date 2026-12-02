import { createClient } from 'npm:@supabase/supabase-js@2.89.0';
import webPush from 'npm:web-push@3.6.7';

const origemQA = 'https://kcusxtfvcwqdflszqjes.supabase.co';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);

function endpointPermitido(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password
      && !url.hash && hosts.has(url.hostname);
  } catch {
    return false;
  }
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  // A função de ensaio opera apenas em QA e exige o segredo já provisionado no servidor.
  const url = Deno.env.get('SUPABASE_URL');
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const titular = Deno.env.get('WAND_QA_PUSH_USUARIO');
  const endpoint = Deno.env.get('WAND_QA_PUSH_ENDPOINT');
  const publica = Deno.env.get('WAND_QA_VAPID_PUBLIC_KEY');
  const privada = Deno.env.get('WAND_QA_VAPID_PRIVATE_KEY');
  const contato = Deno.env.get('WAND_QA_VAPID_CONTATO');
  if (url !== origemQA || !chave || !titular || !uuid.test(titular) || !endpoint || !endpointPermitido(endpoint)
      || !publica || !privada || !contato?.startsWith('mailto:')) {
    return new Response(null, { status: 503 });
  }
  if (request.headers.get('authorization') !== 'Bearer ' + chave) return new Response(null, { status: 401 });

  const dados = await request.json().catch(() => null);
  const id = dados?.aviso_id;
  if (typeof id !== 'string' || !uuid.test(id)) return new Response(null, { status: 400 });

  const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: aviso, error: erroAviso } = await db.from('wand_notificacoes_internas')
    .select('id').eq('id', id).eq('destinatario_id', titular).is('lida_em', null).is('atendida_em', null)
    .gte('criada_em', new Date(Date.now() - 86_400_000).toISOString()).maybeSingle();
  if (erroAviso) return new Response(null, { status: 500 });
  if (!aviso) return new Response(null, { status: 404 });

  const { data: inscricao, error: erroInscricao } = await db.from('wand_push_inscricoes')
    .select('endpoint,p256dh,auth_key').eq('user_id', titular).eq('endpoint', endpoint).maybeSingle();
  if (erroInscricao) return new Response(null, { status: 500 });
  if (!inscricao) return new Response(null, { status: 404 });

  // Uma tentativa por aviso neste ensaio. Falha entre o envio e o registro
  // exige revisão operacional, pois o provedor pode já ter aceitado o push.
  const { data: fila, error: erroFila } = await db.from('wand_fila_push_avisos')
    .update({ tentativas: 1 }).eq('aviso_id', id).eq('estado', 'pendente').eq('tentativas', 0)
    .lte('processar_em', new Date().toISOString()).select('perfil').maybeSingle();
  if (erroFila) return new Response(null, { status: 500 });
  if (!fila) return new Response(null, { status: 409 });

  let estado = 'aceita';
  try {
    await webPush.sendNotification({
      endpoint: inscricao.endpoint,
      keys: { p256dh: inscricao.p256dh, auth: inscricao.auth_key },
    }, JSON.stringify({ type: 'wand_aviso', perfil: fila.perfil, aviso_id: id }), {
      vapidDetails: { subject: contato, publicKey: publica, privateKey: privada },
      TTL: 300,
      timeout: 8_000,
    });
  } catch (erro) {
    const status = (erro as { statusCode?: number })?.statusCode;
    estado = status === 404 || status === 410 ? 'ignorada' : 'falhou';
  }
  const { error: erroEstado } = await db.from('wand_fila_push_avisos')
    .update({ estado }).eq('aviso_id', id).eq('estado', 'pendente').eq('tentativas', 1);
  if (erroEstado) return new Response(null, { status: 500 });
  return Response.json({ estado }, { status: estado === 'aceita' ? 202 : 502 });
});
