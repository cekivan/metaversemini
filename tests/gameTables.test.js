// Masa oyunları, blackjack ve bozuk olay verisi: sunucuyu geçici veri dosyasıyla aynı süreçte açar.
// MongoDB'ye bağlanmaz; src/ içindeki zamanlayıcılar hızlandırılır.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-tables-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
Object.assign(process.env, { DATA_FILE: tmpData, USE_MONGODB: 'false', MONGO_URI: 'off', PORT: '3127' });

const realTimeout = global.setTimeout, realInterval = global.setInterval;
const fromSrc = () => /[\\/]src[\\/]/.test(new Error().stack.split('\n')[3] || '');
global.setTimeout = (f, ms, ...a) => realTimeout(f, fromSrc() ? ms / 40 : ms, ...a);
global.setInterval = (f, ms, ...a) => realInterval(f, fromSrc() ? ms / 40 : ms, ...a);
const wait = ms => new Promise(r => realTimeout(r, ms));
async function until(fn, label, ms = 8000) {
    const t0 = Date.now();
    while (!fn()) {
        if (Date.now() - t0 > ms) assert.fail('Zaman aşımı: ' + label);
        await wait(3);
    }
}

require('../src/utils/securityUtils').checkRateLimit = () => true;
require('../server.js');
const dm = require('../src/dataManager');
dm.recordGamePlayed = () => {}; // rozet ödülleri para hesabını karıştırmasın
const gc = require('../src/gameCoordinator');
const tm = require('../src/tableManager');
const { io: connect } = require('socket.io-client');

const clients = [];
let players, users, server, games;
const id = i => clients[i].id;
const user = i => users[players[id(i)].name];
const fire = (i, event, payload) => {
    for (const l of server.sockets.sockets.get(id(i)).listeners(event)) l(payload);
};
const reset = async () => {
    for (let i = 0; i < 3; i++) {
        fire(i, 'leaveTable');
        fire(i, 'blackjack_leave');
        user(i).money = players[id(i)].money = 10000;
        user(i).level = 50;
        user(i).totalXP = 99999;
    }
    await wait(10);
};
const open = (type, bet) => {
    fire(0, 'createNewTable', { baseType: type, bet });
    const t = Object.keys(tm.getTables()).find(k => tm.getTable(k).players.includes(id(0)));
    fire(1, 'joinTable', t);
    assert.ok(games[t], type + ' başlamadı');
    return t;
};

test.before(async () => {
    await wait(300);
    players = dm.serverContext.players;
    users = dm.persistentData.users;
    server = dm.serverContext.io;
    games = gc.getActiveGames();
    for (let i = 0; i < 3; i++) {
        const s = connect('http://localhost:3127', { forceNew: true, transports: ['websocket'] });
        await new Promise(r => s.on('connect', r));
        clients.push(s);
        s.emit('guestLogin', {});
        await until(() => players[s.id] && users[players[s.id].name], 'misafir girişi');
    }
});
test.after(() => { clients.forEach(c => c.close()); realTimeout(() => process.exit(), 100); });

test('Oynayan birinin koltuğu devralınamaz; ayrılanın yerine bot geçer ve eski kimlik oyunda kalmaz', async () => {
    await reset();
    const t = open('tavla', 500);
    fire(2, 'takeoverSeat', { tableId: t, oldPid: id(1) });
    assert.deepStrictEqual([...games[t].players], [id(0), id(1)]);

    fire(1, 'leaveTable');
    const g = games[t];
    const bot = g.players.find(p => p.startsWith('bot_'));
    assert.ok(bot);
    assert.ok(g.playerColors[bot], 'botun rengi yok');
    assert.strictEqual(g.playerColors[id(1)], undefined);

    fire(1, 'acceptReconnect', t);
    assert.ok(games[t].players.includes(id(1)), 'ayrılan oyuncu kendi koltuğuna dönemedi');
    assert.strictEqual(user(0).money + user(1).money + games[t].pot, 20000);
});

test('Amiral Battı: gemi dizerken ayrılan oyuncunun botu hazır olur, oyun başlayabilir', async () => {
    await reset();
    const t = open('amiral', 500);
    fire(1, 'leaveTable');
    const f = gc.amiralEngine.generateRandomFleet();
    fire(0, 'amiralReady', { ships: f.ships, grid: f.grid });
    assert.strictEqual(games[t].phase, 'BATTLE');
});

