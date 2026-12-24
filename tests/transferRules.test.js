// Para/eşya aktarımı için en az 3. seviye (sendMoney, giftPropItem, sendStageTip).
// Gerçek socket olay işleyicileri sahte socket ile çağrılır.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-transfer-'));
const tmpData = path.join(tmpDir, 'data.json');
process.env.DATA_FILE = tmpData;

// levelSystem dataManager'ı yükler; dosyayı önce yazmak için XP eşiğini sabit kullanmak yerine sonradan hesaplıyoruz
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
const dm = require('../src/dataManager');
const { getRequiredTotalXP } = require('../src/utils/levelSystem');
const {
    canTransferMoney,
    canPlayBetGame,
    getUserLevel,
    MIN_TRANSFER_LEVEL,
    MIN_BET_GAME_LEVEL
} = require('../src/utils/transferRules');
const { registerSocialHandlers } = require('../src/handlers/socialHandler');
const { registerKulturMerkeziHandlers, kulturState } = require('../src/handlers/kulturMerkeziHandler');
const { registerGameActionHandlers } = require('../src/handlers/gameActionHandler');
const tableManager = require('../src/tableManager');

const OLD = Date.now() - 30 * 24 * 60 * 60 * 1000; // 30 günlük hesap: hesap yaşı artık önemsiz
function user(name, extra) {
    return Object.assign({ username: name, role: 'user', money: 1000, createdAt: OLD, avatar: {}, inventory: [], propInventory: {} }, extra);
}
dm.persistentData.users.seviye1 = user('seviye1', { level: 1, propInventory: { props_gitar: 1 }, inventory: ['props_gitar'] });
dm.persistentData.users.seviye2 = user('seviye2', { level: 2 });
dm.persistentData.users.seviye3 = user('seviye3', { level: 3, propInventory: { props_gitar: 1 }, inventory: ['props_gitar'] });
dm.persistentData.users.sadeceXP = user('sadeceXP', { totalXP: getRequiredTotalXP(3) }); // level alanı yok
dm.persistentData.users.bakiyesiz = user('bakiyesiz', { level: 5, money: undefined });
dm.persistentData.users.alici = user('alici', { level: 1, money: 0 });

function connect(name, sid, room = 'sokak') {
    const handlers = {};
    const emitted = [];
    const socket = {
        id: sid,
        on(ev, fn) { handlers[ev] = fn; },
        emit(ev, msg) { emitted.push([ev, msg]); },
        join() { }, leave() { },
        to() { return { emit() { } }; }
    };
    const io = { to() { return { emit() { } }; }, emit() { }, sockets: { sockets: new Map() } };
    const players = { [sid]: { name, room, level: 99, money: 1000 } }; // oturumdaki level'e güvenilmez: 99 yazıyor
    const helpers = { givePlayerTeaWithTimer() { }, playerTeaTimers: {}, getPlayerDetailedLocation() { return ''; } };
    registerSocialHandlers(io, socket, players, helpers);
    registerKulturMerkeziHandlers(io, socket, players, helpers);
    registerGameActionHandlers(io, socket, players);
    const errors = () => emitted.filter(e => e[0] === 'gameError').map(e => e[1]);
    return { fire: (ev, data) => handlers[ev](data), errors, players };
}

test('Kural: level < 3 reddedilir, level alanı yoksa XP\'den hesaplanır', () => {
    assert.strictEqual(MIN_TRANSFER_LEVEL, 3);
    assert.strictEqual(canTransferMoney(dm.persistentData.users.seviye2), false);
    assert.strictEqual(canTransferMoney(dm.persistentData.users.seviye3), true);
    assert.strictEqual(getUserLevel(dm.persistentData.users.sadeceXP), 3);
    assert.strictEqual(canTransferMoney(dm.persistentData.users.sadeceXP), true);
    assert.strictEqual(canTransferMoney(null), false);
});

test('sendMoney: 30 günlük ama 2. seviye hesap gönderemez (oturumdaki level=99 dikkate alınmaz)', () => {
    const c = connect('seviye2', 's2');
    c.fire('sendMoney', { targetUsername: 'alici', amount: 100 });
    assert.match(c.errors().join(' '), /en az 3\. seviye/);
    assert.strictEqual(dm.persistentData.users.seviye2.money, 1000);
    assert.strictEqual(dm.persistentData.users.alici.money, 0);
});

test('sendMoney: 3. seviye gönderebilir', () => {
    const c = connect('seviye3', 's3');
    c.fire('sendMoney', { targetUsername: 'alici', amount: 100 });
    assert.deepStrictEqual(c.errors(), []);
    assert.strictEqual(dm.persistentData.users.seviye3.money, 900);
    assert.strictEqual(dm.persistentData.users.alici.money, 100);
});

