# Retorno da homologação global

Base anterior `7cdcce3`, na branch `dev/design-system-global`. Os testes desta rodada utilizaram somente o projeto `kcusxtfvcwqdflszqjes`. O [inventário anterior](inventario-homologacao.md) distingue a validação SQL, a API autenticada, a interface e os fluxos externos reservados.

| Área | Classificação e evidência |
| --- | --- |
| WandCoach e Treinos | O indicador de programas não recebia dados. A tela passou a contar os programas ativos do WandCoach e o atalho abre a central de Treinos. O ciclo real de prescrição, execução, carga, conclusão e histórico já tinha passado. A conferência visual do contador e a regressão de WAND FORCE, cronômetro, duplicação, revisão de métodos e treinos assistidos continuam pendentes. |
| Editor e navegação postural | A tela oferecia alunos que a política rejeita para escrita e um caminho enviava `aluno_id` enquanto o editor procurava `id`. A lista passou a exigir o vínculo por treino e o editor aceita os dois parâmetros. O acesso sem vínculo mostrou uma resposta clara. A confirmação de sucesso continua dependente da confirmação do banco. |
| Rascunho e relatório | A API real confirmou criação, atualização, publicação com o mesmo ID, privacidade do rascunho e leitura do parecer somente pelo titular e WandCoach vinculado entre as sessões testadas. A geração e a edição manual do texto continuam disponíveis. |
| Avisos de autorização fotográfica e publicação postural | Corrigidos e testados pela API real. Aviso de autorização para o WandCoach solicitante e de publicação para o titular, com referência do parecer. O outro aluno não leu os avisos. A abertura do parecer usa uma rota recarregável. |
| Solicitação e envio de fotos | O botão Voltar e a confirmação da solicitação retomam a origem. Após o OK do envio, a visão do aluno retorna ao painel. Mensagens técnicas ficam no console. O Chromium confirmou solicitação, envio de três imagens sintéticas, conclusão do pedido, retorno ao painel e aviso ao WandCoach. O teste manual encadeado continua pendente. |
| Enquadramento e consulta | O editor partia de uma escala que preenchia a caixa com cortes. Agora começa pela foto inteira, mantém a proporção e permite ampliar e reposicionar. A derivação de envio não altera o arquivo fonte do dispositivo. O agrupamento e a data de envio usam America/Sao_Paulo. A comparação e as fotos históricas permanecem disponíveis, com teste visual pendente. |
| Design System, temas e ilha | As superfícies compartilhadas de pareceres, notificações e avaliação usam os tokens do tema claro. A ilha permaneceu intacta. Contraste e navegação em todas as outras páginas, remoção global de símbolos e retorno em todos os atalhos aguardam a matriz visual e manual. |
| Demais módulos | Contratos, Anamnese, Avaliação Física, Minha Ficha, Gestão, Bem-estar, Saúde Feminina, Check-ins, Adaptação, relatórios e Legacy têm os resultados de SQL e API registrados no inventário anterior. A matriz de regressão real dessas telas e dos eventos de notificação restantes segue pendente. |
| Login, recuperação e integrações externas | Login com as contas fictícias continua disponível. Cadastro público, recuperação com entrega, e-mail, push e abertura real de WhatsApp foram mantidos fora da execução isolada. |

A migração `20261129021111_wand_avisos_autorizacao_e_parecer.sql` foi aplicada apenas em homologação. Ela preserva o predicado dos tipos de aviso existentes e adiciona dois tipos. As funções de trigger não são executáveis diretamente por contas da aplicação e as políticas RLS originais foram mantidas. A suíte Node.js 22.23.5 com PGlite passou com 41 de 41 testes.

## Atualizar no Windows e retestar

Com o servidor anterior interrompido por Ctrl+C, execute na cópia de homologação:

```powershell
git fetch origin dev/design-system-global
git switch --detach FETCH_HEAD
$env:WAND_STAGING_REF = 'kcusxtfvcwqdflszqjes'
$env:WAND_STAGING_PUBLIC_KEY = Read-Host 'Chave publicável do projeto de homologação'
py -3 scripts/homologacao-local.py
```

Abra `http://127.0.0.1:4180/login.html` no Windows. Use contextos separados para WandCoach, A e B, e confine as gravações a dados fictícios. Faça a sequência de autorização, solicitação, envio de três fotos sintéticas de proporções diferentes, notificação, consulta, observações, gravação, recarga, publicação e clique no aviso do aluno. Em B, tente abrir a rota direta de A e confirme a ausência do conteúdo. Repita em claro e escuro, a 1280 e 390 px. A seguir, percorra a [matriz completa de regressão](roteiro-homologacao-interface.md). A publicação oficial continua condicionada à homologação manual e à autorização expressa.

### Evidência de navegador com sessões reais

No Chromium, com as imagens sintéticas da rodada `QA f11e40c5a4`, o WandCoach abriu o aluno pelo link contextual, selecionou uma observação e salvou o rascunho. O texto foi recuperado depois de recarregar. A publicação foi confirmada no banco e o botão OK retomou a central de origem. A abriu o mesmo parecer pela rota direta em 1280 e 390 px, nos temas escuro e claro. A rodada gerou quatro capturas da área do aluno. O teste do clique no aviso e a confirmação em aparelho físico continuam pendentes.

O ensaio fotográfico abriu a solicitação pela interface do WandCoach. O aluno selecionou imagens verticais, horizontais e intermediárias em 390 px. Após o OK, a página voltou ao painel, o pedido constava como concluído e a API registrou o aviso interno de conclusão para o treinador. Os ensaios deixaram apenas registros e fotografias sintéticos na homologação.

## Reteste do Aluno B QA após 73317e0

A lista de pendências usava a existência de fotografias. O editor e a RLS anterior exigiam um treino. B tinha três fotos, consentimento ativo e solicitação concluída pelo WandCoach, com zero treinos. A central postural, o editor e as políticas agora consultam a mesma função `SECURITY INVOKER`. Ela preserva o vínculo anterior e reconhece a solicitação fotográfica concluída do próprio WandCoach com consentimento ativo. Alterar ou excluir um rascunho continua restrito ao autor autorizado.

