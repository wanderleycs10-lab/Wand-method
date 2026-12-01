# Backup manual antes da publicação

O projeto Free de produção `kvxdnreipuahoaostlle` não apresenta backups automáticos no painel. A cópia manual é um requisito do corte. Execute o procedimento no Windows do responsável, em pasta privada de um volume criptografado, sem sincronização com nuvem ou Git. A senha do banco e a frase do arquivo são digitadas localmente. As fotografias e o dump nunca passam pelo Codex Cloud.

## Preparação no Windows

1. Use PostgreSQL 17 no PATH, Python 3.12 ou posterior, AWS CLI v2 e GnuPG com Pinentry. Use um volume criptografado e restrito à sua conta. Crie uma pasta privada que comporte o dump, os objetos e a verificação temporária. Não use área de trabalho sincronizada, pasta Downloads compartilhada ou checkout do GitHub.
2. No projeto **WAND METHOD de produção**, em **Connect → Session pooler**, copie apenas o hostname. O script fixa a referência de produção no usuário do pooler e exige TLS com verificação de nome e certificado. Você precisa da senha atual autorizada. Se ela continuar indisponível, interrompa o dump. Uma redefinição exige avaliar separadamente as integrações que possam usar a senha.
3. Em **Storage → S3 Connection**, confirme o endpoint e use credencial autorizada do projeto. Configure um perfil local dedicado da AWS CLI, com o arquivo de credenciais no mesmo volume criptografado. Essas credenciais têm acesso amplo ao Storage. Guarde-as sob controle exclusivo e retire o acesso de backup após a janela se ele for temporário e independente de outras integrações. Se for necessário habilitar S3 ou criar uma credencial, solicite autorização específica antes de alterar o projeto.

Exemplo em PowerShell. Substitua a pasta por um volume seu.

```powershell
$volumeBackup = 'X:\WAND-Backup'
$env:AWS_SHARED_CREDENTIALS_FILE = Join-Path $volumeBackup 'aws-backup-credentials'
aws configure --profile wand-backup
$poolerBackup = Read-Host 'Host do Session pooler do Supabase de produção'
py -3.12 .\scripts\backup-manual.py backup --volume-criptografado "$volumeBackup" --pooler "$poolerBackup" --aws-profile wand-backup
```

## Captura e integridade

- Faça a captura em uma janela sem gravações de treinos, contratos, contas e fotos. O dump tem snapshot consistente no PostgreSQL. A cópia de objetos é uma operação separada. Registrar o início e o fim e confirmar a ausência de gravações no intervalo é necessário para tratar os dois conjuntos como o mesmo ponto de recuperação.
- O script gera dump customizado de todo o banco acessível, com esquema, dados, ACLs, donos, constraints, políticas, funções e Auth. Exige que a lista inclua os dados de `auth.users`, `auth.identities`, metadados do Storage e tabelas essenciais. A exportação separada de papéis inclui papéis e memberships disponíveis, excluindo senhas dos papéis PostgreSQL. Usuários do aplicativo e hashes de autenticação continuam no dump do Auth. Se qualquer etapa falhar por permissão ou incompatibilidade do pooler, o script encerra sem entregar um pacote parcial.
- A cópia baixa os buckets `avaliacoes-fotograficas`, `fotos-alunos` e `fotos-treinadores`. Confere tamanho, usa o ETag como condição de leitura e compara o inventário inicial e final. O índice preserva bucket, chave original e metadados de download. Os vídeos da biblioteca ficam fora desta cópia fotográfica.
- O script cifra o pacote com GnuPG AES-256 e imprime SHA-256 externo. Guarde duas cópias criptografadas, uma em mídia separada. Guarde a frase de recuperação separadamente. O script usa o volume indicado também para os arquivos temporários. A proteção do volume é responsabilidade do operador. Guarde o SHA externo separadamente do pacote e compare nas duas mídias.

```powershell
$arquivoBackup = Read-Host 'Caminho do arquivo .tar.gpg criado'
Get-FileHash -Algorithm SHA256 -LiteralPath "$arquivoBackup"
py -3.12 .\scripts\backup-manual.py verificar --volume-criptografado "$volumeBackup" --arquivo "$arquivoBackup"
```

O modo de verificação descriptografa temporariamente, valida todos os hashes e força a leitura integral do dump pelo `pg_restore`. Liberar a publicação exige também evidência de recuperação, além da cópia e do checksum.

## Ensaio de recuperação

