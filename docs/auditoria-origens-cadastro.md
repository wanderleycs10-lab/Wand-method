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

## Continuação da jornada no Android

Em 02/12/2026 às 09h17 BRT, o responsável completou o Turnstile real e enviou a solicitação fictícia. O banco registrou a solicitação 2 às 12h17min23s UTC. Uma sessão real WandCoach localizou e aprovou essa solicitação, abriu a ficha 7 em `aguardando_contrato` e criou sua proposta fictícia. A Edge Function de contratos recusou a entrega com HTTP 403, pois o endereço fictício da jornada não consta na configuração de destinatário de homologação. O endereço que já está autorizado tem uma conta no Auth de homologação. Usá-lo nesta ficha impediria testar um primeiro acesso sem colisão. O aceite, a criação da conta, a senha e o primeiro login desta jornada ainda dependem de um endereço de teste novo, com caixa de entrada controlada e autorizado somente em homologação.

A correção visual faz o estilo respeitar o atributo `hidden` do botão de recuperação e volta a ocultá-lo após um token válido. A regressão cobre a exibição depois de esgotar as tentativas e a ocultação após a recuperação.

O conector disponível não retorna a configuração administrativa de URLs, Site URL, SMTP ou templates. Validação HTTP pública e inspeção do código em execução não substituem essa conferência no painel. Nenhum dado, segredo, política ou deploy de produção foi alterado.

## Corte isolado em produção

Em 02/12/2026, os dois hosts oficiais foram incluídos no widget existente. O modo gerenciado, a configuração de clearance e o domínio legado foram preservados. A Edge Function `wand-cadastro-seguro` v5 foi publicada no projeto de produção, seguida do formulário `67e3e44` no Pages, implantação `89116320-a124-4460-b9a3-e7c5bd42e301`.

A publicação reaproveitou 215 arquivos verificados por SHA-256 da versão oficial anterior. Substituiu somente o HTML de solicitação, adicionou seu módulo JavaScript e acrescentou CSP nas duas variantes de URL dessa página. Os dois domínios serviram o pacote esperado e mantiveram o manifesto e Service Worker com a marca. Os preflights oficiais passaram, a origem de homologação foi bloqueada pelo endpoint de produção e as sondas com token inválido receberam HTTP 403 sem gerar solicitação. O aceite real do Turnstile e o registro positivo foram comprovados em homologação. A contratação e o primeiro acesso continuam como jornada separada.

A prova no navegador oficial detectou que `turnstile.ready()` recusava a API carregada dinamicamente. O commit `99ba861` passou a renderizar no próprio evento de carregamento, com teste de regressão. O segundo deploy Pages `0a4897c7-be73-428e-a467-50df60c35330` trocou somente o módulo do formulário. O navegador de verificação carregou e montou o widget. A rede desse ambiente bloqueou uma conexão interna do desafio, de modo que a sonda não comprovou a emissão de um novo token de produção. A primeira solicitação real depois do corte deve ser conferida pelo painel ou por contagem da tabela.