A migração `20261129093550_wand_vinculo_postural_fotografico.sql` foi aplicada exclusivamente em `kcusxtfvcwqdflszqjes`. A contagem e a assinatura das linhas foram idênticas imediatamente antes e após a migração em 56 tabelas, com 127 registros no total, incluindo contas e metadados do Storage. O reteste deixou apenas o novo parecer sintético e seu aviso, sem substituir fotos, consentimentos ou pedidos e sem criar treino.

- Chromium com sessões reais confirmou o Aluno B nas pendências, na busca do editor e no link contextual. Usou as três fotos existentes. Registro de observação, gravação, recuperação após recarga, publicação e retorno à lista de origem passaram. O titular leu o parecer. O aluno A não leu o rascunho nem o parecer publicado.
- Um segundo WandCoach foi simulado com papel administrativo dentro de uma transação revertida. O perfil sem vínculo não leu nem gravou o parecer. Ao revogar o consentimento de B no mesmo ensaio, o WandCoach solicitante perdeu leitura e escrita postural e o titular manteve o histórico.
- A política preexistente de fotos ainda permite que o administrador leia seus metadados após a revogação. Essa política também é usada no Storage e permanece fora da migração autorizada. O bloqueio de relatório postural e o acesso fotográfico têm escopos distintos.
- A central dourada de nível 1 e a lista prateada de nível 2 foram conferidas no Chromium a 1280 e 390 px, nos temas claro e escuro. Foram revisados títulos, subtítulos, filtros, botões e superfícies internas. A ilha inferior compartilhada ficou intacta.
- A suíte passou 41 de 41 testes no Node.js 22 com PGlite. A aprovação manual no Windows e as demais pendências da rodada consolidada permanecem abertas. Para o reteste manual, atualize a mesma cópia de homologação pelo procedimento acima e use o parecer recém-publicado no histórico de B. Um novo fluxo de Pendências requer um novo envio fictício de fotos.

A revisão adicional de navegador abriu editor, consulta por data, autorizações e a tela de comparação em claro e escuro nas duas larguras. Com uma única data em B, a tela exibiu o aviso esperado e a comparação de duas datas segue pendente. A consulta usada no teste abriu as imagens já existentes. A leitura de confirmação após o rollback mostrou B com autorização ativa, três fotos e zero treinos, e A novamente com papel de aluno.

## Painéis e navegação de Evolução Corporal

Os painéis do aluno e do WandCoach adotam os mesmos tokens de superfície, borda e sombra para seus indicadores. O tema claro recebeu contraste explícito para valores, títulos, ícones, subtítulos e mensagens das áreas afetadas. Os botões Voltar usam a variante do tema e as telas ganharam espaço de rolagem abaixo do conteúdo. A ilha mantém seus componentes, atalhos e estilos.

Evolução corporal agora abre uma tela própria com dois cartões. **Gráficos de avaliação física** e **Pareceres posturais** usam rotas próprias. Selecionar um parecer, inclusive por notificação, carrega apenas o UUID solicitado em uma tela individual, com objeto de consulta restrito ao titular e à publicação. O Voltar vai para a lista de pareceres ou notificações conforme a origem. As rotas continuam no painel autenticado do aluno e sobrevivem à recarga.

A notificação confirma a leitura no Supabase antes de abrir o destino. O reteste com as três contas fictícias verificou o relatório único, a recarga, a persistência da leitura, o retorno às notificações, a redução do contador e a retirada do item lido. A suíte Node.js 22 com PGlite passou 41 de 41. Nenhuma migração foi necessária. As pendências da homologação anterior continuam registradas acima.

No Chromium com sessões reais, os dois painéis e a navegação de Evolução Corporal passaram a 1280 e 390 px, em claro e escuro. Em cada combinação, os gráficos abriram separados dos pareceres e o fim do relatório ficou acima da ilha após rolar até o final. Pela URL direta, o aluno A recebeu a mensagem de indisponibilidade para um parecer do aluno B. A verificação de 390 px usou emulação, e o reteste visual manual no aparelho e no Windows continua pendente.

## Etapa 1 da revisão visual do WandCoach

- A central de notificações usa cartões horizontais compactos, com ícone por categoria, título, aluno, horário quando disponível, estado pendente e ações separadas. O botão Marcar como lida tem rótulo acessível, tooltip e foco visível. Ele atualiza a lista e solicita nova contagem do painel. Nas atividades que exigem revisão, a ação permanece distinta da leitura.
- O aviso de treino concluído vinha da tabela de avisos do Legacy e abria o Legacy. Agora usa o ID da sessão para abrir o histórico do aluno e mantém a sessão aberta após a recarga. O aviso de treino interrompido aproveita a referência da sessão disponível. A notificação fotográfica usa a solicitação original para abrir os registros enviados durante o pedido. O módulo não tem uma chave estrangeira por foto. O recorte usa os horários de abertura e conclusão e preserva as políticas existentes.
- A migração `20261130150759_wand_coach_notificacoes_compactas.sql` foi aplicada somente a `kcusxtfvcwqdflszqjes`. A nova consulta exige papel administrativo e retorna apenas avisos do destinatário autenticado. Ela não muda a RPC usada pelo aluno. Para avisos antigos de treino, usa o horário de finalização da sessão. Há sete avisos antigos sem data ou sessão na base isolada e eles continuam sem data. Não foram encontrados avisos fotográficos duplicados pelo par destinatário/solicitação, nem avisos de treino duplicados por sessão no conjunto recebido no ensaio.
- O menu Áreas do WandCoach adapta as superfícies ao tema, mantém o cabeçalho e o botão Fechar fora da região rolável, bloqueia a rolagem do painel quando aberto e devolve o foco no Escape. O menu Comunicação usa ícones distintos para WhatsApp, mensagens e notificações. A ilha mantém seus estilos, formato e ordem.
- A suíte Node.js 22 com PGlite passou 41 de 41. No Chromium com conta real de homologação, painel, menu e notificações passaram em claro e escuro a 1280 e 390 px. O ensaio confirmou a sessão do treino, permanência após recarga, marcação por controle independente e persistência. Pela API, as contas de aluno não receberam resultados da consulta do coach.

