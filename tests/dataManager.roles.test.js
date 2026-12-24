// Yetki yalnızca veritabanındaki role alanından okunur; kullanıcı adı ve isAdmin/isMod bayrakları yetki vermez.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

function makeAuth(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    return { hash: crypto.scryptSync(password, salt, 32).toString('hex'), salt };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-roles-'));
const tmpData = path.join(tmpDir, 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({
    users: {
        // Eskiden isim listesinde olan adlar, veritabanında normal kullanıcı
        yasin: { username: 'yasin', role: 'user', auth: makeAuth('sifre123') },
        Elyesa: { username: 'Elyesa', role: 'mod', isAdmin: true, isMod: true, auth: makeAuth('sifre123') },
        gercekAdmin: { username: 'gercekAdmin', role: 'admin', auth: makeAuth('sifre123') },
        eskiModerator: { username: 'eskiModerator', role: 'moderator', auth: makeAuth('sifre123') },
        bayrakHilesi: { username: 'bayrakHilesi', role: 'user', isAdmin: true, isMod: true, auth: makeAuth('sifre123') }
    }
}));
process.env.DATA_FILE = tmpData;

const dm = require('../src/dataManager');
const { isAdmin, isStaff } = require('../src/handlers/adminHandler');

test('Ad listesi yetki vermez: role=user olan "yasin" admin değildir', () => {
    assert.strictEqual(dm.isUserAdmin('yasin'), false);
    assert.strictEqual(dm.isUserStaff('yasin'), false);
});

test('role=admin admin; role=mod ve eski "moderator" mod sayılır', () => {
    assert.strictEqual(dm.isUserAdmin('gercekAdmin'), true);
    assert.strictEqual(dm.isUserMod('gercekAdmin'), false);
    assert.strictEqual(dm.isUserStaff('gercekAdmin'), true);
    assert.strictEqual(dm.getUserRole('eskiModerator'), 'mod');
    assert.strictEqual(dm.isUserMod('eskiModerator'), true);
});

test('Elyesa: role=mod, isAdmin=true bayrağı admin yapmaz', () => {
    assert.strictEqual(dm.isUserAdmin('Elyesa'), false);
    assert.strictEqual(dm.isUserMod('elyesa'), true); // ad büyük/küçük harf duyarsız bulunur
});

test('isAdmin/isMod bayrakları role=user hesaba yetki vermez', () => {
    assert.strictEqual(dm.isUserAdmin('bayrakHilesi'), false);
    assert.strictEqual(dm.isUserMod('bayrakHilesi'), false);
});

test('Bilinmeyen / geçersiz ad yetkisizdir', () => {
    assert.strictEqual(dm.getUserRole('yokBoyleBiri'), 'user');
    assert.strictEqual(dm.isUserAdmin(null), false);
    assert.strictEqual(dm.isUserAdmin({}), false);
});

test('Kayıt: listedeki eski admin adlarıyla (maltoroz) kayıt olan normal kullanıcı olur', async () => {
    const r = await dm.registerUser('maltoroz', 'sifre123');
    assert.strictEqual(r.success, true);
    assert.strictEqual(r.userData.role, 'user');
    assert.strictEqual(r.userData.isAdmin, false);
    assert.strictEqual(dm.isUserAdmin('maltoroz'), false);
});

test('Giriş: bayraklar role ile eşitlenir, rol değişmez', async () => {
    const r1 = await dm.loginUser('Elyesa', 'sifre123');
    assert.strictEqual(r1.success, true);
    assert.strictEqual(r1.userData.role, 'mod');
    assert.strictEqual(r1.userData.isAdmin, false);
    assert.strictEqual(r1.userData.isMod, true);

    const r2 = await dm.loginUser('yasin', 'sifre123');
    assert.strictEqual(r2.userData.role, 'user');
    assert.strictEqual(r2.userData.isAdmin, false);
});

test('adminHandler: oyuncu nesnesindeki isAdmin/role değil veritabanı rolü esas alınır', () => {
    const socket = { id: 's1' };
    assert.strictEqual(isAdmin(socket, { s1: { name: 'bayrakHilesi', isAdmin: true, role: 'admin' } }), false);
    assert.strictEqual(isStaff(socket, { s1: { name: 'bayrakHilesi', isMod: true, role: 'mod' } }), false);
    assert.strictEqual(isAdmin(socket, { s1: { name: 'gercekAdmin', role: 'user' } }), true);
    assert.strictEqual(isStaff(socket, { s1: { name: 'Elyesa' } }), true);
    assert.strictEqual(isAdmin(socket, { s1: { name: 'Elyesa' } }), false);
});

test.after(() => setImmediate(() => process.exit(process.exitCode || 0)));
