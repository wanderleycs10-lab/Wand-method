import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const manifest = JSON.parse(read('manifest.webmanifest'));
const approved = {
  'icons/pwa-v2/wand-oficial-192.png': '0330cac02d911b9cfc3b7491ce10ebf0d17bff8c20918de51453a0019fed87b0',
  'icons/pwa-v2/wand-oficial-512.png': 'e2ffe8461e595cb7cd02acc8183d02d759e4e5b89f06d9d147caf46e20437ff5',
  'icons/pwa-v2/wand-maskable-192.png': 'bc8e690ff5d814d778cd180eb38bb7eb57b2647f95346d0c212004f71d09fbaf',
  'icons/pwa-v2/wand-maskable-512.png': '61c6bd40fdb84064b59e167e17c470d9fd20ae1f31cdeb0b69baee25047d4498',
  'apple-touch-icon.png': 'b2681c42e8228fe2f74df92e1d00959cb59a6037fa7e0871daaabf727064da3e',
  'favicon.ico': '551eab0791711c602f6aed6433ed515e2058aa5bd3e77a34c8646922b3a4939f',
};
function pngSize(file) {
  const png = read(file);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test('manifesto mantém a identidade de instalações existentes e oferece quatro ícones oficiais', () => {
  assert.equal(manifest.id, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.icons.map(icon => [icon.purpose, icon.sizes]).sort(),
    [['any', '192x192'], ['any', '512x512'], ['maskable', '192x192'], ['maskable', '512x512']]);
  for (const icon of manifest.icons) {
    assert.equal(icon.type, 'image/png');
    assert.ok(Object.hasOwn(approved, icon.src.replace(/^\.\//, '')), icon.src);
    assert.deepEqual(pngSize(icon.src), icon.sizes.split('x').map(Number));
  }
  for (const [path, digest] of Object.entries(approved)) {
    assert.equal(createHash('sha256').update(read(path)).digest('hex'), digest, path);
  }
  assert.deepEqual(pngSize('apple-touch-icon.png'), [180, 180]);
});

test('entrada, login e painéis apontam para a mesma identidade e para aberturas iOS válidas', () => {
  for (const page of ['index.html', 'login.html', 'aluno.html', 'admin.html']) {
    const html = read(page).toString();
    const head = html.split('</head>')[0];
    for (const [rel, href] of [
      ['manifest', './manifest.webmanifest'],
      ['icon', './favicon.ico?v=2'],
      ['apple-touch-icon', './apple-touch-icon.png?v=2'],
    ]) {
      const matching = [...head.matchAll(new RegExp('<link rel="' + rel + '" href="([^"]+)"', 'g'))];
      assert.deepEqual(matching.map(match => match[1]), [href], page);
    }
    assert.ok(html.includes('src="./pwa-init.js"'), page);
    const screens = [...head.matchAll(/rel="apple-touch-startup-image" href="([^"]+)" media="\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d+)\)/g)];
    assert.ok(screens.length >= 10, page);
    for (const [, path, width, height, scale] of screens) {
      assert.deepEqual(pngSize(path), [width * scale, height * scale], path);
    }
  }
});

test('worker usa o ícone versionado e registro busca atualizações sem recarregar a tela', () => {
  assert.match(read('sw.js').toString(), /icons\/pwa-v2\/wand-oficial-192\.png/);
  assert.match(read('pwa-init.js').toString(), /updateViaCache:'none'/);
  assert.doesNotMatch(read('pwa-init.js').toString(), /location\.reload/);
});
