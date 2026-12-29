// Faz 0–4.1 regresyon testleri: güvenlik, optimizasyon, bellek/zamanlayıcı ve modülerleştirme doğrulaması
const os = require('os');
const path = require('path');
process.env.DATA_FILE = path.join(os.tmpdir(), `mm-reg-${process.pid}-${Date.now()}.json`);
process.env.USE_MONGODB = 'false';

const test = require('node:test');
const assert = require('node:assert');

const billiardEngine = require('../src/engines/billiard');
const reportsStore = require('../src/state/reportsStore');
const adManager = require('../src/adManager');
const petManager = require('../src/petManager');
const fatherPetManager = require('../src/fatherPetManager');
const { canEnterRoom } = require('../src/rooms/roomRegistry');

test('Bilardo: duran masada updatePhysics anında false döner (boşta 32k test yapmaz)', () => {
    const game = billiardEngine.startBilliardGame(['p1', 'p2']);
    assert.strictEqual(game.shotActive, false);
    assert.strictEqual(billiardEngine.updatePhysics(game), false);
});

test('ReportsStore: global.playerReports yerine modül deposu çalışır ve 100 sınırını korur', () => {
    const before = reportsStore.getReports().length;
    for (let i = 0; i < 105; i++) {
        reportsStore.addReport({ id: 'r_' + i, reporter: 'a', target: 'b', reason: 'test' });
    }
    assert.ok(reportsStore.getReports().length <= 100);
    assert.strictEqual(reportsStore.getReports()[0].id, 'r_104');
    assert.ok(before >= 0);
});

test('AdManager: aktif reklamda saniyelik global io.emit yapılmaz, expiresAt istemciye verilir', () => {
    let emitCount = 0;
    const fakeIo = { emit: () => { emitCount++; } };
    adManager.io = fakeIo;
    adManager.activeAd = {
        id: 'ad1',
        username: 'Tester',
        text: 'Merhaba',
        expiresAt: Date.now() + 45000,
        secondsLeft: 45
    };
    adManager.queue = [];
    adManager.tick();
    assert.strictEqual(emitCount, 0, 'tick() saniyelik global yayın atmamalı');
    const st = adManager.getState();
    assert.ok(st.activeAd && st.activeAd.expiresAt > Date.now());
    assert.ok(st.activeAd.secondsLeft > 0);
    adManager.activeAd = null;
    adManager.io = null;
});

test('canEnterRoom: kül/sersemletme durumundaki oyuncu VIP Cluba kaçamaz', () => {
    const dm = { isUserAdmin: () => false, isUserStaff: () => false };
    const stunnedPlayer = { name: 'Ali', level: 10, isAshed: true, ashedUntil: Date.now() + 20000 };
    const res = canEnterRoom('vip_club', stunnedPlayer, dm);
    assert.strictEqual(res.allowed, false);
});

test('Pet ve Baba Pet renameOwner misafir sahiplenmede sahip adını günceller', () => {
    const fakePets = petManager.getActivePets();
    fakePets['test_pet_1'] = { id: 'test_pet_1', ownerId: 'sid1', ownerName: 'Misafir_1234', petType: 'cat', room: 'sokak', expiresAt: Date.now() + 60000 };
    petManager.renameOwner('Misafir_1234', 'YeniUye');
    assert.strictEqual(fakePets['test_pet_1'].ownerName, 'YeniUye');
    delete fakePets['test_pet_1'];

    const fPets = fatherPetManager.getActivePets();
    fPets['Misafir_1234'] = { id: 'fp_1', ownerId: 'sid1', ownerName: 'Misafir_1234', room: 'sokak', expiresAt: Date.now() + 60000, pocketMoneyGiven: true };
    fatherPetManager.renameOwner('Misafir_1234', 'YeniUye');
    assert.strictEqual(fPets['Misafir_1234'], undefined);
    assert.strictEqual(fPets['YeniUye'].ownerName, 'YeniUye');
    delete fPets['YeniUye'];
});

