# WAND METHOD — Configuração isolada de e-mail e push

Use somente o Supabase `kcusxtfvcwqdflszqjes`, um frontend privado de homologação e contas fictícias. A homologação tem simulações de e-mail e do service worker. A Edge Function de contratos e a fila de push ainda não estão instaladas nesse projeto.

## Roteiro único

1. **Remetente e caixa.** Indique um remetente Resend já validado e uma caixa exclusiva de teste sob seu controle. Quando o sandbox do provedor exigir a caixa da conta, use uma conta dedicada à homologação. Se a configuração exigir alteração de DNS ou plano pago, mantenha o teste externo pendente.
2. **Chave de e-mail.** Cadastre pelo cofre a chave Resend de teste como `RESEND_API_KEY` no projeto de homologação. Cadastre o remetente em `WAND_EMAIL_FROM`. A caixa indicada é o único destino autorizado no teste. Compartilhe somente a confirmação de cadastro e os endereços. O Supabase fornece a URL e a credencial servidor a servidor da própria função no ambiente.
3. **Dispositivo para push.** Indique um navegador ou dispositivo dedicado e um contato de teste para o VAPID. Autorize uma única inscrição e conceda a permissão de notificações apenas na origem de homologação, quando o controle estiver pronto. A inscrição deve pertencer à conta fictícia. O par VAPID isolado pode ser gerado pelo Codex no ambiente seguro. A chave privada e os dados da inscrição ficam no cofre ou no banco de homologação.
4. **Configuração pelo Codex após receber as autorizações.** A versão candidata da função exige `WAND_QA_APP_ORIGIN`, uma origem HTTPS privada diferente do domínio oficial, e `WAND_QA_EMAIL_DESTINO`, o único endereço permitido. No projeto de homologação, a função bloqueia o envio sem esses parâmetros e usa a origem privada nos links e imagens. Depende de implantação após cadastrar as credenciais. O Codex pode preparar o par VAPID e as migrações da fila com RLS e configurar um único destinatário de teste. O agendador e o remetente de push ainda precisam ser disponibilizados, com bloqueio para qualquer inscrição fora da conta fictícia autorizada.
5. **Verificação.** Enviar uma proposta fictícia exclusivamente para a caixa de teste e comprovar recebimento, destino do link e confirmação por código. Inscrever o dispositivo dedicado e disparar um descanso fictício, conferindo consumo único da fila, aviso recebido e navegação para Treinos na origem de homologação. Desativar a inscrição após a rodada. Se os dados da etapa 1 ou 3 ainda estiverem pendentes, executar somente as verificações isoladas que não façam entregas externas.

Nenhuma credencial de produção, destinatário de aluno real ou serviço pago é necessário. Plano gratuito e permissões dos provedores devem ser confirmados no provisionamento.

## Preparação do esquema de push

O [ensaio SQL](../scripts/preparar-push-homologacao.sql) prepara inscrição por titular e fila vinculada a uma sessão remota própria e aberta. O script encerra com `ROLLBACK` de propósito. Em homologação, o titular inseriu e leu uma inscrição fictícia. Outra conta ficou impedida de ler ou assumir a inscrição. O agendador e o remetente seguem desativados.

Antes de habilitar transporte real, o remetente deve usar somente a inscrição do dispositivo de teste autorizado, validar os destinos em uma lista de provedores Web Push permitidos e rejeitar redirecionamentos e endereços privados ou locais. A fila deve ser consumida atomicamente, com tratamento de cancelamentos. A prévia padrão usa service worker desativado. A rodada de push precisa de uma variante exclusiva de homologação com o service worker ativo e chave pública VAPID de teste.
