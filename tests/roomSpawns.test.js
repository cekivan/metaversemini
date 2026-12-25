// Doğuş noktaları kapı alanının içinde olmamalı: oyuncu 1,5 sn sonra kendiliğinden başka mekâna geçiyordu.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOM_SPAWN_MAP } = require('../src/config/roomSpawns');

const read = f => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', f), 'utf8');

function loadClient() {
    const src = read('main.js');
    const start = src.indexOf('const ROOM_TRANSITION_SPAWNS = {');
    const clientSpawns = vm.runInNewContext('(' + src.slice(src.indexOf('{', start), src.indexOf('\n};', start) + 2) + ')');
    const win = { socket: { on: () => {}, emit: () => {} }, verifyMineCaveEntrance: () => true, addEventListener: () => {} };
    const ctx = vm.createContext({ window: win, document: { getElementById: () => null, addEventListener: () => {} }, console, setTimeout, setInterval: () => 0, Date, Math });
    vm.runInContext(read('core/appCore.js'), ctx);
    vm.runInContext(read('roomInteractions.js'), ctx);
    return { clientSpawns, check: win.checkRoomWalkPortals, isWide: r => win.ClientRoomRegistry.isWideScreenRoom(r) };
}

test('Hiçbir mekânda doğuş noktası bir kapı/geçit alanının içinde değil (istemci ve sunucu listesi)', () => {
    const { clientSpawns, check, isWide } = loadClient();
    const inside = [];
    for (const [label, map] of [['istemci', clientSpawns], ['sunucu', ROOM_SPAWN_MAP]]) {
        for (const [room, spawns] of Object.entries(map)) {
            const [w, h] = isWide(room) ? [1000, 625] : [800, 500];
            for (const [from, s] of Object.entries(spawns)) {
                const target = check({ x: s.x, y: s.y }, room, w, h);
                if (target) inside.push(`${label}: ${from} -> ${room} (${s.x},${s.y}) ${target} kapısında`);
            }
        }
    }
    assert.deepStrictEqual(inside, []);
    assert.strictEqual(check({ x: 670, y: 490 }, 'optik', 1000, 625), 'avm_kat1', 'eski Optik noktası kapının içindeydi');
});
