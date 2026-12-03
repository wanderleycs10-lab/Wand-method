# WAND METHOD — Plano mestre oficial

A prioridade é receber alunos reais com segurança e estabilizar a operação profissional. Trabalhar em lotes independentes de implementação, testes, homologação, documentação e publicação autorizada. Este documento é a referência de continuidade. Registrar checkpoints intermediários em tarefas extensas e atualizar o estado ao fechar cada lote. Manter credenciais, segredos, dados pessoais e inventários nominativos fora do repositório.

## Estado inicial verificado em 02/12/2026

| Estado | Entrega e evidência |
| --- | --- |
| Publicado | Cloudflare Pages e domínio oficial. Implantação oficial `784f846a-53ff-440e-8de8-f26b90aa1b43`, commit `c37558c`, confirmada pelo conector. |
| Publicado | PWA com identidade oficial, manifesto e Service Worker (`ab72c88`), ícone homologado em Android físico. Cadastro e Turnstile corrigidos (`99ba861`, Edge Function v5), incluindo origens oficiais, CORS e recuperação da verificação. Recebimento e aprovação da primeira solicitação real confirmados em leitura. |
| Publicado | Minha Conta do WandCoach com alteração de senha. Release de `c37558c` limitada a `admin.html`, com 217 assets da base conferidos e 14 testes proporcionais ao impacto. |
| Concluído | Backup de produção criptografado de 02/12/2026 às 07h11 de Brasília. Integridade, segunda cópia privada e correspondência dos seis objetos confirmadas pelo responsável. Ensaio anterior comprovou recuperação parcial. |
| Homologado anteriormente | Principais módulos internos e correções visuais. Preservar essas evidências e execuções na [matriz de encerramento](docs/encerramento-homologacao.md) e no [relatório de publicação](docs/relatorio-publicacao-57145cf.md). |
| Em homologação | Pages privado com Cloudflare Access, implantação `0b3b5980-dd37-4959-b95e-de910fc56260`, commit `67e3e44`, 73 testes automatizados registrados. Jornada integral do primeiro acesso ainda aberta. |
| Concluído | Exclusão seletiva de três contas fictícias em produção, com verificação pós-commit. |
| Em desenvolvimento | Primeiro acesso em homologação e inventário da infraestrutura de push. |
| Pendente | Etapas 2 a 8 conforme escopo abaixo. Confirmar em painel a Site URL, allowlist efetiva, templates e SMTP. A validação física de iPhone segue aberta. |

Produção Supabase `kvxdnreipuahoaostlle`, homologação `kcusxtfvcwqdflszqjes`. Origens oficiais: `https://wandmethod.com.br` e `https://www.wandmethod.com.br`. Trabalhar na branch `dev/design-system-global`, preservando as correções em produção.

## 1. Pendências operacionais

### 1.1 Limpeza seletiva

A autorização prévia limita a limpeza aos três alunos fictícios do inventário privado. Inventário de referência: 253 registros em 44 tabelas e seis objetos, sendo quatro fotografias e dois avatares. Antes de executar, cruzar identidades, IDs, vínculos, dependências diretas e indiretas, referências sem FK e objetos com o inventário e o backup já conferido. Interromper se houver divergência sem explicação.

Remover contas Auth, fichas, treinos e prescrições, exercícios, séries, cargas, sessões e históricos, avaliações físicas e posturais, fotografias e avatares, propostas, contratos e aceites, notificações, anamneses, bem-estar e check-ins, saúde feminina, adaptações, autorizações, gamificação e demais registros exclusivamente associados. Preservar conta administrativa, alunos reais, novas solicitações, contratos reais, arquivos do personal, biblioteca, modelos, métodos, configurações e todos os recursos compartilhados.

Remover os objetos pelo Storage e reconciliar banco/Auth com verificação de órfãos e de preservação dos registros protegidos. Excluir metadados por SQL não remove o arquivo. Manter a exceção de avaliação física circunscrita ao conjunto autorizado e preservar gatilhos e políticas. O responsável removeu os seis objetos pelo painel. A ausência dos caminhos exatos foi confirmada antes e depois da transação de limpeza do banco e do Auth. Se a interface não aparecer no celular, acessar o painel oficial no navegador do telefone e coordenar os seis objetos individualmente pelo inventário privado. Registrar a contagem efetivamente excluída e o resultado das verificações.

### 1.2 Primeira contratação real

Consulta somente leitura confirmou solicitação aprovada, sem ficha vinculada ou encontrada e sem conta Auth. Sem ficha não foi encontrada contratação vinculada. No fluxo atual, o personal abre **Meus Alunos → Novos Alunos → Iniciar contratação** na solicitação já aprovada. A aplicação prepara a ficha e abre **Nova proposta**. Conferir, preparar e enviar a proposta/contrato pelo aplicativo, acompanhar aceite e condições comerciais e liberar acesso conforme as regras existentes. Sem duplicar solicitações, fichas, propostas ou contratos. Consultas não autorizam escrita nem comunicações ao aluno. A entrada pode prosseguir no fluxo atual independentemente das etapas futuras.

### 1.3 Jornada fictícia de ponta a ponta

Reaproveitar as evidências do [parecer final sobre o aceite](docs/parecer-final-da5f4ea.md). No contrato fictício já aceito, o recebimento via Resend, link, código de seis dígitos, aceite único, invalidação do código, auditoria e estado no painel foram comprovados. Não repetir envio nem aceite para comprovar essas etapas.

