import { createClient } from 'npm:@supabase/supabase-js@2.89.0';
import webPush from 'npm:web-push@3.6.7';

const origemQA = 'https://kcusxtfvcwqdflszqjes.supabase.co';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);

async function resumoComprovante(valor: string) {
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

Deno.serve(async (request) => {
  const url = Deno.env.get('SUPABASE_URL');
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const origem = 'https://wand-method-homologacao.pages.dev';
  if (url !== origemQA || !chave) return new Response(null, { status: 503 });
  const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  if (request.method === 'GET') {
    if (request.headers.get('Origin') !== origem) return new Response(null, { status: 403 });
    const { data } = await db.rpc('wand_qa_vapid');
    return Response.json({ chavePublica: data?.publicKey ?? null }, {
      headers: { 'Access-Control-Allow-Origin': origem, Vary: 'Origin', 'Cache-Control': 'no-store' },
    });
  }
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const dados = await request.json().catch(() => null);
  if (dados?.acao === 'comprovar') {
    const cors = { 'Access-Control-Allow-Origin': origem, Vary: 'Origin', 'Cache-Control': 'no-store' };
    if (request.headers.get('Origin') !== origem || !uuid.test(dados.aviso_id ?? '')
      || !uuid.test(dados.comprovante ?? '') || typeof dados.versao !== 'string'
      || !/^push-[0-9]{8}-[0-9]{2}$/.test(dados.versao))
      return new Response(null, { status: 403, headers: cors });

    const agora = new Date().toISOString();
    const recebimento = dados.etapa === 'recebido';
    const resultados = ['aceita_pelo_navegador','permissao_ou_bloqueio','erro_exibicao','rota_invalida'];
    if (!recebimento && !resultados.includes(dados.etapa))
      return new Response(null, { status: 400, headers: cors });
    const campos = recebimento ? { worker_recebeu_em: agora, worker_versao: dados.versao }
      : { exibicao_resultado: dados.etapa,
          exibicao_solicitada_em: dados.etapa === 'rota_invalida' ? null : agora };
    const { error } = await db.from('wand_fila_push_avisos').update(campos).eq('aviso_id', dados.aviso_id)
      .eq('comprovante_hash', await resumoComprovante(dados.comprovante))
      .gt('comprovante_expira_em', agora).is(recebimento ? 'worker_recebeu_em' : 'exibicao_resultado', null);
    return new Response(null, { status: error ? 500 : 204, headers: cors });
  }
  const bearer = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!bearer) return new Response(null, { status: 401 });
  if (bearer !== chave) {
    const { data, error } = await db.rpc('wand_qa_cron_autorizado', { p_segredo: bearer });
    if (error || data !== true) return new Response(null, { status: 401 });
  }
  if (dados?.acao === 'provisionar') {
    const existente = await db.rpc('wand_qa_vapid');
    if (existente.error) return new Response(null, { status: 503 });
    if (!existente.data) {
      const { error } = await db.rpc('wand_qa_vapid', { p_par: webPush.generateVAPIDKeys() });
      if (error) return new Response(null, { status: 503 });
    }
    return new Response(null, { status: 204 });
  }
  const id = dados?.aviso_id;
  if (typeof id !== 'string' || !uuid.test(id)) return new Response(null, { status: 400 });

  let titular = Deno.env.get('WAND_QA_PUSH_USUARIO');
  let endpoint = Deno.env.get('WAND_QA_PUSH_ENDPOINT');
  let publica = Deno.env.get('WAND_QA_VAPID_PUBLIC_KEY');
  let privada = Deno.env.get('WAND_QA_VAPID_PRIVATE_KEY');
  const email = Deno.env.get('WAND_QA_EMAIL_DESTINO')?.trim().toLowerCase();
  if (!titular || !endpoint) {
    const { data } = await db.rpc('wand_qa_push_destino', { p_email: email || '' });
    if (data?.length === 1) ({ endpoint, user_id: titular } = data[0]);
  }
  if (!(publica && privada)) {
    const { data } = await db.rpc('wand_qa_vapid');
    publica = data?.publicKey;
    privada = data?.privateKey;
  }
  const contato = Deno.env.get('WAND_QA_VAPID_CONTATO') || (email ? 'mailto:' + email : origem);
  if (!titular || !uuid.test(titular) || !endpoint || !endpointPermitido(endpoint)
      || !publica || !privada || !(contato.startsWith('mailto:') || contato === origem)) {
    return new Response(null, { status: 503 });
  }

  const { data: aviso, error: erroAviso } = await db.from('wand_notificacoes_internas')
    .select('tipo,referencia_id,aluno_id,solicitacao_comercial_id').eq('id', id).eq('destinatario_id', titular).is('lida_em', null).is('atendida_em', null)
    .gte('criada_em', new Date(Date.now() - 86_400_000).toISOString()).maybeSingle();
  if (erroAviso) return new Response(null, { status: 500 });
  if (!aviso) return new Response(null, { status: 404 });

  const { data: inscricao, error: erroInscricao } = await db.from('wand_push_inscricoes')
    .select('endpoint,p256dh,auth_key').eq('user_id', titular).eq('endpoint', endpoint).maybeSingle();
  if (erroInscricao) return new Response(null, { status: 500 });
  if (!inscricao) return new Response(null, { status: 404 });

  // Uma tentativa por aviso neste ensaio. Falha entre o envio e o registro
  // exige revisão operacional, pois o provedor pode já ter aceitado o push.
  const comprovante = crypto.randomUUID();
  const { data: fila, error: erroFila } = await db.from('wand_fila_push_avisos')
    .update({ tentativas: 1, comprovante_hash: await resumoComprovante(comprovante),
      comprovante_expira_em: new Date(Date.now() + 900_000).toISOString() }).eq('aviso_id', id).eq('estado', 'pendente').eq('tentativas', 0)
    .lte('processar_em', new Date().toISOString()).select('perfil').maybeSingle();
  if (erroFila) return new Response(null, { status: 500 });
  if (!fila) return new Response(null, { status: 409 });

  let estado = 'aceita';
  try {
    await webPush.sendNotification({
      endpoint: inscricao.endpoint,
      keys: { p256dh: inscricao.p256dh, auth: inscricao.auth_key },
    }, JSON.stringify({ type: 'wand_aviso', perfil: fila.perfil, aviso_id: id, comprovante, evento: aviso.tipo ? aviso : undefined }), {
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