test('Beklerken boşalan masa kapanır, sahibi yeniden masa açabilir', async () => {
    await reset();
    for (const type of ['batak', 'okey101', 'dost_kazigi']) {
        for (let k = 0; k < 2; k++) {
            fire(0, 'createNewTable', { baseType: type, bet: 0 });
            const t = Object.keys(tm.getTables()).find(x => tm.getTable(x).players.includes(id(0)));
            assert.ok(t, type + ' yeniden açılamadı');
            fire(0, 'leaveTable');
            assert.strictEqual(tm.getTable(t), null);
        }
    }
});

test('Satranç saati işler ve süre bitince oyun biter', async () => {
    await reset();
    const t = open('chess', 0);
    assert.ok(games[t].whiteTime > 60);
    games[t].whiteTime = 1;
    await until(() => !games[t] || games[t].gameOver, 'satranç süresi');
    assert.ok(games[t].winner);
});

test('Blackjack: "kal" ve taşma masayı kilitlemez, el ödeme aşamasına ulaşır', async () => {
    await reset();
    const last = { 0: null };
    clients[0].on('blackjack_state_update', s => { last[0] = s; });
    fire(0, 'blackjack_join');
    fire(0, 'blackjack_sit', { seatIndex: 0 });
    for (const action of ['blackjack_stand', 'blackjack_hit', 'blackjack_hit']) {
        await until(() => last[0]?.state === 'BETTING', 'bahis aşaması');
        const before = user(0).money;
        fire(0, 'blackjack_place_bet', { amount: 100 });
        assert.strictEqual(user(0).money, before - 100);
        await until(() => {
            if (last[0].state === 'PLAYER_TURNS' && last[0].activeTurnSeatIndex === 0) fire(0, action);
            return last[0].state === 'PAYOUT';
        }, action + ' sonrası ödeme');
        const s = last[0].seats[0];
        assert.ok(s.result);
        assert.strictEqual(user(0).money, before - 100 + s.payout);
    }
});

test('Bilinmeyen içecek ve bozuk veriler parayı bozmaz', async () => {
    await reset();
    const events = ['buyDrink', 'barDrinkBuy', 'buyHouse', 'buyItem', 'playerAction', 'buyTeaForPlayer', 'equipPropItem', 'createNewTable', 'joinTable', 'sendFriendRequest', 'getProfileDetails'];
    for (const ev of events) {
        for (const v of [undefined, null, 'constructor', '__proto__', {}, [], NaN, { id: 'constructor', drinkId: 'constructor', type: '__proto__', baseType: 'constructor', action: {} }]) {
            assert.doesNotThrow(() => fire(0, ev, v), ev);
        }
    }
    assert.ok(Number.isFinite(user(0).money) && user(0).money >= 0 && user(0).money <= 10000);
});

test('Yere oturma 3,5 saniye sonra iptal olmaz, dans olur', async () => {
    await reset();
    fire(0, 'playerAction', { action: 'sit_floor' });
    fire(1, 'playerAction', { action: 'dance' });
    await wait(250);
    assert.strictEqual(players[id(0)].action, 'sit_floor');
    assert.strictEqual(players[id(1)].action, null);
});

test('Batak ihalesi yalnızca kurala uygun tam sayı kabul eder', () => {
    const batak = require('../src/engines/batak');
    for (const bad of [6.5, 99, NaN, Infinity, {}]) {
        const g = batak.startBatakGame(['a', 'b', 'c']);
        const pid = g.players[g.turnIndex];
        assert.ok(!batak.handleBid(g, pid, bad), 'kabul edildi: ' + String(bad));
    }
});

test('101 Okey: aynı taş iki kez kullanılarak çift açılamaz', () => {
    const okey = require('../src/engines/okey101');
    const g = okey.startOkey101Game(['a', 'b', 'c', 'd']);
    const pid = g.players[g.turnIndex];
    const pairs = g.hands[pid].slice(0, 5).map(t => [t.id, t.id]);
    assert.ok(!okey.openHand(g, pid, { type: 'pairs', pairs, melds: pairs }).success);
});