A solicitação QA Jornada Turnstile preserva a evidência distinta de envio e aprovação em Android físico. Em leitura, sua ficha 7 ainda aguardava contrato e não tinha conta. Para o teste restante, usar o contrato já aceito da ficha 5: o Auth foi provisionado, o convite consta como enviado e ainda não há configuração de senha nem primeiro login registrados. O ensaio SQL em homologação comprovou, com rollback, a exigência de pagamento e a gravação da ativação e do estado ativo. Esse ensaio não comprova acesso pela interface.

Próximo teste real: usar o convite de acesso já emitido para a ficha 5. Se expirado, avaliar reemissão somente do convite no mesmo destinatário controlado. Conferir definição da senha, condição de acesso, ativação conforme aceite, pagamento e vínculo Auth, primeiro login e painel. Novo destinatário só se for comprovado que o convite atual não pode ser utilizado ou reemitido com segurança.

## 2. Push e e-mail

Auditar e reutilizar infraestrutura, preservar manifesto, Service Worker e identidade do PWA. Validar push real em Android e iOS compatíveis com o app fechado. Simulação mede integração e comportamento, mas não comprova entrega real.

- **Personal.** Nova solicitação de cadastro, preferências preenchidas, orçamento aceito ou alteração solicitada, contrato aceito, pagamento confirmado por fonte válida, primeiro acesso, jornada inicial concluída, anamnese preenchida, check-in solicitado e enviado, treino iniciado quando relevante, concluído ou interrompido, adaptação solicitada, fotos enviadas, avaliações preenchidas, alterações relevantes no perfil, autorizações concedidas/revogadas, mensagens e pendências. Auditar módulos para complementar eventos relevantes.
- **Aluno.** Solicitação recebida e aprovada, pedido de preferências, orçamento novo ou atualizado, contrato disponível e confirmação de aceite, acesso liberado, treino novo ou atualizado, check-in solicitado ou respondido, avaliação disponível, relatório publicado, pedido de fotos, mensagens e ações relevantes do personal. Para destinatários sem conta ou inscrição válida, usar canais externos autorizados, principalmente e-mail.
- **Regras.** Integrar com a central, abrir registro e etapa exatos, preservar destino pelo login e diferenciar informação de ação. Leitura não resolve pendência. Isolar usuários, evitar duplicidades e excesso de alertas, registrar envio e falhas e tratar inscrições vencidas. Oferecer gerenciamento e ativação posterior sem repetir pedidos após recusa. Omitir conteúdo clínico/sensível da tela bloqueada.
- **E-mail.** Reutilizar infraestrutura e domínio oficial. Automatizar recebimento e aprovação da solicitação, convite para preferências, disponibilização e mudanças do orçamento, contrato e confirmação de aceite, instruções de pagamento quando aplicáveis, liberação, definição e recuperação de senha. Links temporários vinculados a destinatário e finalidade. Retentativas idempotentes e trilha que distinga aceitação pelo provedor de entrega efetiva. Preservar privacidade e segurança.

## 3. Pré-contratação, orçamento e continuidade

A aprovação passa a confirmar interesse e iniciar a pré-contratação. O contrato vem depois do orçamento aceito. Fluxo:

1. Aluno solicita atendimento e o personal é notificado.
2. Personal aprova. Aluno recebe e-mail automático com link seguro para preferências, sem conta ativa.
3. Aluno preenche preferências. Personal recebe alerta e analisa.
4. Personal define e envia orçamento. Aluno aceita, recusa ou solicita ajustes e o personal recebe a comunicação.
5. Aceite direciona o personal à geração do contrato com dados e valores acordados. Aluno recebe e aceita.
6. Cumpridas condições comerciais e de pagamento, personal libera o acesso. Aluno recebe instruções de senha, faz primeiro login e o personal recebe confirmação.

Cada etapa tem status, ação e comunicação. Presencial coleta frequência semanal, dias, horários e flexibilidade, tipo de local (academia, condomínio, residência ou outro), estabelecimento, bairro, endereço necessário e observações. Semipresencial coleta frequência, disponibilidade, preferências e local de encontros, estrutura e observações. Consultoria online coleta frequência, disponibilidade, local habitual, equipamentos/estrutura e observações. Informações clínicas ficam em anamnese/avaliações sob as autorizações correspondentes.

Personal define mensalidade, frequência contratada, duração, descontos, condições, pagamento, vigência e particularidades; considerar deslocamento, localização, frequência, disponibilidade e serviço. Nenhum preço ou horário confirmado automaticamente. Independente do WAND AGENDA, com integração futura prevista. Em negociação externa ou de aluno antigo, personal pode preencher preferências e condições já acordadas e avançar à contratação respeitando o aceite.

Orçamento admite criação, rascunho, edição antes de enviar, envio, acompanhamento, ajustes, contraproposta, aceite e recusa. Preservar versões e valores; alterações de condições aceitas devem ficar explícitas; evitar duplicar propostas ou contratos. Retomar na etapa exata e manter pendência enquanto houver ação. Estados incluem aguardar preferências, preparar/continuar orçamento, aguardar aceite, revisar contraproposta, gerar/continuar contrato, aguardar aceite contratual/pagamento, liberar acesso e aguardar primeiro login. Solicitação aprovada não oferece nova aprovação.

## 4. Padrão global

Ações intermediárias continuam para a etapa lógica com feedback. Ações definitivas exibem confirmação global após o sucesso efetivo e retornam ao destino contextual. Diferenciar confirmação prévia, processamento, conclusão, erro e informação intermediária. Evitar confirmações e etapas redundantes. Preservar progresso, etapa, destino após atualização e retorno contextual em ambos os perfis. Notificações e pendências abrem registro e etapa correspondentes. Evitar retorno automático à central se houver próxima ação conhecida.

