// Sahte x-forwarded-for ile IP hız limitinin atlanamadığını doğrular.
// Veritabanına ve data.json'a dokunmaz: dataManager sahte modülle değiştirilir.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const dmPath = path.resolve(__dirname, '../src/dataManager.js');
require.cache[dmPath] = { id: dmPath, filename: dmPath, loaded: true, exports: {} };
const { checkRateLimit, getClientIp } = require('../src/utils/securityUtils');

// Her deneme yeni soket: saldırgan her seferinde yeniden bağlanıyor (soket bazlı limit sıfırlanır)
function fakeSocket(address, xff) {
    const headers = xff === undefined ? {} : { 'x-forwarded-for': xff };
    return { handshake: { address, headers }, emit() { } };
}

function attempts(n, makeSocket) {
    let passed = 0;
    for (let i = 0; i < n; i++) {
        if (checkRateLimit(makeSocket(i), 'auth_login', 8, 30000)) passed++;
    }
    return passed;
}

function withEnv(env, fn) {
    const keys = ['TRUST_PROXY', 'TRUST_PROXY_HOPS'];
    const saved = Object.fromEntries(keys.map(k => [k, process.env[k]]));
    for (const k of keys) delete process.env[k];
    Object.assign(process.env, env);
    try { return fn(); } finally {
        for (const k of keys) {
            if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
        }
    }
}

test('TRUST_PROXY kapalı: sahte XFF yok sayılır, 100 denemeden en fazla 8 geçer', () => {
    withEnv({}, () => {
        const passed = attempts(100, i => fakeSocket('10.0.0.1', `203.0.113.${i % 250}`));
        assert.ok(passed <= 8, `geçen: ${passed}`);
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.1', '1.2.3.4')), '10.0.0.1');
    });
});

test('Sahte başlık olmadan da 8 sınırı geçerli', () => {
    withEnv({}, () => {
        assert.strictEqual(attempts(100, () => fakeSocket('10.0.0.2')), 8);
    });
});

test('TRUST_PROXY açık: istemcinin uydurduğu baş kısım yok sayılır, proxy\'nin eklediği son adres kullanılır', () => {
    withEnv({ TRUST_PROXY: 'true' }, () => {
        // Proxy gerçek istemci adresini (198.51.100.7) sona ekler
        const passed = attempts(100, i => fakeSocket('10.0.0.3', `203.0.113.${i % 250}, 198.51.100.7`));
        assert.ok(passed <= 8, `geçen: ${passed}`);
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.3', 'evil, 198.51.100.7')), '198.51.100.7');
    });
});

test('TRUST_PROXY açık: farklı gerçek istemciler birbirinin limitini tüketmez', () => {
    withEnv({ TRUST_PROXY: 'true' }, () => {
        assert.strictEqual(attempts(20, () => fakeSocket('10.0.0.4', '198.51.100.20')), 8);
        assert.strictEqual(attempts(20, () => fakeSocket('10.0.0.4', '198.51.100.21')), 8);
    });
});

test('TRUST_PROXY_HOPS=2: sondan ikinci adres seçilir', () => {
    withEnv({ TRUST_PROXY: 'true', TRUST_PROXY_HOPS: '2' }, () => {
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.5', 'evil, 198.51.100.30, 172.16.0.1')), '198.51.100.30');
        // Liste kısa kalırsa ilk adrese düşer
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.5', '198.51.100.31')), '198.51.100.31');
    });
});

test('TRUST_PROXY açık ama başlık yok / boş / dizi', () => {
    withEnv({ TRUST_PROXY: 'true' }, () => {
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.6')), '10.0.0.6');
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.6', '')), '10.0.0.6');
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.6', ' , ')), '10.0.0.6');
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.6', ['evil', '198.51.100.40'])), '198.51.100.40');
    });
});

test('Geçersiz TRUST_PROXY_HOPS varsayılan 1 olur', () => {
    withEnv({ TRUST_PROXY: 'true', TRUST_PROXY_HOPS: 'abc' }, () => {
        assert.strictEqual(getClientIp(fakeSocket('10.0.0.7', 'evil, 198.51.100.50')), '198.51.100.50');
    });
});
