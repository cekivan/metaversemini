// src/coordinators/turnClock.js - İki kişilik oyunlarda (Tavla, XOX, Amiral Battı, Bilardo) hamle süresi.
// Saniyede bir aktif masalara bakar; sırası gelen oyuncu süresinde oynamazsa o hamleyi bot mantığı yapar.
// Süre oyunun kendi koduna değil "sıra anahtarına" bağlıdır: anahtar değişince (hamle, sıra ya da koltuk devri) süre baştan başlar.
const tavlaEngine = require('../engines/tavla');
const xoxEngine = require('../engines/xox');
const amiralEngine = require('../engines/amiral');
const { activeGames } = require('./gameState');
const { sendTavlaUpdate, sendXoxUpdate, sendAmiralUpdate } = require('./boardGameCoordinator');
const { makeBilliardBotShot } = require('./billiardCoordinator');

const TURN_SECONDS = { xox: 25, amiral: 30, amiralSetup: 90, billiard: 30, tavla: 60 };
const RESYNC_MS = 5000; // Sonradan izlemeye başlayan ya da masaya dönen oyuncu da süreyi görsün

const clocks = new WeakMap(); // oyun -> { key, endsAt, totalMs, sentAt, warned }

function isBot(game, pid) {
    return !pid || pid.startsWith('bot_') || !!game.playerProfiles?.[pid]?.isBot;
}

// Şu an süre işleyecek bir sıra varsa { key, seconds, pid } döner, yoksa null
function describeTurn(tableId, game) {
    if (!game || game.gameOver || game.duelHold || !Array.isArray(game.players)) return null;
    const pid = game.players[game.turnIndex];

    if (tableId.startsWith('amiral') && game.phase === 'SETUP') {
        const waiting = game.players.filter(p => !isBot(game, p) && !game.ready?.[p]);
        return waiting.length ? { key: 'setup', seconds: TURN_SECONDS.amiralSetup, pid: null } : null;
    }
    if (isBot(game, pid)) return null;

    if (tableId.startsWith('xox')) {
        return { key: `${pid}:${game.board.filter(Boolean).length}`, seconds: TURN_SECONDS.xox, pid };
    }
    if (tableId.startsWith('amiral')) {
        return game.phase === 'BATTLE' ? { key: `${pid}:${game.shotSeq || 0}`, seconds: TURN_SECONDS.amiral, pid } : null;
    }
    if (tableId.startsWith('tavla')) {
        return { key: pid, seconds: TURN_SECONDS.tavla, pid }; // Zar ve hamlelerin tümü tek süre içinde
    }
    if (tableId.startsWith('billiard')) {
        if (game.shotActive || game._wasMoving) return null; // Toplar dururken süre baştan başlar
        return { key: pid, seconds: TURN_SECONDS.billiard, pid };
    }
    return null;
}

// Süresi dolan sırayı oynar. Tavlada her çağrı tek adımdır (zar, sonra taşlar), böylece rakip hamleleri görür.
function playForIdlePlayer(tableId, game, pid, io) {
    if (tableId.startsWith('xox')) {
        xoxEngine.makeXoxBotMove(game, pid);
        sendXoxUpdate(game, io);
    } else if (tableId.startsWith('amiral')) {
        if (game.phase === 'SETUP') {
            game.players.filter(p => !game.ready?.[p]).forEach(p => amiralEngine.setPlayerFleet(game, p, null));
        } else {
            amiralEngine.makeAmiralBotMove(game, pid);
        }
        sendAmiralUpdate(game, io);
    } else if (tableId.startsWith('tavla')) {
        if (game.noMoves || game.turnCompletePendingPass) return; // Sıra zaten devrediliyor
        if (!game.hasRolled) tavlaEngine.rollDice(game, pid);
        else if (!tavlaEngine.makeSingleTavlaBotMove(game, pid) && !game.gameOver) game.noMoves = true;
        sendTavlaUpdate(game, io);
    } else if (tableId.startsWith('billiard')) {
        makeBilliardBotShot(game, pid);
        game._forceUpdate = true;
    }
}

function emitToTable(game, io, event, payload) {
    const watchers = [...game.players.filter(p => !p.startsWith('bot_') && !game.disconnectedPlayers?.[p]), ...(game.spectators || [])];
    watchers.forEach(sid => io.to(sid).emit(event, payload));
}

function tickTurnClocks(io, now = Date.now()) {
    for (const tableId in activeGames) {
        const game = activeGames[tableId];
        const turn = describeTurn(tableId, game);
        const clock = clocks.get(game);

        if (!turn) {
            if (clock) {
                clocks.delete(game);
                emitToTable(game, io, 'turnClock', { tableId, totalMs: 0, leftMs: 0 });
            }
            continue;
        }
        if (!clock || clock.key !== turn.key) {
            const totalMs = turn.seconds * 1000;
            clocks.set(game, { key: turn.key, totalMs, endsAt: now + totalMs, sentAt: now });
            emitToTable(game, io, 'turnClock', { tableId, playerId: turn.pid, totalMs, leftMs: totalMs });
            continue;
        }
        if (now < clock.endsAt) {
            if (now - clock.sentAt >= RESYNC_MS) {
                clock.sentAt = now;
                emitToTable(game, io, 'turnClock', { tableId, playerId: turn.pid, totalMs: clock.totalMs, leftMs: clock.endsAt - now });
            }
            continue;
        }
        if (!clock.warned) {
            clock.warned = true;
            const name = game.playerProfiles?.[turn.pid]?.name;
            emitToTable(game, io, 'systemMessage', name
                ? `⏱️ ${name} süresinde oynamadı, hamlesini bilgisayar yapıyor.`
                : '⏱️ Yerleştirme süresi doldu, kalan donanma otomatik dizildi.');
        }
        try {
            playForIdlePlayer(tableId, game, turn.pid, io);
        } catch (err) {
            console.error(`⚠️ [HAMLE SÜRESİ]: ${tableId} otomatik hamle hatası:`, err);
        }
    }
}

function startTurnClocks(io) {
    const timer = setInterval(() => tickTurnClocks(io), 1000);
    if (timer.unref) timer.unref();
    return timer;
}

module.exports = { TURN_SECONDS, tickTurnClocks, startTurnClocks };
