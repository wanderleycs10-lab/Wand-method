# WAND AGENDA v2.0

| Etapa | Escopo |
| --- | --- |
| 1 | Estrutura e agenda do WandCoach, calendário, atendimentos, locais e disponibilidade |
| 2 | Google Agenda, escopos mínimos, sincronização e privacidade de calendários pessoais/familiares |
| 3 | Agenda e disponibilidade do aluno, com confirmação e remarcação autorizada |
| 4 | Confirmações automáticas e integração com os avisos WAND METHOD |
| 5 | Presença, reposições contratuais e WAND LEGACY sem duplicação de registro |
| 6 | WhatsApp oficial, após análise de custos, autorizações e limitações |

O WandCoach decide horários, participantes e alterações. Preferências flexíveis e cláusulas a combinar não criam horários. Sem cálculo automático de deslocamento, fila de preferência ou exposição de detalhes privados da agenda. O padrão visual é o [Design System oficial](docs/design-system-wand-method.md). Os fluxos aprovados da jornada comercial e notificações permanecem independentes.

## Checkpoints

- **Início da etapa 1.** Base `8563b89`, produção `7cf057b3`. O catálogo oficial confirmou `profiles`, `alunos`, `wand_propostas`, `wand_ativacoes_contrato` e `wand_orcamentos`. A tabela de alunos não tem proprietário direto. A agenda usa a autoria da proposta e sua ativação para autorizar a vinculação de participantes, sem ampliar as permissões das tabelas existentes.
- **Modelo.** Configurações e locais pertencem ao profissional. Regras de agenda em hora local representam ocorrências avulsas ou semanais, inclusive bloqueios e disponibilidade. Mantenha a série e os horários históricos em alterações. Use exclusão de conflitos transacional por profissional. Sistemas externos ficam para a etapa 2.

### Etapa 1 — implementação e homologação

- Central no painel WandCoach com Minha agenda, Horários, Locais, Disponibilidade e Configurações. Calendário semanal por padrão, com diário, mensal, seleção de data e botão Hoje. Atendimentos individuais ou em grupo são identificados por título, período, estado, modalidade e local.
- A agenda guarda avulsos, recorrências com ou sem término, locais, horas livres e bloqueios. É possível editar a ocorrência selecionada, as futuras a partir dela ou toda a parte futura da série. Alterações são registradas em histórico e conflitos são verificados no banco em transação serializada por profissional. Divida o expediente em dois horários livres para registrar um intervalo.
- A revisão do contrato ativo usa as condições confirmadas disponíveis. A importação é idempotente. Contratos legados com texto não estruturado aparecem para conferência e exigem seleção explícita. A agenda vincula alunos com contrato aceito e ativado pelo próprio profissional. Nenhuma regra de pagamento ou contratação mudou.
- A migração `20261205120000_wand_agenda.sql` criou somente objetos próprios da agenda. As regras guardam referências futuras de calendário e evento, sem sincronização. O fuso fica fixo depois do primeiro horário para preservar o histórico.
- **Evidências.** 98 testes Node.js 22. PGlite verificou recorrências, escopos de alteração, conflito, idempotência e isolamento de dois profissionais e um aluno. No banco de homologação, um ensaio com rollback verificou bloqueio, conflito e isolamento com identidades fictícias. Chromium local com Supabase simulado verificou semana, mês, revisão, cancelamento, gravação e recarga em 320, 390 e 1280 px nos dois temas. Sem uso de contratos reais para testar.
- **Limites.** Sessões terminam até meia-noite do dia de início. A disponibilidade é gerenciada pelo WandCoach. Confirmações, presença, reposições, estados sincronizados e avisos da agenda pertencem às próximas etapas. A etapa 2 permanece aguardando orientação.
- **Publicação oficial.** Commit `5d9c5d6`, implantação `5c328794-22bd-4376-a144-f339568d0d88`. Os sete arquivos conferiram byte a byte nos dois domínios. Migração aplicada em homologação e produção. Produção confirmou cinco tabelas com RLS, sem acesso anônimo ou escrita direta autenticada, com zero horários criados durante o corte. A publicação preserva os ativos anteriores. Reversão de interface disponível na implantação `7cf057b3`, mantendo a estrutura e quaisquer horários já registrados.
