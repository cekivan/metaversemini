// Dolabım kombinleri ve K4C parçaları.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-looks-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
process.env.DATA_FILE = tmpData;

require('../src/utils/securityUtils').checkRateLimit = () => true;
const dm = require('../src/dataManager');
dm.savePersistentData = () => { };
const { K4C_PARTS, MAX_LOOKS, normalizeModel, defaultK4C, cleanK4C, looksOf } = require('../src/config/avatarModels');
const { registerEconomyHandlers } = require('../src/handlers/economyHandler');

const sent = [];
const out = () => ({ emit: () => { } });
const io = { to: out, emit: () => { } };
const players = {};
function join(id, name, extra) {
    const handlers = {};
    const socket = { id, on: (ev, fn) => { handlers[ev] = fn; }, emit: (ev, data) => sent.push({ id, ev, data }), join() { }, leave() { }, to: out, broadcast: { emit() { }, to: out } };
    players[id] = { id, name, room: 'sokak', x: 0, y: 0 };
    dm.persistentData.users[name] = { money: 0, inventory: ['hats_bere', 'shoes_sneakers'], avatar: {}, ...extra };
    registerEconomyHandlers(io, socket, players, {});
    return { user: dm.persistentData.users[name], fire: (ev, data) => handlers[ev](data) };
}
const lastLooks = () => sent.filter(s => s.ev === 'looksUpdate').pop().data;

test('K4C parça listesi istemciyle aynı; bilinmeyen parça eskisine döner', () => {
    const win = {};
    new Function('window', fs.readFileSync(path.join(__dirname, '../public/js/renderers/k4c/k4cBridge.js'), 'utf8'))(win);
    const { SLOT, ITEMS } = win.K4CAvatar;
    const client = Object.fromEntries(Object.keys(ITEMS).map(tab => [SLOT[tab], ITEMS[tab].map(i => i[0])]));
    for (const slot of Object.keys(K4C_PARTS)) assert.deepStrictEqual([...client[slot]].sort(), [...K4C_PARTS[slot]].sort(), slot);

    const base = defaultK4C(false);
    assert.deepStrictEqual(cleanK4C({ pants: 'none', shirt: 'hoodie_urban', hat: 'yok', hair: 'none' }, base, false), { ...base, shirt: 'hoodie_urban', hair: 'none' });
    assert.deepStrictEqual(cleanK4C('bozuk', null, true), defaultK4C(true));
    assert.deepStrictEqual(['karakter_2', 'k4c', 'classic_2', 'x', undefined].map(normalizeModel), ['karakter_2', 'k4c', 'classic_2', 'classic_2', 'classic_2']);
});

test('Kombin: yalnız sahip olunan parça girer, aynısı ikinci kez kaydedilmez, silinir', () => {
    const a = join('l1', 'Ada');
    const av = { model: 'classic_2', hat: 'bere', shoes: 'sneakers', watch: 'watch_olmayan', outfit: 'outfit_olmayan' };
    a.fire('saveLook', { avatar: av });
    const [look] = lastLooks().looks.classic_2;
    assert.strictEqual(look.hat, 'bere');
    assert.strictEqual(look.shoes, 'sneakers');
    assert.strictEqual(look.watch, 'none');
    assert.strictEqual(look.outfit, null);

    a.fire('saveLook', { avatar: av });
    assert.match(lastLooks().note, /zaten/);
    assert.strictEqual(a.user.looks.classic_2.length, 1);

    a.fire('deleteLook', { model: 'classic_2', id: look.id });
    assert.strictEqual(a.user.looks.classic_2.length, 0);
});

test('Kombin sınırı ve eski setler', () => {
    const b = join('l2', 'Efe');
    let n = 0;
    for (const hair of K4C_PARTS.hair) for (const shirt of K4C_PARTS.shirt) {
        if (n++ < MAX_LOOKS + 2) b.fire('saveLook', { avatar: { model: 'k4c', k4c: { hair, shirt } } });
    }
    assert.strictEqual(b.user.looks.k4c.length, MAX_LOOKS);
    assert.match(lastLooks().note, /En fazla/);

    const old = { skinSets: { 1: { isSaved: true, model: 'karakter_2', hat: 'bere', shirt: 'a', pants: 'b' }, 2: { isSaved: false } } };
    const looks = looksOf(old);
    assert.strictEqual(looks.karakter_2.length, 1);
    assert.strictEqual(looks.karakter_2[0].shirt, 'a');
    assert.strictEqual(old.looks, undefined); // eski kayıt değişmez
});

test('K4C kombinleri sahip olunan mağaza eşyalarını da saklar, sahip olunmayanı reddeder', () => {
    const c = join('l3', 'Can', {
        inventory: ['hats_baret_sari', 'faces_sunglasses_cyber', 'outfits_outfit_k2_tuxedo', 'watches_watch_gold_rolex']
    });
    c.fire('saveLook', {
        avatar: {
            model: 'k4c',
            hat: 'baret_sari',
            face: 'sunglasses_cyber',
            outfit: 'outfit_k2_tuxedo',
            watch: 'watch_gold_rolex',
            shoes: 'heels_gold', // sahip değil
            k4c: { hair: 'hair_fade_quiff', shirt: 'tee_street_04', pants: 'pants_cargo' }
        }
    });
    const [look] = lastLooks().looks.k4c;
    assert.strictEqual(look.hat, 'baret_sari');
    assert.strictEqual(look.face, 'sunglasses_cyber');
    assert.strictEqual(look.outfit, 'outfit_k2_tuxedo');
    assert.strictEqual(look.watch, 'watch_gold_rolex');
    assert.strictEqual(look.shoes, 'none');
    assert.strictEqual(look.k4c.hair, 'hair_fade_quiff');
});
