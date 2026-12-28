// Profil panelleri: elmasla alma, seçme ve başkalarına gösterme.
// MongoDB'ye bağlanmaz; gerçek data.json yerine geçici dosya kullanır (DATA_FILE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpData = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-panel-')), 'data.json');
fs.writeFileSync(tmpData, JSON.stringify({ users: {} }));
process.env.DATA_FILE = tmpData;

require('../src/utils/securityUtils').checkRateLimit = () => true;
const dm = require('../src/dataManager');
dm.savePersistentData = () => { };
const { PROFILE_PANELS, panelOf } = require('../src/config/profilePanels');
const { registerSocialHandlers } = require('../src/handlers/socialHandler');

let sent = [];
const out = (to) => ({ emit: (ev, data) => sent.push({ to, ev, data }) });
const io = { to: out, emit: () => { }, sockets: { sockets: new Map() } };
const players = {};
function join(id, name, extra) {
    const handlers = {};
    const socket = { id, on: (ev, fn) => { handlers[ev] = fn; }, emit: (ev, data) => sent.push({ to: id, ev, data }), to: out, broadcast: { emit() { }, to: out } };
    players[id] = { id, name, room: 'sokak', x: 0, y: 0 };
    dm.persistentData.users[name] = { inventory: [], avatar: {}, ...extra };
    registerSocialHandlers(io, socket, players, {});
    sent = [];
    return { user: dm.persistentData.users[name], fire: (ev, data) => handlers[ev](data) };
}
const last = (ev) => sent.filter(s => s.ev === ev).pop();

test('Paralı panel bir kez elmas düşer, hemen seçilir ve odadakilere bildirilir', () => {
    const a = join('p1', 'Ada', { diamonds: 15 });
    a.fire('buyProfilePanel', { panel: 'gun' });
    assert.strictEqual(a.user.diamonds, 5);
    assert.strictEqual(players.p1.diamonds, 5);
    assert.strictEqual(last('diamondUpdate').data, 5);
    assert.deepStrictEqual(last('profilePanelUpdate').data.owned, ['gun']);
    assert.deepStrictEqual(last('playerProfilePanel'), { to: 'sokak', ev: 'playerProfilePanel', data: { id: 'p1', panel: 'gun' } });

    a.fire('buyProfilePanel', { panel: 'gun' }); // ikinci tıklama yeniden ücret almaz
    assert.strictEqual(a.user.diamonds, 5);
    assert.deepStrictEqual([...a.user.profilePanels], ['gun']);

    a.fire('selectProfilePanel', { panel: 'koyu' });
    assert.strictEqual(panelOf(a.user), 'koyu');
    a.fire('selectProfilePanel', { panel: 'gun' });
    assert.strictEqual(panelOf(a.user), 'gun');
});

test('Elmas yetmezse ya da panel alınmamışsa hiçbir şey değişmez', () => {
    const b = join('p2', 'Efe', { diamonds: 9 });
    b.fire('buyProfilePanel', { panel: 'zumrut' });
    assert.match(last('gameError').data, /1 elmas daha/);
    b.fire('selectProfilePanel', { panel: 'zumrut' });
    for (const bad of [null, {}, { panel: 'yok' }, { panel: '__proto__' }, { panel: 'constructor' }, { panel: ['gun'] }]) {
        b.fire('buyProfilePanel', bad);
        b.fire('selectProfilePanel', bad);
    }
    assert.strictEqual(b.user.diamonds, 9);
    assert.strictEqual(b.user.profilePanel, undefined);
    assert.strictEqual(panelOf(b.user), 'beyaz');
    // Sahip olunmayan panel kayda bir şekilde girse bile görünmez
    assert.strictEqual(panelOf({ profilePanel: 'zumrut', profilePanels: [] }), 'beyaz');
});

test('Profil ayrıntısı sahibinin panelini taşır, maskeli oyuncununkini taşımaz', () => {
    join('p3', 'Can', {});
    const c = join('p4', 'Naz', { profilePanel: 'zumrut', profilePanels: ['zumrut'], createdAt: 1 });
    const viewer = join('p5', 'Oya', {});
    viewer.fire('getProfileDetails', { targetName: 'Naz' });
    assert.strictEqual(last('profileDetailsResult').data.profilePanel, 'zumrut');
    c.user.anonMaskExpiresAt = Date.now() + 60000;
    viewer.fire('getProfileDetails', { targetName: 'Naz' });
    assert.strictEqual(last('profileDetailsResult').data.isAnon, true);
    assert.strictEqual(last('profileDetailsResult').data.profilePanel, undefined);
});

test('İstemcideki panel listesi ve fiyatlar sunucuyla aynı', () => {
    const src = fs.readFileSync(path.join(__dirname, '../public/js/bazaar/bazaarProfile.js'), 'utf8');
    const found = Object.fromEntries([...src.matchAll(/^ {8}(\w+): \{ name: '([^']+)', price: (\d+)/gm)].map(m => [m[1], { name: m[2], price: +m[3] }]));
    assert.deepStrictEqual(found, PROFILE_PANELS);
});
