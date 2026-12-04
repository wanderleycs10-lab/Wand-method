"""Remove os caminhos de QA de um pacote de produção já montado."""
import argparse
import re
from pathlib import Path


def trocar(conteudo, padrao, substituicao=''):
    resultado, total = re.subn(padrao, substituicao, conteudo, count=1, flags=re.S)
    if total != 1:
        raise ValueError(f'Bloco obrigatório ausente: {padrao}')
    return resultado


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('assets', type=Path)
root = parser.parse_args().assets
qa = 'wand-method-homologacao.pages.dev'
blocos = {
    'wand-comercial-aluno.js': [(rf"  '{re.escape(qa)}': [^\n]+\n", '')],
    'sw.js': [
        (r"const QA_ORIGEM = '[^']+';\n", ''),
        (r"  \[QA_ORIGEM\]: [^\n]+\n", ''),
    ],
    'wand-push-config.js': [
        (r'// A homologação usa sempre.*?(?=// Consulta a chave pública)', ''),
    ],
    'wand-push-permissoes.js': [
        (rf"    if \(location.hostname === '{re.escape(qa)}'\)[^\n]+\n", ''),
    ],
    'admin.html': [
        (rf" if\(location.hostname==='{re.escape(qa)}'\)\{{.*?\n \}}\n(?= if\(\['wandmethod)", ''),
        (rf",'{re.escape(qa)}'", ''),
        (rf",'{re.escape(qa)}'", ''),
    ],
    'recuperar-senha.html': [
        (rf'if\(location.hostname==="{re.escape(qa)}"\)\{{.*?\n\}}else\{{\n', ''),
        (rf'\}}\$\("titulo"\).textContent="Solicitação recebida";\$\("texto"\).textContent=\(location.hostname==="{re.escape(qa)}"\?"[^"]+":"([^"]+)"\);',
         r'$("titulo").textContent="Solicitação recebida";$("texto").textContent="\1";'),
    ],
}
mudancas = {}
for nome, regras in blocos.items():
    arquivo = root / nome
    conteudo = arquivo.read_text()
    for padrao, substituicao in regras:
        conteudo = trocar(conteudo, padrao, substituicao)
    mudancas[arquivo] = conteudo

proibidos = re.compile(r'kcusxtfvcwqdflszqjes|wand-method-homologacao\.pages\.dev|localhost:3000', re.I)
for arquivo in root.rglob('*'):
    if arquivo.suffix in {'.js', '.html', '.css', '.webmanifest'}:
        if proibidos.search(mudancas.get(arquivo) or arquivo.read_text()):
            raise ValueError(f'Referência de QA ou localhost em {arquivo.relative_to(root)}')
for arquivo, conteudo in mudancas.items():
    arquivo.write_text(conteudo)
print(f'{len(mudancas)} arquivos isolados para produção.')
