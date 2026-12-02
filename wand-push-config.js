
// WAND METHOD — Configuração de notificações Push
// Coloque somente a chave PÚBLICA VAPID.
// Nunca coloque a chave privada neste arquivo.

window.WAND_PUSH_PUBLIC_KEY = 'BNSm8g3tkOxLD-fBptvqP0lLdYO-MZC8RgH8geIE4qgldbqSFNo4AFXNwWD0DQgn2hSRaap06ryr-8zDhjhzksI';

// A homologação usa sempre o par registrado no cofre do próprio Supabase.
if (location.hostname === 'wand-method-homologacao.pages.dev') {
  window.WAND_PUSH_PUBLIC_KEY = '';
  window.wandCarregarChavePush = fetch('https://kcusxtfvcwqdflszqjes.supabase.co/functions/v1/wand-push-homologacao', {
    cache: 'no-store',
  }).then(async resposta => {
    if (resposta.ok) window.WAND_PUSH_PUBLIC_KEY = (await resposta.json()).chavePublica || '';
  }).catch(() => {});
}
