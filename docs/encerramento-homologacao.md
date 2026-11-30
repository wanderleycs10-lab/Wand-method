# WAND METHOD — Encerramento da homologação técnica

Referência `64dfada`, branch `dev/design-system-global`. Ambiente de validação `kcusxtfvcwqdflszqjes`. A publicação e o rollback descritos abaixo estão preparados para revisão e aguardam autorização.

## Catálogo oficial de métodos

| Método | Evidência recuperada | Resultado |
| --- | --- | --- |
| Tradicional | O perfil usa “Tradicional” como rótulo para séries simples. A prescrição tem um modelo editável “Sem método”, com 3 séries de 12, descanso de 60 s e carga em aberto. | Modelo de conveniência já disponível. O código não comprova que esses parâmetros pertencem a uma linha oficial “Tradicional”. |
| Bi-set, Tri-set, Supersérie e Pré-exaustão | `cdae6e9` cita os nomes. `da90986` traz o agrupamento e carrega a configuração de `wand_metodos.estrutura`. O ensaio real em `64dfada` confirmou o agrupamento e a duplicação de um Bi-set fictício. | Nomes e mecanismo confirmados. Os parâmetros oficiais por método continuam sem fonte versionada. |
| Drop set, pirâmides e Rest-pause | A prescrição tem suporte genérico a etapas, reduções, pausas internas, cadência, descansos e blocos. | Nenhuma linha oficial com parâmetros por método localizada. O suporte genérico não comprova a definição aprovada. |

Consultei o histórico das refs locais sincronizadas do GitHub, as migrações e os SQLs versionados, a documentação, o cliente atual e os arquivos históricos de prescrição. O histórico mostra a leitura das definições em `wand_metodos`; o esquema isolado exportado contém a tabela, as políticas e a referência da prescrição, sem registros de catálogo. A consulta ao Supabase de homologação encontrou **zero definições oficiais e um método personalizado**. Nenhum método oficial foi inserido. A evidência funcional com o método fictício permanece separada da validação do catálogo oficial.

A fonte necessária é uma exportação aprovada apenas do catálogo global de métodos, com identificador, nome, descrição, estrutura, estado ativo e origem da versão. Deve excluir métodos particulares, alunos e credenciais. Após receber o artefato, comparar identificadores e estruturas, preservar os vínculos existentes, importar exclusivamente em homologação e validar cada modelo no editor e na montagem. A aprovação de um nome isolado não autoriza completar parâmetros ausentes.

## E-mail e push isolados

| Canal | Componentes reaproveitáveis | Configuração e destino mínimos |
| --- | --- | --- |
| E-mail de contratos | Edge Function `wand-enviar-contrato`, fluxo de link e código, tabelas de proposta e verificação, testes de contrato com provedor simulado. Em homologação a função ainda não está implantada. | `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` do próprio projeto de homologação, fornecidos pelo ambiente da função. Chave Resend exclusiva de teste no cofre, remetente `WAND_EMAIL_FROM` validado pelo provedor e uma caixa de teste autorizada ou destino do sandbox do provedor. O destinatário deve estar na ficha fictícia e numa lista de permissão do ambiente de teste. O código atual referencia o domínio oficial em links e imagens. Antes de um envio real de teste, separar a origem dos links e recursos de homologação, sem reaproveitar configuração de produção. |
| Push de descanso | Registro no cliente, solicitação de permissão, contrato do agendamento e service worker `sw.js` para `wand_descanso`. | Par VAPID exclusivo de homologação, chave pública no cliente e privada só no remetente, contato VAPID e um navegador/dispositivo de teste com permissão explícita. As tabelas `wand_push_inscricoes` e `wand_descansos_push` precisam de esquema com RLS por titular, fila de cancelamento e remetente/agendador já autorizado a usar somente assinaturas de teste. A inscrição gera endpoint e chaves do navegador. Esses dados ficam na homologação e fora dos relatórios. |

O catálogo remoto confirmou ausência das duas tabelas de push, das Edge Functions e das extensões de agendamento/rede consultadas. Não foi encontrada implementação versionada do remetente Web Push. Uma chave VAPID pública existente no PWA não permite recuperar a chave privada. Os testes simulados de ambos os canais continuam válidos. Nenhuma entrega externa foi disparada e nenhum serviço foi contratado. Se entrega real for requisito de lançamento, ela passa a integrar o critério de bloqueio até homologação em destino controlado.

## Fotografias e janela de transição

