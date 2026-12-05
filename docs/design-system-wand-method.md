# Design System oficial do WAND METHOD

## Hierarquia

O nível 0 é o painel do perfil. O nível 1 é a central principal da funcionalidade. Ambos usam cartões dourados. A partir do nível 2, as superfícies de navegação usam grafite e bordas prateadas. A profundidade expressa o papel da tela. Ícones funcionais, destaques e ações primárias usam dourado.

## Componentes oficiais

- `wand-premium.css` define superfícies, foco, controles e o botão com `data-wand-back`. Aplique `data-wand-level` ao corpo ou a uma subdivisão que possua hierarquia própria. Use `data-wand-route-card` em superfícies que assumem as cores do nível e `data-wand-heading` no título da subárea.
- `wand-navigation.js` e `wand-navigation.css` entregam a ilha fixa e o menu de cada perfil. Preserve o desenho e os atalhos da ilha. Reserve espaço no conteúdo para o último controle permanecer acessível.
- Use os cabeçalhos já aprovados e os cartões horizontais da central. Links internos abrem na mesma aba. Expansões aprovadas mantêm o controle e o chevron à direita, girando para baixo ao abrir.
- Cada tela tem um retorno contextual. Use destino interno explícito e fallback para acesso direto. Vídeo da biblioteca fecha no mesmo estado de pesquisa. A seleção em prescrição retorna à montagem com o rascunho preservado.
- Use as ações primária e secundária existentes. Confirmações definitivas usam `wandMostrarConclusao` nas páginas migradas. Aguarde o reconhecimento do usuário antes de retornar ao destino contextual. Alterações intermediárias mantêm feedback discreto. Preserve exceções como gráficos, execução de treino, aceite público e impressão.

## Inventário dos 50 arquivos HTML rastreados