**Escopo pendente:** validar os destinos de eventos sem amostras testadas e os casos em que a origem não fornece um ID específico, incluindo histórico exato de alterações cadastrais, check-ins e resgates. Confirmar manualmente a apresentação em desktop e em aparelho móvel. As regras e pendências da rodada de homologação anterior permanecem registradas. O CSS compartilhado ganhou regras específicas para o componente compacto e para o menu do WandCoach. A visão do aluno não recebeu alterações nesta etapa.

### Atualizar no Windows

Na cópia usada para homologação, encerre o servidor anterior com Ctrl+C e execute:

```powershell
git fetch origin dev/design-system-global
git switch --detach FETCH_HEAD
$env:WAND_STAGING_REF = 'kcusxtfvcwqdflszqjes'
$env:WAND_STAGING_PUBLIC_KEY = Read-Host 'Chave publicável do projeto de homologação'
py -3 scripts/homologacao-local.py
```

Abra `http://127.0.0.1:4180/login.html` e entre como WandCoach fictício. Confira o menu em ambos os temas, role a lista de avisos até o final, abra uma notificação de treino e verifique a sessão após recarregar. Volte e use o ícone de leitura em outro aviso para confirmar que apenas o item e o contador mudam.

A matriz de navegação abriu as 11 centrais a 1280 e 390 px, nos dois temas. Conferiu o botão Voltar, a ausência de rolagem horizontal e, na lista de avisos, o acesso ao controle final acima da ilha. Comunicação → Notificações manteve a rota após recarga e voltou à central de Comunicação. O aviso fotográfico de B abriu as três imagens da solicitação e voltou à central de notificações.

## Ajustes finais da etapa 1 do WandCoach

- No desktop, o resumo mostra até quatro avisos não lidos. A altura é determinada pela grade com o Perfil dos alunos, e o conteúdo das notificações deixa de influenciar a altura. O atalho **Há mais notificações…** só aparece no desktop acima de quatro e abre a central. O mobile mantém a apresentação resumida anterior. Nenhum registro foi apagado ou limitado no banco.
- O menu Áreas do WandCoach usa o mesmo cartão dourado e o mesmo sino da central para Notificações. A central preserva o componente compacto dos avisos e ganhou os filtros **Não lidas**, **Pendências de ação** e **Histórico**, com URL que mantém o filtro após recarregar.
- As notificações persistidas usam a leitura existente e um estado operacional calculado separadamente. Marcar como lida mantém a atividade operacional no filtro de pendências até a resolução correspondente. A consulta por páginas inclui os avisos lidos e mantém os registros históricos. A migração `20261130154254_wand_coach_historico_estados_notificacoes.sql` foi aplicada somente em `kcusxtfvcwqdflszqjes`. A consulta exige papel de WandCoach e restringe os resultados ao destinatário.
- Na base isolada, o treino fictício **QA Treinos c383ced9** foi prescrito, executado e concluído com uma carga de teste. O aviso abriu a sessão específica no Chromium e foi deixado não lido para o reteste manual. Um segundo ensaio, com pedido e fotos sintéticas, confirmou que marcar como lida preserva a atividade em Pendências, muda a leitura e mostra o item no Histórico após recarregar. As duas contas de aluno receberam uma lista vazia na consulta exclusiva do coach.
- O Chromium simulou 0, 1, 4, 5, 20 e 100 registros a 1280 e 390 px, em ambos os temas. Foram 24 combinações verificadas: resumo de até quatro, dimensão estável no desktop, atalho condicional, todos os cartões na central e ausência de rolagem horizontal. A suíte Node.js 22 com PGlite passou 41 de 41.

### Limites para a próxima homologação manual

A leitura dos avisos derivados de cadastro e anamnese permanece no navegador e separada por conta. Avisos do Legacy sobre resgates anteriores sem ID específico abrem a área de recompensas do aluno, e a pendência usa a existência de resgates em aberto para ele. Para fotografia, a resolução é associada ao último pedido concluído do próprio treinador anterior à criação do parecer. As origens atuais não trazem uma referência exata para todos os check-ins e alterações cadastrais. O direcionamento desses casos e o reteste manual em desktop e celular físico permanecem pendentes. A visão autenticada do aluno e a ilha inferior não receberam mudanças.

A publicação de um parecer fictício para o pedido do ensaio retirou a atividade de Pendências de ação sem alterar a leitura ou o histórico. O rascunho manteve a pendência. O parecer continuou acessível apenas ao titular entre as duas contas de aluno. O treino fictício permanece disponível em Não lidas para confirmar o link e o botão de leitura no Windows.

## Correções do reteste manual após 98ea6ce

