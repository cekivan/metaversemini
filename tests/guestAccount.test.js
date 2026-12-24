// Misafir girişi: eşzamanlı kayıtla para kopyalama, IP limiti ve hoş geldin ödülünün adım kontrolü.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-guest-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
process.env.DATA_FILE = tmpData;

const dm = require('../src/dataManager');
const { checkRateLimit } = require('../src/utils/securityUtils');
const users = dm.persistentData.users;

function guest(money) {
    const r = dm.createGuestUser('male', {});
    assert.strictEqual(r.success, true);
    users[r.username].money = money;
    return r.username;
}

test('Aynı misafir aynı anda iki adla kaydedilemez: tek hesap oluşur, para kopyalanmaz', async () => {
    const g = guest(5000);
    const res = await Promise.all(['KopyaA', 'KopyaB', 'KopyaC'].map(n => dm.claimGuestAccount(g, n, 'deneme12', {})));
    assert.strictEqual(res.filter(r => r.success).length, 1);
    const made = ['KopyaA', 'KopyaB', 'KopyaC'].filter(n => users[n]);
    assert.strictEqual(made.length, 1);
    assert.strictEqual(users[made[0]].money, 5000);
    assert.strictEqual(users[made[0]].isGuest, false);
    assert.strictEqual(users[g], undefined);
    // Kayıt bittikten sonra eski misafir adıyla tekrar denenemez
    assert.strictEqual((await dm.claimGuestAccount(g, 'KopyaD', 'deneme12', {})).success, false);
});

test('İki misafir aynı adı aynı anda alamaz (büyük/küçük harf farkı dahil)', async () => {
    const a = guest(100), b = guest(200);
    const res = await Promise.all([dm.claimGuestAccount(a, 'OrtakAd', 'deneme12', {}), dm.claimGuestAccount(b, 'ortakad', 'deneme12', {})]);
    assert.strictEqual(res.filter(r => r.success).length, 1);
});

test('Ad, kayıt sürerken normal kayıtla alınırsa üzerine yazılmaz', async () => {
    const g = guest(100);
    const claim = dm.claimGuestAccount(g, 'Kapilan', 'deneme12', {});
    users.Kapilan = { username: 'Kapilan', role: 'user', money: 777 };
    assert.strictEqual((await claim).success, false);
    assert.strictEqual(users.Kapilan.money, 777);
});

test('Kayıt sürerken harcanan para geri gelmez', async () => {
    const g = guest(1000);
    const claim = dm.claimGuestAccount(g, 'Harcayan', 'deneme12', {});
    users[g].money = 300;
    assert.strictEqual((await claim).success, true);
    assert.strictEqual(users.Harcayan.money, 300);
});

test('Başarısız denemeden sonra kilit kalkar', async () => {
    const g = guest(100);
    assert.strictEqual((await dm.claimGuestAccount(g, 'KilitTest', '123', {})).success, false);
    assert.strictEqual((await dm.claimGuestAccount(g, 'KilitTest', 'deneme12', {})).success, true);
});

test('Misafir girişi ve hesap kaydı IP bazlı sınırlanır: yeniden bağlanmak limiti sıfırlamaz', () => {
    for (const [action, ip] of [['auth_guest', '10.9.0.1'], ['auth_claimGuest', '10.9.0.2']]) {
        let passed = 0;
        for (let i = 0; i < 30; i++) {
            if (checkRateLimit({ handshake: { address: ip, headers: {} }, emit() { } }, action, 5, 60000)) passed++;
        }
        assert.strictEqual(passed, 5, action);
    }
});

test('Hoş geldin ödülü üç adım tamamlanmadan verilmez, yalnızca bir kez verilir', async () => {
    const g = guest(1000);
    assert.strictEqual((await dm.claimOnboardingReward(g)).success, false);
    dm.markOnboardingStep(g, 'greet');
    dm.markOnboardingStep(g, 'explore');
    dm.markOnboardingStep(g, 'uydurma');
    const eksik = await dm.claimOnboardingReward(g);
    assert.strictEqual(eksik.success, false);
    assert.deepStrictEqual(eksik.steps, { greet: true, style: false, explore: true });
    assert.strictEqual(users[g].money, 1000);
    dm.markOnboardingStep(g, 'style');
    assert.strictEqual((await dm.claimOnboardingReward(g)).success, true);
    assert.strictEqual(users[g].money, 1250);
    assert.strictEqual((await dm.claimOnboardingReward(g)).alreadyClaimed, true);
    // Kayıtlı hesaba geçince ödül yeniden alınamaz
    await dm.claimGuestAccount(g, 'OdulAlmis', 'deneme12', {});
    assert.strictEqual((await dm.claimOnboardingReward('OdulAlmis')).alreadyClaimed, true);
});
