const logo = 'https://www.wandmethod.com.br/wand-logo-completa-oficial.png';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function wandEmail({ titulo, textos, acao, nota, codigo }) {
  const paragrafos = textos.map(texto => '<p style="margin:0 0 16px">' + escape(texto) + '</p>').join('');
  const botao = acao ? `<table role="presentation" align="center" cellspacing="0" cellpadding="0" style="margin:24px auto"><tr><td align="center" bgcolor="#d9ad48" style="background-image:linear-gradient(115deg,#bd8a2e,#ffe6a3,#c99536);border:1px solid #f5d58b;border-top:3px solid #fff0c1;border-bottom:4px solid #95641a;border-radius:12px"><a href="${escape(acao.link)}" style="display:block;padding:14px 22px;color:#171109;text-decoration:none;font-weight:bold">${escape(acao.rotulo)}</a></td></tr></table>` : '';
  const destaque = codigo ? `<p style="text-align:center;font-weight:bold;font-size:28px;letter-spacing:5px;color:#ffe6a3">${escape(codigo)}</p>` : '';
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#0b0b0b;color:#f4e8d1;font:16px Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0b0b"><tr><td align="center" style="padding:18px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#15120d" style="max-width:600px;border:1px solid #9c7437;border-radius:16px"><tr><td style="padding:24px"><img width="320" alt="WAND METHOD" src="${logo}" style="display:block;width:100%;max-width:320px;height:auto;border:0;margin:0 auto 24px"><h1 style="color:#f2d48f;font-size:24px;line-height:1.3;margin:0 0 16px">${escape(titulo)}</h1><div style="color:#f4e8d1;line-height:1.6">${paragrafos}${destaque}${botao}</div>${nota ? '<p style="font-size:14px;line-height:1.5;color:#d6c6a8">' + escape(nota) + '</p>' : ''}</td></tr></table></td></tr></table></body></html>`;
}

export function orientacaoPagamento(forma) {
  const modalidade = String(forma ?? '').trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (modalidade === 'pix') return 'Pagamento por Pix: confirme a chave e o titular com o WandCoach antes de transferir. O acesso depende da confirmação do pagamento e da ativação.';
  if (modalidade === 'dinheiro') return 'Pagamento em dinheiro: combine a entrega com o WandCoach. O acesso depende da confirmação do pagamento e da ativação.';
  return '';
}


export function orientacaoContrato(documento) {
  const forma = documento?.match(/^Forma de pagamento:[ \t]*([^\r\n·]+)/im)?.[1]
    ?? documento?.match(/^Condições específicas:[^\r\n]* · Forma de pagamento:[ \t]*([^\r\n·]+)/im)?.[1];
  return orientacaoPagamento(forma);
}
