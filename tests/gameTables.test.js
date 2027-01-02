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
    players[id(0)].room = 'dedenin_yeri';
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

test('Blackjack: "kal" deyip kopan oyuncu varken diğerleri batarsa kasa yine de kart çeker', async () => {
    await reset();
    const { blackjackTable: table } = require('../src/handlers/blackjackHandler');
    const card = rank => ({ suit: '♠', rank, color: 'black', id: rank });
    await until(() => table.state === 'WAITING', 'masa boşalması');
    for (const i of [0, 1]) {
        players[id(i)].room = 'dedenin_yeri';
        fire(i, 'blackjack_join');
        fire(i, 'blackjack_sit', { seatIndex: i });
    }
    await until(() => table.state === 'BETTING', 'bahis aşaması');
    for (const i of [0, 1]) fire(i, 'blackjack_place_bet', { amount: 100 });
    await until(() => table.state === 'DEALING' && table.dealerHand.length === 2, 'dağıtım');
    table.seats.slice(0, 2).forEach(s => { s.cards = [card('10'), card('8')]; s.score = 18; s.status = 'PLAYING'; });
    table.dealerHand = [card('10'), card('6')];
    table.shoe.push(card('5'), card('10')); // önce 10 (oyuncu batar), sonra 5 (kasa 21 yapar)
    fire(1, 'blackjack_leave'); // bahsi masada kalır, otomatik durur
    assert.strictEqual(table.seats[1].disconnected, true);
    await until(() => table.activeTurnSeatIndex === 0, 'oyuncu sırası');
    fire(0, 'blackjack_hit');
    assert.strictEqual(table.seats[0].status, 'BUSTED');
    await until(() => table.state === 'PAYOUT', 'ödeme');
    assert.strictEqual(table.dealerHand.length, 3);
    assert.strictEqual(table.seats[1].result, 'LOSS');
    assert.strictEqual(user(1).money, 9900);
});