Preservar fundo preto no tema escuro, centrais douradas, interiores prateados, ícones funcionais oficiais dourados sem emojis, ilha inferior fixa com ícones prateados, logo oficial, cartões e botões premium, cabeçalhos, tipografia e espaçamentos uniformes, apenas um Voltar contextual e temas claro/escuro. Navegar por cartões/ícones e abrir formulários e detalhes em telas próprias. Auditar divergências sem redesenhar o sistema aprovado.

## 5. Infraestrutura, segurança e backups

- **Migração de domínio.** Verificar Site URL, allowlist efetiva, templates, SMTP, recuperação, criação de conta, contratação, CORS, CSP, Edge Functions, Turnstile, referências GitHub Pages, Service Worker, manifesto e as duas origens oficiais. Avaliar impacto antes de remover compatibilidade legada e preservar segurança. [Auditoria existente](docs/auditoria-origens-cadastro.md)
- **iPhone físico.** Validar instalação Safari, ícone, abertura, login, cadastro, atualização, push em versões compatíveis, permissões, navegação, links externos e recuperação. Registrar limitações e distinguir emulação de aparelho físico.
- **Repositório privado.** Verificar impacto no Pages, integrações, publicação e automações. Confirmar acesso público ao app e apresentar procedimento e riscos. Visibilidade só muda com autorização específica.
- **Código e exposição.** Auditar arquivos públicos excedentes, fontes, source maps, segredos, tokens, chaves, configurações internas, documentação, regras estratégicas, dependências, permissões Supabase, RLS, Edge Functions e dados expostos. Separar o necessário no navegador do que deve permanecer no servidor. Minificação/ofuscação não protegem acesso. Preservar operação e apresentar propostas antes de mudanças arquiteturais extensas.
- **Backups automáticos.** Propor solução para aprovação, com banco, Auth necessário à recuperação, Storage (fotos/avatares), configurações, inventários, criptografia, integridade, guarda privada, retenção, monitoramento e ensaios periódicos. Preservar cópias atuais, eliminar etapas manuais repetitivas e manter segredos fora do Git. Distinguir backup validado, recuperação parcial e restauração completa. Apresentar custos e limitações antes de contratação. [Procedimento atual](docs/backup-manual-pre-publicacao.md)

## 6. Expansão após estabilização

- **WAND AGENDA.** Recuperar requisitos prévios. Agenda, disponibilidade ao aluno, preferências semanais, confirmações, remarcação, aprovação/recusa com justificativa quando necessária, disponibilidade dinâmica, histórico, presença automática e notificações. Personal mantém controle final. Sem cálculo obrigatório de deslocamento, fila de preferência ou duplicação de presença e início de atendimento.
- **Google Agenda.** Fonte principal. Eventos pessoais, profissionais e compartilhados, bloqueio quando aplicável, opção de ignorar compartilhados que não ocupam horário, privacidade familiar, disponibilidade sem detalhes e sincronização com prevenção de conflitos. Aluno usa só o WAND METHOD.
- **WhatsApp.** Recuperar planejamento. Cada personal configura número profissional próprio. Confirmações preferencialmente 8–12 horas antes, opção de confirmar/remarcar, mensagens por aluno, regras para alunos que treinam juntos e avaliação de grupos pela API oficial. Integrar respostas à agenda, rastrear entregas/respostas, evitar duplicidade e respeitar autorizações, consentimentos e políticas. Projetar o isolamento entre profissionais/números. Avaliar custos, limitações, confiabilidade e segurança de alternativas oficiais antes de contratar/conectar número real, sem expor contas a bloqueios indevidos.

## 7. Protocolo permanente de homologação

- **Aluno.** Link oficial, abertura, instalação/identidade PWA, solicitação com Turnstile real, recebimento e aprovação pelo personal, comunicação, pré-contratação, orçamento e negociação, contrato, aceite, condições de liberação, senha, primeiro login, painel, notificações e funcionalidades internas.
- **Personal.** Login, Minha Conta, alteração de senha, push, caixa de adesão, aprovação, pré-contratação, orçamento, contrato, liberação, gestão de alunos, prescrição, acompanhamento, avaliações, relatórios, retorno contextual e retomada de processos.
- **Por impacto.** Android, iOS compatível, desktop, claro/escuro, atualização da página, instalação nova pelas diferentes entradas incluindo login, atualização de instalação existente, isolamento, preservação de dados, integrações reais, notificações, links externos, autenticação e identidade visual. Separar testes automatizados, simulados, hospedados e físicos. Quantidade de testes não substitui jornada comprovada.

## 8. Execução e continuidade

Executar análise, correções, regressões, homologação e documentação em lotes autônomos. Concluir dependências antes de avançar e seguir em tarefas independentes se houver bloqueio. Pedir intervenção indispensável em linguagem simples para uso por celular. Não usar dados reais em testes sem autorização e não alterar contas reais para simular fluxos. Escritas de teste só em homologação privada, com isolamento e segurança preservados.

Publicações prontas e autorizadas são independentes. Verificar compatibilidade com produção e preservação de dados, rodar testes proporcionais, preparar reversão e registrar arquivos e commits. Nova publicação, mudança sensível, exclusão fora do escopo autorizado ou serviço pago exige autorização específica. Confirmar publicação no destino antes de declarar implantada.

A cada checkpoint registrar etapa, última ação, arquivos, commit, testes, resultados, pendências, autorizações, bloqueios e próxima ação. Retomar deste ponto sem repetir trabalho comprovado. Relatar separadamente execução, testes, homologação e publicação, com pendências reais.

## Ordem de execução

