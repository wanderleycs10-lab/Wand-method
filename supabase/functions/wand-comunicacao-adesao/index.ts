import { wandEmail } from "../_shared/wand-email.mjs";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const qa = 'https://kcusxtfvcwqdflszqjes.supabase.co';
const producao = 'https://kvxdnreipuahoaostlle.supabase.co';
const origemOficial = 'https://wandmethod.com.br';
const origemQA = 'https://wand-method-homologacao.pages.dev';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();
const receber = { titulo: 'Recebemos sua solicitação', texto: 'O WandCoach vai analisar seu pedido de atendimento.' };
const aprovar = { titulo: 'Sua solicitação foi aprovada', texto: 'Informe suas preferências para o WandCoach preparar o orçamento.', botao: 'Informar preferências' };
const orcamento = { titulo: 'Seu orçamento está disponível', texto: 'Consulte as condições e informe sua decisão ao WandCoach.', botao: 'Consultar orçamento' };

function resposta(req: Request, origem: string, dados: unknown, status = 200) {
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin' });
  if (req.headers.get('Origin') === origem) {
    headers.set('Access-Control-Allow-Origin', origem);
    headers.set('Access-Control-Allow-Headers', 'authorization, apikey, content-type, x-client-info');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  }
  return new Response(status === 204 ? null : JSON.stringify(dados), { status, headers });
}

