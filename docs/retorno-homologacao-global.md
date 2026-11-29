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