1. Exclusão seletiva autorizada.
2. Entrada do primeiro aluno real.
3. Contratação e primeiro acesso em homologação.
4. Push real.
5. E-mail automático.
6. Pré-contratação e orçamento.
7. Jornada inteligente de contratação.
8. Navegação e confirmações globais.
9. Auditoria de Auth e domínios.
10. PWA em iPhone físico.
11. Preparação da privatização.
12. Proteção do código e auditoria de exposição.
13. Backups automatizados.
14. WAND AGENDA.
15. Google Agenda.
16. WhatsApp.

## Checkpoint 02/12/2026 às 19h02 UTC

- **Limpeza concluída.** Seis objetos removidos pelo painel e 247 registros de banco/Auth em 43 tabelas removidos na transação, incluindo as três fichas e as três contas. Total reconciliado com o inventário: 253.
- **Integridade.** Todos os predicados do inventário retornaram zero antes do commit. As restrições referenciais foram verificadas e os checksums de registros fora do escopo em tabelas inventariadas e descendentes por FK permaneceram iguais. Duas tentativas abortaram integralmente por ordem de dependências entre sessões, adaptações e protocolos. A ordem foi corrigida sem alterar as constraints.
- **Pós-commit.** Zero fichas, zero objetos nos seis caminhos, uma conta Auth com perfil administrativo, uma solicitação real aprovada preservada e gatilho de proteção de avaliações liberadas habilitado. Nenhuma implantação foi realizada.
- **Próxima frente.** Reaproveitar o convite fictício existente para comprovar senha e primeiro acesso. Na auditoria independente de push, foram localizados handlers de recebimento e clique no service worker, configuração pública VAPID e ensaio SQL de inscrição e fila. A regressão dirigida de entrega passou (1/1). Ainda é necessário confirmar transporte e agendamento efetivos em homologação e testar entrega real em dispositivo autorizado.
- **Arquivos.** Apenas este plano foi atualizado no commit deste checkpoint.

## Checkpoint anterior de 02/12/2026

- **Base e evidências.** `c37558c` em produção. `67e3e44` em homologação. Consulta de produção confirmou solicitação real aprovada, sem ficha e sem Auth. Nenhum teste anterior foi repetido para esta alteração documental.
- **Arquivos.** `WAND_MASTER_PLAN.md`, versionado no commit que introduz este checkpoint.
- **Autorizações.** Exclusão seletiva previamente autorizada e backup validado. Matrícula real somente em leitura neste lote. Mudanças de escopo futuro aguardam autorizações aplicáveis.
- **Próxima ação.** Após login no Storage, conferir os seis objetos e as dependências atuais antes da exclusão. Em paralelo, o primeiro aluno pode ser encaminhado pelo fluxo comercial atual. Para concluir o teste de primeiro acesso, reaproveitar o convite já registrado da ficha fictícia com contrato aceito.

## Checkpoint de desenvolvimento de 02/12/2026

- **Push.** O service worker preserva o aviso de descanso e recebe avisos genéricos da central sem conteúdo clínico na tela bloqueada. O clique conserva o ID do aviso e o perfil após login. As centrais resolvem o destino a partir dos registros acessíveis na sessão e reaproveitam a lógica de leitura e retorno. A fila de QA cobre oito tipos já suportados pelas centrais, sem reprocessar o histórico. Ainda falta integrar outras fontes, inclusive cadastro e treino concluído.
- **Transporte QA.** Edge Function restrita ao projeto de homologação, a um usuário fictício e a uma inscrição autorizada. Registra aceitação pelo provedor, falha ou endpoint expirado. Uma tentativa por aviso neste ensaio evita duplicação automática. Agendamento, gestão de inscrições nos dois perfis, retentativas e entrega física permanecem pendentes. Sem deploy da função, chave VAPID exclusiva ou inscrição física nesta rodada.
- **Comunicações.** Recebimento e aprovação de solicitações geram eventos transacionais idempotentes sem endereço na fila. O processamento com Resend, os links de preferências e a confirmação efetiva de entrega não estão habilitados. O aceite contratual anterior permanece comprovado.
- **Pré-contratação.** Banco preparado para criar uma pré-contratação por solicitação aprovada ainda sem ficha, guardar preferências de negociação externa e salvar/editar orçamento manual em rascunho. RLS limita leitura ao treinador responsável. Rascunhos repetidos mantêm a versão e uma versão enviada ou aceita não pode ser editada pela RPC. O fluxo atual de contratação segue intacto. Formulários, link seguro do aluno, envio, negociação e geração de contrato a partir do aceite ficam para o próximo lote.
- **Primeiro acesso.** Pendentes somente a definição da senha e o primeiro login pela interface no convite fictício existente. Não repetir o contrato já aceito.
- **Testes.** Node 22.23.5: suíte completa com 80 testes aprovados e um ignorado. Ensaios locais das filas e transações no PostgreSQL do Supabase de homologação com rollback, incluindo preferência, orçamento, rejeição de alteração após aceite e bloqueio da conta de aluno. Transporte e service worker verificados por simulação; sem prova de entrega física.
- **Arquivos.** PWA, login/centrais, Edge Function QA, três migrações candidatas, testes de entrega e este plano. Alterações versionadas neste checkpoint de desenvolvimento. Sem implantação ou mudança em produção.

## Checkpoint de homologação comercial e push — 02/12/2026

