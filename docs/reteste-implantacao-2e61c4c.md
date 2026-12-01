# Reteste consolidado da implantação de homologação

A implantação ativa do projeto `wand-method-homologacao` é `b6c3dad0-bb21-4023-bc08-14136a4b0df6`, criada com o commit `2e61c4c` da branch `dev/design-system-global`. O frontend usa o Supabase `kcusxtfvcwqdflszqjes`. O reteste de 1º de dezembro de 2026 preservou o pacote, as regras de negócio, o banco e as políticas de segurança.

| Camada | Resultado deste lote | Limite da evidência |
| --- | --- | --- |
| Suíte Node.js 22 | 62 de 62 passaram com PGlite descartável, incluindo Treinos, Design System, fotografia, notificações e WAND LEGACY. | A primeira execução passou 61 e pulou o ensaio SQL. O reteste com o banco descartável executou os 62. |
| HTTPS e Cloudflare Access | Oito requisições sem sessão redirecionaram para o Access. Foram verificados a raiz, o login, a folha de estilos e o service worker nos endereços principal e imutável da implantação. | O login do Cloudflare seguido do login interno na origem remota não foi automatizado. |
| Auth e permissão de leitura | As três contas fictícias autenticaram. Cadastro público e login anônimo estavam desativados. As consultas cruzadas nas duas direções retornaram vazio para treinos, pareceres posturais, fotos e notificações. | As consultas testam leitura de registros. Escritas, revogação e downloads têm evidências anteriores separadas. |
| Chromium, visão do aluno | 36 combinações de rota e largura passaram, com ambos os temas. Treinos, Evolução, Bem-estar, Ficha, Avaliações, Fotografia, WAND LEGACY, Treinador, Jornada, Notificações, Contratos e Anamnese. | Verificação de abertura, presença do controle de tema, preservação da rota e ausência de rolagem horizontal no nível da página. |
| Chromium, WandCoach | 18 combinações de rota e largura passaram, com ambos os temas. Alunos, Fotografia, Contratos, biblioteca de exercícios, Avaliação Física e Bem-estar. | Mesmas verificações do aluno. Rotas com seletor genérico receberam cobertura de abertura, tema e largura, sem asserção de cada conteúdo interno. |
| Chromium, formulário de Anamnese | Em 1280, 390 e 320 px, a alternância preservou a etapa, a URL e o preenchimento local. O único Voltar retornou à seleção de etapas, com o próximo destino apontando para Minha Jornada. | O preenchimento não foi enviado. |

O Chromium serviu os arquivos do ZIP implantado com os cabeçalhos de homologação, fora do Cloudflare Access. As sessões vieram do Auth real de homologação, e as consultas permitidas foram encaminhadas ao Supabase isolado. Não houve envio externo ou gravações deliberadas no banco. A galeria da rodada contém 36 capturas agrupadas em 18 páginas, com temas claro e escuro e comparação entre 1280 e 390 px. A largura de 320 px integra as verificações automatizadas. O primeiro ensaio de tema procurava o atributo `aria-label` em botões que usam texto como nome acessível. O ensaio foi corrigido para verificar o nome acessível efetivo. Nenhuma regressão confirmada exigiu alteração no aplicativo neste lote.

## Evidência reaproveitada e pendências