- A prévia desktop das notificações reserva o mesmo espaço e tenta exibir até seis linhas completas. Quando uma linha não cabe, ela fica disponível em **Acessar** na central. O contador continua total. Removi o link inferior redundante. No mobile, a prévia continua exibindo o contador e o acesso à central sem a lista resumida.
- O cartão antigo de Notificações era acrescentado pelo menu compartilhado depois de o painel gerar seu próprio cartão. A versão do WandCoach mantém apenas **Notificações — Avisos, pendências e histórico** com o tratamento dourado existente. Os filtros preservam seu estado após recarga. O botão de atualização continua disponível junto aos filtros, deixando o final da lista livre.
- Notificações de treino com identificador abrem uma tela dedicada no perfil administrativo, com identificação, situação, duração, exercícios, séries, repetições, carga e observações já disponíveis no histórico. A tela chama as mesmas RPCs autenticadas, filtra a sessão antes de renderizar e mantém um botão Voltar às notificações. A origem é preservada na URL e a posição da lista é guardada na sessão do navegador para a volta. Avisos sem referência de sessão mantêm o histórico do aluno como destino.
- O perfil administrativo ganhou o seletor global de tema. Seções abertas escondem o catálogo e os dados gerais. O relatório semanal abre uma rota própria, com filtros rotulados junto aos campos e componentes do tema interno. O título administrativo passou a ser **Desempenho de treinos do aluno**. A lógica de volume e frequência ficou inalterada.
- A ilha e a visão autenticada do aluno foram preservadas. Nenhuma migração foi necessária.
- A suíte Node.js 22 com PGlite passou 45 de 45 testes, incluindo quatro regressões. O Chromium simulou 0, 1, 4, 5, 20 e 100 avisos a 1280 e 390 px, em claro e escuro. Passaram a altura estável, o encaixe das linhas e o acesso à lista completa. O ensaio com a conta de WandCoach abriu a sessão fictícia, conferiu a carga de 18,5 kg no histórico e no relatório, alternou o tema dentro do perfil e recarregou a sessão. As capturas de 390 px foram feitas em navegador emulado.

As pendências para destinos antigos e outros módulos continuam registradas acima. A etapa permanece aberta para reteste manual no Windows e em celular físico.

## Finalização visual do WandCoach após 399409e

A central usa a câmera nas notificações fotográficas e o escudo WAND LEGACY nos resgates. Os filtros pertencem à mesma central e o Voltar manteve o destino de entrada em Não lidas, Pendências de ação e Histórico. A origem do aviso é preservada na abertura de treino, fotografia, autorização, alteração de anamnese, cadastro, acompanhamento e avisos do Legacy. Quando disponível, a rota usa o identificador da sessão, da solicitação fotográfica, do cadastro ou do ajuste. Avisos antigos sem identificador individual mantêm o destino contextual do aluno. A posição da lista continua preservada na sessão do navegador ao retornar quando a lista comporta a posição.

A sessão dedicada apresenta duração, exercícios realizados e séries concluídas em indicadores prateados. O cabeçalho do cartão acompanha o tema e as cargas usam a formatação brasileira, sem alterar os dados. Os controles de tema e Voltar usam o acabamento prateado nas telas do reteste. Painel, quatro cartões, prévia de notificações, perfil do público, menu Áreas e ilha mantêm a estrutura aprovada.

O Chromium, com as três contas fictícias e sem gravar registros, conferiu a sessão de 18,5 kg, os singulares, os filtros, o retorno a Comunicação, a preservação da origem do aviso e a área final da sessão acima da ilha. A matriz usou 1280 e 390 px, em claro e escuro. A consulta exclusiva do treinador permaneceu vazia para as duas contas de aluno. Em desktop claro, foram conferidos também os ícones e os destinos de fotografia e resgate. A suíte passou 47 de 47 testes, incluindo duas verificações desta rodada. Os destinos sem uma referência histórica e a nova aprovação visual manual permanecem pendentes. Nenhuma migração foi aplicada.

## Painel, menu e notificações do aluno

O painel autenticado mostra o nome cadastrado. Saudação, avatar e saída ficam no painel. Os cartões de nível 0 usam as superfícies douradas e as barras de progresso foram ajustadas no tema claro. O texto do Treino de hoje distingue treino indisponível, descanso e falha de consulta. A lógica de treino permanece existente. Os cartões que o menu acrescenta depois dos seis iniciais usam as mesmas classes de linha, ícone, título e descrição. O menu adapta os temas e rola separadamente da página. A ilha e o painel do WandCoach mantêm as estruturas aprovadas.

A central tem os filtros **Não lidas**, **Pendências de ação** e **Histórico**. Os avisos internos são consultados pela Data API com filtro de destinatário e RLS do Supabase. A leitura usa a RPC existente, sem alterar o estado de atendimento. A central mostra a data real quando a fonte fornece uma. O parecer postural mantém o link para o relatório individual, com Voltar no topo e retorno ao filtro anterior. A posição da lista é guardada na sessão do navegador para a volta. Quando aberta por notificação, a avaliação física usa o ID retornado pela consulta do aluno e volta ao filtro após o envio.

### Migração necessária para completar as fontes de avisos

A RPC atual do WAND LEGACY retorna somente avisos não lidos e omite a data. As consultas dos pedidos de fotografia, consentimento e avaliação física retornam pendências operacionais, sem um estado separado de leitura. As fontes permanecem visíveis e com destinos ativos. A interface deixa a marcação de leitura disponível onde o servidor já garante histórico. A solicitação de ciclo usa `atendida_em` quando preenchido e não presume resolução ao abrir ou ler.

A proposta para aprovação é adicionar uma consulta paginada exclusiva do aluno titular para avisos do Legacy, incluindo os já lidos, e um registro idempotente de leitura para pedidos derivados, com chave por destinatário, fonte e ID e políticas RLS por titularidade. A consulta de histórico poderá recuperar também pedidos concluídos ou respondidos sem alterar os fluxos ou estados do negócio. Datas históricas ausentes continuarão ausentes. Também será necessário definir como a gravação de registro de ciclo comprova que a solicitação foi atendida. Nenhuma migração foi preparada para aplicação nesta rodada e nenhum esquema foi alterado.

A homologação manual permanece aberta. Produção, main, Cloudflare e DNS ficaram fora da rodada.

### Evidências e reteste da visão do aluno

Com sessões reais do projeto de homologação, o Chromium confirmou a atualização do contador, a leitura persistida em um novo login, a abertura de um único parecer postural, a recarga e o retorno ao Histórico. A outra conta de aluno não abriu o mesmo parecer. Em um cenário simulado de solicitação de ciclo, marcar como lida manteve a pendência e colocou o aviso no Histórico. Esse ensaio verificou a interface e não comprova resolução do ciclo no servidor.

