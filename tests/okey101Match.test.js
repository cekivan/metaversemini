// 101 Okey: maç sonu şampiyonu ve pot ödemesi. MongoDB'ye bağlanmaz (geçici DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-okey-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
process.env.DATA_FILE = tmpData;

const dm = require('../src/dataManager');
dm.recordGamePlayed = () => {}; // rozet ödülleri hesabı karıştırmasın
const rules = require('../src/config/gameRules').okey101;
const engine = require('../src/engines/okey101');
const { getPotWinners } = require('../src/utils/okey101Match');
const { sendOkey101Update, startNextOkey101Round, okey101AfkTimers } = require('../src/coordinators/okey101Coordinator');
const { activeGames } = require('../src/coordinators/gameState');

const io = { to: () => ({ emit() {} }), emit() {}, sockets: { sockets: new Map() } };
const users = dm.persistentData.users;
const initial = { ...rules };

function setup({ mode = 'tekli', round = rules.totalRounds, pids = ['a', 'b', 'c', 'd'], scores = {}, teams, winner = null, pot = 2000 }) {
    const players = {};
    const g = engine.startOkey101Game(pids, null, round, mode);
    Object.assign(g, { tableId: 'okey101_test', bet: 500, pot, playerProfiles: {}, spectators: [], gameOver: true, winner });
    pids.forEach(pid => {
        const isBot = pid.startsWith('bot_');
        g.playerProfiles[pid] = { name: isBot ? '🤖 ' + pid : 'Oyuncu_' + pid, isBot };
        g.scores[pid] = scores[pid] ?? 100;
        if (!isBot) {
            users['Oyuncu_' + pid] = { username: 'Oyuncu_' + pid, role: 'user', money: 0, level: 5, totalXP: 0 };
            players[pid] = { name: 'Oyuncu_' + pid, money: 0 };
        }
    });
    if (teams) { g.yazboz.team1.totalScore = teams[0]; g.yazboz.team2.totalScore = teams[1]; }
    activeGames[g.tableId] = g;
    return { g, players, finish: () => sendOkey101Update(g, io, players) };
}
const money = (...p) => p.map(x => users['Oyuncu_' + x].money);

test.afterEach(() => {
    Object.assign(rules, initial);
    const g = activeGames.okey101_test;
    if (g) clearTimeout(g.nextRoundTimer);
    clearTimeout(okey101AfkTimers.okey101_test);
    delete activeGames.okey101_test;
});
test.after(() => setTimeout(() => process.exit(), 100));

test('Ara elde el bitiren yalnızca el ödülünü alır, pot sonraki ele geçer', () => {
    const { g, players, finish } = setup({ round: rules.totalRounds - 1, winner: 'a' });
    finish();
    assert.deepStrictEqual(money('a'), [rules.handPrize]);
    startNextOkey101Round(g, io, players);
    assert.strictEqual(activeGames.okey101_test.pot, 2000);
    assert.strictEqual(activeGames.okey101_test.roundNumber, rules.totalRounds);
});

test('Tekli: pot son eli bitirene değil en az cezalıya, yalnızca bir kez ödenir', () => {
    const { g, players, finish } = setup({ winner: 'a', scores: { c: -50 } });
    finish(); finish();
    startNextOkey101Round(g, io, players);
    assert.deepStrictEqual(money('a', 'b', 'c', 'd'), [rules.handPrize, 0, 2000, 0]);
    assert.strictEqual(players.c.money, 2000);
    assert.strictEqual(activeGames.okey101_test.pot, 0);
    assert.strictEqual(activeGames.okey101_test.roundNumber, 1);
});

test('Son elde deste biterse de (el kazananı yokken) pot ödenir', () => {
    setup({ scores: { d: 5 } }).finish();
    assert.deepStrictEqual(money('a', 'b', 'c', 'd'), [0, 0, 0, 2000]);
});

test('Eşli: kazanan takım böler; takım arkadaşı botsa pay gerçek oyuncuya kalır', () => {
    setup({ mode: 'esli', teams: [300, 100] }).finish();
    assert.deepStrictEqual(money('a', 'b', 'c', 'd'), [0, 1000, 0, 1000]);
    clearTimeout(activeGames.okey101_test.nextRoundTimer);
    setup({ mode: 'esli', teams: [300, 100], pids: ['a', 'b', 'c', 'bot_1'] }).finish();
    assert.deepStrictEqual(money('a', 'b', 'c'), [0, 2000, 0]);
});

test('Eşitlikte pot bölünür, kalan TL kaybolmaz', () => {
    setup({ pot: 2000, scores: { a: 1, b: 1, c: 1 } }).finish();
    assert.deepStrictEqual(money('a', 'b', 'c', 'd'), [668, 666, 666, 0]);
});

test('Şampiyon botsa pot en az cezalı gerçek oyuncuya gider (tekli ve eşli)', () => {
    setup({ pids: ['a', 'bot_1', 'c', 'bot_2'], scores: { bot_1: -99, a: 50, c: 10 } }).finish();
    assert.deepStrictEqual(money('a', 'c'), [0, 2000]);
    clearTimeout(activeGames.okey101_test.nextRoundTimer);
    setup({ mode: 'esli', teams: [300, 100], pids: ['a', 'bot_1', 'c', 'bot_2'], scores: { a: 50, c: 80 } }).finish();
    assert.deepStrictEqual(money('a', 'c'), [2000, 0]);
});

test('Kurallar ayar dosyasından değişir', () => {
    const { g } = setup({ pids: ['a', 'b', 'c', 'bot_1'], scores: { bot_1: -99, b: 3 } });
    const isBot = pid => pid.startsWith('bot_');
    assert.deepStrictEqual(getPotWinners(g, isBot, { ...rules, botChampion: 'lost' }), []);
    assert.deepStrictEqual(getPotWinners(g, isBot, { ...rules, botChampion: 'best_human' }), ['b']);
    clearTimeout(g.nextRoundTimer);

    rules.potWinner = 'first_hand';
    setup({ round: 2, winner: 'a' }).finish();
    assert.deepStrictEqual(money('a'), [2000 + rules.handPrize]);
    clearTimeout(activeGames.okey101_test.nextRoundTimer);

    Object.assign(rules, { potWinner: 'match_champion', totalRounds: 5 });
    setup({ round: 5, scores: { b: 0 } }).finish();
    assert.deepStrictEqual(money('a', 'b'), [0, 2000]);
});
