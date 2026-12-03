// Hook de Auth exclusivo de QA. Não lê o payload, que pode conter OTPs.
Deno.serve(request => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (Deno.env.get('SUPABASE_URL') !== 'https://kcusxtfvcwqdflszqjes.supabase.co') {
    return new Response(null, { status: 404 });
  }
  return new Response(JSON.stringify({
    error: {
      http_code: 403,
      message: 'Envio nativo desativado em homologação. Use o fluxo do aplicativo.',
    },
  }), {
    status: 403,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
});