As galerias, a ampliação, a comparação e o editor postural usam download autenticado do bucket privado com `cache: 'no-store'`. No navegador, as imagens ficam em URLs Blob locais e a saída da tela libera os recursos. A restauração da página refaz a requisição. A RLS é consultada a cada download. O aluno titular preserva o histórico. O treinador perde novas leituras após revogação. Nenhum desses componentes emite URL assinada para fotografias no fluxo atual. Essa afirmação é sobre o cliente auditado. A capacidade de assinatura da API do Storage é distinta e continua sujeita à RLS.

O fluxo antigo solicitava 300 segundos nas galerias e até 3.600 segundos no editor postural. Um link emitido antes da revogação pode permanecer válido até o vencimento. O prazo de uma hora é o maior TTL encontrado no cliente legado, contado **a partir da última emissão**, inclusive se um cliente antigo ainda estiver aberto. Arquivos já obtidos por um destinatário ficam fora do alcance da revogação. Nenhum objeto deve ser movido em massa para antecipar o vencimento.

Para uma transição futura autorizada, preparar janela controlada, disponibilizar o cliente sem assinatura e cortar o acesso ao cliente legado durante a troca. Solicitar fechamento ou atualização de abas antigas da área de fotografias e validar a versão e as chamadas no navegador. Medir uma hora a partir da última emissão possível no fluxo antigo. Não declarar a janela encerrada se houver cliente legado ativo ou se o horário do corte não puder ser confirmado. Se for obrigatório garantir no servidor a inexistência de novas assinaturas inclusive fora do cliente auditado, tratar isso como decisão separada de arquitetura de entrega e mudança de permissões.

## Matriz final

| Funcionalidade ou requisito | Classificação | Evidência ou condição |
| --- | --- | --- |
| Contexto de autenticação, papéis e isolamento dos alunos | Aprovada tecnicamente | Três sessões fictícias, consultas e operações protegidas na Data API. |
| Painel principal do aluno e do WandCoach, menu e ilha | Aprovada tecnicamente | Aprovações manuais anteriores e verificação Chromium nos dois temas. |
| Centrais internas, botões Voltar, tema e navegação | Pendente de validação visual | Auditoria de rotas a 1280, 390 e 320 px, mais 16 páginas WandCoach. Revisão consolidada pelo proprietário. |
| Prescrição, publicação, execução remota, séries e histórico | Aprovada tecnicamente | Ciclo autenticado com carga real de teste, finalização e isolamento. |
| Duplicação de treinos e grupos conjugados | Aprovada tecnicamente | RPC real, cópia em rascunho e remapeamento dos IDs. Original e parâmetros conferidos. |
| Treino assistido, presença, registro e Próximo Treino Inteligente | Aprovada tecnicamente | Chromium autenticado, presença, carga, conclusão, histórico, próxima ficha e reuso da sessão aberta. |
| Cronômetro e WAND FORCE | Aprovada tecnicamente | Cronômetro com relógio controlado, cálculo da carga e invalidação da estimativa antiga. Validação funcional restrita ao escopo desses cenários. |
| Interface de Métodos | Pendente de validação visual | Lista, busca, detalhe e cópia de dados no catálogo fictício. |
| Catálogo oficial de métodos | Bloqueadora de publicação | Falta fonte autorizada que comprove a equivalência dos modelos oficiais na versão candidata. |
| Avaliação física, Evolução e relatórios | Aprovada tecnicamente | SQL/API autenticada de solicitação, envio, revisão e leitura. Navegação de gráficos validada em Chromium. |
| Avaliação fotográfica, Storage privado e comparação | Aprovada tecnicamente | Envio sintético, duas datas e três posições, downloads autenticados, isolamento e revogação. |
| Análise postural e pareceres | Aprovada tecnicamente | Rascunho privado, publicação, acesso do titular, negativa para outra conta e abertura contextual. |
| Anamnese | Aprovada tecnicamente | Persistência pela API e separação das etapas. Tema preservou preenchimento, rota e botão Voltar. |
| Bem-estar, Check-ins, Saúde Feminina e adaptação | Aprovada tecnicamente | Sessões reais na API para gravação e isolamento. Gatilho de elegibilidade visual de Saúde Feminina simulado no navegador. |
| WAND LEGACY, recompensas e resgates | Aprovada tecnicamente | Crédito, saldo, resgate, aprovação, cancelamento, estorno e isolamento na API. Histórico e destinos no Chromium. |
| Contratos e propostas | Aprovada tecnicamente | Criação, aceite, pagamento fictício, ativação e isolamento. Entrega externa tem critério separado. |
| Minha Ficha, gestão de alunos, privacidade e consentimento | Aprovada tecnicamente | API de perfil e gestão, consentimento e RLS. Recarga e retorno de Privacidade no Chromium. |
| Notificações internas, contador e pendências | Aprovada tecnicamente | Leitura, resolução separada, histórico, paginação, contagem e rotas testadas. Avisos históricos sem identificador usam o destino contextual existente. |
| E-mail de contratos e push de descanso | Pendente de configuração externa | Simulações aprovadas. Entrega real exige isolamento e os componentes descritos. |
| Corte definitivo para produção | Bloqueadora de publicação | Requer aprovação expressa do escopo, verificação do catálogo e execução do período de transição de fotografias. |