1. Use um PostgreSQL 17 descartável, em máquina privada, isolado da rede externa e com destino vazio. Confirme a conexão local antes de restaurar. Desative cron, webhooks, SMTP, push e endpoints externos. Para o ensaio com o backup real, mantenha a execução na máquina do responsável, fora da homologação atual. Se o destino exigir extensões gerenciadas, prepare equivalentes e valide seus pré-requisitos. Nunca direcione `pg_restore` ao projeto original.
2. Descriptografe em pasta privada no volume criptografado. Inspecione o TOC com `pg_restore --list`. Revise `papeis.sql` e crie apenas os papéis ausentes no destino. Preserve memberships e ACLs. Evite sobrescrever os papéis internos de um Supabase gerenciado. Para um PostgreSQL local compatível, use `pg_restore --exit-on-error --single-transaction --dbname="<conexão local validada>" banco.dump`. Trate qualquer erro como falha de recuperação e registre o objeto faltante. Para restaurar em outro projeto Supabase gerenciado, siga o procedimento específico do produto, com tratamento de Auth, Storage e esquemas gerenciados. [Restauração entre projetos Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
3. Compare contagens e vínculos de Auth, alunos, treinos, históricos, contratos e fotos, além de constraints, ACLs e RLS. Cruze as chaves do índice com os metadados de `storage.objects` dos buckets copiados. Recupere um objeto de exemplo em um Storage descartável por sua API com a chave e tipo de conteúdo originais e valide SHA-256 e leitura de um titular fictício. A cópia binária de objetos e o restore lógico de referências são etapas separadas. A importação gerenciada precisa conciliar ambos antes de liberar o aplicativo.
4. Registre só resultados, data, hashes do pacote e identificadores técnicos. Arquivos que contenham dados, chaves ou tokens ficam no volume privado. Remova as cópias temporárias na máquina de recuperação quando terminar.

Credenciais de login do PostgreSQL, segredos das Edge Functions, SMTP, configurações do Auth, domínios e configuração do Resend não são reconstruídos pelo dump lógico. Preserve inventário de configurações e segredos no cofre existente. Projetos diferentes têm chaves Auth e sessões próprias. Planeje reautenticação em recuperação entre projetos e valide o login separadamente.

## Evidência disponível

O Codex ensaiou PostgreSQL 17.12 em instância local descartável sem escuta de rede. Foram verificadas restauração de registros sintéticos de Auth e identidades, propostas, RLS, grants e metadados do Storage, mais round trip GnuPG AES-256 e SHA-256. A resposta S3 fotográfica foi simulada no ensaio. O teste não comprovou a conectividade S3 e o pooler de produção ou a restauração integral do projeto gerenciado. O backup real e a conferência da restauração privada dependem da execução pelo responsável com as credenciais locais e volume criptografado.

### Conferência automática após o restore

Dê ao banco restaurado local um nome iniciado por `wand_recuperacao_`. Após importar o dump em ambiente isolado, execute:

```powershell
py -3.12 .\scripts\backup-manual.py conferir-restauracao --volume-criptografado "$volumeBackup" --arquivo "$arquivoBackup" --banco wand_recuperacao_qa --porta 55471 --usuario postgres
```

Informe a porta do seu PostgreSQL descartável. O verificador só conecta em `127.0.0.1`. Ele valida o pacote e cruza as chaves do inventário dos três buckets com `storage.objects` e `fotos_avaliacao` do banco restaurado. A saída mostra somente contagens. Os testes sintéticos em PostgreSQL 17.12 confirmaram a correspondência e detectaram a remoção proposital de um metadado. A conferência de chaves complementa o teste de recuperação binária no Storage isolado descrito acima.

## Prontidão atual

O domínio Resend verificado e a presença de `RESEND_API_KEY` e `WAND_EMAIL_FROM` no cofre de produção foram confirmados pelo responsável. A Edge Function de produção v11 estava ativa, o preflight retornou HTTP 204 e uma chamada sem proposta retornou HTTP 400 antes de qualquer tentativa de envio. O banco registrava, em agregado, duas propostas com envio e um aceite eletrônico ligado a um envio. Essa evidência é histórica. Nenhuma mensagem foi disparada nesta rodada para atestar a chave atual. A consulta de metadados encontrou quatro objetos de avaliação e nenhuma referência sem objeto. Isso não substitui a cópia dos bytes.

O corte permanece bloqueado até a realização do backup real, a conferência do SHA-256 em mídia separada e o ensaio privado de restauração do banco e de um objeto. O responsável precisa da senha vigente do Session pooler, de acesso S3 autorizado e de um volume privado criptografado. Informe apenas o resultado das verificações, sem compartilhar arquivos ou credenciais. Se a senha do pooler ainda estiver indisponível, a decisão sobre a recuperação de acesso deve ocorrer antes do corte.

O rollback do frontend com downloads autenticados sem URL assinada permanece disponível e ensaiado. Em eventual regressão, preservar a barreira das fotografias e os aceites e sessões posteriores ao corte. A restauração do banco exige decisão separada. [Plano de publicação e rollback](parecer-final-da5f4ea.md#plano-autorizado-em-etapa-separada)