Para atualizar o Windows, encerre o servidor anterior e, na pasta de homologação, execute `git fetch origin dev/design-system-global` e `git switch --detach FETCH_HEAD`. Com `WAND_STAGING_REF=kcusxtfvcwqdflszqjes` e a chave publicável de homologação configurados no ambiente, reinicie `py -3 scripts/homologacao-local.py`. Aplique a migração em uma etapa separada, após aprovação expressa.

A inspeção do painel, do menu e dos três filtros passou em claro e escuro a 1280 e 390 px. O reteste de 390 px confirmou a mesma altura e o mesmo formato para os cartões adicionais do menu. A suíte passou 50 de 50 testes, incluindo três regressões da visão do aluno.

## Reteste autenticado da central do aluno — 30/11/2026

A migração `20261130175302_wand_aluno_historico_notificacoes.sql` foi aprovada e aplicada exclusivamente a `kcusxtfvcwqdflszqjes`. Ela acrescenta marcadores por destinatário, fonte e referência, com RLS e sem escrita direta pela API. As duas RPCs exigem sessão autenticada, usam caminhos de busca vazios e verificam a titularidade pelo usuário da sessão. A gravação de leitura é idempotente e independe da situação do pedido. O histórico consulta os avisos existentes do WAND LEGACY, sem duplicá-los, e preserva datas originais ou sua ausência. Não há exclusão ou regravação das solicitações anteriores na migração.

O parecer postural usa a câmera oficial. Fotografia e autorização usam câmera, avaliação física usa o ícone de atividade e Legacy usa o escudo. O histórico lê as fontes em páginas de 100 com ordenação estável. Uma solicitação lida continua em Pendências até a mudança de estado no fluxo correspondente. Quando resolvida, permanece no Histórico. A avaliação física abre o pedido exato enquanto pendente. O parecer abre pelo identificador do relatório. Os pedidos fotográficos históricos apontam para o módulo correspondente, pois o registro legado do pedido não associa um conjunto individual de arquivos. A origem é mantida no retorno da autorização e do envio de fotos.

### Evidências da rodada

- **API autenticada.** Três contas fictícias autenticadas. O treinador solicitou avaliação física e publicou um parecer fictício. O titular recebeu os avisos e a outra conta não consultou o parecer nem marcou solicitações de avaliação física, autorização, fotografia ou Legacy do titular. A leitura repetida foi idempotente. Duas páginas consultadas com o mesmo ordenamento devolveram registros diferentes. A combinação fonte/ID foi única em cada conta. O Legacy preservou a data ao marcar como lido.
- **Interface com persistência real.** O aluno enviou medidas pelo pedido exato e voltou a Pendências após o diálogo global. O estado gravado foi `enviada` e o aviso apareceu no Histórico. A autorização permaneceu pendente após ser lida e foi concluída pela confirmação do termo. O treinador solicitou fotografias e o aluno enviou três imagens sintéticas ao Storage. Após recarga, a leitura continuou gravada e o pedido ficou pendente até o envio. A conclusão disparou o aviso interno ao treinador e devolveu o aluno ao filtro de origem.
- **Parecer, contador e Legacy.** A marcação reduziu o contador em uma unidade. O aviso continuou no Histórico em novas sessões autenticadas. O link abriu um único parecer, permaneceu correto após recarga e retornou ao Histórico. O cartão do Legacy abriu sua área e retornou ao mesmo filtro.
- **Interface visual.** Capturas do Chromium em 1280 e 390 px, claro e escuro, para a central e o parecer individual, além do feedback de avaliação física, autorização e envio fotográfico. O navegador permitiu somente o servidor local, a API de homologação e a CDN de bibliotecas. Entregas de e-mail e push ficaram bloqueadas no roteiro.
- **Regressão.** Node.js 22 com PGlite, 52 testes aprovados, incluindo as verificações do ícone, da leitura independente e das restrições da migração.

A homologação visual manual permanece aberta. As pendências anteriores de outros módulos ficam registradas nas seções correspondentes.

## Indicadores do painel principal do aluno — 30/11/2026

O painel apresenta Treinos no mês, WAND LEGACY e Notificações, nessa ordem. O cartão Notificações usa o sino oficial, o contador de não lidas da central e o mesmo destino de navegação. Ele substitui a barra avulsa e o cartão Seu nível. A área de Evolução segue disponível pela navegação existente. O WAND LEGACY apresenta o subtítulo “Conquistas e recompensas”. As mudanças de estilo estão limitadas aos indicadores da visão do aluno.

O reteste direcionado usa a conta fictícia Aluno B QA. A comparação do contador com a API de homologação é somente de leitura. A conferência de Prestígio usa um rótulo longo inserido localmente no navegador para verificar a quebra de linha e a igualdade das alturas, sem gravação de dados.

### Acabamento final dos indicadores do aluno

Os títulos em negrito passaram a ter os ícones à esquerda. O contador fica oculto quando não há avisos não lidos, inclusive após ler o último. O cartão Treinos no mês reúne a contagem do histórico e a barra. A meta exibida corresponde às ocorrências, no mês civil, dos dias configurados no programa ativo mais recente. Quando o programa não define dias, o cartão informa a ausência de meta e a barra permanece neutra. O cálculo de recompensas do WAND LEGACY fica independente dessa apresentação.

## Centrais internas do aluno e alternância de tema

Base visual `8db55e4`. O HTML do painel principal e da ilha inferior foi comparado com a base e permanece idêntico. A estrutura dos nove cartões do menu foi preservada. Meus contratos usa o ícone de documento e Minha jornada usa o de percurso, distintos de Minha Ficha e Avaliação Física. O retorno de Contratos respeita a entrada pelo menu ou pela ficha.

