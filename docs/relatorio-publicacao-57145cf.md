# Publicação oficial do WAND METHOD

Publicação autorizada em 01/12/2026. A candidata `57145cf1f774cc822fa9d3feb6cc42ed89838f89` foi ativada às 15h31min47s de Brasília no Cloudflare Pages, projeto `wand-method`, implantação `e6ef4060-e96b-4383-835d-ee205c1f4f89`. O domínio principal e o domínio sem www responderam HTTP 200. A publicação usou Direct Upload. A main e o DNS não foram alterados.

## Pré-publicação e banco

O backup real e criptografado, criado aproximadamente às 14h14 de Brasília segundo o responsável, já tinha integridade e segunda cópia verificadas e ensaio parcial aprovado. As amostras de timestamps e contagens não indicaram gravações posteriores nos registros críticos consultados. Não havia sessão de treino aberta ou proposta aguardando decisão. O ZIP ativo e o rollback foram conferidos pelos SHA-256 do parecer.

As 17 migrações reconciliadas de `8bc13f1` foram executadas em uma transação, registradas como `20261201183046_wand_design_system_corte_reconciliado_17`. O corpo do lote com verificações, sem o par externo BEGIN/COMMIT, tem SHA-256 `50de2ee1e2706c10e50c1571bd395ff90ea901812f26e203367a78321e17a53e`. A primeira tentativa havia sido recusada pelo conector e não alterou o banco. Após a autorização posterior, o lote passou nas comparações pré-commit das impressões digitais. As contagens antes e depois permaneceram iguais para usuários, treinos, sessões e séries, contratos e aceites, referências e objetos fotográficos e pareceres.

## Verificações depois do corte

| Área | Resultado |
| --- | --- |
| Frontend | Oito arquivos essenciais a partir do domínio oficial coincidiram byte a byte com o ZIP aprovado, incluindo login, painel de ambos os perfis e módulo de fotos. |
| Banco e permissões | Histórico e consultas de notificações dos dois perfis e lista de contratos executaram no banco com papel autenticado e contexto de identidade. Os endpoints anônimos consultados para treinos, contratos, fotos e avisos foram negados. |
| Fotografias | RLS ativa. A operação de leitura foi permitida ao titular e ao treinador elegível e negada a outro aluno. Assinatura individual e em lote foram negadas no teste de política. Não foram lidos bytes ou emitidas URLs de fotos reais. |
| Contratos | Função existente preservada. O preflight CORS funcionou e o POST sem proposta foi rejeitado antes do envio. |
| Escopo | Verificações de produção somente leitura, sem login com senha de aluno, alteração de registros, e-mail ou push externo. Os cenários autenticados completos têm evidência anterior da homologação. |

A barreira fotográfica foi confirmada às 15h31min23s de Brasília, antes da ativação do frontend. Nas rotinas SQL e Edge Functions inspecionadas, não foram identificados emissores privilegiados de URLs do bucket. Para URLs do cliente legado com TTL de até uma hora, adotar 16h32 como limite conservador. A conferência final foi agendada para 16h33 de Brasília e ainda está pendente neste registro inicial. A política permanece ativa depois da janela.

Nenhuma divergência exigiu rollback até a conclusão dos testes essenciais. O [plano de contingência](parecer-final-da5f4ea.md#contingência-pós-commit-comprovada) mantém a barreira de assinatura, as gravações posteriores e o rollback de frontend compatível.
