# Identidade de instalação do PWA

A entrada pública, o login e os dois painéis declaram o mesmo manifesto, favicon e Apple Touch Icon. Os ícones de instalação redimensionam uniformemente o símbolo oficial `LogoNova.png`. A arte de abertura no iPhone usa a assinatura aprovada `wand-logo-completa-oficial.png`, sem alterar proporções. O manifesto fornece PNG de 192 e 512 px para `any` e `maskable`. No iOS, as variantes de abertura são para as dimensões declaradas, em orientação retrato. Nos demais tamanhos o sistema decide a abertura nativa e, ao carregar, a interface exibe a assinatura oficial.

O manifesto anterior era igual em produção e na homologação. Os ícones também tinham a marca. O login de produção declarava favicon, mas a ausência de manifesto e Apple Touch Icon nessa entrada permitia a criação de atalho com arte gerada pelo sistema. Não houve acesso ao dispositivo afetado para verificar o fluxo usado. O worker da homologação anterior era um stub. A inspeção da interface e a conferência do manifesto na página inicial não verificavam se a rota de login era instalável nem se a atualização do worker chegava a um perfil antigo.

O endereço do manifesto e seu ID permanecem estáveis. O início aponta para a raiz canônica e os novos PNGs têm caminhos próprios. A inscrição do worker continua em `sw.js`, com atualização sem forçar recarga. Aplicativos já instalados podem receber a nova arte quando seu navegador atualizar os metadados. Se o ícone continuar antigo, remova apenas o atalho ou aplicativo instalado e adicione novamente pelo site oficial, sem limpar os dados do navegador.

## Protocolo de homologação

Aplique este checklist quando um lote tocar nas entradas, no manifesto, na arte, no Service Worker ou no empacotamento. Use HTTPS e o worker real do candidato.

1. Execute `node --test tests/pwa-identidade.test.mjs`. Confira se o artefato inclui o manifesto, todos os ícones referenciados, o Apple Touch Icon, o favicon e o worker com os tipos de mídia corretos.
2. Use um perfil novo e persistente para cada entrada: página inicial, login, painel do aluno e painel WandCoach. Em homologação protegida, autentique-se no Access e use contas fictícias para os painéis. Verifique se o navegador descobre o manifesto na rota atual, oferece instalação, abre a URL inicial canônica e usa o ícone oficial. Registre em qual rota o teste começou.
3. Repita com a revisão anterior já instalada. Aplique o candidato na mesma origem, confirme que o ID e o escopo continuam estáveis, o worker novo assume o controle, o cache legado é removido e a tela aberta permanece sem recarga forçada. Registre separadamente se o launcher atualizou o ícone sozinho ou exigiu reinstalação.
4. Em mudanças de arte, confira o ícone e a abertura em Android e iOS. Anote o sistema, o navegador e a versão. Separe resultados de Chromium emulado, instalação em aparelho físico e comportamento ainda pendente.
5. Após a publicação, confira no domínio oficial a resposta das quatro entradas, o corpo e o tipo do manifesto e do worker, e o hash dos ícones em relação ao pacote aprovado. Inclua a URL e o commit no relatório. Mantenha a versão anterior disponível para reversão.

A instalação Android de `ab72c88` pelo login foi aprovada pelo responsável em 02/12/2026, na homologação privada. A atualização do worker em uma instalação anterior foi aprovada no Chromium. A renovação automática do ícone no launcher e a abertura nativa do iOS não foram verificadas em aparelhos físicos nessa rodada.

A produção recebeu exclusivamente o pacote do PWA `ab72c88` em 02/12/2026, na implantação Pages `e4c88c40-fd3e-4f1d-9a25-6a44f4ab2975`. Os 22 arquivos alterados ou novos foram conferidos no domínio oficial por HTTP 200, tipo de mídia e SHA-256. A rotina de registro do worker também corresponde à versão validada.