- **Treinos.** Cartões dourados para prescrições e histórico. Lista, prescrição e sessão usam rotas próprias. O retorno é único e sobe para a lista de origem. A sessão usa apenas registros do histórico já consultado para o aluno autenticado. As operações de execução permanecem existentes.
- **WAND LEGACY.** A central mantém a logo, o nível atual, XP, WAND ENERGY e a barra. Conquistas reúne as insígnias. Recompensas, missões e histórico têm destinos próprios. As funções de cálculo, resgate e atualização de missão conservam os mesmos dados e permissões.
- **Evolução, Bem-estar e Minha Ficha.** A estrutura dos cartões existentes foi mantida. A ficha separa a central da seção selecionada. Privacidade recupera a seção após recarga e retorna ao gerenciamento da conta. Bem-estar mantém a regra atual de elegibilidade.
- **Anamnese.** Triagem e anamnese personalizada são telas separadas, com cartões oficiais, um Voltar contextual e reconhecimento da entrada pela Minha jornada. A troca de tema e de etapa mantém os formulários no DOM. O fluxo de validação e gravação permanece existente.
- **Tema global.** O componente compartilhado cria o botão nas páginas autenticadas que ainda não tinham controle. A preferência muda em memória e no armazenamento local sem recarregar o documento. As instâncias já presentes nos painéis foram reaproveitadas.

Validação em homologação `kcusxtfvcwqdflszqjes`, com contas fictícias e sem operações de escrita. Node.js 22 com PGlite executou 55 testes. No Chromium, a matriz a 1280, 390 e 320 px, claro e escuro, verificou as centrais, os nove cartões, a presença da ilha e a alternância sem sair da rota. Os retestes de detalhe verificaram as quatro entradas de Evolução, os quatro destinos do Legacy, as origens de Contratos, a etapa de Anamnese e o retorno de Privacidade. O controle global foi operado em 16 páginas WandCoach. O aluno A abriu uma prescrição e uma sessão após recarregar. A outra conta recebeu a indicação de sessão indisponível ao abrir o mesmo endereço. A API também confirmou a separação dos perfis fictícios e de suas notificações.

A abertura da Saúde Feminina para uma conta elegível foi simulada apenas na resposta de perfil do navegador. A ausência para a conta não elegível foi verificada em homologação. O diálogo global de confirmação foi verificado sem enviar formulário. Gravações de treino, alterações de senha, consentimentos, resgates e envio de respostas não foram repetidos nesta rodada. A aprovação visual permanece aberta.

## Lote consolidado — centrais, comparação fotográfica e consentimento

A rodada parte de `ac2d0e7`, que já contém a padronização das centrais do aluno e a validação de tema em 16 páginas do WandCoach. As evidências anteriores de interface, API autenticada e SQL foram reaproveitadas conforme a cobertura registrada neste relatório e no [inventário de homologação](inventario-homologacao.md). A suíte de regressão com Node.js 22 e PGlite passou 56 de 56. O painel principal aprovado, as centrais do aluno e a ilha inferior permanecem sem alterações nesta rodada.

### Comparação fotográfica

A primeira data disponível vinha preenchida em “Avaliação anterior” mesmo quando era a mais recente. A comparação agora começa com a anterior à esquerda e a recente à direita, identifica datas iguais ou invertidas, preserva as datas e a posição na URL e ignora respostas de imagens pertencentes a um filtro que já foi trocado. A mensagem de falha permanece junto à data correspondente. Os arquivos, as datas de origem e o enquadramento permanecem os mesmos.

### Acesso após revogação — diagnóstico e proposta para aprovação

A inspeção de catálogo em `kcusxtfvcwqdflszqjes` encontrou o mesmo predicado `pode_acessar_fotos` na leitura dos metadados das fotos, do consentimento e dos objetos privados. Seu código aceita o papel administrativo global ou o próprio aluno. O ramo administrativo não verifica vínculo com o aluno ou consentimento fotográfico atual. Isso explica o resultado anterior observado após a revogação. O bucket é privado, mas essa propriedade não substitui a validação de titularidade e consentimento das políticas. O parecer postural tem políticas próprias, com distinção entre titular, treinador autorizado e rascunho.

Proposta de implementação após aprovação da regra:

1. Separar a autorização de leitura de **estado do consentimento** da autorização de acesso às **imagens e aos seus metadados**. Manter o aluno titular e permitir que o WandCoach vinculado veja apenas o registro de consentimento necessário para confirmar revogação ou pendência.
2. Exigir **vínculo autorizado e consentimento fotográfico vigente** para leitura administrativa de metadados e objetos e para operações fotográficas correspondentes. Usar a mesma regra de acesso em ambas as camadas, com permissões explícitas e funções privilegiadas restritas. Preservar o acesso próprio do aluno e os registros existentes, conforme a regra de retenção a aprovar.
3. Definir o prazo aceitável para URLs assinadas já emitidas. A interface atualmente solicita validade de 300 segundos para a fotografia. A política proposta impediria novas assinaturas após a revogação, enquanto URLs emitidas antes da mudança de consentimento podem continuar válidas até expirar. Se o requisito for bloqueio imediato mesmo para links anteriores, será necessário avaliar entrega autenticada por requisição.
4. Homologar a proposta com papéis fictícios, consentimento ativo, pendente e revogado, consultas de metadados, acesso ao Storage, relatórios publicados, rascunhos e fluxos de retenção. A migração deverá ser apresentada em etapa separada para aprovação.

Esta rodada não aplicou políticas, esquema ou migrações. A regra de acesso após revogação é o bloqueio de segurança identificado para uma eventual publicação.

### Consistência entre os perfis

A leitura e a execução pertencem a papéis distintos no fluxo de prescrição, fotografia, avaliação física, parecer, notificações e contratos. O inventário foi cruzado com os resultados autenticados existentes de cada papel. O aluno vê seus treinos e pareceres publicados. O treinador prescreve, solicita fotos e medidas, valida avaliações e publica pareceres. Comparação e edição postural são recursos profissionais. Ficha, autorizações, envios, aceites e notificações do destinatário pertencem ao contexto do aluno.