- **Disponível no banco de homologação.** Seis migrações comerciais e de push aplicadas exclusivamente em `kcusxtfvcwqdflszqjes`. Ensaios SQL com rollback comprovaram preferências, expiração e uso único, solicitação de ajuste, nova versão, aceite e escopo do processador. Um ensaio local adicional confirmou que a geração do contrato reaproveita o valor aceito e retorna a mesma proposta ao repetir a operação. Nenhum contrato anteriormente homologado foi alterado.
- **Interfaces candidatas.** Pré-contratação do WandCoach, convite do interessado sem login, preferências por modalidade, rascunho de orçamento, aceite/recusa/ajuste, histórico de versões e continuidade para o contrato existente com preços e condições preenchidos. A contratação direta existente segue disponível. As centrais têm controle de inscrição push por dispositivo. O gerador privado incluiu 224 arquivos com a referência exclusiva ao banco de homologação. O frontend dessa revisão ainda precisa ser implantado no Pages privado e validado em navegador.
- **Edge Functions de homologação.** `wand-comunicacao-adesao` v2 e `wand-push-homologacao` v1 ativas. A comunicação possui modelos de recebimento, aprovação e orçamento, idempotência no Resend e links com assinatura HMAC e validade de 48h. O transporte push está limitado a um destinatário fictício e endpoint previamente autorizado. Smoke HTTP sem credenciais: comunicação 503 por configuração incompleta e push 401 por exigência de autenticação. Nenhuma mensagem real foi emitida.
- **Intervenções agrupadas.** Configuração do segredo HMAC de alta entropia `WAND_QA_LINK_COMERCIAL_SECRET` no cofre da Edge Function, mantendo a origem privada, remetente e destinatário de teste existentes. Para o push, usar par VAPID exclusivo de QA e inscrever um dispositivo fictício depois de subir a variante com service worker ativo. Validar uma rodada de e-mail/link e push com o app fechado. Não repetir o aceite contratual anterior nem trocar a caixa existente sem necessidade. Definição de senha e primeiro login permanecem pendentes na interface.
- **Próximo lote.** Implantar variante privada após conferir Access para principal e prévias. Configurar agendador para as filas, comprovar estados de entrega no Resend, ampliar o push a todas as fontes do plano e validar fluxo contextual em um dispositivo. Outras comunicações continuam no backlog do plano.
- **Testes.** Node 22 com `WAND_LEGACY_PGLITE` apontando para a instalação local de PGlite. O teste antes ignorado exige essa variável. Suíte final com 82 aprovados, zero falhas e zero ignorados. Simulação de HMAC confirmou bloqueio de token adulterado, origem externa e execução fora de QA. Validação física e entrega externa ainda abertas. Nenhuma publicação em produção.

## Checkpoint operacional da homologação privada — 02/12/2026

- **Frontend privado implantado.** Cloudflare Pages `wand-method-homologacao`, implantação canônica `b3dd0afa-7aca-40ce-9439-8e9467df68f3`, revisão de frontend `4553bae`, 224 arquivos. Proteção confirmada em 16 requisições sem cookies à raiz, páginas comerciais, scripts, CSS, manifesto, ícone e service worker no domínio principal e no alias da implantação. As duas políticas do Access continuam limitadas ao destinatário aprovado. Frontend conectado exclusivamente a `kcusxtfvcwqdflszqjes`.
- **Cofre e execução.** Assinatura HMAC e credencial do agendador geradas no Vault de homologação. Par VAPID gerado pela Edge Function e persistido no Vault. Somente a chave pública é fornecida ao cliente de homologação. `pg_cron` ativo a cada dois minutos e chamadas via `pg_net`. Edge Functions `wand-comunicacao-adesao` v4 e `wand-push-homologacao` v3. Nenhum valor secreto no Git nem na saída dos testes.
- **Comunicações comprovadas até o provedor.** O 503 foi corrigido com assinatura no Vault. As primeiras chamadas da fila retornaram 403 porque o papel de serviço não conseguia ler as colunas da solicitação. Após conceder apenas as colunas necessárias no QA, o Resend aceitou as duas mensagens do cenário integrado, recebimento e aprovação com link de preferências. Falta confirmação na caixa. Não reenviar se ambas já chegaram. O aceite contratual anterior permanece validado.
- **Eventos.** Push ampliado para preferências recebidas, orçamento aceito, recusado ou com ajuste solicitado no WandCoach, e adaptação cancelada no aluno. SQL com rollback confirmou fila e central comerciais para o treinador responsável. Os demais eventos ainda não conectados às fontes seguem pendentes; entrega em dispositivo físico ainda não comprovada.
- **Jornada comercial.** Chromium com respostas simuladas em 390 e 1280 px verificou preferências, ajuste, aceite, rascunho, alternância de tema no WandCoach sem perder valores, navegação e contratação direta. O teste encontrou valor de tabela substituindo o acordado ao selecionar a modalidade na minuta. Após a correção o teste gerou a minuta com o valor e as condições aceitas. O ensaio pode ser repetido com `python3 scripts/testar-jornada-comercial-ui.py <pasta-isolada>`. Node 22 com PGlite: 82 aprovados, sem falhas nem pulos.
- **Rodada manual única.** No celular, entrar no Pages privado, usar a conta fictícia WandCoach e ativar notificações na central. Fechar o PWA. Na caixa controlada, abrir a aprovação do cenário integrado pelo navegador e enviar preferências fictícias. Confirmar o push e seu destino; na pré-contratação, completar a negociação do orçamento sem repetir o aceite contratual anterior. Usar o convite de acesso fictício já existente para definir senha e fazer o primeiro login. Caso o convite tenha expirado, reemitir somente o convite de acesso à mesma caixa.
- **Próxima ação.** Conferir o retorno da rodada integrada, retestar desvios e ligar os eventos restantes do plano mestre. Produção, branch principal, DNS e projeto Cloudflare de produção não alterados.

## Continuidade após homologação física Android — base `9dd1dd7`

