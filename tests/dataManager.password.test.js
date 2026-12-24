// Şifre alt sınırı: yeni şifrelerde 6 karakter, girişte eski kısa şifreler kabul + uyarı.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REAL_DATA = path.resolve(__dirname, '../data.json');
const realHashBefore = fs.existsSync(REAL_DATA) ? crypto.createHash('sha256').update(fs.readFileSync(REAL_DATA)).digest('hex') : null;

function makeAuth(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    return { hash: crypto.scryptSync(password, salt, 32).toString('hex'), salt };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-test-'));
const tmpData = path.join(tmpDir, 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({
    users: {
        kisaSifreli: { username: 'kisaSifreli', role: 'user', auth: makeAuth('abcd') },
        uzunSifreli: { username: 'uzunSifreli', role: 'user', auth: makeAuth('abcdefgh') }
    }
}));
process.env.DATA_FILE = tmpData;

const dm = require('../src/dataManager');

test('Testler geçici veri dosyasını kullanıyor', () => {
    assert.strictEqual(require('../src/config').DATA_FILE, path.resolve(tmpData));
    assert.strictEqual(dm.MIN_NEW_PASSWORD_LENGTH, 6);
});

test('Kayıt: 5 karakterlik şifre reddedilir, 6 karakter kabul edilir', async () => {
    const r1 = await dm.registerUser('yeniOyuncu1', '12345');
    assert.strictEqual(r1.success, false);
    assert.match(r1.message, /en az 6 karakter/);
    const r2 = await dm.registerUser('yeniOyuncu2', '123456');
    assert.strictEqual(r2.success, true);
});

test('Giriş: mevcut 4 karakterlik şifre engellenmez, weakPassword uyarısı döner', async () => {
    const r = await dm.loginUser('kisaSifreli', 'abcd');
    assert.strictEqual(r.success, true);
    assert.strictEqual(r.weakPassword, true);
});

test('Giriş: 8 karakterlik şifrede uyarı yok; yanlış şifre reddedilir; 3 karakter altı reddedilir', async () => {
    const ok = await dm.loginUser('uzunSifreli', 'abcdefgh');
    assert.strictEqual(ok.success, true);
    assert.strictEqual(ok.weakPassword, false);
    assert.strictEqual((await dm.loginUser('uzunSifreli', 'yanlis123')).success, false);
    assert.strictEqual((await dm.loginUser('kisaSifreli', 'ab')).success, false);
});

test('Şifre değiştirme: yeni şifre 6 karakterden kısaysa reddedilir, 6+ kabul edilir', async () => {
    const r1 = await dm.changeUserPassword('kisaSifreli', 'abcd', '12345');
    assert.strictEqual(r1.success, false);
    assert.match(r1.message, /en az 6 karakter/);
    const r2 = await dm.changeUserPassword('kisaSifreli', 'abcd', 'yeniSifre6');
    assert.strictEqual(r2.success, true);
    const login = await dm.loginUser('kisaSifreli', 'yeniSifre6');
    assert.strictEqual(login.success, true);
    assert.strictEqual(login.weakPassword, false);
});

test('Şifre değiştirme: metin olmayan değerler hata fırlatmadan reddedilir', async () => {
    const r = await dm.changeUserPassword('uzunSifreli', 'abcdefgh', ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    assert.strictEqual(r.success, false);
});

test.after(() => {
    const realHashAfter = fs.existsSync(REAL_DATA) ? crypto.createHash('sha256').update(fs.readFileSync(REAL_DATA)).digest('hex') : null;
    assert.strictEqual(realHashAfter, realHashBefore, 'Gerçek data.json değişmemeli');
    // dataManager'ın zamanlayıcıları süreci açık tutmasın
    setImmediate(() => process.exit(process.exitCode || 0));
});