test('Kültür Merkezi: handleHallExit ve handleKulturDisconnect tüm sahne/izleyici listelerini temizler', () => {
    const kultur = require('../src/handlers/kulturMerkeziHandler');
    const io = { to: () => ({ emit() {} }), emit() {} };
    const players = { s99: { id: 's99', name: 'SeyirciAli', room: 'kultur_merkezi_sahne' } };
    kultur.kulturState.currentPerformance = { performerId: 'other', username: 'Sanatci', invitedGuests: ['SeyirciAli'] };
    kultur.kulturState.activeLighters.add('SeyirciAli');
    kultur.kulturState.raisedHands.push('SeyirciAli');
    kultur.kulturState.unmutedAudienceMembers.push('SeyirciAli');

    kultur.handleHallExit(io, players, 's99');
    assert.strictEqual(kultur.kulturState.activeLighters.has('SeyirciAli'), false);
    assert.strictEqual(kultur.kulturState.raisedHands.includes('SeyirciAli'), false);
    assert.strictEqual(kultur.kulturState.unmutedAudienceMembers.includes('SeyirciAli'), false);
    assert.strictEqual(kultur.kulturState.currentPerformance.invitedGuests.includes('SeyirciAli'), false);

    kultur.kulturState.activeLighters.add('SeyirciAli');
    kultur.kulturState.currentPerformance.invitedGuests.push('SeyirciAli');
    kultur.handleKulturDisconnect(io, players, 's99');
    assert.strictEqual(kultur.kulturState.activeLighters.has('SeyirciAli'), false);
    assert.strictEqual(kultur.kulturState.currentPerformance.invitedGuests.includes('SeyirciAli'), false);
    kultur.kulturState.currentPerformance = null;
});

test('Rulet ve Maden: yanlış odadan gönderilen işlemler sunucu tarafından reddedilir', () => {
    const dataManager = require('../src/dataManager');
    const { registerRouletteHandlers } = require('../src/handlers/rouletteHandler');
    const { registerMiningHandlers } = require('../src/handlers/miningHandler');
    dataManager.persistentData.users['OdaTest'] = { money: 5000, inventory: [], ores: { komur: 5, bakir: 0, demir: 0 } };

    const handlers = {};
    const emitted = [];
    const socket = { id: 's_room', on: (ev, fn) => { handlers[ev] = fn; }, emit: (ev, d) => emitted.push({ ev, d }) };
    const io = { to: () => ({ emit() {} }), emit() {} };
    const players = { s_room: { id: 's_room', name: 'OdaTest', room: 'sokak', money: 5000 } };

    registerRouletteHandlers(io, socket, players);
    registerMiningHandlers(io, socket, players);

    handlers['roulette_spin']({ bets: [{ type: 'red', amount: 100 }] });
    assert.strictEqual(dataManager.persistentData.users['OdaTest'].money, 5000);
    assert.ok(emitted.some(e => e.ev === 'roulette_error'));

    handlers['buy_pickaxe']();
    assert.strictEqual(dataManager.persistentData.users['OdaTest'].money, 5000);
    assert.ok(emitted.some(e => e.ev === 'toast' || e.ev === 'gameError'));

    delete dataManager.persistentData.users['OdaTest'];
});

test('QuestService & BadgeService: eşzamanlı hoş geldin ödülü çift ödenmez ve rozet büyük/küçük harf duyarsız bildirilir', async () => {
    const dataManager = require('../src/dataManager');
    dataManager.persistentData.users['LockUser'] = {
        money: 1000,
        diamonds: 0,
        onboardingSteps: { greet: true, style: true, explore: true },
        onboardingClaimed: false
    };
    const [r1, r2] = await Promise.all([
        dataManager.claimOnboardingReward('LockUser'),
        dataManager.claimOnboardingReward('LockUser')
    ]);
    const okCount = [r1, r2].filter(r => r && r.success).length;
    assert.strictEqual(okCount, 1);
    assert.strictEqual(dataManager.persistentData.users['LockUser'].money, 1250);

    const emitted = [];
    const fakeSock = { emit: (ev, d) => emitted.push({ ev, d }) };
    const fakeIo = { sockets: { sockets: new Map([['s_b1', fakeSock]]) } };
    const fakePlayers = { s_b1: { id: 's_b1', name: 'LockUser', money: 1250, diamonds: 0 } };
    dataManager.setServerContext(fakeIo, fakePlayers);
    dataManager.checkAndAwardBadgeLevelUp('lockuser', 'mining', 0, 1);
    assert.ok(emitted.some(e => e.ev === 'badgeLevelUp'));

    dataManager.setServerContext(null, null);
    delete dataManager.persistentData.users['LockUser'];
});
