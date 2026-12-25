// Sahne arası geri sayımı ve berberdeki ücretli saç boyası.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-stage-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
process.env.DATA_FILE = tmpData;

require('../src/utils/securityUtils').checkRateLimit = () => true;
const dm = require('../src/dataManager');
dm.savePersistentData = () => { };
const stage = require('../src/handlers/kulturMerkeziHandler');
const { registerEconomyHandlers } = require('../src/handlers/economyHandler');

const HALL = 'kultur_merkezi_sahne';
const sent = [];
const io = { to: (id) => ({ emit: (ev, data) => sent.push({ id, ev, data }) }), emit: () => { } };
const players = {};
function join(id, name, room = HALL) {
    const handlers = {};
    const socket = {
        id, on: (ev, fn) => { handlers[ev] = fn; }, emit: (ev, data) => sent.push({ id, ev, data }),
        join() { }, leave() { }, to: io.to, broadcast: { emit() { }, to: io.to }
    };
    players[id] = { id, name, room, x: 500, y: 500, money: 1000 };
    dm.persistentData.users[name] = { money: 1000, inventory: [], avatar: { hair: 'none', hairColor: 'original' } };
    stage.registerKulturMerkeziHandlers(io, socket, players, {});
    registerEconomyHandlers(io, socket, players, {});
    return { id, name, user: dm.persistentData.users[name], fire: (ev, data) => handlers[ev](data) };
}
const leaveHall = (p) => { stage.handleHallExit(io, players, p.id); players[p.id].room = 'kultur_merkezi_lobi'; };
const onStage = () => stage.kulturState.currentPerformance?.username || null;
const got = (p, ev) => sent.filter(s => s.id === p.id && s.ev === ev).length;

test('Sanatçı salondan çıkınca gösteri biter, sıradaki 30 saniye sonra sahneye çıkar', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const a = join('s1', 'Ada'), b = join('s2', 'Efe'), c = join('s3', 'Can');
    a.fire('joinStageQueue', { mode: 'rap' });
    assert.strictEqual(onStage(), 'Ada'); // boş sahneye beklemeden çıkılır
    b.fire('joinStageQueue', { mode: 'music' });
    leaveHall(a);
    assert.strictEqual(onStage(), null);
    assert.strictEqual(got(b, 'stageCall'), 1);
    assert.strictEqual(stage.getPublicKulturState().intermission.username, 'Efe');

    c.fire('joinStageQueue', { mode: 'rap' }); // arada sıraya giren öne geçemez
    t.mock.timers.tick(stage.INTERMISSION_MS - 1000);
    assert.strictEqual(onStage(), null);
    assert.strictEqual(stage.getPublicKulturState().intermission.leftMs, 1000);
    t.mock.timers.tick(1000);
    assert.strictEqual(onStage(), 'Efe');

    // Sıradaki vazgeçerse sayaç bir sonrakine, kimse kalmazsa sahne boşa döner
    a.fire('joinStageQueue', { mode: 'rap' });
    leaveHall(b);
    c.fire('leaveStageQueue');
    assert.strictEqual(got(c, 'stageCallCancelled'), 1);
    assert.strictEqual(stage.getPublicKulturState().intermission.username, 'Ada');
    a.fire('leaveStageQueue');
    assert.strictEqual(stage.kulturState.intermission, null);
    t.mock.timers.tick(stage.INTERMISSION_MS * 2);
    assert.strictEqual(onStage(), null);
});

test('Sırası gelip salona gelmeyen sanatçının sırası geçer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const a = join('s4', 'Ece', 'kultur_merkezi_lobi');
    a.fire('joinStageQueue', { mode: 'rap' });
    assert.strictEqual(onStage(), 'Ece');
    t.mock.timers.tick(29000);
    assert.strictEqual(onStage(), 'Ece');
    t.mock.timers.tick(1000);
    assert.strictEqual(onStage(), null);

    // Zamanında gelen sahnede kalır
    a.fire('joinStageQueue', { mode: 'rap' });
    players.s4.room = HALL;
    t.mock.timers.tick(31000);
    assert.strictEqual(onStage(), 'Ece');
    leaveHall(a);
});

test('Saç boyası parayla alınır; aynı renge, listede olmayana ve parası yetmeyene işlem yapılmaz', () => {
    const p = join('s5', 'Mert');
    p.fire('setAvatarHairColor', { hairColor: '#EF4444' });
    assert.deepStrictEqual([p.user.money, p.user.avatar.hairColor], [925, '#ef4444']);
    p.fire('setAvatarHairColor', { hairColor: '#ef4444' });
    for (const bad of ['#123456', 'constructor', '__proto__', null, {}, 5]) p.fire('setAvatarHairColor', { hairColor: bad });
    assert.deepStrictEqual([p.user.money, p.user.avatar.hairColor], [925, '#ef4444']);
    p.user.money = 49;
    p.fire('setAvatarHairColor', { hairColor: '#18181b' });
    assert.deepStrictEqual([p.user.money, p.user.avatar.hairColor], [49, '#ef4444']);
});

test('Dolaptan ya da mağazadan ücretsiz saç boyanamaz; boya yeni modelde kalır; eskiden alınmış renkli saç çalışır', () => {
    const p = join('s6', 'Selin');
    p.fire('setAvatarHairColor', { hairColor: '#8b5cf6' });
    p.fire('buyWardrobeItem', { category: 'hair', id: 'hair_long', color: 'red' });
    assert.deepStrictEqual([p.user.avatar.hair, p.user.avatar.hairColor], ['hair_long', '#8b5cf6']);
    p.fire('saveDressingOutfit', { avatar: { hair: 'hair_long', hairColor: '#dc2626' } });
    assert.strictEqual(p.user.avatar.hairColor, '#8b5cf6');
    p.user.inventory.push('hair_hair_long__red');
    p.fire('saveDressingOutfit', { avatar: { hair: 'hair_long', hairColor: '#dc2626' } });
    assert.strictEqual(p.user.avatar.hairColor, '#dc2626');
});