O [relatório consolidado anterior](retorno-homologacao-global.md) e a [matriz de encerramento](encerramento-homologacao.md#matriz-final) registram os ensaios com gravação e as exceções. Foram reaproveitadas as evidências de prescrição, execução remota, duplicação, treino presencial, histórico, catálogo oficial, privacidade e revogação das fotos, comparação fotográfica, publicação postural, notificações, consentimentos, WAND LEGACY, contratos e módulos complementares. Os fluxos de gravação desses módulos não foram reexecutados neste lote.

A origem verificada para a configuração de entregas é `https://wand-method-homologacao.pages.dev`. O pacote de aprovação visual mantém o service worker desativado e a política de conteúdo restringe as rotas de envio externo. E-mail real depende da configuração da função isolada e do teste com destinatário controlado. Push real depende de variante com service worker, remetente e dispositivo de teste. Veja o [roteiro de entregas](configuracao-entregas-homologacao.md). Os testes podem seguir em lote após essas condições.

## Aprovação humana

- Conferir na galeria contraste, hierarquia dourada/prateada, legibilidade e acabamento nos dois temas, com atenção à ilha inferior em mobile.
- Validar profissionalmente o conteúdo e a apresentação dos pareceres, das comparações e dos métodos nas evidências consolidadas.
- A autorização de publicação é separada. O procedimento de transição das fotografias e o plano de rollback continuam registrados na matriz de encerramento.

[Abrir o login protegido de homologação](https://wand-method-homologacao.pages.dev/login.html)

## Reteste dirigido após revisão da galeria

As mensagens em Meus Treinos, Contratos do personal e Central Fotográfica do personal foram causadas pela lista de RPCs permitidas no navegador de teste. A lista omitira consultas específicas desses módulos. Com as consultas de leitura habilitadas, o Supabase de homologação devolveu HTTP 200 e a interface exibiu a área de treinos disponíveis, a lista de contratos ou seu estado vazio, e os cartões da Análise Postural. A nova verificação espera conteúdo renderizado e rejeita avisos de integração.

Na Avaliação Fotográfica do aluno, o tema claro misturava os painéis locais escuros com as cores globais de texto do tema. Os componentes afetados agora usam as superfícies prateadas e os tokens de contraste do Design System. O escopo da folha de estilos é o módulo do aluno no tema claro.

As quatro telas passaram em Chromium a 1280, 390 e 320 px, nos dois temas, com as sessões fictícias e respostas reais do Supabase de homologação. O teste rolou até o último elemento renderizado e comparou sua posição com o topo da ilha fixa. Em fotografia do aluno, abriu também Privacidade e autorizações e conferiu a superfície clara e a cor do título. O ensaio reaproveitou o pacote implantado com a nova folha de estilos. As evidências deste reteste são independentes da sessão real do Cloudflare Access.

## Homologação funcional complementar das notificações

O cartão do WandCoach abria o destino sem executar a ação de leitura. Na visão do aluno, a abertura registrava apenas itens informativos e não registrava solicitações pendentes. Os dois perfis agora compartilham, dentro de cada cartão, a ação de leitura entre o link e o botão de confirmação. A navegação padrão aguarda a confirmação da gravação, mantém a origem e permite tentar novamente se a gravação falhar. Status de atendimento e de resolução continuam sob responsabilidade das ações de negócio. Nenhuma alteração de esquema, política ou Design System foi necessária.

| Ensaio executado nesta rodada | Resultado |
| --- | --- |
| WandCoach, aviso de treino concluído | Clique em aviso fictício não lido, abertura da sessão correspondente, leitura confirmada pela API, retorno a Não lidas, redução de uma unidade no contador e aviso presente no Histórico após recarregar. |
| Aluno, solicitação de avaliação física | Abertura do formulário pelo aviso, leitura persistida, contador reduzido e solicitação mantida em Pendências após a abertura e em nova sessão. A outra conta fictícia recebeu negativa ao tentar registrar a leitura. |
| Aluno, conclusão do formulário | Preenchimento e envio de medida fictícia pelo botão da interface, confirmação, retorno ao filtro original e retirada da pendência apenas após o envio, com status confirmado pela API. |
| Segurança | As duas contas de aluno permaneceram isoladas em consultas cruzadas de treinos, pareceres, fotos e notificações. |
| Regressão | 64 testes passaram com Node.js 22 e PGlite descartável. O Chromium serviu o pacote candidato localmente com sessões reais do Supabase de homologação. |

O [inventário funcional anterior](inventario-homologacao.md) e a [matriz consolidada](encerramento-homologacao.md#matriz-final) mantêm as evidências de prescrição, execução, duplicação, treino assistido, fotografia, postural, anamnese, consentimentos, bem-estar, saúde feminina, contratos e WAND LEGACY. Os demais formulários e gravações desses módulos não foram reexecutados integralmente neste lote. Os testes de entrega real por e-mail, push e login duplo na origem protegida permanecem separados. A aprovação profissional do conteúdo e a autorização de publicação continuam com o responsável.
