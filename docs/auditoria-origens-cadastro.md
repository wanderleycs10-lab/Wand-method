# Auditoria de origens do cadastro em 02/12/2026

| Componente | Evidência | Situação |
| --- | --- | --- |
| Turnstile de produção | Widget ativo só autoriza `wanderleycs10-lab.github.io`. | Bloqueio confirmado. Incluir os dois hosts oficiais ativos no corte autorizado. |
| Edge Function de produção | A versão ativa de `wand-cadastro-seguro` fixa o GitHub Pages no CORS e no hostname de Siteverify. | Bloqueio confirmado. Candidato autoriza os dois hosts oficiais exatos e associa hostname e ação ao Origin. Preserva o contrato da origem anterior. |
| Site e redirecionamento | O endereço antigo do GitHub Pages redireciona para `https://www.wandmethod.com.br/`. Os hosts `www.wandmethod.com.br` e `wandmethod.com.br` atendem em HTTPS e servem as rotas de login, cadastro, recuperação e contrato. | A origem sem www também pode iniciar uma solicitação. O candidato foi corrigido para cobri-la. |
| Auth e senha | O cliente usa o Supabase de produção. Recuperar senha solicita retorno a `https://wandmethod.com.br/nova-senha.html`. As rotas de senha existem nos dois hosts. | A lista efetiva de URLs do Supabase Auth, Site URL, templates e SMTP gerenciado não estão expostos pelo conector. A disponibilidade de um HTML não comprova entrega do e-mail nem equivalência da allowlist. |
| Contratos e e-mails | As versões ativas de `wand-enviar-contrato` não referenciam GitHub Pages. A de produção usa o domínio sem www para os links de aceite e criação de senha. A função consulta o usuário por token e o preflight de produção responde com CORS curinga. A função de homologação recebe origem e destinatário isolados por configuração. | A URL de origem do pacote não é a origem dos links enviados. A entrega e a criação de uma conta desta jornada precisam de evidência própria em homologação. |
| CSP | A página pública de cadastro em produção não enviava cabeçalho CSP nem declarava uma política na página. A homologação tinha política geral que vedava frames. | O candidato limita script/frame ao Turnstile e conexão ao endpoint de cadastro. A prévia substitui o cabeçalho apenas no cadastro. |
| Push | A versão de produção de `wand-push-dispatch` não referencia GitHub Pages. | Sem dependência literal do domínio antigo no dispatcher. |
| Código rastreado | A busca nos arquivos ativos encontrou a referência ao GitHub Pages somente no suporte legado do handler candidato. | Sem outra referência literal ativa identificada no repositório. |

## Prova real isolada

- Widget dedicado em modo gerenciado, permitido apenas no domínio de homologação. Segredo guardado no Vault desse projeto e acessível exclusivamente pelo papel de serviço via RPC restrita.
- Implantada `wand-cadastro-seguro` v1 no Supabase de homologação. O preflight da origem de homologação retornou HTTP 204 com o Origin exato. A origem oficial e o token inválido receberam HTTP 403. A tentativa negativa deixou zero linhas.
- Prévia privada revertível no Cloudflare Pages. Produção permaneceu em `ab72c88`. As políticas do Access foram preservadas.
- O navegador automatizado carregou o script real do Turnstile, que respondeu HTTP 200 após o redirecionamento, mas não obteve token no prazo. A interface usada nessa tentativa veio de uma cópia local do candidato. A prova positiva da jornada hospedada permanece dependente de uma submissão fictícia pelo fluxo real.
- O teste SQL anterior, em transação com rollback, verificou recebimento, aprovação, início da contratação e duplicidade. Ainda não há evidência de aceite, provisão, senha, primeiro login e painel para o mesmo aluno iniciado pelo widget real.
