// Misafirin 5 dakika saklanması ve veritabanı hazır olana kadar girişin kapalı kalması.
const test = require('node:test');
const assert = require('node:assert');
const guests = require('../src/guestSessions');
const gate = require('../src/databaseGate');

test('Kopan misafir süresi dolunca silinir, dönerse silinmez', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let removed = 0;
    const token = guests.open('Misafir_1');
    assert.strictEqual(guests.nameOf(token), 'Misafir_1');
    guests.hold('Misafir_1', () => removed++);
    t.mock.timers.tick(guests.KEEP_MS - 1000);
    guests.resume(token);
    t.mock.timers.tick(guests.KEEP_MS * 2);
    assert.strictEqual(removed, 0);

    guests.hold('Misafir_1', () => removed++);
    t.mock.timers.tick(guests.KEEP_MS);
    assert.strictEqual(removed, 1);
    assert.strictEqual(guests.nameOf(token), null);
});

test('Uydurma anahtar kimseyi vermez; anahtarı olmayan misafir hemen silinir', () => {
    for (const bad of [null, undefined, '', 'abc', {}, [], 5]) assert.strictEqual(guests.nameOf(bad), null);
    let removed = 0;
    guests.hold('Kaydi_Yok', () => removed++);
    assert.strictEqual(removed, 1);
});

test('Üst sınır aşılınca en eski bekleyen misafir silinir', () => {
    const removed = [];
    for (let i = 0; i <= guests.MAX_KEPT; i++) {
        guests.open(`M${i}`);
        guests.hold(`M${i}`, () => removed.push(`M${i}`));
    }
    assert.deepStrictEqual(removed, ['M0']);
    for (let i = 0; i <= guests.MAX_KEPT; i++) guests.close(`M${i}`);
});

test('Veritabanı bağlanana kadar giriş kapalıdır ve yeniden denenir', async () => {
    assert.strictEqual(gate.isReady(), true); // yerel/test kipinde hep açık
    let calls = 0;
    const seen = [];
    const attempts = await gate.connectUntilReady(async () => {
        calls++;
        seen.push(gate.isReady());
        if (calls === 1) throw new Error('ulaşılamadı');
        return calls >= 3; // 2. denemede bağlandı ama veriler yüklenemedi
    }, { retryMs: 1 });
    assert.strictEqual(attempts, 3);
    assert.deepStrictEqual(seen, [false, false, false]);
    assert.strictEqual(gate.isReady(), true);
});