- **Evidências preservadas.** O responsável confirmou login fictício do WandCoach, ativação do push, chegada dos dois e-mails, abertura e envio do formulário, push com o PWA fechado e acesso ao registro após tocar no aviso. O aceite contratual da rodada anterior também permanece comprovado. Essas etapas não precisam ser repetidas integralmente.
- **Decisão comercial.** A área de Contratos mantém **Contrato por aluno**, **Nova proposta** e **Todos os contratos**. Preferências e elaboração da proposta são etapas de Nova proposta. O alerta aponta ao interessado exato. O formulário mostra a modalidade comercial e os campos aplicáveis. A proposta conserva preços manuais, prazo, duração, descontos, pagamento, negociação e versões; a minuta reaproveita as condições aceitas. Aceite comercial e contratual têm finalidades distintas. A contratação direta e a liberação apenas conforme as condições existentes foram preservadas.
- **Decisão de push.** Usar títulos e próximas ações por evento, sem nomes, valores ou dados clínicos na tela bloqueada. Usar o símbolo oficial monocromático apenas em `badge`; `icon` e arquivos de instalação permanecem oficiais. O sistema operacional escolhe a apresentação final. O sino continua abrindo a central. O clique em avisos novos usa um destino interno tipado; rotas comerciais, contratuais e de sessão recebem o registro. Login respeita o perfil e retoma o destino. Payload antigo ainda é suportado durante a atualização do service worker.
- **Correções desta revisão.** Novo badge branco com alfa derivado do símbolo oficial; conteúdo por tipo nos dois perfis; novos produtores de cadastro, aceite contratual e treino concluído; jornada incorporada à área de Contratos; nomenclatura comercial; controles, campos, logo, tema e confirmação de próximo passo no formulário externo. A URL independente anterior só redireciona para Nova proposta.
- **Evidências técnicas.** 83 testes Node com PGlite, sem falhas ou pulos. Chromium executou sete cenários com backend simulado em 320, 390 e 1280 px, incluindo alteração de tema no WandCoach, proposta, negociação, contratação direta e minuta fiel ao orçamento. Teste do service worker verificou título, privacidade, badge distinto do ícone, destino interno e reconstrução após login. Validação física do badge e da versão corrigida permanece aberta.
- **Pendências reais.** Ligar as fontes restantes do plano mestre, inclusive check-ins, e validar as rotas respectivas. Confirmar no dispositivo o badge, a chegada direta à etapa de Contratos e o primeiro uso com o convite fictício pré-existente. Reemitir somente esse convite se efetivamente vencido. Nenhuma publicação ou alteração em produção.
- **Implantação confirmada.** Revisão de frontend `fb60b64` implantada exclusivamente no Pages privado em `05422037-38b8-4e51-8a32-a0a4e45ea228`. O domínio principal e o alias exigiram Access nas 14 requisições sem sessão. A Edge Function push v4 e os novos produtores estão somente em homologação. O ensaio transacional confirmou um aviso e um item na fila para o novo cadastro. O formulário externo foi retestado nos dois temas nas três larguras.
- **Retomada.** A solicitação fictícia do teste físico já tem preferências gravadas. Retomar por Contratos, elaborar a proposta e testar o aviso novo com o PWA fechado. A conta fictícia vinculada ao convite anterior continua sem configuração de senha e sem login registrado. Verificar o convite existente pela caixa autorizada; nenhum convite foi reemitido nesta revisão.

## Rodada consolidada da jornada comercial — 03/12/2026

- **Evidências físicas preservadas.** Preferências recebidas, orçamento por e-mail, revisão externa, solicitação de ajuste, avisos internos e push no Android com destino correto, envio da segunda versão, aceite de R$ 350,00 e histórico das duas versões. Isso comprova o fluxo funcional até o aceite comercial. A aprovação visual definitiva e o primeiro acesso ainda estão em aberto.
- **Bloqueio real da contratação.** A solicitação fictícia 7 tem versão 1 (R$ 400,00, ajuste solicitado) e versão 2 (R$ 350,00, aceita, 2 sessões semanais de 50 minutos, cartão, mensal). Seu e-mail coincide com o da ficha 5, que já tem conta Auth e uma proposta anterior. Nome, telefone e modalidade divergem, e nenhuma relação existente vincula a solicitação à ficha. A titularidade comum não foi comprovada. A continuação comercial exige que o treinador seja o responsável; reaproveita vínculo existente ou cria a primeira ficha sem colisão; em caso de conflito protege o orçamento aceito e indica como prosseguir. Nenhuma ficha, proposta ou conta da jornada foi modificada.
- **Interface e envio.** Preferências e versões podem ser expandidas individualmente. A versão vigente, o pedido de ajuste e a próxima ação ficam em evidência. Frequência aproveita resposta reconhecida; revisão carrega última versão. Duração e pagamento têm opções sugeridas, com valores personalizados. A ação principal revisa e envia sem salvar antes. Estados do provedor são consultados por RPC do titular, com trava de concorrência e chave idempotente no Resend. Uma versão com envio aceito fica aguardando resposta sem botão de reenvio. Aceite do provedor não comprova entrega. As duas versões existentes estão com aceitação do provedor registrada.
- **Experiência externa.** Justificativa aparece ao escolher ajuste; aceitar, ajustar e recusar pedem confirmação e só exibem a conclusão oficial após retorno confirmado. Áreas principais permanecem em Contratos. Campos, botões, histórico e diálogos compartilham os componentes globais, com ilha fixa nas rotas autenticadas e sem ilha nos convites.
- **Marca nos e-mails.** A origem privada da imagem exigia Cloudflare Access, indisponível ao cliente de e-mail. As funções de QA usam a logo oficial pública já existente, com SHA-256 idêntico à versão de origem. Os links de ação continuam privados. E-mail revisado e ícone de agrupamento Android ainda exigem observação física; o sistema pode mostrar o ícone da origem no cabeçalho do grupo, mesmo quando o badge individual é aplicado. A instalação do PWA não foi alterada.
- **Avisos e etapas.** Push e os destinos já homologados foram preservados. A situação da versão separa notificações históricas de pendências reais: ajuste da versão 1 resolvido; aceite da versão 2 pendente enquanto não houver proposta contratual. Check-ins e as demais fontes ainda não integradas permanecem no backlog de eventos.
- **Testes e próxima ação.** 83 testes Node; sete cenários Chromium 320/390/1280 px com temas claro/escuro, envio direto e minuta de R$ 350,00 simulada. Ensaios SQL com rollback confirmaram bloqueio da colisão, preservação do orçamento vigente, reutilização idempotente da ficha vinculada, isolamento e estado das pendências. Retomar em **Continuar para o contrato** na versão 2, após comprovar o vínculo por referência confiável ou confirmar o e-mail correto do interessado. Nenhuma repetição manual da negociação. Aceite contratual prévio e pendência de senha/primeiro login continuam preservados.
- **Consulta de resposta registrada.** Enquanto o convite assinado permanecer válido, reabrir uma resposta concluída exibe somente o estado e a próxima etapa. O convite consumido continua impedido de registrar nova decisão. A regressão no QA verificou ambas as versões e bloqueio de execução da RPC pública.
- **Revisão implantada.** Frontend `5b91f96` no Pages privado, deploy canônico `99b91533-73f1-4216-a7e6-4aa427680487`. Cloudflare Access confirmou redirecionamento em 12 verificações sem sessão no domínio principal e no alias. Edge Functions comerciais nas revisões adesão v6 e contrato v4, exclusivamente no Supabase de homologação. Nenhum e-mail de teste reenviado nesta rodada e nenhum dado de produção alterado.

