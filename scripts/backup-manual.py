"""Exporta o Supabase do WAND METHOD para um volume local criptografado."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tarfile
import tempfile
from datetime import datetime, timezone

PROJECT = 'kvxdnreipuahoaostlle'
REGION = 'us-west-2'
BUCKETS = ('avaliacoes-fotograficas', 'fotos-alunos', 'fotos-treinadores')
REQUIRED_TABLES = (
    'auth users', 'auth identities', 'storage buckets', 'storage objects',
    'public alunos', 'public wand_treinos', 'public fotos_avaliacao',
    'public wand_propostas',
)


def run(args, *, capture=False, env=None):
    try:
        return subprocess.run(args, check=True, env=env, stdout=subprocess.PIPE if capture else None).stdout
    except subprocess.CalledProcessError:
        raise SystemExit(f'Falha em {args[0]}. Backup incompleto ou inválido.') from None


def save_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def check_dump(path):
    toc = run(['pg_restore', '--list', str(path)], capture=True).decode()
    for name in REQUIRED_TABLES:
        if not re.search(r'TABLE DATA ' + name + r'\s', toc):
            raise SystemExit(f'Dump incompleto: falta TABLE DATA {name}.')
    run(['pg_restore', '--file', os.devnull, str(path)])


def dump_database(pooler, root):
    if not re.fullmatch(r'aws-[0-9]+-us-west-2\.pooler\.supabase\.com', pooler):
        raise SystemExit('Informe o host us-west-2 do Session pooler confirmado no painel de produção.')
    dsn = (f'host={pooler} port=5432 user=postgres.{PROJECT} dbname=postgres '
           'sslmode=verify-full sslrootcert=system connect_timeout=15')
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith('PG')}
    run(['pg_dump', '--dbname', dsn, '--password', '--format', 'custom',
         '--serializable-deferrable', '--lock-wait-timeout=10s',
         '--file', str(root / 'banco.dump')], env=env)
    run(['pg_dumpall', '--dbname', dsn, '--password', '--roles-only',
         '--no-role-passwords', '--file', str(root / 'papeis.sql')], env=env)
    check_dump(root / 'banco.dump')


def copy_photos(profile, root):
    prefix = ['aws', '--profile', profile, '--region', REGION,
              '--endpoint-url', f'https://{PROJECT}.supabase.co/storage/v1/s3',
              '--no-cli-pager', '--output', 'json', 's3api']

    def request(action, bucket, *args):
        return json.loads(run([*prefix, action, '--bucket', bucket, *args], capture=True))

    def inventory(bucket):
        rows = request('list-objects-v2', bucket).get('Contents', [])
        return sorted(((row['Key'], row['Size'], row['ETag']) for row in rows), key=lambda row: row[0])

    (root / 'objetos').mkdir()
    index = []
    baseline = {bucket: inventory(bucket) for bucket in BUCKETS}
    for bucket in BUCKETS:
        for key, size, etag in baseline[bucket]:
            filename = hashlib.sha256((bucket + '\0' + key).encode()).hexdigest()
            file = root / 'objetos' / filename
            metadata = request('get-object', bucket, f'--key={key}', f'--if-match={etag}', str(file))
            if file.stat().st_size != size:
                raise SystemExit('O tamanho do objeto mudou durante o backup.')
            index.append(dict(bucket=bucket, key=key, file=file.relative_to(root).as_posix(),
                              size=size, etag=etag, metadata=metadata))
    for bucket, before in baseline.items():
        if inventory(bucket) != before:
            raise SystemExit('O inventário de objetos mudou durante o backup. Repita em janela sem gravações.')
    save_json(root / 'inventario-storage.json', index)


def hashes(root):
    return {p.relative_to(root).as_posix(): digest(p)
            for p in sorted(root.rglob('*')) if p.is_file() and p != root / 'manifesto.json'}


def encrypt(root, output):
    save_json(root / 'manifesto.json', hashes(root))
    tar_path = root.parent / 'conteudo.tar'
    with tarfile.open(tar_path, 'w') as archive:
        for path in sorted(root.iterdir()):
            archive.add(path, arcname=path.name)
    run(['gpg', '--no-symkey-cache', '--symmetric', '--cipher-algo', 'AES256',
         '--output', str(output), str(tar_path)])


def inspect_archive(encrypted, root):
    tar_path = root / 'conteudo.tar'
    run(['gpg', '--no-symkey-cache', '--output', str(tar_path), '--decrypt', str(encrypted)])
    data = root / 'conteudo'
    with tarfile.open(tar_path) as archive:
        archive.extractall(data, filter='data')
    expected = json.loads((data / 'manifesto.json').read_text(encoding='utf-8'))
    if hashes(data) != expected:
        raise SystemExit('Falha de integridade no conteúdo descriptografado.')
    check_dump(data / 'banco.dump')
    print('Integridade confirmada, incluindo leitura de todo o dump.')
    return data


def check_recovered_photos(data, database, port, user):
    if not re.fullmatch(r'wand_recuperacao_[a-z0-9_]+', database) or not 1 <= port <= 65535:
        raise SystemExit('Use uma porta local e um banco descartável chamado wand_recuperacao_*.')
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith('PG')}
    sql = """
    SELECT json_build_object(
      'objetos', coalesce((select json_agg(json_build_array(bucket_id,name))
        from storage.objects
        where bucket_id in ('avaliacoes-fotograficas','fotos-alunos','fotos-treinadores')), '[]'::json),
      'referencias', coalesce((select json_agg(caminho) from public.fotos_avaliacao), '[]'::json)
    );
    """
    result = json.loads(run(['psql', '-XAt', '--set', 'ON_ERROR_STOP=1',
                             '--host', '127.0.0.1', '--port', str(port),
                             '--dbname=' + database, '--username=' + user,
                             '--command', sql], capture=True, env=env))
    rows = json.loads((data / 'inventario-storage.json').read_text(encoding='utf-8'))
    indexed = {(row['bucket'], row['key']) for row in rows}
    restored = {tuple(row) for row in result['objetos']}
    missing_references = sum(('avaliacoes-fotograficas', key) not in indexed
                             for key in result['referencias'])
    if len(rows) != len(indexed) or restored != indexed or missing_references:
        raise SystemExit(
            f'Conferência falhou: {len(restored-indexed)} metadados sem cópia, '
            f'{len(indexed-restored)} cópias sem metadados, '
            f'{missing_references} referências sem arquivo e '
            f'{len(rows)-len(indexed)} chaves repetidas.')
    print(f'Restauração conferida: {len(indexed)} objetos correspondem ao inventário fotográfico.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest='mode', required=True)
    backup = modes.add_parser('backup')
    backup.add_argument('--pooler', required=True)
    backup.add_argument('--aws-profile', required=True)
    verify = modes.add_parser('verificar')
    verify.add_argument('--arquivo', type=Path, required=True)
    recovered = modes.add_parser('conferir-restauracao')
    recovered.add_argument('--arquivo', type=Path, required=True)
    recovered.add_argument('--banco', required=True)
    recovered.add_argument('--porta', type=int, required=True)
    recovered.add_argument('--usuario', default='postgres')
    for mode in (backup, verify, recovered):
        mode.add_argument('--volume-criptografado', type=Path, required=True,
                          help='Pasta privada existente, em volume criptografado e fora de qualquer sincronização.')
    args = parser.parse_args()
    volume = args.volume_criptografado.resolve(strict=True)
    if not volume.is_dir() or any((path / '.git').exists() for path in (volume, *volume.parents)):
        raise SystemExit('Use uma pasta privada em volume criptografado, fora de um repositório Git.')
    with tempfile.TemporaryDirectory(prefix='wand-privado-', dir=volume) as temp:
        root = Path(temp)
        if args.mode != 'backup':
            data = inspect_archive(args.arquivo.resolve(strict=True), root)
            if args.mode == 'conferir-restauracao':
                check_recovered_photos(data, args.banco, args.porta, args.usuario)
            return
        data = root / 'conteudo'
        data.mkdir()
        dump_database(args.pooler, data)
        copy_photos(args.aws_profile, data)
        encrypted = root / 'backup.tar.gpg'
        encrypt(data, encrypted)
        name = 'wand-backup-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '.tar.gpg'
        destination = volume / name
        if destination.exists():
            raise SystemExit('O arquivo de destino já existe.')
        encrypted.rename(destination)
        print(f'Arquivo criptografado: {destination.name}')
        print(f'SHA-256 externo: {digest(destination)}')


if __name__ == '__main__':
    main()
