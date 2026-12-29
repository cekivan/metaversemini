// src/coordinators/rematchHelper.js - Masa oyunları ortak rövanş oylaması ve bahis tahsilat motoru
const dataManager = require('../dataManager');

const DEFAULT_INSUFFICIENT_MSG = "Paranız bu masada oynamaya yetmiyor isterseniz ücretsiz masalara geçiş yapabilirsiniz.";

function resolvePlayerEntry(game, pid, players) {
    const livePlayers = (players && Object.keys(players).length > 0)
        ? players
        : ((dataManager.serverContext && dataManager.serverContext.players) || {});
    const pObj = livePlayers[pid] || null;
    const rawName = (pObj && pObj.name) || (game.playerProfiles && game.playerProfiles[pid]?.name) || null;
    if (!rawName) return { uName: null, uKey: null, uData: null, pObj };
    const uKey = (typeof dataManager.findUserKey === 'function' ? dataManager.findUserKey(rawName) : null) || rawName;
    const uData = dataManager.persistentData?.users?.[uKey] || null;
    return { uName: rawName, uKey, uData, pObj };
}

/**
 * Bahisli rövanş öncesi tüm aktif insan oyuncuların bakiyesini doğrular; eksik varsa uyarır ve iptal eder.
 * Yeterliyse bakiyeleri düşer, moneyUpdate yayınlar ve yeni potu döndürür.
 */
function collectRematchBets(game, io, players = {}, opts = {}) {
    const bet = Math.max(0, Number(game.bet) || 0);
    if (bet <= 0) return { ok: true, bet: 0, pot: 0 };

    const skipDisconnected = !!opts.skipDisconnected;
    const brokePlayers = [];
    const participants = [];

    for (const pid of game.players) {
        if (!pid || String(pid).startsWith('bot_')) continue;
        if (skipDisconnected && game.disconnectedPlayers && game.disconnectedPlayers[pid]) continue;
        const entry = resolvePlayerEntry(game, pid, players);
        if (!entry.uData && !entry.pObj) continue;
        const curMoney = Number.isFinite(Number(entry.uData?.money))
            ? Number(entry.uData.money)
            : (Number.isFinite(Number(entry.pObj?.money)) ? Number(entry.pObj.money) : 0);
        if (curMoney < bet) {
            brokePlayers.push({ pid, name: entry.uName || 'Oyuncu', money: curMoney });
        } else {
            participants.push({ pid, entry });
        }
    }

    if (brokePlayers.length > 0) {
        const warningMsg = DEFAULT_INSUFFICIENT_MSG;
        brokePlayers.forEach(bp => {
            io.to(bp.pid).emit('insufficientFundsWarning', {
                message: warningMsg,
                requiredBet: bet,
                currentMoney: bp.money
            });
            io.to(bp.pid).emit('systemMessage', `⚠️ ${warningMsg}`);
        });
        if (opts.insufficientOtherMsg) {
            game.players
                .filter(p => !brokePlayers.some(bp => bp.pid === p))
                .forEach(otherPid => io.to(otherPid).emit('systemMessage', `⚠️ ${opts.insufficientOtherMsg}`));
        }
        game.rematchVotes = {};
        return { ok: false, bet, pot: 0 };
    }

    let newPot = 0;
    for (const { pid, entry } of participants) {
        if (entry.uData) {
            const curM = Number.isFinite(Number(entry.uData.money)) ? Number(entry.uData.money) : 0;
            entry.uData.money = Math.max(0, curM - bet);
            if (entry.pObj) entry.pObj.money = entry.uData.money;
            io.to(pid).emit('moneyUpdate', entry.uData.money);
            newPot += bet;
        }
    }
    dataManager.savePersistentData();
    game.pot = newPot;
    return { ok: true, bet, pot: newPot };
}

/**
 * Standart rövanş oylamasını işler (oy kaydı + durum yayını + toplu onayda bahis tahsilatı).
 * Tüm oyuncular onayladı ve bahisler tahsil edildiyse `{ ready: true, bet, pot }` döner.
 */
function processRematchVote({ game, pid, vote, io, players = {}, activeGames, statusEvent, insufficientOtherMsg = null, allowPredicate = null }) {
    if (!game || activeGames[game.tableId] !== game || !game.players.includes(pid)) return { ready: false };
    if (allowPredicate ? !allowPredicate(game) : !game.gameOver) return { ready: false };

    if (!game.rematchVotes) game.rematchVotes = {};
    game.rematchVotes[pid] = !!vote;

    const pName = (game.playerProfiles && game.playerProfiles[pid]?.name) || (players[pid] ? players[pid].name : "Oyuncu");
    const votePayload = {
        playerId: pid,
        playerName: pName,
        agreed: !!vote,
        votes: game.rematchVotes,
        totalPlayers: game.players.length
    };
    game.players.forEach(p => io.to(p).emit(statusEvent, votePayload));
    if (game.spectators) game.spectators.forEach(s => io.to(s).emit(statusEvent, votePayload));

    const allAgreed = game.players.every(p => game.rematchVotes[p]);
    if (!allAgreed) return { ready: false };

    const betRes = collectRematchBets(game, io, players, { insufficientOtherMsg });
    if (!betRes.ok) return { ready: false };

    return { ready: true, bet: betRes.bet, pot: betRes.pot };
}

module.exports = {
    collectRematchBets,
    processRematchVote
};