As evidências detalhadas estão no [relatório consolidado](retorno-homologacao-global.md), no [inventário de homologação](inventario-homologacao.md) e nas galerias anteriores. “Aprovada tecnicamente” aplica-se aos cenários registrados, inclusive quando há simulação indicada. Ela não comprova envio externo nem substitui a autorização de publicação.

## Aprovação humana em até 20 minutos

| Tempo | Decisão ou verificação |
| ---: | --- |
| 7 min | Conferir nas galerias a apresentação das centrais internas e as telas novas de comparação e treino assistido. Registrar somente divergências do acabamento aprovado. |
| 5 min | Indicar a fonte oficial de métodos e confirmar que a versão candidata precisa preservar o catálogo publicado. |
| 4 min | Decidir se e-mail e push reais são pré-requisitos de publicação e, se forem, indicar destinos e remetente de teste. Segredos devem seguir pelo cofre. |
| 4 min | Aprovar ou ajustar o corte de fotografia, a janela de uma hora e os critérios de rollback. A autorização de publicação deve ser explícita e posterior à resolução dos bloqueios. |

Os fluxos que o Chromium, a API ou os testes automatizados já cobrem ficam fora desse roteiro.

## Plano de publicação e rollback

### Preparação e publicação sob autorização separada

1. Fixar o commit candidato e o identificador da versão atualmente publicada. Revisar a diferença em relação à `main`, a origem do catálogo e as migrações efetivamente ausentes. Conferir permissões, existência dos objetos e compatibilidade entre versões em homologação. A publicação de frontend e a aplicação de migrações precisam de autorização expressa.
2. Preparar uma versão anterior compatível com o esquema e com downloads privados sem assinatura para servir como rollback. Validar esse candidato em homologação. Registrar o ponto de recuperação do banco e o procedimento de correção progressiva. Guardar o identificador da versão e o inventário de migrações.
3. Na janela autorizada, aplicar primeiro as migrações indispensáveis e compatíveis no destino aprovado. Confirmar sua execução. Validar acesso a fotos por titular e treinador, metadados e Storage após revogação, leitura de históricos e a execução de Treinos. Usar dados de teste autorizados e preservar os registros existentes.
4. Disponibilizar o frontend aprovado pelo mecanismo de hospedagem vigente. Não incluir alteração de DNS ou Cloudflare na mesma operação sem autorização específica. Confirmar rotas, HTTPS, autenticação, contraste e mensagens de falha. Iniciar a janela residual das fotos conforme o corte efetivo descrito acima.
5. Monitorar erros na Data API, no Storage e nas operações de Treinos. Pausar imediatamente se houver acesso indevido, falha generalizada de autenticação, indisponibilidade de downloads ou registros duplicados. Encerrar a janela somente após os critérios de segurança e funcionamento passarem.

### Rollback sob autorização separada

1. Suspender o avanço da publicação, registrar o erro e fixar a versão afetada. Se houver risco de privacidade, bloquear o acesso ao módulo atingido enquanto se valida a retomada.
2. Restaurar o frontend compatível previamente ensaiado. Preservar a política restritiva de fotos e os históricos gerados após a mudança. Uma versão antiga que volte a assinar URLs não é candidata segura ao rollback de fotografias.
3. Tratar problemas de banco por correção progressiva compatível sempre que possível. Uma restauração de snapshot pode descartar gravações posteriores e exige avaliação e autorização próprias. Verificar contagens, integridade referencial, acesso do titular, negativas entre perfis e a recarga da aplicação antes de reabrir.
