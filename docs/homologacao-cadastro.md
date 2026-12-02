# Homologação de solicitação de cadastro

Execute a prova em ambiente isolado sempre que a tela de cadastro, a função segura, o Turnstile, as permissões, o domínio, o CSP ou o fluxo de contratação mudar.

1. Confira a origem canônica, o domínio no widget, o CORS do preflight e da resposta, e o CSP da página. O script e o iframe devem vir de `challenges.cloudflare.com`. A conexão deve apontar à função do projeto esperado. Confirme em logs somente status e contagens, sem tokens nem dados pessoais.
2. Execute `node --test tests/cadastro-turnstile.test.mjs`. Valide rejeição de origem, token, ação ou hostname incorretos e interrupção de Siteverify. O registro só ocorre depois da verificação do servidor. Preserve a trava de reenvio da RPC.
3. Abra a página pelo Chrome Android, Safari iOS e pelo PWA instalado em homologação. Simule indisponibilidade do script, expiração do desafio e falha de rede no POST. Confira recuperação automática limitada, manutenção do formulário e do consentimento e novo envio somente mediante confirmação do usuário.
4. Envie uma solicitação fictícia pelo widget configurado para a origem de homologação. Confirme uma única linha, a exibição em **Meus Alunos → Solicitações de Cadastro** e a aprovação pelo WandCoach. Valide também que um aluno comum não pode listar nem aprovar pedidos.
5. Confirme que aprovar interesse não cria conta. Inicie a contratação, valide o aceite controlado, habilite o acesso, crie a senha e faça login com a conta fictícia. Use infraestrutura de e-mail controlada, sem destinatários reais. Registre separadamente a evidência de cada etapa e retire a fixture ao final conforme a política de homologação.

## Correção de 02/12/2026

O widget de produção e o CORS/hostname da função só autorizavam a origem antiga do GitHub Pages. O corpo HTML de produção era idêntico ao anterior ao deploy do ícone. A correção candidata mantém a origem legada, acrescenta somente a origem oficial em produção, valida a ação e vincula o hostname do Siteverify à origem da solicitação. Nenhum widget, segredo ou deploy de produção foi alterado nessa preparação.

O fluxo real de banco em homologação confirmou recebimento, duplicidade, aprovação e início da contratação com ROLLBACK. Não houve envio de e-mail nem criação de conta. Para o teste hospedado completo, a homologação precisa do widget privado desse ambiente, do segredo correspondente armazenado no servidor, da implantação da função candidata e da RPC de recebimento provisionada com acesso exclusivo ao serviço. A validação em navegadores com serviços simulados deve ser registrada à parte.