test('giftPropItem: 1. seviye hediye edemez, 3. seviye edebilir', () => {
    const c1 = connect('seviye1', 'g1');
    c1.fire('giftPropItem', { targetUsername: 'alici', itemKey: 'props_gitar' });
    assert.match(c1.errors().join(' '), /en az 3\. seviye/);
    assert.strictEqual(dm.persistentData.users.seviye1.propInventory.props_gitar, 1);

    const c3 = connect('seviye3', 'g3');
    c3.fire('giftPropItem', { targetUsername: 'alici', itemKey: 'props_gitar' });
    assert.deepStrictEqual(c3.errors(), []);
    assert.strictEqual(dm.persistentData.users.alici.propInventory.props_gitar, 1);
});

test('sendStageTip: oda kontrolü, seviye kuralı, geçersiz miktar ve bakiye alanı olmayan hesap', () => {
    kulturState.currentPerformance = { username: 'alici', performerId: 'perf' };
    const before = dm.persistentData.users.alici.money;

    // Farklı odadan bahşiş atılamaz
    const cWrongRoom = connect('seviye3', 't_wrong', 'sokak');
    cWrongRoom.fire('sendStageTip', { amount: 10 });
    assert.match(cWrongRoom.errors().join(' '), /Sahne salonunda/);
    assert.strictEqual(dm.persistentData.users.alici.money, before);

    const c2 = connect('seviye2', 't2', 'kultur_merkezi_sahne');
    c2.fire('sendStageTip', { amount: 10 });
    assert.match(c2.errors().join(' '), /en az 3\. seviye/);

    const c3 = connect('seviye3', 't3', 'kultur_merkezi_sahne');
    c3.fire('sendStageTip', { amount: -50 });
    assert.match(c3.errors().join(' '), /Geçerli bir bahşiş/);
    c3.fire('sendStageTip', { amount: 20 });
    assert.strictEqual(dm.persistentData.users.seviye3.money, 900 - 20);
    assert.strictEqual(dm.persistentData.users.alici.money, before + 20);

    // Eskiden money alanı yoksa kontrol geçiyor ve bakiye NaN oluyordu
    const cb = connect('bakiyesiz', 'tb', 'kultur_merkezi_sahne');
    cb.fire('sendStageTip', { amount: 10 });
    assert.match(cb.errors().join(' '), /Yetersiz bakiye/);
    assert.strictEqual(dm.persistentData.users.alici.money, before + 20);
    kulturState.currentPerformance = null;
});

test('Bahisli masa oyunu (bet > 0): seviye 1 reddedilir, seviye 2 kabul edilir; ücretsiz masa seviye 1e açık', () => {
    assert.strictEqual(MIN_BET_GAME_LEVEL, 2);
    assert.strictEqual(canPlayBetGame(dm.persistentData.users.seviye1), false);
    assert.strictEqual(canPlayBetGame(dm.persistentData.users.seviye2), true);

    // 1. Seviye 1 oyuncu bahisli masa açamaz
    const c1 = connect('seviye1', 'bet_s1', 'kafe');
    c1.fire('createNewTable', { baseType: 'xox', name: 'Bahisli XOX', bet: 250 });
    assert.match(c1.errors().join(' '), /en az 2\. seviye/);

    // 2. Seviye 1 oyuncu ücretsiz (bet: 0) masa açabilir
    const c1Free = connect('seviye1', 'free_s1', 'kafe');
    c1Free.fire('createNewTable', { baseType: 'xox', name: 'Ücretsiz XOX', bet: 0 });
    assert.deepStrictEqual(c1Free.errors(), []);

    // 3. Seviye 2 oyuncu bahisli masa açabilir; Seviye 1 o masaya oturamaz
    const c2 = connect('seviye2', 'bet_s2', 'kafe');
    c2.fire('createNewTable', { baseType: 'tavla', name: 'Bahisli Tavla', bet: 200 });
    assert.deepStrictEqual(c2.errors(), []);

    const tables = tableManager.getTables();
    const betTableId = Object.keys(tables).find(id => tables[id] && tables[id].bet === 200);
    assert.ok(betTableId, 'Bahisli masa açılmış olmalı');

    const c1Join = connect('seviye1', 'join_s1', 'kafe');
    c1Join.fire('joinTable', betTableId);
    assert.match(c1Join.errors().join(' '), /en az 2\. seviye/);
    assert.ok(!tables[betTableId].players.includes('join_s1'), 'Seviye 1 bahisli masaya katılamamalı');
});

test.after(() => setImmediate(() => process.exit(process.exitCode || 0)));
