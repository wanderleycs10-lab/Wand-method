# Parecer final de homologação do WAND METHOD

Data de referência 1º de dezembro de 2026. O Cloudflare Pages confirmou a implantação ativa `2dfb3c7b-5afa-496f-b6a8-5338062f1d7f` do commit `da5f4ea`. A homologação usa o Supabase `kcusxtfvcwqdflszqjes`. **O núcleo do aplicativo está tecnicamente homologado nos cenários cobertos. O lançamento integral continua bloqueado pelo corte de privacidade das fotografias e pela validação da entrega de contratos.**

## Evidências consolidadas

- **Treinos e métodos.** Prescrição, publicação, execução remota, cargas, conclusão, histórico, duplicação e atendimento presencial aprovados nos ensaios anteriores. Os 11 métodos oficiais foram conferidos com a fonte autorizada.
- **Avaliações e privacidade.** Anamnese, avaliação física, fotografia, comparação por data, rascunho, publicação do parecer e isolamento aprovados nos fluxos testados. O limite do fluxo antigo de assinatura está descrito abaixo.
- **Demais módulos.** Gestão de alunos e ficha, bem-estar e adaptação, conquistas, recompensas, contratos e notificações internas têm evidências funcionais anteriores. Saúde Feminina tem gravação e isolamento exercitados pela API, com elegibilidade visual simulada. A entrega externa de contratos tem critério próprio.
- **Regressão e interface.** Os 64 testes da candidata passaram com Node.js 22 e PGlite. O reteste de leitura persistida cobriu retorno, histórico, contador, nova sessão, pendência preservada e resolução após envio de avaliação física. O acabamento e a ilha foram preservados. [Reteste da candidata](reteste-implantacao-2e61c4c.md) · [Matriz de evidências anteriores](encerramento-homologacao.md#matriz-final)

## Testes complementares desta rodada

- O formulário de login em Chromium iniciou sessões reais do Supabase. WandCoach abriu `admin.html`, e os dois alunos fictícios abriram `aluno.html`. Uma credencial inválida foi recusada e a interface manteve o usuário no login com mensagem de erro. O teste serviu os próprios arquivos da versão localmente e encaminhou os pedidos ao Auth de homologação. A verificação da camada Access permanece independente.
- Com uma fotografia sintética em bucket privado, o titular e o treinador vinculado receberam HTTP 200 no download autenticado e na emissão de URL assinada. O outro aluno foi rejeitado nos dois caminhos. As URLs de teste foram solicitadas com validade de um segundo e omitidas do relatório. A consulta somente leitura ao catálogo confirmou que a política SELECT do bucket verifica titularidade ou vínculo com consentimento, sem restringir a operação de assinatura.
- A Edge Function `wand-enviar-contrato` respondeu HTTP 503, “Entrega de homologação não configurada”, à sondagem autenticada sem proposta. A execução parou no controle inicial de origem ou destinatário. O teste não disparou e-mail nem gravou proposta. A disponibilidade do remetente, a entrega do link e do código e o aceite pelo destinatário autorizado permanecem por comprovar.

## Classificação das pendências

| Categoria | Pendências |
| --- | --- |
| **1. Impeditivas para publicação integral** | Ensaiar em homologação o bloqueio no servidor de novas assinaturas da fotografia, cobrindo emissão individual, em lote e outros caminhos habilitados. Preservar upload, download autenticado, histórico, limpeza e acesso do titular. Na janela de produção autorizada, confirmar a barreira antes de contar até uma hora desde a última possível emissão pelo cliente antigo. Para liberar o fluxo integral de contratos, configurar a função em homologação e comprovar entrega, link, código e aceite em caixa controlada. |
| **2. Exclusivamente humanas** | Dar aceite profissional à apresentação dos pareceres, comparação e métodos e aprovar visualmente a candidata a partir das evidências entregues. Autorizar expressamente a publicação após fechamento dos impeditivos. |
| **3. Não impeditivas** | Push de descanso pode ficar para uma etapa posterior se a versão for liberada sem prometer entrega em segundo plano. O cronômetro e as notificações internas têm cobertura própria. A ronda conjunta Cloudflare Access + login do aplicativo continua útil para aceite do endereço privado; a barreira HTTPS e o formulário de login foram comprovados em ensaios separados. |

A rodada detectou lacunas de configuração e de transição. Nenhuma alteração de código, política, migração ou reimplantação foi realizada. O plano de corte e rollback continua no [roteiro de publicação](encerramento-homologacao.md#plano-de-publicação-e-rollback). [Abrir homologação](https://wand-method-homologacao.pages.dev/login.html)

## Lote final dos impeditivos

A migração `20261201084652_wand_bloquear_urls_assinadas_fotografias.sql` foi aplicada exclusivamente em `kcusxtfvcwqdflszqjes`. A regra restritiva de SELECT filtra a emissão individual, em lote e por transformação para `avaliacoes-fotograficas`, em conjunto com a proteção de titularidade, vínculo e consentimento já instalada. As demais operações e buckets conservam as permissões anteriores. A regra se aplica a papéis sujeitos a RLS. O código versionado não tem emissor privilegiado de URLs fotográficas. Credenciais que ignoram RLS continuam fora do cliente e devem permanecer fora de qualquer rotina de assinatura antes do corte oficial.

| Cenário | Evidência em homologação |
| --- | --- |
| Download autenticado | Titular e treinador vinculado HTTP 200. Outro aluno rejeitado. |
| Nova assinatura | Individual rejeitada. Resposta em lote sem URL emitida. A rota de assinatura de transformação testada devolveu 404, sem geração de URL. |
| Revogação | Ensaio transacional passou. Titular teve acesso preservado, treinador perdeu acesso após revogação e o administrador sem vínculo foi bloqueado. O cenário foi revertido. |
| Interface | Comparação carregou duas fotos via GET autenticado com `cache: no-store`. A análise postural carregou vista e miniaturas privadas. |
| Envio e limpeza | Um JPEG sintético foi enviado pelo titular com solicitação válida e baixado com os mesmos bytes. O objeto e a solicitação de teste foram removidos pelo identificador exclusivo. |
| URLs anteriores | Um link sintético de 90 segundos, emitido antes da barreira, ainda funcionou logo após o bloqueio. Depois do vencimento, o Storage rejeitou seu uso. O maior TTL identificado no cliente legado foi de uma hora. Para esse fluxo, adotar 09:49 UTC de 01/12/2026 como limite conservador em homologação, contado da primeira verificação da barreira. A rodada não testemunhou a passagem desse limite. Em produção, a contagem deverá ser feita a partir do próprio corte autorizado. |

A entrega de contratos continua pendente. Os secrets de origem, destino permitido e remetente precisam estar preenchidos na função de homologação, com a chave Resend exclusiva e remetente já verificado. Depois da confirmação, validar a função com proposta fictícia e endereço controlado. Para o ensaio pela interface HTTPS, usar a variante privada gerada com `content_security_policy(api, contract_delivery=True)`, que permite na CSP somente o endpoint `/functions/v1/wand-enviar-contrato` do projeto isolado. A prévia visual atual restringe os endpoints de entrega. Após habilitar a variante, comprovar recebimento do link e do código, aceite, status e negativa para outro destinatário. Links e códigos ficam fora do chat e do Git. O push fica para uma etapa posterior.

A barreira de novas assinaturas está homologada nos caminhos autenticados exercitados. A entrega real de contratos continua impeditiva. Nenhuma alteração foi aplicada à produção e nenhum deploy de frontend foi realizado neste lote.

### Reteste de entrega após configuração

A função de homologação passou a reconhecer a origem e o destinatário configurados. Um primeiro envio falhou antes do provedor porque faltavam `wand_contrato_verificacoes` e `wand_convites_acesso`. Foram aplicadas somente no Supabase isolado as definições versionadas correspondentes. A conta do serviço recebeu os grants estritamente necessários para a verificação. A conferência de catálogo confirmou RLS ativa nas duas tabelas e no registro de aceites, sem leitura pelos papéis de visitante e usuário autenticado.

O reteste da mesma proposta fictícia retornou HTTP 200 após o Resend aceitar a mensagem. O banco confirmou `email_enviado_em` e situação `enviada`. A função rejeitou a chave do link sintético incorreta e a tentativa de envio feita por um aluno. Ainda é necessário confirmar recepção na caixa controlada, código, aceite e atualização efetiva para `aceita`. A variante privada de cabeçalhos de homologação foi preparada com o único endpoint adicional de contratos e aguarda autorização para ativação. A prévia protegida em uso segue com os cabeçalhos de validação visual.

A conferência da janela residual do cliente legado foi agendada como tarefa única para 09h50 UTC de 01/12/2026, após o limite conservador das 09h49 UTC. A execução desta checagem ainda está pendente. Produção e hospedagem ficaram intactas nesta rodada.

### Variante privada ativa e janela encerrada

O destinatário confirmou o recebimento da proposta e a abertura do link. O Chromium reproduziu “Failed to fetch” com a CSP anterior. O preflight da Edge Function recebeu HTTP 204 com POST e os cabeçalhos necessários permitidos. A implantação privada `b15ef8c5-ce10-4b8e-ac68-b6be05b96225`, baseada no commit `2ed4245`, manteve os arquivos e acrescentou exclusivamente o endpoint de contratos ao `connect-src`. Com a nova CSP, o botão alcançou a função pela rede e exibiu corretamente a rejeição HTTP 403 de um link sintético inválido. Esse reteste serviu o documento com os cabeçalhos da variante em Chromium e usou a Edge Function real. O Cloudflare Access permaneceu ativo no endereço canônico e no endereço da implantação. A verificação com o código recebido, o aceite e a gravação final da proposta permanecem pendentes.

Às 09h49min16s UTC de 01/12/2026, uma consulta somente leitura confirmou o fim da janela conservadora de uma hora do cliente legado em homologação, com a RLS e a política restritiva de Storage ativas. A verificação não cobre URLs emitidas fora do fluxo de prazo conhecido ou por papéis que ignoram a RLS. O corte em produção mantém sua própria janela e autorização.

## Parecer definitivo

**A candidata está tecnicamente apta para publicação planejada.** Os dois impeditivos identificados no parecer inicial foram homologados. O corte oficial depende de autorização expressa, conferência de compatibilidade do destino e execução das salvaguardas abaixo. Push em segundo plano permanece fora desta entrega.

O aceite fictício pelo celular confirmou recebimento pelo Resend, abertura do link protegido, solicitação e recebimento do código de seis dígitos e decisão. No Supabase de homologação, a proposta ficou em `aceita` às **09h57min50,503s UTC de 01/12/2026**, com auditoria registrada às **09h57min50,482713s UTC**. Houve um único aceite. Destinatário, versão e SHA-256 do documento coincidiram, o agente do navegador foi registrado e os horários de emissão do código, auditoria, atualização e consumo ficaram em ordem. O campo opcional `ip_hash` estava vazio. O código foi invalidado, o link ficou consumido e a Edge Function rejeita links consumidos antes de validar o código. Uma tentativa de inserir o segundo aceite foi rejeitada pela chave primária em transação revertida. O link e o código reais permaneceram na caixa do responsável e não foram reenviados no teste de duplicidade.

O Chromium abriu e recarregou a lista **Todos os contratos enviados** no WandCoach com sessão real de homologação e confirmou o cartão **Aceito**. Pagamento e ativação permaneceram pendentes. O ensaio usou os arquivos da versão com o Supabase real de homologação. O banco também registrou o convite de acesso como enviado.

As evidências anteriores incluem a barreira fotográfica e a janela residual encerrada em homologação, 64 testes de regressão da candidata, 20 verificações dirigidas de fotografia e entrega, retestes autenticados de notificações e treinos, e as galerias de interface. A rodada final concentrou-se na auditoria e no painel de contratos. O Design System e a ilha inferior foram preservados. [Reteste da candidata](reteste-implantacao-2e61c4c.md) · [Matriz histórica de evidências](encerramento-homologacao.md#matriz-final)

## Plano autorizado em etapa separada

1. **Fixar a candidata e preparar recuperação.** Registrar commit, artefato, implantação atual, versões das Edge Functions e configuração operacional. Verificar em leitura o esquema real de produção, as migrações faltantes, a disponibilidade de backup e a restauração. Ensaiar um artefato de rollback compatível com downloads autenticados sem assinatura. Conferir a função de contratos, o remetente verificado, origem oficial e o procedimento de teste controlado, sem copiar valores secretos entre ambientes.
2. **Executar em janela autorizada.** Aplicar somente migrações necessárias, com destino conferido. Instalar e validar a barreira de assinatura fotográfica, inclusive a negativa individual e em lote, e preservar a leitura do titular, o acesso por vínculo e consentimento, o upload e a exclusão legítima. Interromper emissores privilegiados de URLs das fotos e encerrar requisições antigas em andamento. Registrar a última emissão possível e iniciar a contagem de uma hora. Publicar o frontend compatível na mesma janela para limitar o impacto nos clientes antigos.
3. **Validar e monitorar.** Verificar HTTPS, acesso, painel, Treinos, notificações, downloads fotográficos e contratos com registros controlados. Conferir o aceite no painel e monitorar falhas de RLS, Storage e entrega. Encerrar a transição fotográfica após uma hora e confirmação de que a barreira permaneceu ativa. Essa janela é independente do prazo encerrado em homologação.
4. **Rollback.** Pausar se houver acesso indevido, erro generalizado, falha de download ou inconsistência de aceite. Restaurar o frontend compatível e a versão/configuração de função previamente registrada, preservando a barreira de assinatura e os aceites e demais gravações posteriores. Para banco, priorizar correção progressiva e validação dos registros. Restauração de backup exige decisão própria e conferência do impacto sobre alterações posteriores.

Este plano não foi executado. Nenhuma alteração em produção foi realizada.

## Resolução pré-publicação

A auditoria em leitura confirmou que a RPC real de duplicação retorna UUID, já tem três parâmetros com nome opcional, é executada como invocador e concede EXECUTE a autenticados. A reconciliação substitui a implementação sem remover a RPC. Os dois passos mantêm os mesmos nomes, assinatura e fallback `(cópia)`. A revisão final conserva as verificações existentes, a validade, séries, cargas e o remapeamento dos grupos.

As 17 migrações foram executadas em um banco descartável PGlite com o recorte de esquema reconstruído a partir dos catálogos, incluindo a definição real preexistente da RPC. O Auth e as operações de Storage foram representados no ensaio local. As migrações preservaram o OID, a assinatura e os grants. Chamadas com dois argumentos funcionaram sob o papel autenticado, copiaram a série com carga de 18,5 kg, preservaram a validade e remapearam o grupo. Registros sintéticos de treinos, sessões, séries prescritas e executadas, contratos, fotos, objeto do Storage e pareceres conservaram a mesma impressão digital antes e depois do lote. 65 testes de regressão passaram. Como o ensaio é delimitado, disponibilidade operacional e recuperação da infraestrutura gerenciada seguem como controles separados.

O rollback `wand-method-rollback-717abd1-fotos-privadas.zip` combina o frontend anterior com os módulos de download privado e o componente de navegação exigido pelo editor. SHA-256 `1f92013ed7b18efedaf33de0758eebc078e9cb4b15f5920d86e96a2bc29d69eb`. O primeiro ensaio revelou a dependência de navegação. Após incluí-la, o Chromium carregou as duas imagens da comparação e as miniaturas da análise postural com sessões reais de homologação e downloads autenticados, sem assinaturas. O reteste usou uma cópia do pacote direcionada exclusivamente à homologação. O ZIP candidato anterior permanece byte a byte idêntico, pois a reconciliação mudou somente SQL, testes e documentação. O rollback é de frontend e deve manter a política restritiva e os dados gravados após o corte.

Em produção, os conectores confirmaram Supabase saudável e deploy Cloudflare `d579282f-6e88-4afd-8694-0c66ddcad1a1` ativo com os domínios oficiais. A integração disponível não expõe pontos de restauração, retenção/PITR, a cópia recuperável dos objetos ou a verificação do remetente no Resend. A confirmação desses itens nos painéis e a autorização expressa da janela continuam pendentes. A candidata não foi publicada e o lote não foi executado no Supabase de produção.

## Fechamento da verificação do backup real

O responsável informou que o ensaio no Windows retornou **APROVADO** para o backup real. O pacote foi cifrado, teve a integridade verificada e possui segunda cópia restrita no Google Drive. O ensaio comprova a recuperação dos valores das oito tabelas essenciais e a correspondência entre as fotografias do pacote, os metadados e as referências. As evidências foram registradas sem receber o backup, credenciais ou registros individuais.

O ensaio recupera o recorte em tabelas de texto. A tentativa de restauração com os tipos originais encontrou a dependência gerenciada `storage.buckettype`; o ensaio parcial contorna essa dependência sem instalar serviços. O ensaio não comprova a retomada operacional de Auth e Storage nem a reposição das políticas, funções, tipos, permissões e extensões do projeto gerenciado. O backup é útil para recuperação lógica e não estabelece um tempo de recuperação integral.

A candidata conserva a homologação de Treinos, notificações, fotografias e contratos, os 65 testes de regressão e o lote de 17 migrações ensaiado com dados sintéticos. A evidência de backup passou de pendente para verificada no recorte. O rollback de frontend fotográfico segue conferido por SHA-256 e foi ensaiado em homologação. Ele preserva downloads autenticados e permite manter a barreira e as gravações posteriores no banco existente. Uma falha antes do commit de um lote transacional pode ser revertida na própria transação. Uma falha de banco após o commit não é resolvida pelo rollback de frontend.

**Parecer para a publicação completa: aguardar a comprovação da recuperação operacional do banco.** O controle pode ser fechado por um ensaio privado de restauração com tipos originais, Auth, políticas e Storage, ou por um plano de reversão ou correção pós-commit ensaiado para este lote que demonstre a preservação dos dados e das proteções fotográficas. Uma contingência pós-commit comprovada pode sustentar este corte sem exigir que a restauração integral seja o rollback principal. Nenhuma das duas rotas está comprovada até esta conferência. Não é necessário repetir a homologação funcional nem o ensaio parcial aprovado.

Arquivos fixados para eventual autorização:

- Frontend fonte `57145cf`, ZIP candidato SHA-256 `bef9443fd4a40371a51e443b237464f47d0770a4efadc83222ede4b04920e09a`.
- Lote reconciliado `8bc13f1`.
- ZIP de rollback fotográfico SHA-256 `1f92013ed7b18efedaf33de0758eebc078e9cb4b15f5920d86e96a2bc29d69eb`.

Nenhuma publicação, migração ou mudança de configuração ocorreu neste fechamento.

## Contingência pós-commit comprovada

A primeira rota de contingência substitui o status de espera acima para o corte planejado. O ensaio executou as 17 migrações reconciliadas de `8bc13f1` em PostgreSQL descartável PGlite, com o recorte reconstruído do esquema e dados fictícios. Foram feitas três transações confirmadas, com verificações entre elas.

1. **Lote saudável.** Após o commit, as assinaturas e permissões das RPCs conferiram. O aluno titular recuperou o histórico com carga de 18,5 kg e o outro aluno não recebeu esse histórico. Titular e treinador vinculado leram a fotografia segundo a RLS. O anônimo e o outro aluno foram bloqueados. A simulação das operações de assinatura individual, em lote e transformação não retornou o objeto.
2. **Falha após publicação do esquema.** Uma transação diferente introduziu defeito na implementação da duplicação e retirou EXECUTE do histórico para autenticados. As duas falhas foram reproduzidas com os papéis efetivos. A proteção fotográfica continuou ativa. Uma proposta sintética foi registrada por um treinador enquanto a falha estava em vigor.
3. **Correção progressiva.** Em uma transação nova, foram reaplicadas somente as duas definições revisadas: `20261130230400_wand_duplicar_treino_rls.sql` e `20261130230600_wand_historico_modalidade_execucao.sql`. O lote de 17 arquivos não foi reaplicado como correção. O estado de todas as RLS, grants, funções, usuários fictícios e perfis do recorte voltou a coincidir com o estado saudável. Os identificadores das RPCs e os registros anteriores e posteriores ao primeiro commit, incluindo a proposta criada durante o incidente, permaneceram consistentes. Histórico, duplicação e isolamento voltaram a funcionar. Um teste de revogação em transação descartável confirmou acesso preservado do titular e revogação para o treinador, sem restabelecer assinatura.

O banco local representou a identidade por JWT e as operações do Storage por contexto SQL. Uma verificação independente com o Auth e o Storage reais de homologação autenticou as três contas fictícias, confirmou download para os usuários autorizados e bloqueou o outro aluno e novas assinaturas. O serviço remoto não recebeu a falha nem a correção. Nenhum backup real foi restaurado novamente.

**Parecer definitivo.** O impedimento de recuperação pós-commit para o cenário ensaiado está encerrado. Não foi identificado impedimento técnico restante para a janela planejada, condicionada à autorização expressa. O procedimento é fotografar o catálogo, validar os pré-requisitos na janela e aplicar o lote reconciliado. Em caso de regressão, pausar, identificar exatamente as funções ou permissões afetadas e aplicar correção pontual em uma nova transação. Para a falha ensaiada, usar apenas as duas definições acima, depois de conferir o destino e as dependências. O rollback de frontend disponível mantém os downloads autenticados. Em nenhum caso retirar a barreira de assinaturas ou sobrepor gravações pós-corte.

O ensaio comprova a contingência da migração no cenário reproduzido. A recuperação integral após perda catastrófica do projeto gerenciado continua uma operação separada, com o backup criptografado existente e preparação específica de Auth e Storage. Não foi apresentado como se estivesse ensaiado. A produção permaneceu intacta.
