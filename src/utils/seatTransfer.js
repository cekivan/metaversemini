// src/utils/seatTransfer.js - Masa oyunlarında koltuk devri (oyuncu ↔ bot) için tek ortak yardımcı.
// Oyun durumundaki oyuncu kimliği (socket id / bot id) geçen HER alanı yeni kimliğe taşır.
// Böylece bir motor yeni bir "oyuncuya göre" alan eklediğinde devir kodunda unutulmaz.

// Bu alanlar çağıran tarafça yönetilir ya da kimlikle değil isimle tutulur
const SKIP_KEYS = new Set(['disconnectedPlayers', 'playerProfiles', 'paidPlayers', 'spectators', 'rematchVotes', 'chessInstance']);

function isPlain(value) {
    if (!value || typeof value !== 'object') return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}

function replaceIds(node, oldPid, newPid, seen, skip) {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
            if (node[i] === oldPid) node[i] = newPid;
            else replaceIds(node[i], oldPid, newPid, seen);
        }
        return;
    }
    if (!isPlain(node)) return; // Zamanlayıcı, satranç motoru vb. nesnelere dokunma

    // Anahtar sırasını (ör. yazboz sütunları) koruyarak yeniden adlandır
    if (Object.prototype.hasOwnProperty.call(node, oldPid)) {
        const entries = Object.entries(node);
        entries.forEach(([key]) => delete node[key]);
        entries.forEach(([key, value]) => { node[key === oldPid ? newPid : key] = value; });
    }
    for (const key of Object.keys(node)) {
        if (skip && skip.has(key)) continue;
        if (node[key] === oldPid) node[key] = newPid;
        else replaceIds(node[key], oldPid, newPid, seen);
    }
}

/**
 * @param {Object} game - Aktif oyun
 * @param {string} oldPid - Koltuğu bırakan kimlik
 * @param {string} newPid - Koltuğu alan kimlik
 * @param {Object} profile - Yeni oyuncunun playerProfiles kaydı
 * @param {Object} [table] - Varsa lobi masası (oyuncu listesi eşitlenir)
 */
function transferSeat(game, oldPid, newPid, profile, table = null) {
    if (!game || !oldPid || !newPid || oldPid === newPid) return false;
    replaceIds(game, oldPid, newPid, new Set(), SKIP_KEYS);

    if (!game.playerProfiles) game.playerProfiles = {};
    delete game.playerProfiles[oldPid];
    game.playerProfiles[newPid] = profile;
    if (game.disconnectedPlayers) delete game.disconnectedPlayers[oldPid];
    if (game.rematchVotes) delete game.rematchVotes[oldPid];
    if (game.spectators) game.spectators = game.spectators.filter(sid => sid !== newPid);

    if (table && Array.isArray(table.players)) {
        const idx = table.players.indexOf(oldPid);
        if (idx !== -1) table.players[idx] = newPid;
    }
    return true;
}

module.exports = { transferSeat };