async function chaveHmac(segredo: string) {
  return crypto.subtle.importKey('raw', encoder.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const mensagem = (id: string) => encoder.encode('wand:comercial:v1:' + id);

Deno.serve(async req => {
  const projeto = Deno.env.get('SUPABASE_URL');
  const emQA = projeto === qa;
  const origem = emQA ? Deno.env.get('WAND_QA_APP_ORIGIN') || origemQA : origemOficial;
  const solicitante = req.headers.get('Origin');
  const origemPermitida = solicitante === origem || (!emQA && solicitante === 'https://www.wandmethod.com.br');
  const responder = (valor: unknown, status = 200) => resposta(req, origemPermitida ? solicitante! : origem, valor, status);
  if ((projeto !== qa && projeto !== producao) || (emQA && origem !== origemQA)) return responder({}, 503);
  if (solicitante && !origemPermitida) return responder({}, 403);
  if (req.method === 'OPTIONS') return responder(null, 204);
  if (req.method !== 'POST') return responder({}, 405);

  const acesso = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const segredo = Deno.env.get(emQA ? 'WAND_QA_LINK_COMERCIAL_SECRET' : 'WAND_LINK_COMERCIAL_SECRET');
  if (!acesso) return responder({}, 503);
  const banco = createClient(projeto, acesso, { auth: { persistSession: false, autoRefreshToken: false } });
  async function assinaturaComercial(id: string): Promise<string | null> {
    if (segredo && segredo.length >= 32) {
      const assinatura = await crypto.subtle.sign('HMAC', await chaveHmac(segredo), mensagem(id));
      return Array.from(new Uint8Array(assinatura), b => b.toString(16).padStart(2, '0')).join('');
    }
    const { data, error } = await banco.rpc(emQA ? 'wand_qa_link_assinatura' : 'wand_prod_link_assinatura', { p_id: id });
    return !error && typeof data === 'string' ? data : null;
  }
  let body;
  try { body = JSON.parse((await req.text()).slice(0, 12000)); } catch { return responder({}, 400); }
  const acao = body?.acao;
  if (acao === 'diagnosticar_transporte') {
    if (emQA || solicitante) return responder({}, 403);
    const bearer = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer) return responder({}, 401);
    const {data: autorizado,error} = await banco.rpc('wand_prod_cron_autorizado',{p_segredo:bearer});
    if (error || autorizado !== true) return responder({}, 403);
    const chave = Deno.env.get('RESEND_API_KEY');
    const remetente = Deno.env.get('WAND_EMAIL_FROM')?.trim() || '';
    if (!chave || !/^(?:[^<>]*<)?[^<>@\s]+@wandmethod\.com\.br>?$/i.test(remetente))
      return responder({configurado:false}, 503);
    try {
      const status = await fetch('https://api.resend.com/domains', {
        headers: {Authorization:'Bearer '+chave}, redirect:'error', signal:AbortSignal.timeout(5000),
      });
      const detalhe = await status.json().catch(()=>null);
      const restritaAoEnvio = (status.status === 401 || status.status === 403)
        && ['restricted_api_key','invalid_access'].includes(detalhe?.name)
        && /only.*send|sending.only|restricted api key/i.test(detalhe?.message || '');
      return responder({configurado:true,dominios:status.ok ? 'permitida' : restritaAoEnvio ? 'chave_de_envio' : 'indisponivel'}, status.ok || restritaAoEnvio ? 200 : 502);
    } catch { return responder({configurado:true}, 502); }
  }
  if (acao === 'recuperar_coach_qa') {
    if (!emQA) return responder({}, 403);
    const generico = () => responder({ estado: 'solicitacao_recebida' }, 202);
    if (req.headers.get('Origin') !== origem) return responder({}, 403);
    const identidade = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (identidade !== 'coach@wand.test') return generico();
    const entrega = Deno.env.get('WAND_QA_EMAIL_DESTINO')?.trim().toLowerCase();
    const resend = Deno.env.get('RESEND_API_KEY');
    const from = Deno.env.get('WAND_EMAIL_FROM');
    if (!entrega || !resend || !from) return responder({}, 503);
    const destino = await banco.rpc('wand_qa_destinatario_autorizado', {p_email:entrega});
    if (destino.error || destino.data !== true) return responder({}, 503);
    const reserva = await banco.rpc('wand_qa_reservar_recuperacao', {p_email:identidade});
    if (reserva.error) return responder({}, 503);
    if (reserva.data !== true) return generico();
    const { data, error } = await banco.auth.admin.generateLink({type:'recovery', email:identidade});
    const token = data?.properties?.hashed_token;
    if (error || !token) return responder({}, 502);
    const link = origem + '/nova-senha.html#token_hash=' + encodeURIComponent(token);
    try {
      const resultado = await fetch('https://api.resend.com/emails', {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
        headers:{Authorization:'Bearer '+resend,'Content-Type':'application/json'},
        body:JSON.stringify({from,to:[entrega],subject:'Recuperação do WandCoach de homologação',
          html:wandEmail({titulo:'Redefina a senha de homologação',
            textos:['Foi solicitada uma nova senha para a conta fictícia WandCoach.'],
            acao:{link,rotulo:'Redefinir senha'},nota:'Ignore se não solicitou a alteração.'})}),
      });
      return resultado.ok ? generico() : responder({}, 502);
    } catch { return responder({}, 502); }
  }

  const match = typeof body?.token === 'string' && body.token.match(/^([a-f0-9-]{36})\.([a-f0-9]{64})$/i);
  if (acao === 'responder') {
    if (!match || !uuid.test(match[1])) return responder({}, 404);
    const assinatura = await assinaturaComercial(match[1]);
    if (!assinatura) return responder({}, 503);
    const recebida = match[2].toLowerCase();
    let diferenca = 0;
    for (let i = 0; i < 64; i++) diferenca |= assinatura.charCodeAt(i) ^ recebida.charCodeAt(i);
    if (diferenca !== 0) return responder({}, 404);
    const { data, error } = await banco.rpc('wand_responder_link_comercial', {
      p_link: match[1], p_acao: body.operacao, p_dados: body.dados ?? {},
    });
    if (error && body.operacao === 'consultar') {
      const resposta = await banco.rpc('wand_consultar_resposta_comercial', {p_id:match[1]});
      if (!resposta.error && resposta.data) return responder(resposta.data);
    }
    return error ? responder({ erro: 'Convite ou ação indisponível. Confira os campos e tente novamente.' }, 409) : responder(data);
  }
  if (!['enviar', 'processar'].includes(acao) || !Number.isSafeInteger(body.solicitacao_id) || body.solicitacao_id < 1)
    return responder({}, 400);
  const bearer = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!bearer) return responder({}, 401);
  const id = body.solicitacao_id;
  const automatico = acao === 'processar';
  if (automatico) {
    if (!['recebimento','preferencias'].includes(body.finalidade)) return responder({}, 403);
    if (bearer !== acesso) {
      const { data, error } = await banco.rpc(emQA ? 'wand_qa_cron_autorizado' : 'wand_prod_cron_autorizado', { p_segredo: bearer });
      if (error || data !== true) return responder({}, 403);
    }
  } else {
    const { data: auth } = await banco.auth.getUser(bearer);
    if (!auth.user) return responder({}, 401);
    const { data: pre } = await banco.from('wand_precontratacoes').select('treinador_id')
      .eq('solicitacao_id', id).eq('treinador_id', auth.user.id).maybeSingle();
    if (!pre) return responder({}, 403);
    const { data: perfil } = await banco.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
    if (perfil?.role !== 'admin') return responder({}, 403);
  }

  const { data: pedido } = await banco.from('wand_solicitacoes_cadastro').select('email,status').eq('id', id).maybeSingle();
  let email = pedido?.email?.trim().toLowerCase();
  if (emQA && email === 'qa-comercial-27fcdca@wand.test') {
    const { data, error } = await banco.rpc('wand_qa_fixture_comercial', {
      p_identidade: email, p_aluno_id: null, p_solicitacao_id: id,
    });
    if (error || data !== true) return responder({}, 403);
    email = Deno.env.get('WAND_QA_EMAIL_DESTINO')?.trim().toLowerCase();
  }
  if (!email || (!emQA && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith('.test'))))
    return responder({}, 403);
  if (emQA) {
    const destino = await banco.rpc('wand_qa_destinatario_autorizado', { p_email: email });
    const permitido = !destino.error && (destino.data === true ||
      (destino.data === null && email === Deno.env.get('WAND_QA_EMAIL_DESTINO')?.trim().toLowerCase()));
    if (!permitido) return responder({}, 403);
  }
  const resend = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('WAND_EMAIL_FROM');
  if (!resend || !from) return responder({}, 503);

  let modelo: { titulo: string; texto: string; botao?: string };
  let registro: { id: string; email_aceito_em: string | null } | null = null;
  let evento: string | null = null;
  const finalidade = body.finalidade;
  if (finalidade === 'recebimento') {
    evento = 'solicitacao_recebida';
    modelo = receber;
  } else if (finalidade === 'preferencias' || finalidade === 'orcamento') {
    if (automatico && finalidade === 'preferencias') {
      const { data, error } = await banco.rpc('wand_preparar_convite_adesao_fila', { p_solicitacao_id: id });
      if (error) return responder({}, 502);
      if (data !== true) return responder({}, 409);
      evento = 'solicitacao_aprovada';
    }
    modelo = finalidade === 'preferencias' ? aprovar : orcamento;
    const versao = finalidade === 'preferencias' ? 0 : body.versao;
    if (finalidade === 'orcamento' && versao > 1) modelo = { ...orcamento, titulo: 'Sua proposta revisada está disponível' };
    if (!Number.isSafeInteger(versao) || (finalidade === 'orcamento' && versao < 1)) return responder({}, 400);
    const resultado = await banco.from('wand_links_comerciais').select('id,email_aceito_em')
      .eq('solicitacao_id', id).eq('finalidade', finalidade).eq('versao', versao)
      .gt('expira_em', new Date().toISOString()).is('usado_em', null).maybeSingle();
    registro = resultado.data;
    if (!registro) return responder({}, 404);
    if (registro.email_aceito_em) return responder({ estado: 'aceita' });
  } else return responder({}, 400);
  if (evento) {
    const { data } = await banco.from('wand_fila_adesao').select('estado')
      .eq('solicitacao_id', id).eq('evento', evento).maybeSingle();
    if (!data) return responder({}, 404);
    if (data.estado === 'aceita' || data.estado === 'entregue') return responder({ estado: data.estado });
  }

  let link = '';
  if (registro) {
    const token = await assinaturaComercial(registro.id);
    if (!token) return responder({}, 503);
    link = origem + '/preferencias-atendimento.html#' + registro.id + '.' + token;
  }
  if (!emQA && finalidade === 'recebimento') {
    try {
      const {data: prova} = await banco.rpc('wand_push_pre_prova',{p_id:id});
      if (prova) {
        const assinada = await banco.rpc('wand_prod_link_assinatura',{p_id:prova});
        if (assinada.data) {
          link = origem + '/push-interessado.html#' + prova + '.' + assinada.data;
          modelo = {...modelo,botao:'Acompanhar minha solicitação'};
        }
      }
    } catch { /* A mensagem de recebimento continua disponível. */ }
  }
  const html = wandEmail({
    titulo: modelo.titulo, textos: [modelo.texto],
    acao: link ? { link, rotulo: modelo.botao } : undefined,
    nota: link ? 'O link é pessoal e expira. Não o encaminhe.' : undefined,
  });
  if (registro) {
    const agora = new Date();
    const limite = new Date(agora.getTime() - 60_000).toISOString();
    const tentativa = await banco.from('wand_links_comerciais')
      .update({ email_tentado_em: agora.toISOString() }).eq('id', registro.id).is('email_aceito_em', null)
      .or('email_tentado_em.is.null,email_tentado_em.lt.' + limite).select('id').maybeSingle();
    if (tentativa.error) return responder({}, 500);
    if (!tentativa.data) return responder({ estado: 'processando' }, 409);
  }
  let aceito = false;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + resend, 'Content-Type': 'application/json',
        'Idempotency-Key': 'wand-comercial-' + (registro?.id ?? id + ':' + evento) },
      body: JSON.stringify({ from, to: [email], subject: 'WAND METHOD — ' + modelo.titulo, html }),
    });
    aceito = response.ok;
  } catch { /* O estado da tentativa é registrado sem divulgar detalhes do provedor. */ }
  const agora = new Date().toISOString();
  if (evento) {
    const { error } = await banco.from('wand_fila_adesao').update({ estado: aceito ? 'aceita' : 'falhou' })
      .eq('solicitacao_id', id).eq('evento', evento).in('estado', ['pendente','falhou']);
    if (error) return responder({}, 500);
  }
  if (registro) {
    const estado = aceito ? { email_aceito_em: agora } : { email_falhou_em: agora };
    const { error } = await banco.from('wand_links_comerciais').update(estado).eq('id', registro.id);
    if (error) return responder({}, 500);
  }
  return responder({ estado: aceito ? 'aceita' : 'falhou' }, aceito ? 202 : 502);
});
