import { createClient } from 'npm:@supabase/supabase-js@2';
import { cadastroHandler } from './handler.mjs';

const projectUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const secret = Deno.env.get('TURNSTILE_SECRET_KEY') ?? '';
Deno.serve(cadastroHandler({
  projectUrl,
  secret: serviceKey ? secret : '',
  async verify(body: URLSearchParams) {
    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body, signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) throw new Error('Siteverify indisponível');
    return result.json();
  },
  async register(values: Record<string, string>) {
    return createClient(projectUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }).rpc('wand_solicitar_cadastro', values);
  },
}));
