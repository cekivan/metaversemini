// src/utils/okey101Match.js - 101 Okey maç sonu: şampiyonu ve potu alacakları belirler (yan etkisi yok)
const defaultRules = require('../config/gameRules').okey101;

function isMatchOver(game, rules = defaultRules) {
    return !!game && !!game.gameOver && (game.roundNumber || 1) >= rules.totalRounds;
}

const lowest = (pids, scoreOf) => {
    const min = Math.min(...pids.map(scoreOf));
    return { score: min, pids: pids.filter(pid => scoreOf(pid) === min) };
};

/** En az cezalı taraf. Eşlide iki takım arkadaşı, tekli modda oyuncu; eşitlikte hepsi şampiyondur. */
function getChampions(game) {
    const team = n => Number(game.yazboz?.['team' + n]?.totalScore) || 0;
    const scoreOf = (game.mode === 'esli' && game.yazboz)
        ? pid => team(game.players.indexOf(pid) % 2 + 1)
        : pid => Number(game.scores?.[pid]) || 0;
    return lowest(game.players, scoreOf);
}

/** Potu paylaşacak gerçek oyuncular (boş dizi: pot kimseye ödenmez). */
function getPotWinners(game, isBot, rules = defaultRules) {
    const humans = getChampions(game).pids.filter(pid => !isBot(pid));
    if (humans.length > 0 || rules.botChampion !== 'best_human') return humans;
    const others = game.players.filter(pid => !isBot(pid));
    return others.length > 0 ? lowest(others, pid => Number(game.scores?.[pid]) || 0).pids : [];
}

module.exports = { isMatchOver, getChampions, getPotWinners };
