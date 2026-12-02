const form = document.getElementById('pedido');
const status = document.getElementById('status');
const submit = document.getElementById('enviar');
const challenge = document.getElementById('verificacao-cadastro');
const retryButton = document.getElementById('tentar-verificacao');
const success = document.getElementById('cadastro-sucesso');

let widget = null;
let script;
let scriptDeadline;
let timer;
let token = '';
let retries = 0;
let requestPending = false;
let recovering = false;

function syncSubmit() {
  submit.disabled = !token || requestPending;
}

function challengeError() {
  token = '';
  syncSubmit();
  if (requestPending || form.hidden || timer !== undefined) return;
  recovering = true;
  if (retries >= 2) {
    status.textContent = 'Não foi possível iniciar a verificação. Seus dados foram mantidos. Tente novamente.';
    retryButton.hidden = false;
    return;
  }
  status.textContent = 'Reconectando à verificação de segurança…';
  timer = setTimeout(() => {
    timer = undefined;
    retries++;
    startChallenge();
  }, (retries + 1) * 1500);
}

function startChallenge() {
  clearTimeout(timer);
  timer = undefined;
  retryButton.hidden = true;
  token = '';
  syncSubmit();
  if (!window.turnstile) {
    script?.remove();
    script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    const loading = script;
    const failed = () => {
      if (script !== loading) return;
      clearTimeout(scriptDeadline);
      loading.remove();
      script = undefined;
      challengeError();
    };
    loading.onload = () => {
      clearTimeout(scriptDeadline);
      if (!window.turnstile) return failed();
      window.turnstile.ready(startChallenge);
    };
    loading.onerror = failed;
    scriptDeadline = setTimeout(failed, 10000);
    document.head.append(loading);
    return;
  }
  try {
    if (widget !== null) {
      window.turnstile.reset(widget);
      return;
    }
    widget = window.turnstile.render(challenge, {
      sitekey: challenge.dataset.sitekey,
      theme: 'dark',
      action: 'solicitar_cadastro',
      retry: 'never',
      'refresh-expired': 'never',
      'refresh-timeout': 'never',
      callback(value) {
        clearTimeout(timer);
        timer = undefined;
        token = value;
        retryButton.hidden = true;
        retries = 0;
        if (recovering && !requestPending) status.textContent = '';
        recovering = false;
        syncSubmit();
      },
      'error-callback': () => { challengeError(); return true; },
      'expired-callback': challengeError,
      'timeout-callback': challengeError,
      'unsupported-callback': challengeError,
    });
  } catch {
    challengeError();
  }
}

retryButton.addEventListener('click', () => {
  retries = 0;
  startChallenge();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!token || requestPending || !form.reportValidity()) return;
  requestPending = true;
  recovering = false;
  syncSubmit();
  status.textContent = 'Enviando solicitação…';
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(form.dataset.endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: document.getElementById('nome').value.trim(),
        email: document.getElementById('email').value.trim().toLowerCase(),
        whatsapp: document.getElementById('whatsapp').value.trim(),
        modalidade: document.getElementById('modalidade').value,
        turnstileToken: token,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true) {
      status.textContent = data.message || 'Não foi possível confirmar o envio. Confira a conexão e tente novamente.';
      return;
    }
    form.reset();
    form.hidden = true;
    const card = document.querySelector('.card');
    card.querySelector('h1').hidden = true;
    card.querySelector('h1 + p').hidden = true;
    status.textContent = '';
    success.hidden = false;
    success.focus({ preventScroll: true });
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    status.textContent = 'Não foi possível confirmar o envio. Confira a conexão e tente novamente.';
  } finally {
    clearTimeout(deadline);
    requestPending = false;
    if (!form.hidden) startChallenge();
  }
});

startChallenge();