## Checkpoint de retomada da proposta aceita — 03/12/2026

- A solicitação fictícia 7 e a ficha fictícia 5 são cenários distintos, conforme confirmação do responsável. A solicitação ganhou identidade de cadastro exclusiva no Supabase de homologação. A ficha 5, seu Auth, contrato anterior, as duas versões comerciais, o ajuste, o aceite de R$ 350,00, os links e as notificações foram verificados antes e depois da alteração na mesma transação.
- A caixa de e-mail autorizada continua sendo apenas o canal de entrega. As Edge Functions de homologação conferem a solicitação exata e o vínculo formal da ficha antes de redirecionar e-mails de testes para essa caixa. A identidade usada no cadastro e em futuros convites Auth permanece distinta. Nenhum vínculo é inferido por coincidência de e-mail. As regras de entrega e identidade da produção permanecem as mesmas.
- Em teste com rollback, **Continuar para o contrato** criou uma ficha independente, reaproveitou o mesmo ID em nova tentativa e converteu a versão 2 em um único contrato de R$ 350,00. O ensaio foi revertido. O valor, duas sessões por semana de 50 minutos, cartão e vigência mensal permanecem na versão aceita. As 83 regressões passaram, incluindo a entrega simulada restrita e a rejeição de ficha fora do cenário.
- A próxima validação começa na proposta aceita, em **Continuar para o contrato**. Nenhuma ficha, conta Auth ou contrato novo foi antecipado. Sem reenvio de etapas anteriores. Edge Functions de QA: adesão v7 e contrato v5. Frontend privado preservado em `5b91f96`. Sem publicação em produção.

## Checkpoint — revisão e envio de contrato (03/12/2026)

- **Diagnóstico.** O HTML tinha dois botões com `id="enviar"`. O handler contratual ficava no botão comercial oculto. Além disso, o handler antigo só criava a proposta e delegava o transporte à lista. A solicitação 7 já estava vinculada à nova ficha fictícia 10, sem contrato persistido, registro de verificação ou carimbo de envio. A proposta aceita de R$ 350,00 e o histórico seguem intactos.
- **Fluxo corrigido.** Gerar minuta abre a tela exclusiva **Revisar contrato** no mesmo fluxo de Contratos. O rascunho é restaurável na mesma sessão. A revisão exige confirmação de leitura. **Enviar contrato** grava a versão revisada, chama o serviço de e-mail e exibe o componente oficial de conclusão apenas após confirmação do servidor. A navegação seguinte abre o contrato pelo ID. O botão Voltar usa somente a seta do componente oficial.
- **Duplicidade e recuperação.** A proposta comercial gera um único contrato associado. A reserva de envio é transacional por ID e o Resend recebe chave idempotente. Um envio anterior confirmado é reaproveitado; uma tentativa de transporte de resultado incerto fica em conferência para evitar disparo duplicado. Contrato salvo aguardando envio reabre na revisão. A Edge Function contrato v6 e sua migração foram aplicadas somente no QA.
- **Testes.** SQL com rollback verificou revisão da ficha correta, R$ 350,00, bloqueio de reserva concorrente e recuperação de confirmação anterior. Chromium validou geração, recarga da revisão, confirmação obrigatória, falha visível sem sucesso indevido, reenvio no mesmo contrato simulado e sucesso após confirmação. Nenhum e-mail real foi disparado.
- **Próxima ação.** Retomar na edição de minuta da ficha 10 com o orçamento 7. O documento gerado no fluxo anterior não persistiu. Gerar a minuta revisada, conferir e enviar no ambiente privado. A entrega efetiva fica para essa validação; nenhuma etapa da negociação precisa ser refeita.
- **Implantação e evidência final.** Frontend `f364791` no Pages privado, implantação canônica `d3613e42-d23b-47df-88aa-45df9e2142cf`. Seis verificações sem sessão no domínio principal e no alias exigiram Cloudflare Access. 84 testes Node aprovados sem falhas ou pulos. Verificação posterior ao rollback confirmou a versão 2 aceita, ficha 10 e zero contratos gravados para ela. Produção intacta.