test('Evdeki slot: 1. seviye oyuncudan da ev sahibine %5 komisyon gider', async () => {
    await reset();
    user(1).houses = { garden: { type: 'garden', furniture: [{ id: 'slot_machine', x: 1, y: 1, rotation: 0 }] } };
    user(1).house = user(1).houses.garden;
    players[id(0)].room = `house_${players[id(1)].name}_garden`;
    user(0).level = 1;
    user(0).totalXP = 0;
    fire(0, 'slot_spin', { betAmount: 1000 });
    assert.strictEqual(user(1).money, 10050);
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

// --- 25.12.2026 gece taraması ---

test('101 Okey: el bittikten sonra tamamlanan el bozma oylaması masayı kilitlemez', async () => {
    await reset();
    fire(0, 'createNewTable', { baseType: 'okey101', bet: 0 });
    const t = Object.keys(tm.getTables()).find(k => tm.getTable(k).players.includes(id(0)));
    fire(1, 'joinTable', t);
    fire(0, 'addBotToTable', t);
    fire(0, 'addBotToTable', t);
    assert.ok(games[t], '101 başlamadı');
    const g = games[t];
    fire(0, 'requestVoidHand', { tableId: t });
    assert.ok(g.voidHandVote);
    g.gameOver = true; // el, oylama sürerken bitti
    gc.checkOkey101RoundEnd(g, server, players);
    const scores = JSON.stringify(g.scores);
    fire(1, 'respondVoidHandVote', { tableId: t, accept: true });
    assert.strictEqual(g.gameOver, true, 'biten el yeniden başlatıldı');
    assert.strictEqual(JSON.stringify(g.scores), scores);
    await until(() => games[t] && games[t] !== g, 'yeni el dağıtılmadı');
    assert.strictEqual(games[t].roundNumber, 2);
});

test('Kapanmış masada geciken rövanş oyu yeniden bahis kesmez', async () => {
    await reset();
    for (const [type, vote] of [['xox', gc.handleXoxVoteRematch], ['amiral', gc.handleAmiralVoteRematch], ['chess', gc.handleChessVoteRematch], ['billiard', gc.handleBilliardVoteRematch]]) {
        const t = open(type, 500);
        const g = games[t];
        fire(1, 'leaveTable'); // yerine bot geçer
        const bot = g.players.find(p => p.startsWith('bot_'));
        g.gameOver = true;
        g.rematchVotes = { [id(0)]: true };
        fire(0, 'leaveTable'); // masa kapanır
        assert.ok(!games[t], type + ' kapanmadı');
        const before = user(0).money;
        g.players = [id(0), bot];
        vote(g, bot, true, server, players);
        assert.strictEqual(user(0).money, before, type + ' kapalı masada bahis kesti');
        user(0).money = user(1).money = 10000;
    }
});

test('Ganyan: yarış sürerken hesabını kaydeden misafir kazancını yeni adıyla alır', async () => {
    await reset();
    players[id(2)].room = 'ganyan';
    const { ganyanState } = require('../src/handlers/ganyanHandler');
    const endRace = () => { ganyanState.raceStartTime = Date.now() - 60000; }; // yarış gerçek saatle 30 sn sürer; beklemeden bitir
    if (ganyanState.phase === 'RACING') endRace();
    await until(() => ganyanState.phase === 'BETTING', 'bahis aşaması');
    fire(2, 'ganyan_place_bet', { horseId: 'sahbatur', amount: 100 });
    const bet = ganyanState.bets[id(2)];
    assert.ok(bet, 'bahis alınmadı');
    assert.strictEqual(user(2).money, 9900);
    fire(2, 'claimGuestAccount', { name: 'GanyanUstasi', pass: 'deneme12' });
    await until(() => players[id(2)].name === 'GanyanUstasi', 'hesap kaydı');
    // Süre beklemeden kazanan atı belirle
    await until(() => ganyanState.phase === 'RACING', 'yarış');
    ganyanState.winnerHorse = ganyanState.horses[0];
    endRace();
    await until(() => !ganyanState.bets[id(2)], 'yarış sonu');
    assert.strictEqual(user(2).money, 9900 + 220);
    assert.strictEqual(players[id(2)].money, user(2).money);
});

test('Jammer filtrelerken gasp savunmasında feda olan koruma çantadan iki kez düşülmez', async () => {
    await reset();
    [0, 1].forEach(i => { players[id(i)].level = 50; });
    Object.assign(user(1), { bodyguardCount: 0, bodyguardsEquipped: 0 });
    players[id(1)].room = 'vip_club';
    user(1).money = 20000;
    fire(1, 'buyShadyItem', { itemId: 'izbandut' });
    fire(1, 'buyShadyItem', { itemId: 'izbandut' });
    assert.strictEqual(user(1).bodyguardCount, 2);
    players[id(0)].room = 'vip_club';
    Object.assign(user(0), { jammerCount: 1, mugKnifeCount: 1, muggedTargets: {} });
    fire(0, 'useJammerOnPlayer', { targetUsername: players[id(1)].name });
    fire(0, 'useMugKnifeOnPlayer', { targetUsername: players[id(1)].name });
    assert.strictEqual(user(1).bodyguardCount, 1);
    await wait(700); // 15 sn'lik filtre (hızlandırılmış) biter
    assert.strictEqual(user(1).bodyguardCount, 1);
});

test('Maske çıkarılıp yeniden alınınca saklanan süre kaybolmaz', async () => {
    await reset();
    players[id(0)].level = 50;
    players[id(0)].room = 'vip_club';
    const min = 60000, left = () => Math.round(((user(0).anonMaskExpiresAt || 0) - Date.now()) / min);
    fire(0, 'buyShadyItem', { itemId: 'anon_mask' });
    fire(0, 'removeAnonMask');
    assert.strictEqual(Math.round(user(0).anonMaskRemainingMs / min), 30);
    fire(0, 'buyShadyItem', { itemId: 'anon_mask' });
    assert.strictEqual(left(), 30);
    fire(0, 'useAnonMask');
    assert.strictEqual(left(), 60);
    assert.ok(!user(0).anonMaskRemainingMs);
    fire(0, 'removeAnonMask');
    assert.strictEqual(Math.round(user(0).anonMaskRemainingMs / min), 60);
});

test('Limonata yalnızca standı olan evde satılır; görünmezlik süresiz kuşanılamaz', async () => {
    await reset();
    const seller = players[id(1)].name;
    user(1).houses = { garden: { type: 'garden', furniture: [] } };
    user(1).house = user(1).houses.garden;
    players[id(0)].room = `house_${seller}_garden`;
    // Limonata standı 3. seviye transfer kuralına girmez (25.12.2026 kararı): 1. seviye de alabilir
    user(0).level = 1;
    user(0).totalXP = 0;
    fire(0, 'buyLemonadeFromStand', { owner: seller });
    assert.strictEqual(user(0).money, 10000);
    user(1).houses.garden.furniture.push({ id: 'meyve_arabasi', x: 1, y: 1, rotation: 0 });
    fire(0, 'buyLemonadeFromStand', { owner: seller });
    assert.strictEqual(user(0).money, 9985);
    assert.strictEqual(user(1).money, 10015);

    user(0).invisibilityExpiresAt = 0;
    fire(0, 'buyWardrobeItem', { category: 'outfits', id: 'costume_invisibility' });
    assert.notStrictEqual(user(0).avatar.outfit, 'costume_invisibility');
    assert.strictEqual(user(0).money, 9985);
});

test('Yürüyüş toplu paketle, durma tekil paketle gider; odadan çıkanın bekleyen adımı yayılmaz', async () => {
    await reset();
    [0, 1].forEach(i => fire(i, 'changeRoom', 'cadde'));
    await wait(80);
    const got = [];
    const onBatch = m => got.push(['toplu', m]), onSingle = m => got.push(['tek', m]);
    clients[1].on('playersMoved', onBatch);
    clients[1].on('playerMoved', onSingle);
    for (const x of [301, 302, 303]) fire(0, 'playerMovement', { x, y: 250, isMoving: true, isSprinting: true, facing: 'left' });
    await wait(120);
    assert.deepStrictEqual(got, [['toplu', [id(0), 303, 250, 3, 'left']]], 'üç adım tek pakette, son haliyle gitmeli');

    got.length = 0;
    fire(0, 'playerMovement', { x: 310, y: 250, isMoving: true, facing: 'left' });
    fire(0, 'playerMovement', { x: 311, y: 250, isMoving: false, facing: 'left' });
    await wait(120);
    assert.strictEqual(got.length, 1);
    assert.strictEqual(got[0][0], 'tek');
    assert.strictEqual(got[0][1].x, 311);
    assert.strictEqual(got[0][1].isMoving, false);

    got.length = 0;
    fire(0, 'playerMovement', { x: 320, y: 250, isMoving: true, facing: 'left' });
    fire(0, 'changeRoom', 'sokak');
    await wait(120);
    assert.deepStrictEqual(got, []);
    clients[1].off('playersMoved', onBatch);
    clients[1].off('playerMoved', onSingle);
});

test('Kültür Merkezi: mikrofon/davet ile herkese ham metin yayınlanamaz', async () => {
    await reset();
    const { kulturState } = require('../src/handlers/kulturMerkeziHandler');
    [0, 1].forEach(i => { players[id(i)].room = 'kultur_merkezi_sahne'; });
    fire(0, 'joinStageQueue', { mode: 'standup' });
    assert.strictEqual(kulturState.currentPerformance.username, players[id(0)].name);
    fire(0, 'grantAudienceMic', { targetUsername: '<img src=x onerror=alert(1)>' });
    fire(0, 'inviteToStage', { targetUsername: '<img src=x>' });
    assert.deepStrictEqual(kulturState.unmutedAudienceMembers, []);
    assert.deepStrictEqual(kulturState.currentPerformance.invitedGuests, []);
    fire(0, 'grantAudienceMic', { targetUsername: players[id(1)].name.toUpperCase() });
    assert.deepStrictEqual(kulturState.unmutedAudienceMembers, [players[id(1)].name]);
    fire(0, 'leaveStage');
});