Os testes da rodada anterior de elegibilidade simulada da Saúde Feminina e confirmação visual do diálogo continuam classificados como simulações. Os avisos históricos sem referência exata continuam abrindo o destino contextual suportado. Envio real de e-mail e push, dispositivos físicos e as regressões remanescentes de WAND FORCE, cronômetro, duplicação, revisão de métodos e treinos assistidos seguem sem nova validação neste lote.

### Evidências do lote e reteste

O Chromium carregou duas datas reais do Storage de homologação na conta fictícia já preparada. Foram testadas as posições Frente, Lado e Costas, com duas imagens carregadas em cada seleção, a recarga dos filtros, os estados de datas iguais e invertidas e o retorno à central. A matriz passou em claro e escuro a 1280, 390 e 320 px. A outra conta fictícia, com uma data disponível, exibiu a orientação para aguardar um segundo registro. O ensaio usou consultas e URLs temporárias de leitura. Nenhum dado ou arquivo foi gravado.

A galeria PDF consolida as capturas de rodadas anteriores e da comparação atual, com identificação da funcionalidade, do tema e do dispositivo. Para reproduzir o lote no Windows, na pasta de homologação execute `git fetch origin dev/design-system-global`, `git switch --detach FETCH_HEAD` e, com as variáveis de homologação configuradas, `py -3 scripts/homologacao-local.py`. Acesse a comparação usando a conta fictícia que tem duas datas. A aprovação visual pode ser feita em uma única revisão da galeria. A decisão de segurança sobre revogação, vínculos e validade de URLs é separada dessa aprovação.

## Lote final — privacidade fotográfica, Treinos e entregas controladas

### Privacidade e Storage

A migração `20261130230100_wand_privacidade_fotografias.sql` foi aplicada exclusivamente ao projeto `kcusxtfvcwqdflszqjes`. A política separa a leitura do estado do consentimento da leitura das fotografias. O titular conserva seu acesso. O treinador precisa de vínculo e consentimento ativo para acessar imagens e seus metadados. O reforço `20261130230200_wand_exigir_vinculo_fotografico_confirmado.sql` mantém a solicitação fotográfica própria concluída e exige sessão concluída pelo aluno para confirmar o vínculo baseado em treino. Essa verificação impede que a simples criação unilateral de uma prescrição pelo administrador conceda acesso. A migração altera funções e o predicado de leitura do consentimento. As políticas existentes de fotos e do bucket privado reutilizam a função atualizada. Registros, arquivos, históricos e evidências de consentimento foram preservados.

O ensaio SQL usou os três cadastros fictícios, o caminho exato de um objeto e rollback. Um perfil administrativo sem vínculo não leu metadados, Storage ou consentimento. O treinador vinculado obteve leitura com autorização ativa e perdeu a leitura de metadados e objetos na mesma transação após a revogação. Continuou podendo verificar o estado do consentimento. O titular manteve a leitura das próprias fotos. Após rollback, a API confirmou o consentimento original e o papel do outro aluno. A API real autenticada confirmou a assinatura para titular e treinador vinculado, o bloqueio do outro aluno e a expiração de um link de teste em quatro segundos. O ensaio de revogação não mudou permanentemente o consentimento nem emitiu URLs durante a transação. O Chromium retestou a comparação após a migração em claro a 1280 px e escuro a 390 px.

**URLs emitidas anteriormente.** A atualização da política interrompe novas consultas administrativas e novas emissões depois da revogação. URLs assinadas já emitidas valem durante sua janela original. Os clientes usam até 300 segundos nas rotas de comparação e consulta. Para eliminar URLs públicas reutilizáveis em novos acessos, a opção menos invasiva é baixar o arquivo do bucket privado pela rota autenticada do Storage, com RLS a cada requisição, sem cache HTTP e com URL de Blob restrita à sessão de visualização. Deve-se testar galeria, zoom, comparação, carregamento e descarte dos blobs. A mudança consome tráfego e requisições do Storage dentro da franquia do projeto, sem serviço adicional. URLs assinadas antigas devem expirar antes da transição. Se houver exigência de invalidá-las antes da expiração, a alternativa é uma troca planejada de caminho dos objetos, com atualização consistente de referências e validação de metadados. Essa operação pode elevar tráfego e armazenamento transitório, não invalida cópias baixadas e exige aprovação separada. Nenhuma dessas mudanças foi implementada.

### Treinos e notificações externas

- **Ciclo principal real.** A prescrição sintética foi publicada e o titular iniciou, gravou 18,5 kg, concluiu e consultou o histórico. A outra conta recebeu negativas de leitura e gravação. A execução hospedada usou os três logins fictícios.
- **Regressões locais.** O cronômetro foi testado com relógio controlado, inclusive retomada e disparo único. Dois grupos com o mesmo nome de método conservaram identificadores e ordem. O WAND FORCE manteve a estimativa de carga e invalidou a confirmação ao alterar um parâmetro, com dados simulados. O ensaio não modificou as séries de uma prescrição real.
- **Duplicação e presencial.** A RPC de duplicação retornou `PGRST202` na API. O catálogo confirmou sua ausência e o histórico versionado consultado não apresentou a definição original. A tela de treino presencial oferece consulta e ajuste de carga, mas indica que o registro presencial oficial ainda precisa de integração. A duplicação aguarda recuperação da definição aprovada. Gravação presencial exigiria ampliação de escopo.
- **Entregas controladas.** A função de e-mail foi executada com banco e provedor simulados. O destinatário veio da ficha fictícia, o fluxo gravou o hash de acesso e confirmou o registro de envio após o aceite simulado. Sem configuração do provedor, devolveu indisponibilidade. O service worker recebeu evento de push simulado, exibiu o aviso de descanso e abriu Treinos na origem de teste. O catálogo do projeto isolado confirmou ausência da Edge Function e dos componentes consultados de inscrição e agendamento de push. Nenhuma mensagem saiu para serviços externos. A entrega real requer provisionamento separado e destinatários controlados.