## Checkpoint de acesso e recuperação do WandCoach — 03/12/2026

- **Pré-condições auditadas.** O pacote canônico usa somente a referência Supabase de QA. A busca por chaves secretas de provedor e chaves privadas no pacote textual ficou vazia. As tabelas comerciais, de cadastro, de perfis e de avisos têm RLS ativa. As 15 imagens estão num bucket privado de QA; o bucket público de avatares do treinador está vazio. O inventário do Auth encontrou quatro contas de teste e uma conta da caixa controlada, sem outras contas. Cadastro aberto e login anônimo no Supabase Auth estão desativados.
- **Limite da abertura.** O SMTP e as restrições efetivas de envio dos endpoints nativos do Supabase Auth não ficaram disponíveis na configuração pública nem no conector. As compilações antigas ainda têm aliases. A retirada do Access depende de comprovar o controle de destinatários no Auth, assim como o isolamento dos aliases que forem abertos. As políticas externas ficaram intactas.
- **Recuperação controlada.** A opção Esqueci minha senha usa a Edge Function exclusiva de QA para `coach@wand.test`. A identidade do login é separada da caixa de entrega. A API valida a caixa autorizada, reserva uma tentativa em 15 minutos e gera link de uso único sem retornar token à interface. O transporte é independente do SMTP nativo. O cabeçalho da prévia permite o caminho de verificação somente no Auth de QA. O login normal preserva sua sessão na mesma origem após recargas.
- **Evidência.** 85 testes Node aprovados, incluindo destino controlado, origem inválida e prevenção de repetição. Ensaio SQL com rollback confirmou a conta fictícia única, o limite de tentativas e falta de permissão anônima para a RPC. Edge Function adesão v8 implantada em QA. Nenhum envio real ou redefinição disparados pela automação.
- **Retomada.** Continuar na minuta da ficha 10/orçamento 7, sem reabrir negociação, cadastro ou aceite comercial. Nenhuma exclusão, mudança de RLS ou alteração de produção.
- **Implantação confirmada.** Frontend `db72b47` ativo no projeto privado, deploy canônico `c032ca1c-7afc-479d-a31d-a687728b0dc0`. Seis verificações confirmaram Cloudflare Access para recuperação, troca de senha e retomada do contrato no domínio e no alias. Endpoint de recuperação respondeu genericamente a uma identidade fora do escopo sem disparar e-mail.

## Pré-condição para retirar o Access da homologação atual — 03/12/2026

- O destinatário controlado continua configurado no transporte do aplicativo. Foi preparada uma barreira adicional de e-mail nativo do Auth: a Edge Function `wand-bloquear-email-nativo-qa` v1 rejeita qualquer evento de envio com HTTP 403, sem ler destinatários, OTPs ou outros campos. Ao ser registrada como **Send Email Hook**, substitui o envio nativo. As Edge Functions de recuperação e contratos continuam enviando à caixa autorizada. O login por senha e o refresh da sessão continuam no Auth de QA.
- O handler está implantado somente em `kcusxtfvcwqdflszqjes`. Foram aprovados 86 testes Node e um smoke HTTP 403; esse resultado comprova o handler, não a vinculação no Auth. Nenhum e-mail ou teste manual disparado. Nenhuma permissão, dado de negócio ou configuração de produção alterada.
- **Bloqueio administrativo.** O conector não oferece leitura ou escrita na configuração de Auth Hooks. A CLI não tem token de administração disponível. O projeto de QA precisa registrar em **Authentication → Auth Hooks → Send Email → HTTPS** a URL `https://kcusxtfvcwqdflszqjes.supabase.co/functions/v1/wand-bloquear-email-nativo-qa`. Se o painel solicitar segredo, gerar ali e mantê-lo no painel. O handler rejeita chamadas e não necessita da cópia do segredo.
- Após a ativação, verificar pela API nativa do Auth com uma conta fictícia, exigindo erro do hook sem transporte, e conferir que login e recuperação controlada continuam funcionais. Só depois retirar a política correspondente ao domínio canônico de homologação, mantendo aliases anteriores protegidos. Por enquanto o contrato da ficha 10/orçamento 7 segue atrás do Access e no mesmo ponto.

## Acesso direto à homologação atual — 03/12/2026

- O responsável ativou o **Send Email Hook** no Auth de QA. A recuperação nativa da conta fictícia retornou HTTP 500 com a mensagem do Auth `Unexpected status code returned from hook: 403`, comprovando que o Auth chamou a barreira e interrompeu o envio. O fluxo de recuperação pelo aplicativo segue restrito à caixa autorizada.
- Foi retirada apenas a aplicação do Cloudflare Access do endereço canônico `wand-method-homologacao.pages.dev`. O login e o endereço do contrato responderam HTTP 200 após o redirecionamento normal do Pages para a URL sem extensão. Os dois serviram o cliente de QA. O alias da implantação segue exigindo Access (HTTP 302).
- Login por senha e configuração de persistência da sessão preservados. Próxima ação: retomar na ficha 10/orçamento 7, em geração, revisão e envio da minuta. Nenhum dado da jornada, política do banco ou recurso de produção foi alterado.
