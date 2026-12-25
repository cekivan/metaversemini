// Oyun motorları: bozuk/hileli istemci verisi ve adil karıştırma (yan etkisiz, sunucu açmaz)
const test = require('node:test');
const assert = require('node:assert');
const tavla = require('../src/engines/tavla');
const amiral = require('../src/engines/amiral');

test('Tavla: metin olarak gönderilen kapı numarasıyla taş sıçratılamaz', () => {
    const g = tavla.startTavlaGame(['a', 'b']);
    Object.assign(g, { turnIndex: 1, hasRolled: true, dice: [2, 5], remainingMoves: [2, 5] }); // sıra siyahta
    assert.strictEqual(tavla.makeMove(g, 'b', '1', '12', 2), false); // "1" + 2 = "12"
    assert.deepStrictEqual(tavla.getValidMovesForPoint(g, 'b', '1'), tavla.getValidMovesForPoint(g, 'b', 1));
    for (const bad of [null, undefined, 0, 25, 1.5, {}, [], 'constructor']) assert.deepStrictEqual(tavla.getValidMovesForPoint(g, 'b', bad), []);
    assert.strictEqual(tavla.makeMove(g, 'b', 1, 3, 2), true);
});

test('Amiral Battı: gemilere aynı kimlik verilerek batırılamaz filo kurulamaz', () => {
    const g = amiral.startAmiralGame(['a', 'b']);
    const row = (r, n) => Array.from({ length: n }, (_, c) => ({ r, c }));
    amiral.setPlayerFleet(g, 'a', [4, 3, 2, 2].map((n, i) => ({ id: 'carrier', coords: row(i * 2, n) })));
    amiral.setPlayerFleet(g, 'b', null);
    assert.strictEqual(new Set(g.ships.a.map(s => s.id)).size, 4);
    g.turnIndex = 1;
    for (const s of g.ships.a) for (const { r, c } of s.coords) assert.ok(amiral.makeAmiralShot(g, 'b', r, c).success);
    assert.strictEqual(g.gameOver, true);
    assert.strictEqual(g.winner, 'b');
});

test('Batak: kartlar eşit olasılıkla dağıtılır', () => {
    for (const [name, size] of [['batak', 16], ['batak4', 13]]) {
        const engine = require('../src/engines/' + name);
        const ids = name === 'batak' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'];
        const N = 6000, counts = {};
        for (let i = 0; i < N; i++) {
            const hand = engine.startBatakGame(ids).hands.a;
            assert.strictEqual(hand.length, size);
            for (const c of hand) counts[c.suit + c.value] = (counts[c.suit + c.value] || 0) + 1;
        }
        const p = size / 52, sd = Math.sqrt(N * p * (1 - p));
        for (const [card, n] of Object.entries(counts)) assert.ok(Math.abs(n - N * p) < 6 * sd, `${name} ${card}: ${n} / ${Math.round(N * p)}`);
    }
});