| Arquivo | Classificação | Estado |
| --- | --- | --- |
| `02_acompanhamento.html` | Nível 2 | Integrada ao tema e à ilha |
| `aceite-contrato.html` | Pública | Inventariada |
| `admin.html` | Nível 0 e telas internas | Integrada ao tema e à ilha |
| `aluno (2).html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-V7-adaptacao-inteligente.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-V8-indicadores-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-V9-adaptacoes-integradas-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-bem-estar-botoes-v2.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-bem-estar-completo-v3.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-bem-estar-separado-v1.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-bemestar-adaptacoes-v5-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-saude-feminina-supabase-v4-1.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-saude-feminina-supabase-v4.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno-WAND-treino-adaptado-v6-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `aluno.html` | Nível 0 e telas internas | Integrada ao tema e à ilha |
| `anamnese.html` | Nível 1 | Integrada ao tema e à ilha |
| `avaliacao-fisica-painel.html` | Nível 2 | Integrada ao tema e à ilha |
| `avaliacao-fisica.html` | Nível 2 | Integrada ao tema e à ilha |
| `avaliacao-fotografica-central.html` | Nível 1 | Central integrada ao tema e à ilha. Listas internas em nível 2. |
| `avaliacao-fotografica-painel.html` | Nível 2 | Integrada ao tema e à ilha |
| `avaliacao-postural.html` | Nível 3 | Integrada ao tema e à ilha |
| `bem-estar-coach.html` | Nível 2 | Integrada ao tema e à ilha |
| `biblioteca-exercicios.html` | Nível 2 | Integrada ao tema e à ilha |
| `cadastro-aluno.html` | Nível 2 | Integrada ao tema e à ilha |
| `contrato-aceite.html` | Pública | Inventariada |
| `contratos-admin.html` | Nível 2 | Integrada ao tema e à ilha |
| `precontratacao-coach.html` | Rota de compatibilidade | Redireciona à etapa comercial dentro de Nova proposta |
| `preferencias-atendimento.html` | Pública | Convite externo protegido, sem sessão de aluno |
| `push-interessado.html` | Pública | Consentimento e abertura de avisos mediante prova do canal e do dispositivo |
| `contratos-aluno.html` | Nível 1 | Integrada ao tema e à ilha |
| `criar-senha.html` | Pública | Inventariada |
| `gerenciar-treinos.html` | Nível 2 | Integrada ao tema e à ilha |
| `index.html` | Pública | Inventariada |
| `login.html` | Pública | Inventariada |
| `minha-avaliacao-fisica.html` | Nível 2 | Integrada ao tema e à ilha |
| `nova-senha.html` | Pública | Inventariada |
| `perfil-aluno.html` | Nível 2 | Integrada ao tema e à ilha |
| `prescricao-treinos-WAND-FORCE-v1.html` | Arquivo histórico ou protótipo | Inventariada |
| `prescricao-treinos-WAND-FORCE-v2.html` | Arquivo histórico ou protótipo | Inventariada |
| `prescricao-treinos-WAND-FORCE-v3.html` | Arquivo histórico ou protótipo | Inventariada |
| `prescricao-treinos-WAND-FORCE-v4.html` | Arquivo histórico ou protótipo | Inventariada |
| `prescricao-treinos-integrada-v1-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `prescricao-treinos.html` | Nível 2 | Integrada ao tema e à ilha |
| `recuperar-senha.html` | Pública | Inventariada |
| `simulador-contratos.html` | Nível 2 | Integrada ao tema e à ilha |
| `solicitar-cadastro.html` | Pública | Inventariada |
| `treino-presencial.html` | Nível 2 | Integrada ao tema e à ilha |
| `wand-adaptacoes-montagem-v1-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `wand-agenda.html` | Nível 1 / Nível 2 | Central dourada, calendário e edição em telas próprias, com a ilha oficial |
| `wand-force.html` | Atalho para treino presencial | Inventariada |
| `wandcoach-adaptacoes-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `wandcoach-adaptacoes-v2-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `wandcoach-adaptacoes-v3-teste.html` | Arquivo histórico ou protótipo | Inventariada |
| `wandcoach-adaptacoes-v4-validade-teste.html` | Arquivo histórico ou protótipo | Inventariada |

### Rotas internas dos painéis

| Perfil | Nível | Áreas |
| --- | --- | --- |
| WandCoach | 0 | Painel principal |
| WandCoach | 1 | Alunos, Treinos, Evoluções, Anamneses, Avaliação Física, Avaliação Fotográfica, Bem-estar, Contratos, Comunicação, Notificações, WAND LEGACY e Menu |
| WandCoach | 2 | Seleção de alunos e modalidades, solicitações, listas por estado, pendências, acompanhamento, níveis do Legacy, catálogo e regras |
| WandCoach | 3+ | Lista por nível do Legacy, detalhe individual, detalhes de pendências, registros e formulários após seleção |
| Aluno | 0 | Painel principal |
| Aluno | 1 | Meus Treinos, Minha Evolução, Bem-estar, Minha Ficha, Avaliações, Notificações, Meu Treinador, Minha Jornada, WAND LEGACY e Menu |
| Aluno | 2 | Treinos e histórico detalhado, evolução selecionada, saúde feminina, adaptação, dados pessoais, contato, segurança, privacidade, autorizações e seções do Legacy |
| Aluno | 3+ | Calendário, registros, sintomas, preferências e detalhes da conta |

Consulte o [registro de continuidade](design-system-progresso.md) para distinguir classificação, execução e validação.

## Tema claro

Nos painéis autenticados, o botão indica a ação disponível com **Alternar para o tema claro** ou **Alternar para o tema escuro**. O escuro permanece a configuração inicial. A preferência se mantém nas páginas autenticadas do mesmo navegador. As superfícies claras conservam dourado nos níveis 0 e 1 e prata a partir do nível 2, com texto escuro e ícones dourados. Os cabeçalhos oficiais com logotipo e a ilha seguem o acabamento aprovado. As adaptações para tela não se aplicam à impressão.


## Aprovação visual

Em 27/11/2026, o responsável aprovou a identidade dos temas escuro e claro apresentada na prévia de integração. Ela é o padrão oficial e permanente do WAND METHOD. Preserve o relevo dos cartões, a hierarquia das superfícies, os ícones e a ilha inferior. Use `data-wand-heading` nos títulos internos e mantenha o cabeçalho com a marca oficial. Na central de Contratos, a ordem é **Contrato por aluno**, **Nova proposta** e **Todos os contratos**. A aprovação visual é independente da autorização de publicação.

## Ações, dimensões e continuidade

- Use `wand-actions` para agrupar controles com espaço próprio. Deixe a ação em fluxo normal, com quebra de linha e área de toque mínima de 44 px. Os controles de tema automáticos ocupam uma linha própria.
- Use somente um título principal que identifique a etapa. Use `data-wand-back` sem inserir a seta no texto. Na central de notificações, o destino e a ação de leitura ocupam áreas separadas.
- Aplique quebra a textos, documentos e identificadores extensos. Preserve o espaço inferior do conteúdo junto à ilha e mantenha os modais dentro da altura útil, com rolagem interna.
- Mostre progresso e falha junto ao controle que disparou a operação. Use a confirmação global depois do retorno efetivo e mantenha a próxima ação visível. Atualizar a página deve preservar a rota da etapa e os rascunhos já gravados.
- Confira as áreas de toque e a ausência de sobreposição e rolagem horizontal em 320, 390 e 1280 px, no claro e no escuro, incluindo conteúdo longo e botões lado a lado.

## Seletores de contratação

- Use frequência de 1 a 7 e `montarAgenda` de `wand-formulario-comercial.js` para dias e horários. Os atalhos de dias são editáveis. Disponibilidade pode ser fixa, por dia, flexível ou a combinar. Use o seletor nativo de hora sem preencher a hora atual.
- A diferença entre frequência e dias permite registrar alternativas, com aviso junto aos controles. Preferências de atendimento precisam de confirmação antes de virar compromisso.
- Use o seletor de duração e desconto com opção personalizada, valores em BRL e Pix ou dinheiro em novas propostas. As formas já registradas permanecem visíveis na continuidade e no histórico.
- Exemplos pertencem ao placeholder e devem ficar fora do payload. Identifique os campos obrigatórios e adapte o formulário à modalidade. Reutilize as condições aprovadas no contrato, incluindo o vencimento que constava no orçamento.

## Usabilidade de preenchimento

- Prefira seletores, alternativas e atalhos quando os valores forem conhecidos. Preserve a entrada manual para faixas, unidades, decimais e casos específicos já aceitos.
- Em `wand-campos.js`, `adicionarOpcoesRapidas` atualiza o campo original, respeita sua validação e mantém o payload existente. Nas telas comerciais, reutilize os seletores de `wand-formulario-comercial.js`.
- Indique unidade, escala e obrigatoriedade junto ao campo. Use teclado numérico no celular quando adequado, calendário e relógio nativos para datas e horas. Use exemplos como placeholders e mantenha o campo vazio até que a pessoa responda.
- Preserve protocolos, formatos legados, acessibilidade, rascunhos já gravados e navegação contextual. Autossalvamento precisa respeitar a sessão e a privacidade dos dados. Dados clínicos, fotografias e credenciais exigem tratamentos distintos.
- Uma funcionalidade só está concluída quando o preenchimento, a correção de erros e o próximo passo estiverem claros nos dois temas e em telas pequenas.

## Rascunhos protegidos

- Formulários extensos ou interrompíveis devem oferecer salvamento protegido, confirmação discreta, recuperação após reabrir e descarte confirmado. Indique quando a gravação ainda está pendente ou indisponível.
- Para dados clínicos, use armazenamento no servidor, vinculado à identidade autenticada e ao formulário de origem. A página mantém os valores somente em memória até o envio. Evite persistência no navegador ou URLs com conteúdo do rascunho.
- A gravação do rascunho tem estado e permissão próprios. A confirmação definitiva continua usando a operação oficial e suas regras de validação, histórico e notificações. Uma revisão concorrente deve ser informada, com preservação do rascunho mais recente.
- Homologue com duas contas de aluno e uma de WandCoach. Valide troca de conta, atualização, descarte, envio definitivo e ausência de leitura por terceiros.

## Campos de senha

- Use `prepararCamposSenha` para criação, recuperação e alteração. Mantenha os dois indicadores independentes, com texto e cor para comprimento mínimo e confirmação coincidente.
- Reserve pelo menos 48 px de altura para campos e controles de visibilidade. Identifique o campo controlado e preserve preenchimento automático apropriado para senha atual e nova.
- Confirme em tela cheia pelo componente global somente após sucesso do Auth. Use Concluir para voltar à área da conta após alteração ou ao login após criação e recuperação.

A WAND AGENDA usa a central de nível 1 e abre calendário, edição, locais, disponibilidade e configurações em telas de nível 2. Preserve o período no retorno contextual. Diferencie horários livres e bloqueados por texto, além da identificação por cor.
