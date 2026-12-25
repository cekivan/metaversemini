// Kayıt/giriş yarışları ve toplu kayıt kuyruğu. MongoDB'ye bağlanmaz (bağlantı sahte), geçici DATA_FILE kullanır.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-races-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
Object.assign(process.env, { DATA_FILE: tmpData, USE_MONGODB: 'false', MONGO_URI: 'off' });

const mongoose = require('mongoose');
const dm = require('../src/dataManager');
const User = require('../src/models/User');
const { registerAuthHandlers } = require('../src/handlers/authHandler');
const users = dm.persistentData.users;
const wait = ms => new Promise(r => setTimeout(r, ms));

let seq = 0;
function fakeAuthSocket(players) {
    const handlers = {}, sent = [];
    const target = { emit: () => {} };
    const socket = {
        id: 'sock' + (++seq), connected: true, handshake: { address: '10.0.0.' + seq },
        on: (e, f) => { handlers[e] = f; }, emit: (e, p) => sent.push([e, p]), join: () => {}, to: () => target
    };
    const io = { to: () => target, emit: () => {}, sockets: { sockets: new Map([[socket.id, socket]]) } };
    registerAuthHandlers(io, socket, players, {
        getPlayersInRoom: () => ({}), givePlayerTeaWithTimer: () => {}, broadcastOnlineCount: () => {}
    });
    return { socket, handlers, sent };
}

test('Aynı ad aynı anda iki kez kaydedilemez (büyük/küçük harf farkı dahil)', async () => {
    const res = await Promise.all([dm.registerUser('YarisAd', 'sifre111'), dm.registerUser('yarisad', 'sifre222')]);
    assert.strictEqual(res.filter(r => r.success).length, 1);
    assert.strictEqual(Object.keys(users).filter(k => k.toLowerCase() === 'yarisad').length, 1);
});

test('Kayıt sürerken oluşan bir hesabın (ör. oyundaki misafir) üzerine yazılmaz', async () => {
    const pending = dm.registerUser('Misafir_1234', 'sifre111');
    users.Misafir_1234 = { username: 'Misafir_1234', isGuest: true, money: 4321, role: 'user' };
    assert.strictEqual((await pending).success, false);
    assert.strictEqual(users.Misafir_1234.money, 4321);
    delete users.Misafir_1234;
});

test('Şifre doğrulanırken bağlantı koparsa hayalet oyuncu kalmaz', async () => {
    await dm.registerUser('Kopan', 'sifre111');
    const players = {};
    const a = fakeAuthSocket(players);
    const pending = a.handlers.login({ name: 'Kopan', pass: 'sifre111' });
    a.socket.connected = false;
    await pending;
    assert.deepStrictEqual(Object.keys(players), []);

    const b = fakeAuthSocket(players);
    await b.handlers.login({ name: 'Kopan', pass: 'sifre111' });
    assert.ok(players[b.socket.id], 'hesap kilitli kalmamalı');
});

test('Aynı hesapla iki sekmeden eşzamanlı girişte yalnızca biri oyuna girer', async () => {
    await dm.registerUser('Cifte', 'sifre111');
    const players = {};
    const a = fakeAuthSocket(players), b = fakeAuthSocket(players);
    await Promise.all([a, b].map(c => c.handlers.login({ name: 'Cifte', pass: 'sifre111' })));
    assert.strictEqual(Object.keys(players).length, 1);
    assert.strictEqual([...a.sent, ...b.sent].filter(([e]) => e === 'loginFailed').length, 1);
});

test('MongoDB: misafirler yazılmaz, toplu kayıtlar üst üste binmez ve son hal kaydedilir', async () => {
    const own = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 1 });
    const realBulk = User.bulkWrite;
    const writes = [];
    let running = 0, maxRunning = 0;
    User.bulkWrite = async (ops) => {
        writes.push(ops.map(o => ({ name: o.updateOne.update.$set.username, money: o.updateOne.update.$set.money })));
        maxRunning = Math.max(maxRunning, ++running);
        await wait(20);
        running--;
    };
    try {
        const g = dm.createGuestUser('male', {}).username;
        users.Zengin = { username: 'Zengin', role: 'user', money: 1 };
        users[g].money = 999;
        const saves = [];
        for (let i = 2; i <= 30; i++) {
            users.Zengin.money = i;
            saves.push(dm.savePersistentData());
        }
        await Promise.all(saves);
        assert.ok(!writes.flat().some(w => w.name === g), 'misafir veritabanına yazıldı');
        assert.strictEqual(maxRunning, 1);
        assert.ok(writes.length <= 2, `30 istek ${writes.length} yazım üretti`);
        assert.strictEqual(writes.flat().filter(w => w.name === 'Zengin').pop().money, 30);
        assert.ok(!dm.dirtyUsers.has('Zengin'));
    } finally {
        User.bulkWrite = realBulk;
        if (own) Object.defineProperty(mongoose.connection, 'readyState', own);
        else delete mongoose.connection.readyState;
    }
});