A cobertura de central, menu, tema, rotas, pareceres, autorizações e persistência dos lotes anteriores integra esta homologação. A suíte Node.js 22 com PGlite passou 61 testes. A publicação continua fora desta autorização.

O Chromium confirmou, na etapa personalizada da Anamnese, que alternar o tema mantém a resposta fictícia digitada, a etapa e a URL. O Voltar aparece uma vez na etapa e uma vez na central, com retorno a Minha jornada. O teste passou em claro e escuro a 1280 e 390 px. A galeria final acrescenta a etapa da Anamnese e reaproveita as capturas das centrais já conferidas.

## Continuidade do lote — fotos autenticadas, duplicação e treino assistido

Base `5b5b5d1`. A validação foi restrita a `kcusxtfvcwqdflszqjes`, com as contas e registros fictícios. Nenhum objeto antigo foi movido. O painel e os componentes aprovados foram reaproveitados.

### Fotografias

As galerias do titular e do treinador, a comparação, a ampliação e a análise postural passaram a baixar do bucket privado com sessão autenticada e `cache: 'no-store'`. O navegador exibe URLs de Blob locais e as libera quando a imagem sai da tela, no fechamento do visualizador ou ao deixar a página. Uma página restaurada pelo navegador volta a consultar o servidor. A proteção de vínculo, consentimento e titularidade permanece na RLS do Storage. A interface deixa de assinar URLs para as avaliações fotográficas.

O Chromium confirmou duas requisições autenticadas diretas na comparação inicial, uma por fotografia, e nenhuma assinatura intermediária. A medida verifica quantidade de requisições e configuração de cache. O download volta a consumir banda a cada abertura ou troca de filtros, e o editor faz um download para a vista ampliada. As miniaturas e fotos da homologação carregaram pela rota privada. O impacto em dispositivos com rede lenta depende do tamanho dos arquivos. Cópias já baixadas não são revogáveis. A inspeção encontrou validade de cinco minutos nas galerias antigas e de até uma hora no editor postural antigo. URLs anteriores podem funcionar durante essa janela e não houve movimentação de arquivos para invalidá-las.

### Treinos

- **Duplicação.** A chamada anterior estava no cliente. A definição do servidor não foi encontrada no histórico consultado. A RPC foi reconstruída como função invocadora, com as mesmas três entradas. Só duplica a origem do treinador autenticado. Copia em rascunho e remapeia os IDs do treino, exercícios, séries e grupos conjugados. O teste real conferiu ordem, método, repetições, carga, intervalos, RIR, cadência, observações e preservação do original.
- **Sessão assistida.** O WandCoach inicia a sessão de sua prescrição ativa. O instante da própria sessão registra presença. O índice existente limita a uma sessão aberta por titular. Repetir o início retoma a mesma sessão. A série é gravada pela chave sessão/série e a conclusão exige todas as séries prescritas. A operação usa o histórico unificado, o gatilho diário e a lógica existente de sequência. O Chromium confirmou a presença, a gravação de 19,5 kg, a conclusão, o histórico do titular e a indicação da ficha seguinte. A outra conta não recebeu a sessão. A consulta de primeira execução para WAND FORCE usa a mesma autorização do atendimento.
- **Métodos.** A criação personalizada agora informa autoria e usa o grant de inserção restrito pelas políticas existentes. A homologação estava sem catálogo oficial de métodos. O ensaio de duplicação usou um grupo fictício e confirmou sua ordem e configuração. A cobertura do catálogo oficial depende de reconstruir os modelos aprovados a partir de uma fonte autorizada.

### Entregas

A Edge Function de contratos requer remetente validado e chave do provedor. Esses recursos de homologação não estão disponíveis no cofre. O push continua sem remetente privado, inscrição e agendamento instalados na homologação. Os ensaios de contrato e service worker com destinos simulados permanecem válidos, sem comprovar entrega real. Nenhum serviço pago, envio externo ou credencial de produção foi utilizado.

A lista, a busca e o detalhe do método fictício também passaram no Chromium em claro a 1280 px e escuro a 390 px. Node.js 22 com PGlite passou 62 testes. A galeria complementar contém somente as telas exercitadas neste lote, para acompanhar a galeria consolidada já disponível.

## Encerramento das pendências técnicas

A [matriz final, o roteiro de aprovação e o plano de publicação e rollback](encerramento-homologacao.md) consolidam as decisões desta etapa. A investigação do histórico e a consulta em homologação não localizaram parâmetros oficiais aprovados do catálogo de métodos. O Chromium confirmou duas requisições diretas autenticadas com `cache: 'no-store'` e sem assinatura na comparação, além dos downloads no editor postural. O teste SQL com rollback confirmou as negativas após revogação e o acesso preservado do titular. A janela residual documentada é de até 3.600 segundos a partir da última emissão pelo editor antigo.

## Resolução do catálogo e preparação das entregas

Consulta autorizada no catálogo global de produção em transação somente leitura. A importação de homologação preservou 11 métodos oficiais, com zero diferenças em ID, nome, descrição, estrutura e estado ativo. O único método particular da base de QA foi preservado. O Chromium abriu e aplicou os 11 modelos na montagem local, incluindo grupos de dois e três exercícios, sem salvar prescrições. A matriz foi atualizada.

A candidata da Edge Function de e-mail passou em teste simulado com bloqueio de destinatário divergente e do domínio oficial, além de links exclusivos à origem de teste quando configurada. A implantação e o envio real aguardam a configuração pelo [roteiro único de e-mail e push](configuracao-entregas-homologacao.md). O [plano de corte de fotografias](encerramento-homologacao.md#fotografias-e-janela-de-transição) condiciona o início da janela residual ao bloqueio no servidor das assinaturas individuais e em lote. Nenhuma mudança de produção foi executada.
