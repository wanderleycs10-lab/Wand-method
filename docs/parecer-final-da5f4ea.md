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
