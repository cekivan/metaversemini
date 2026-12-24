// src/utils/potPayout.js - Masadaki potu kazananlara böler ve bakiyelerine işler
const dataManager = require('../dataManager');

/**
 * Potu sıfırlar ve kazananlara eşit böler; bölünemeyen kalan TL ilk kazanana gider.
 * @returns {{name: string, amount: number}[]} yapılan ödemeler
 */
function payPot(game, winnerPids, io, players) {
    const total = Number(game.pot) || 0;
    if (total <= 0) return [];
    game.pot = 0;

    const winners = winnerPids.map(pid => {
        const name = players[pid]?.name || game.playerProfiles?.[pid]?.name;
        const key = name ? (dataManager.findUserKey(name) || name) : null;
        return { pid, name, user: key ? dataManager.persistentData.users[key] : null };
    }).filter(w => w.user);

    const share = winners.length ? Math.floor(total / winners.length) : 0;
    const paid = winners.map((w, i) => {
        const amount = i === 0 ? total - share * (winners.length - 1) : share;
        w.user.money = (Number(w.user.money) || 0) + amount;
        if (players[w.pid]) players[w.pid].money = w.user.money;
        io.to(w.pid).emit('moneyUpdate', w.user.money);
        return { name: w.name, amount };
    });
    dataManager.savePersistentData();
    return paid;
}

module.exports = { payPot };
