const githubPages = 'https://wanderleycs10-lab.github.io';
const official = 'https://www.wandmethod.com.br';
const apex = 'https://wandmethod.com.br';
const staging = 'https://wand-method-homologacao.pages.dev';

export function cadastroHandler({ projectUrl, secret, verify, register }) {
  const origins = projectUrl === 'https://kvxdnreipuahoaostlle.supabase.co'
    ? new Set([official, apex, githubPages])
    : new Set(projectUrl === 'https://kcusxtfvcwqdflszqjes.supabase.co' ? [staging] : []);
  return async request => {
    const origin = request.headers.get('Origin');
    const allowed = origins.has(origin);
    const headers = new Headers({
      'Vary': 'Origin',
      'Cache-Control': 'no-store',
    });
    if (allowed) headers.set('Access-Control-Allow-Origin', origin);
    const reply = (status, code, message) => Response.json(
      { success: status < 300, code, message }, { status, headers }
    );
    if (!allowed) return reply(403, 'origin', 'Origem não autorizada.');
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'content-type');
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'POST') return reply(405, 'method', 'Método não permitido.');
    if (!secret) return reply(503, 'unavailable', 'Serviço temporariamente indisponível.');
    const input = await request.json().catch(() => null);
    if (!input) return reply(400, 'fields', 'Confira os dados informados.');
    const nome = String(input.nome ?? input.p_nome ?? '').trim();
    const email = String(input.email ?? input.p_email ?? '').trim().toLowerCase();
    const whatsapp = String(input.whatsapp ?? input.p_whatsapp ?? '').trim();
    const modalidade = String(input.modalidade ?? input.p_modalidade ?? '');
    const token = String(input.turnstileToken ?? '');
    if (nome.length < 3 || nome.length > 150 || email.length < 5 || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || whatsapp.length < 10 || whatsapp.length > 20 ||
        !['online', 'presencial', 'semipresencial'].includes(modalidade)) {
      return reply(400, 'fields', 'Confira os dados informados.');
    }
    if (!token || token.length > 2048) {
      return reply(400, 'challenge', 'Conclua a verificação de segurança.');
    }
    let result;
    try {
      result = await verify(new URLSearchParams({ secret, response: token }));
    } catch {
      return reply(503, 'verify_unavailable', 'A verificação está temporariamente indisponível. Tente novamente.');
    }
    const correctAction = result?.action === 'solicitar_cadastro' ||
      (origin === githubPages && !result?.action);
    if (result?.success !== true || result.hostname !== new URL(origin).hostname || !correctAction) {
      return reply(403, 'challenge', 'Verificação de segurança inválida. Tente novamente.');
    }
    try {
      const { error } = await register({ p_nome: nome, p_email: email, p_whatsapp: whatsapp, p_modalidade: modalidade });
      if (!error) return reply(200, 'sent', 'Solicitação enviada com sucesso!');
      if (error.message?.includes('solicitação recente')) {
        return reply(429, 'duplicate', 'Já existe uma solicitação recente para este e-mail. Aguarde 24 horas.');
      }
      console.error('Falha ao registrar solicitação', error.code);
    } catch (error) {
      console.error('Falha no serviço de cadastro', error instanceof Error ? error.name : 'desconhecida');
    }
    return reply(500, 'register', 'Não foi possível registrar a solicitação.');
  };
}
