// Hamle süresi: süresinde oynamayan oyuncunun hamlesini bot mantığı yapar, oynayanın süresi baştan başlar.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-turn-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
process.env.DATA_FILE = tmpData;

const { activeGames } = require('../src/coordinators/gameState');
const { tickTurnClocks, TURN_SECONDS } = require('../src/coordinators/turnClock');
const engines = {
    xox: require('../src/engines/xox'), amiral: require('../src/engines/amiral'),
    tavla: require('../src/engines/tavla'), billiard: require('../src/engines/billiard')
};

const sent = [];
const io = { to: (id) => ({ emit: (ev, data) => sent.push({ id, ev, data }) }), emit: () => { } };
const profiles = { p1: { name: 'Ada' }, p2: { name: 'Efe' } };

function open(id, game) {
    for (const k in activeGames) delete activeGames[k];
    Object.assign(game, { tableId: id, playerProfiles: { ...profiles }, spectators: [] });
    activeGames[id] = game;
    sent.length = 0;
    return game;
}
const SEC = 1000;

test('XOX: süre dolmadan dokunulmaz, dolunca tek hamle yapılır ve sıra geçer', () => {
    const g = open('xox_1', engines.xox.startXoxGame(['p1', 'p2']));
    const first = g.players[g.turnIndex];
    tickTurnClocks(io, 0);
    assert.strictEqual(sent.filter(s => s.ev === 'turnClock').length, 2); // iki oyuncu da süreyi görür
    tickTurnClocks(io, (TURN_SECONDS.xox - 1) * SEC);
    assert.strictEqual(g.board.filter(Boolean).length, 0);
    tickTurnClocks(io, TURN_SECONDS.xox * SEC);
    assert.strictEqual(g.board.filter(Boolean).length, 1);
    assert.notStrictEqual(g.players[g.turnIndex], first);
    // Yeni sıranın süresi baştan başlar
    tickTurnClocks(io, (TURN_SECONDS.xox + 1) * SEC);
    tickTurnClocks(io, (TURN_SECONDS.xox + 10) * SEC);
    assert.strictEqual(g.board.filter(Boolean).length, 1);
});

test('XOX: zamanında oynayanın rakibine tam süre verilir', () => {
    const g = open('xox_2', engines.xox.startXoxGame(['p1', 'p2']));
    tickTurnClocks(io, 0);
    engines.xox.makeXoxMove(g, g.players[g.turnIndex], 0);
    tickTurnClocks(io, 20 * SEC);
    tickTurnClocks(io, 40 * SEC);
    assert.strictEqual(g.board.filter(Boolean).length, 1);
    tickTurnClocks(io, 45 * SEC);
    assert.strictEqual(g.board.filter(Boolean).length, 2);
});

test('Amiral Battı: gemisini dizmeyenin donanması otomatik dizilir, sonra atış süresi işler', () => {
    const g = open('amiral_1', engines.amiral.startAmiralGame(['p1', 'p2']));
    const fleet = engines.amiral.generateRandomFleet();
    engines.amiral.setPlayerFleet(g, 'p1', fleet.ships, fleet.grid);
    tickTurnClocks(io, 0);
    tickTurnClocks(io, TURN_SECONDS.amiralSetup * SEC);
    assert.strictEqual(g.phase, 'BATTLE');
    assert.strictEqual(g.ships.p2.length, engines.amiral.SHIPS_CONFIG.length);
    assert.deepStrictEqual(g.ships.p1.map(s => s.coords), fleet.ships.map(s => s.coords)); // dizenin gemileri değişmez
    tickTurnClocks(io, 100 * SEC);
    tickTurnClocks(io, 131 * SEC);
    assert.strictEqual(g.shotSeq, 1);
});

test('Tavla: zar ve taşlar adım adım oynanır, sıra rakibe geçer', async () => {
    const g = open('tavla_1', engines.tavla.startTavlaGame(['p1', 'p2']));
    const turn = g.turnIndex;
    tickTurnClocks(io, 0);
    tickTurnClocks(io, 59 * SEC);
    assert.strictEqual(g.hasRolled, false);
    for (let s = 60; s < 70 && g.turnIndex === turn && !g.turnCompletePendingPass && !g.noMoves; s++) tickTurnClocks(io, s * SEC);
    assert.strictEqual(g.hasRolled, true);
    await new Promise(r => setTimeout(r, 1800)); // sırayı oyunun kendi zamanlayıcısı devreder
    assert.notStrictEqual(g.turnIndex, turn);
});

test('Bilardo: süre dolunca vuruş yapılır, toplar dönerken süre işlemez', () => {
    const g = open('billiard_1', engines.billiard.startBilliardGame(['p1', 'p2']));
    tickTurnClocks(io, 0);
    tickTurnClocks(io, 30 * SEC);
    assert.strictEqual(g.shotActive, true);
    sent.length = 0;
    tickTurnClocks(io, 31 * SEC);
    assert.ok(sent.some(s => s.ev === 'turnClock' && s.data.totalMs === 0)); // sayaç gizlenir
});

test('Bot sırasında, biten oyunda ve rakip beklenirken süre işlemez', () => {
    const g = open('xox_3', engines.xox.startXoxGame(['p1', 'bot_1']));
    g.turnIndex = g.players.indexOf('bot_1');
    tickTurnClocks(io, 0); tickTurnClocks(io, 999 * SEC);
    g.turnIndex = g.players.indexOf('p1');
    g.duelHold = { name: 'Ada' };
    tickTurnClocks(io, 1000 * SEC); tickTurnClocks(io, 2000 * SEC);
    delete g.duelHold; g.gameOver = true;
    tickTurnClocks(io, 3000 * SEC); tickTurnClocks(io, 4000 * SEC);
    assert.strictEqual(g.board.filter(Boolean).length, 0);
});
