// Sıkıştırma ve tarayıcı önbelleği (geçici klasör, geçici port)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const express = require('express');
const { createStaticAssets, pickEncoding } = require('../src/utils/staticAssets');

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-static-'));
const dir = path.join(base, 'public');
fs.mkdirSync(path.join(dir, 'js'), { recursive: true });
fs.writeFileSync(path.join(base, 'gizli.js'), 'SIR');
fs.writeFileSync(path.join(dir, '.gizli.js'), 'SIR');
const big = 'const ş = "çok uzun";\n'.repeat(200);
fs.writeFileSync(path.join(dir, 'js/a.js'), big);
fs.writeFileSync(path.join(dir, 'js/b.js'), big + '//b');
fs.writeFileSync(path.join(dir, 'js/list.js'), "const L = ['js/b.js?v=1'];");
fs.writeFileSync(path.join(dir, 'resim.png'), 'PNG');
fs.writeFileSync(path.join(dir, 'index.html'), '<html><head><title>x</title></head><script src="js/a.js?v=eski"></script><script src="https://x.y/z.js?v=1"></script></html>');

let server;
const get = (url, headers = {}) => new Promise((resolve, reject) => {
    const req = http.request({ port: server.address().port, path: url, headers }, res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
});
test.before(async () => {
    const app = express();
    app.use(createStaticAssets(dir, { versionSources: ['js/list.js'] }));
    app.use(express.static(dir));
    await new Promise(r => { server = app.listen(0, r); });
});
test.after(() => server.close());

test('Sıkıştırılmış içerik aslıyla aynıdır; desteklemeyen istemci düz alır', async () => {
    for (const [enc, open] of [['br', zlib.brotliDecompressSync], ['gzip', zlib.gunzipSync]]) {
        const r = await get('/js/a.js', { 'accept-encoding': enc });
        assert.strictEqual(r.headers['content-encoding'], enc);
        assert.ok(r.body.length < big.length / 4);
        assert.strictEqual(open(r.body).toString(), big);
    }
    const plain = await get('/js/a.js');
    assert.strictEqual(plain.headers['content-encoding'], undefined);
    assert.strictEqual(plain.body.toString(), big);
    assert.strictEqual(pickEncoding('br;q=0, gzip;q=0.5'), 'gzip');
});

test('Sayfadaki sürüm içerikten gelir; dosya değişince adres de değişir', async () => {
    const versionIn = async () => (await get('/')).body.toString().match(/js\/a\.js\?v=([0-9a-f]+)"/)[1];
    const v1 = await versionIn();
    const page = (await get('/index.html')).body.toString();
    assert.ok(page.includes('https://x.y/z.js?v=1'), 'dış adres değişmemeli');
    assert.match(page, /__ASSET_V=\{"js\/b\.js":"[0-9a-f]+"\}/);
    assert.match((await get('/')).headers['cache-control'], /max-age=0/);
    assert.match((await get(`/js/a.js?v=${v1}`)).headers['cache-control'], /immutable/);
    assert.match((await get('/js/a.js?v=eski')).headers['cache-control'], /max-age=0/);
    const etag = (await get('/js/a.js')).headers.etag;
    assert.strictEqual((await get('/js/a.js', { 'if-none-match': etag })).status, 304);

    fs.writeFileSync(path.join(dir, 'js/a.js'), big + '// yeni');
    const v2 = await versionIn();
    assert.notStrictEqual(v2, v1);
    assert.match((await get(`/js/a.js?v=${v1}`)).headers['cache-control'], /max-age=0/, 'eski sürüm kalıcı saklanmamalı');
    assert.ok((await get(`/js/a.js?v=${v2}`)).body.toString().endsWith('// yeni'));
});

test('Klasör dışı ve gizli dosyalar verilmez; görseller express.static ile sunulur', async () => {
    for (const p of ['/../gizli.js', '/..%2fgizli.js', '/%2e%2e/gizli.js', '/js/..%5c..%5cgizli.js', '/.gizli.js', '/%00.js', '/%zz.js', '/yok.js']) {
        const r = await get(p);
        assert.ok(r.status >= 400, p + ' -> ' + r.status);
        assert.ok(!r.body.toString().includes('SIR'), p);
    }
    assert.strictEqual((await get('/resim.png')).body.toString(), 'PNG');
});
