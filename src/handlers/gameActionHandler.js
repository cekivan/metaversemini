// src/handlers/gameActionHandler.js - Masa, Lobi ve Tüm Masa Oyunu Aksiyonları Yöneticisi
const dataManager = require('../dataManager');
const tableManager = require('../tableManager');
const gameCoordinator = require('../gameCoordinator');
const { checkRateLimit } = require('../utils/securityUtils');
const { transferSeat } = require('../utils/seatTransfer');
const { canPlayBetGame, BET_GAME_LEVEL_MESSAGE } = require('../utils/transferRules');
const { registerBoardGameActionHandlers } = require('./boardGameActionHandler');
const { addPlayerXP } = require('../utils/levelSystem');

/**
 * Masa oyunu tamamlandığında XP ve rozet sayacı dağıtımı:
 * - Masada en az 2 gerçek insan yoksa XP ve rozet sayacı İŞLEME ALINMAZ.
 * - Gerçek katılımcıların her biri için uData.gamerGamesCount artırılır.
 * - XP Dağıtımı:
 *   - batak, okey, okey101, dostkazigi: Kazanan 15 XP, Kaybeden 6 XP
 *   - chess, tavla, billiard: Kazanan 8 XP, Kaybeden 4 XP
 *   - xox, amiral: Kazanan 2 XP, Kaybeden 1 XP
 * - addPlayerXP(io, players, socketId, uData, xp, 'masa_oyunu') çağrılır.
 */
function handleTableGameEndXP(io, players, gameType, playerParticipants, winnerIdentifiers = []) {
    if (!playerParticipants || !Array.isArray(playerParticipants) || playerParticipants.length === 0) return;

    // Bot Kontrolü
    const isBot = (p) => {
        if (!p) return true;
        const pid = typeof p === 'string' ? p : (p.socketId || p.pid || p.id);
        const prof = typeof p === 'object' ? p : null;
        const name = (prof && prof.name) || (players && pid && players[pid] && players[pid].name) || '';
        return !pid || pid.startsWith('bot_') || (prof && prof.isBot) || name.startsWith('🤖') || name.includes('🤖');
    };

    const realHumans = playerParticipants.filter(p => !isBot(p));
    if (realHumans.length < 2) {
        // Masada en az 2 gerçek insan yoksa XP ve rozet sayacı işleme alınmaz!
        return;
    }

    const winners = Array.isArray(winnerIdentifiers) ? winnerIdentifiers : [winnerIdentifiers];

    realHumans.forEach(p => {
        const socketId = typeof p === 'string' ? p : (p.socketId || p.pid || p.id);
        const name = (typeof p === 'object' && p.name) || (players && socketId && players[socketId] && players[socketId].name) || (typeof p === 'string' ? p : '');
        const uKey = dataManager.findUserKey(name) || name;
        const uData = (uKey && dataManager.persistentData.users[uKey]);
        if (!uData) return;

        // Rozet kontrolü ve senkronizasyonu
        if (typeof dataManager.checkAndAwardBadgeLevelUp === 'function') {
            dataManager.checkAndAwardBadgeLevelUp(name, 'gamer');
        }
        if (players && socketId && players[socketId]) {
            players[socketId].gamerGamesCount = uData.gamerGamesCount;
        }

        // Kazanan tespiti
        const isWinner = winners.some(w => {
            if (!w) return false;
            if (typeof w === 'string') {
                return w === socketId || w.toLowerCase() === name.toLowerCase();
            }
            if (typeof w === 'object') {
                return (w.socketId && w.socketId === socketId) || (w.name && w.name.toLowerCase() === name.toLowerCase());
            }
            return false;
        });

        // XP Puanlaması
        let xp = 0;
        const g = (gameType || '').toLowerCase();
        if (['batak', 'okey', 'okey101', 'dostkazigi'].includes(g)) {
            xp = isWinner ? 15 : 6;
        } else if (['chess', 'tavla', 'billiard'].includes(g)) {
            xp = isWinner ? 8 : 4;
        } else if (['xox', 'amiral', 'amiralbatti'].includes(g)) {
            xp = isWinner ? 2 : 1;
        } else {
            xp = isWinner ? 8 : 4;
        }

        addPlayerXP(io, players, socketId, uData, xp, 'masa_oyunu');
    });

    dataManager.savePersistentData();
}

// Ücretsiz iki kişilik oyunu bitirir ve masayı kapatır
function closeFreeDuel(io, players, gid, g, sid, pName) {
    const activeGames = gameCoordinator.getActiveGames();
    clearDuelHold(g);
    if (g.voidHandVote) {
        gameCoordinator.cancelVoidHandVote(g, `⚠️ ${pName} masadan ayrıldığı için oylama iptal edildi.`, io, players);
    }

    // Zamanlayıcıları temizle
    if (gameCoordinator.billiardBotTimers && gameCoordinator.billiardBotTimers[gid]) {
        clearTimeout(gameCoordinator.billiardBotTimers[gid]);
        delete gameCoordinator.billiardBotTimers[gid];
    }
    if (gameCoordinator.xoxBotTimers && gameCoordinator.xoxBotTimers[gid]) {
        clearTimeout(gameCoordinator.xoxBotTimers[gid]);
        delete gameCoordinator.xoxBotTimers[gid];
    }
    if (gameCoordinator.amiralBotTimers && gameCoordinator.amiralBotTimers[gid]) {
        clearTimeout(gameCoordinator.amiralBotTimers[gid]);
        delete gameCoordinator.amiralBotTimers[gid];
    }
    if (gameCoordinator.tavlaBotTimers && gameCoordinator.tavlaBotTimers[gid]) {
        clearTimeout(gameCoordinator.tavlaBotTimers[gid]);
        delete gameCoordinator.tavlaBotTimers[gid];
    }
    if (gameCoordinator.clearChessTimers) {
        gameCoordinator.clearChessTimers(gid);
    }
    if (gameCoordinator.tableCleanupTimers && gameCoordinator.tableCleanupTimers[gid]) {
        clearTimeout(gameCoordinator.tableCleanupTimers[gid]);
        delete gameCoordinator.tableCleanupTimers[gid];
    }

    // Kalan rakibe bildirim gönder ve masasını sıfırla
    g.players.forEach(pid => {
        if (pid !== sid && !pid.startsWith('bot_')) {
            io.to(pid).emit('opponentLeft', { message: "Rakip masadan ayrıldı", tableId: gid });
            io.to(pid).emit('systemMessage', `⚠️ Rakip masadan ayrıldı.`);
            io.to(pid).emit('tableLeft');
        }
    });

    if (g.spectators) {
        g.spectators.forEach(specId => {
            io.to(specId).emit('systemMessage', `⚠️ Oyunculardan biri masadan ayrıldığı için oyun sonlandırıldı.`);
            io.to(specId).emit('tableLeft');
        });
    }

    if (g && g.players) {
        g.players.forEach(pid => {
            if (typeof pid === 'string' && pid.startsWith('bot_') && players[pid]) {
                delete players[pid];
            }
        });
    }
    delete activeGames[gid];
    tableManager.closeTable(gid, players);
    io.emit('tableClosed', { tableId: gid });
}

const DUEL_RECONNECT_MS = 30000;

function clearDuelHold(g) {
    if (!g || !g.duelHold) return;
    clearTimeout(g.duelHold.timer);
    delete g.duelHold;
}

// Ücretsiz iki kişilik oyunda bağlantı kopunca koltuğu 30 sn tutar; dönüş acceptReconnect ile olur
function holdDuelForReconnect(io, players, gid, g, sid, pName) {
    if (g.voidHandVote) {
        gameCoordinator.cancelVoidHandVote(g, `⚠️ ${pName} bağlantısı koptuğu için oylama iptal edildi.`, io, players);
    }
    if (!g.disconnectedPlayers) g.disconnectedPlayers = {};
    g.disconnectedPlayers[sid] = { name: pName, seatIndex: g.players.indexOf(sid) };

    const timer = setTimeout(() => {
        if (gameCoordinator.getActiveGame(gid) === g && g.duelHold) closeFreeDuel(io, players, gid, g, sid, pName);
    }, DUEL_RECONNECT_MS);
    if (timer.unref) timer.unref();
    g.duelHold = { timer, name: pName, until: Date.now() + DUEL_RECONNECT_MS };

    [...g.players.filter(pid => pid !== sid && !pid.startsWith('bot_')), ...(g.spectators || [])].forEach(id => {
        io.to(id).emit('duelHold', { tableId: gid, name: pName, waitMs: DUEL_RECONNECT_MS });
    });
}

// YARDIMCI: Oyuncuyu mevcut tüm lobi ve masalardan temizce çıkarma (Aynı anda 2 masaya girmeyi 100% önler)
function handlePlayerLeaveTable(io, players, targetSocket, silent = false, { dropped = false } = {}) {
    if (!targetSocket) return;
    let heldTableId = null;
    let sid = targetSocket.id;
    let pName = players[sid] ? players[sid].name : "Oyuncu";
    let activeGames = gameCoordinator.getActiveGames();
    let tables = tableManager.getTables();

    for (let gid in activeGames) {
        let g = activeGames[gid];
        if (g && g.players && g.players.includes(sid)) {
            let isDuel = (g.players && g.players.length === 2) || (tables[gid] && tables[gid].min === 2) || gid.startsWith('xox') || gid.startsWith('amiral') || gid.startsWith('chess') || gid.startsWith('tavla') || gid.startsWith('billiard');

            let isPaidGame = (g.bet && g.bet > 0) || (g.pot && g.pot > 0);

            if (isDuel && !isPaidGame) {
                // Bağlantısı kopan oyuncu dönebilsin diye oyun kısa süre bekletilir; bilerek ayrılan için oyun hemen biter
                if (dropped && !g.gameOver && g.phase !== 'game_over' && !g.duelHold) {
                    holdDuelForReconnect(io, players, gid, g, sid, pName);
                    heldTableId = gid;
                } else {
                    closeFreeDuel(io, players, gid, g, sid, pName);
                }
            } else {
                // ÜCRETLİ OYUNLAR (2, 3 veya 4 kişilik) ve 3-4 KİŞİLİK OYUNLAR:
                // Bir oyuncu çıktığında para ödenmiş olduğu için oyun bitmez, yerini anında bota devreder!
                if (g.voidHandVote) {
                    gameCoordinator.cancelVoidHandVote(g, `⚠️ ${pName} masadan ayrıldığı için el bozma oylaması iptal edildi.`, io, players);
                }
                if (!g.disconnectedPlayers) g.disconnectedPlayers = {};
                let seatIdx = g.players.indexOf(sid);
                g.disconnectedPlayers[sid] = {
                    name: pName,
                    seatIndex: seatIdx
                };

                let remainingHumans = g.players.filter(pid => pid !== sid && !pid.startsWith('bot_') && (!g.disconnectedPlayers || !g.disconnectedPlayers[pid]));
                if (remainingHumans.length === 0) {
                    // Masada hiç gerçek oyuncu kalmadıysa masayı temizle ve kapat
                    if (gameCoordinator.okey101AfkTimers && gameCoordinator.okey101AfkTimers[gid]) {
                        clearTimeout(gameCoordinator.okey101AfkTimers[gid]);
                        delete gameCoordinator.okey101AfkTimers[gid];
                    }
                    if (gameCoordinator.batakAfkTimers && gameCoordinator.batakAfkTimers[gid]) {
                        clearTimeout(gameCoordinator.batakAfkTimers[gid]);
                        delete gameCoordinator.batakAfkTimers[gid];
                    }
                    if (gameCoordinator.dostKazigiAfkTimers && gameCoordinator.dostKazigiAfkTimers[gid]) {
                        clearTimeout(gameCoordinator.dostKazigiAfkTimers[gid]);
                        delete gameCoordinator.dostKazigiAfkTimers[gid];
                    }
                    if (gameCoordinator.billiardBotTimers && gameCoordinator.billiardBotTimers[gid]) {
                        clearTimeout(gameCoordinator.billiardBotTimers[gid]);
                        delete gameCoordinator.billiardBotTimers[gid];
                    }
                    if (gameCoordinator.xoxBotTimers && gameCoordinator.xoxBotTimers[gid]) {
                        clearTimeout(gameCoordinator.xoxBotTimers[gid]);
                        delete gameCoordinator.xoxBotTimers[gid];
                    }
                    if (gameCoordinator.amiralBotTimers && gameCoordinator.amiralBotTimers[gid]) {
                        clearTimeout(gameCoordinator.amiralBotTimers[gid]);
                        delete gameCoordinator.amiralBotTimers[gid];
                    }
                    if (gameCoordinator.tavlaBotTimers && gameCoordinator.tavlaBotTimers[gid]) {
                        clearTimeout(gameCoordinator.tavlaBotTimers[gid]);
                        delete gameCoordinator.tavlaBotTimers[gid];
                    }
                    if (gameCoordinator.clearChessTimers) {
                        gameCoordinator.clearChessTimers(gid);
                    }
                    if (gameCoordinator.tableCleanupTimers && gameCoordinator.tableCleanupTimers[gid]) {
                        clearTimeout(gameCoordinator.tableCleanupTimers[gid]);
                        delete gameCoordinator.tableCleanupTimers[gid];
                    }
                    if (g && g.players) {
                        g.players.forEach(pid => {
                            if (typeof pid === 'string' && pid.startsWith('bot_') && players[pid]) {
                                delete players[pid];
                            }
                        });
                    }
                    delete activeGames[gid];
                    tableManager.closeTable(gid, players);
                    io.emit('tableClosed', { tableId: gid });
                } else {
                    // Masada hala en az bir aktif insan oyuncu var -> ayrılan oyuncunun yerini BOT devralır
                    let botId = `bot_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
                    let botNames = ["Ahmet Dayı", "Mehmet Emmi", "Hüseyin Dayı", "Ali", "Can", "Burak", "Kıvrak", "Kadir", "Cemil"];
                    let botName = "🤖 " + botNames[Math.floor(Math.random() * botNames.length)];

                    players[botId] = {
                        name: botName,
                        isBot: true,
                        color: '#38bdf8',
                        skinColor: '#ffe0bd',
                        gender: 'male',
                        money: 99999,
                        room: 'kafe'
                    };

                    // Koltuktaki tüm oyun durumunu (kart, skor, ceza, renk, yazboz...) bota aktar
                    transferSeat(g, sid, botId, {
                        name: botName,
                        color: '#38bdf8',
                        isBot: true,
                        replacedName: pName // Asıl oyuncu geri dönerse koltuğunu tanıyabilmek için
                    }, tables[gid]);

                    let potTotal = g.pot || ((g.bet || 0) * (g.players ? g.players.length : 2));
                    let leaveNotice = isPaidGame
                        ? `⚠️ ${pName} oyundan ayrıldı, yerini ${botName} devraldı. Bahis potu (${potTotal} TL) geçerlidir, oyun devam ediyor!`
                        : `⚠️ ${pName} masadan ayrıldı, yerine ${botName} eklendi.`;

                    g.players.forEach(pid => {
                        if (pid !== sid && !pid.startsWith('bot_')) {
                            io.to(pid).emit('systemMessage', leaveNotice);
                        }
                    });
                    if (g.spectators) {
                        g.spectators.forEach(specId => io.to(specId).emit('systemMessage', leaveNotice));
                    }

                    // Oyun türüne göre güncelleme ve bot sırası tetikleme
                    if (gid.startsWith('batak')) {
                        gameCoordinator.sendBatakUpdate(g, io, players);
                        if (g.players[g.turnIndex] === botId) {
                            gameCoordinator.startBatakAfkTimer(g, io, players);
                        }
                    } else if (gid.startsWith('okey101')) {
                        gameCoordinator.sendOkey101Update(g, io, players);
                        if (g.players[g.turnIndex] === botId) {
                            gameCoordinator.startOkey101AfkTimer(g, io, players);
                        }
                    } else if (gid.startsWith('dost_kazigi')) {
                        gameCoordinator.sendDostKazigiUpdate(g, io, players);
                        if (g.players[g.turnIndex] === botId) {
                            gameCoordinator.startDostKazigiAfkTimer(g, io, players);
                        }
                    } else if (gid.startsWith('tavla')) {
                        gameCoordinator.sendTavlaUpdate(g, io);
                    } else if (gid.startsWith('xox')) {
                        gameCoordinator.sendXoxUpdate(g, io);
                    } else if (gid.startsWith('amiral')) {
                        // Gemiler henüz yerleştirilmemişse bot kendi donanmasını kurup hazır olur (yoksa oyun başlamazdı)
                        if (!g.gameOver && g.ready && !g.ready[botId]) {
                            const fleet = gameCoordinator.amiralEngine.generateRandomFleet();
                            gameCoordinator.amiralEngine.setPlayerFleet(g, botId, fleet.ships, fleet.grid);
                        }
                        gameCoordinator.sendAmiralUpdate(g, io);
                    } else if (gid.startsWith('chess')) {
                        gameCoordinator.sendChessUpdate(g, io);
                    } else if (gid.startsWith('billiard')) {
                        // Bilardo güncellemesini 30 ms'lik fizik döngüsü zaten herkese gönderir
                    }

                    // Oyun bitmişse yeni bot rövanşa otomatik "evet" der (yoksa oylama sonsuza dek beklerdi)
                    const rematchByPrefix = {
                        batak: gameCoordinator.handleBatakVoteRematch,
                        billiard: gameCoordinator.handleBilliardVoteRematch,
                        xox: gameCoordinator.handleXoxVoteRematch,
                        amiral: gameCoordinator.handleAmiralVoteRematch,
                        chess: gameCoordinator.handleChessVoteRematch,
                        dost_kazigi: gameCoordinator.handleDostKazigiVoteRematch
                    };
                    const rematchKey = Object.keys(rematchByPrefix).find(prefix => gid.startsWith(prefix));
                    if (rematchKey && (g.setEnded || g.gameOver || g.phase === 'game_over')) {
                        setTimeout(() => {
                            if (activeGames[gid] === g && g.players.includes(botId)) {
                                rematchByPrefix[rematchKey](g, botId, true, io, players);
                            }
                        }, 1500);
                    }
                }
            }
        }
    }

    // İzleyicilikten çıkış
    for (let gid in activeGames) {
        let g = activeGames[gid];
        if (g && g.spectators) {
            g.spectators = g.spectators.filter(specId => specId !== sid);
        }
    }

    // Lobiden çıkış
    let affected = tableManager.removePlayerFromLobbies(sid, heldTableId);
    affected.forEach(t => {
        let isDuelTable = t.min === 2 || ['xox', 'amiral', 'chess', 'tavla', 'billiard'].includes(t.baseType);
        if (isDuelTable) {
            t.players.forEach(pid => {
                if (!pid.startsWith('bot_')) {
                    io.to(pid).emit('opponentLeft', { message: "Rakip masadan ayrıldı", tableId: t.id });
                    io.to(pid).emit('systemMessage', `⚠️ Rakip masadan ayrıldı.`);
                    io.to(pid).emit('tableLeft');
                }
            });
            tableManager.closeTable(t.id, players);
            io.emit('tableClosed', { tableId: t.id });
        } else if (t.players.every(pid => pid.startsWith('bot_'))) {
            // Lobi boşaldıysa ya da yalnızca botlar kaldıysa masayı kapat
            // (açık kalırsa kurucusu "zaten açık bir masanız var" uyarısıyla yeni masa açamaz)
            tableManager.closeTable(t.id, players);
            io.emit('tableClosed', { tableId: t.id });
        } else {
            if (t.players.length > 0 && (!t.bet || t.bet === 0)) {
                let res = tableManager.addBotToTable(t.id, activeGames, players);
                if (res && res.success) {
                    t.players.forEach(pid => {
                        if (!pid.startsWith('bot_')) {
                            io.to(pid).emit('systemMessage', `⚠️ ${pName} lobiden ayrıldı, yerine ${res.botName} eklendi.`);
                        }
                    });
                    if (res.isFull) {
                        gameCoordinator.startGameForTable(t.id, t, "kafe", io, players);
                    }
                }
            }
            t.players.forEach(pid => io.to(pid).emit('updateTableLobby', { name: t.name, count: t.players.length, min: t.min, tableId: t.id, bet: t.bet || 0 }));
        }
    });

    if (!silent) {
        targetSocket.emit('tableLeft');
    }
}

function registerGameActionHandlers(io, socket, players) {
    const leaveTable = (target = socket, silent = false) => handlePlayerLeaveTable(io, players, target, silent);

    // Koltuk el değiştirince eski kimliğe bağlı sıra zamanlayıcısını yeni oyuncu için yeniden kur
    const restartTurnTimer = (game, tableId) => {
        if (tableId.startsWith('batak')) gameCoordinator.startBatakAfkTimer(game, io, players);
        else if (tableId.startsWith('okey101')) gameCoordinator.startOkey101AfkTimer(game, io, players);
        else if (tableId.startsWith('dost_kazigi')) gameCoordinator.startDostKazigiAfkTimer(game, io, players);
    };

    // 1. MASA SEÇENEKLERİ SORGULAMA
    socket.on('requestTableOptions', (baseType) => {
        if (!players[socket.id]) return;
        let res = tableManager.getTableOptionsList(baseType, gameCoordinator.getActiveGames(), players);
        if (res) {
            socket.emit('tableOptionsModal', res);
        }
    });

    // TEST & ROZET İLERLEME SİMÜLASYONU (YALNIZCA ADMİN)
    socket.on('devSimulateBadgeProgress', (data) => {
        if (!players[socket.id] || !data) return;
        const targetUser = players[socket.id].name;
        if (!dataManager.isUserAdmin(targetUser)) {
            socket.emit('gameError', 'Bu işlem için sadece yönetici (admin) yetkisi gerekiyor!');
            return;
        }
        const badgeKey = data.badgeKey || 'botanic';
        const amount = Math.max(1, Math.min(1000, parseInt(data.amount, 10) || 1));
        dataManager.recordGamePlayed(targetUser, badgeKey, amount);
    });

    // 2. MASAYA OTURMA
    socket.on('joinTable', (tableId) => {
        if (!players[socket.id]) return;
        let table = tableManager.getTable(tableId);
        let room = players[socket.id].room;
        if (!table) return;

        // Eğer zaten bu masadaysa mükerrer işlem yapma
        if (table.players.includes(socket.id)) return;

        if (gameCoordinator.getActiveGame(tableId)) {
            socket.emit('gameError', "Bu masada şu anda oyun oynanıyor! İzlemek veya boş koltuk varsa devralmak için masa menüsünü kullanın.");
            return;
        }

        let requiredBet = table.bet || 0;
        if (requiredBet > 0) {
            const uKey = (dataManager.findUserKey ? dataManager.findUserKey(players[socket.id].name) : null) || players[socket.id].name;
            const uData = dataManager.persistentData.users[uKey];
            if (!canPlayBetGame(uData)) {
                socket.emit('gameError', `🎮 ${BET_GAME_LEVEL_MESSAGE}`);
                return;
            }
            const curMoney = Number.isFinite(Number(uData?.money)) ? Number(uData.money) : (players[socket.id].money || 0);
            if (curMoney < requiredBet) {
                socket.emit('gameError', `Yetersiz bakiye! Bu masanın bahsi ${requiredBet} TL, sizin bakiyeniz: ${curMoney} TL.`);
                return;
            }
        }

        if (table.players.length >= table.min) {
            socket.emit('gameError', "Bu masa dolu!");
            return;
        }

        // Koşullar uygun: ancak şimdi önceki masadan/lobiden ayrıl (geçersiz istek oyuncuyu masasından etmesin)
        leaveTable(socket, true);

        if (!table.players.includes(socket.id) && table.players.length < table.min) {
            table.players.push(socket.id);

            table.players.forEach(pid => {
                io.to(pid).emit('updateTableLobby', { name: table.name, count: table.players.length, min: table.min, tableId: tableId, bet: requiredBet });
            });

            if (table.players.length === table.min) {
                gameCoordinator.startGameForTable(tableId, table, room, io, players);
            }
        }
    });

    // 3. BOT EKLEME
    socket.on('addBotToTable', (tableId) => {
        if (!players[socket.id]) return;
        let res = tableManager.addBotToTable(tableId, gameCoordinator.getActiveGames(), players);
        if (!res.success) {
            socket.emit('gameError', res.message);
            return;
        }

        let table = res.table;
        tableId = table.id; // İstemci oyun türü de gönderebilir; gerçek masa kimliğini kullan
        table.players.forEach(pid => {
            io.to(pid).emit('updateTableLobby', { name: table.name, count: table.players.length, min: table.min, tableId: tableId, bet: table.bet || 0 });
        });

        let curRoom = players[socket.id]?.room || "kafe";
        io.to(curRoom).emit('systemMessage', `🤖 ${res.botName} masaya katıldı!`);

        if (res.isFull) {
            gameCoordinator.startGameForTable(tableId, table, curRoom, io, players);
        }
    });

    // 4. YENİ MASA AÇMA (Spam Korumalı & Tekil Kurucu Limiti)
    socket.on('createNewTable', (payload) => {
        if (!players[socket.id]) return;
        const p = players[socket.id];
        const reqBet = Math.max(0, Math.min(5000, parseInt(payload?.bet, 10) || 0));
        if (reqBet > 0) {
            const uKey = (dataManager.findUserKey ? dataManager.findUserKey(p.name) : null) || p.name;
            const uData = dataManager.persistentData.users[uKey];
            if (!canPlayBetGame(uData)) {
                socket.emit('gameError', `🎮 ${BET_GAME_LEVEL_MESSAGE}`);
                return;
            }
            const curMoney = Number.isFinite(Number(uData?.money)) ? Number(uData.money) : 0;
            if (curMoney < reqBet) {
                socket.emit('gameError', `Yetersiz bakiye! ${reqBet} TL bahisli masa açmak için en az ${reqBet} TL gereklidir (Mevcut: ${curMoney} TL).`);
                return;
            }
        }
        const creator = {
            socketId: socket.id,
            userId: p.name || socket.id,
            name: p.name || 'Oyuncu'
        };

        // Önce aynı oyun türünde zaten açık masa olup olmadığını kontrol et
        let res = tableManager.createNewTable(payload, gameCoordinator.getActiveGames(), creator);
        if (!res.success) {
            socket.emit('gameError', res.message);
            socket.emit('tableCreateError', { 
                message: res.message, 
                baseType: payload?.baseType,
                code: res.code || 'TABLE_CREATE_ERROR'
            });
            return;
        }

        // Başarılıysa önceki masasından temizce ayrıl
        leaveTable(socket, true);

        let table = res.table;
        table.players.push(socket.id);

        let curRoom = players[socket.id]?.room || "kafe";
        socket.emit('updateTableLobby', {
            name: table.name,
            count: 1,
            min: table.min,
            tableId: table.id,
            bet: table.bet,
            mode: table.mode
        });
        io.to(curRoom).emit('systemMessage', `📢 ${players[socket.id].name} yeni bir ${table.name} masası açtı!`);
    });

    // 4.1. MASA KAPATMA (Manuel, Kurucu veya Katılımcı İsteği)
    socket.on('closeTable', (data) => {
        let tableId = typeof data === 'object' ? data?.tableId : data;
        if (!tableId || !players[socket.id]) return;
        let table = tableManager.getTable(tableId);
        let game = gameCoordinator.getActiveGame(tableId);
        if (!table && !game) return;

        let isOwner = (
            (table && (
                table.creatorId === socket.id ||
                (table.creatorUserId && String(table.creatorUserId).toLowerCase() === String(players[socket.id].name).toLowerCase())
            )) ||
            players[socket.id].isAdmin
        );

        let isDuel = (
            (game && (game.players.length === 2 || game.tableId?.startsWith('xox') || game.tableId?.startsWith('amiral') || game.tableId?.startsWith('chess') || game.tableId?.startsWith('tavla') || game.tableId?.startsWith('billiard'))) ||
            (table && (table.min === 2 || ['xox', 'amiral', 'chess', 'tavla', 'billiard'].includes(table.baseType) || table.id?.startsWith('xox') || table.id?.startsWith('amiral') || table.id?.startsWith('chess') || table.id?.startsWith('tavla') || table.id?.startsWith('billiard')))
        );

        let isParticipant = (
            (table && table.players && table.players.includes(socket.id)) ||
            (game && game.players && game.players.includes(socket.id))
        );

        // Aktif devam eden bir oyun varken masayı silmek yerine yalnızca ayrılma işlemi yap
        if (game && !game.gameOver && game.phase !== 'game_over' && !players[socket.id].isAdmin) {
            if (isParticipant) handlePlayerLeaveTable(io, players, socket, false);
            return;
        }
        if (isOwner || (isDuel && isParticipant)) {
            handlePlayerLeaveTable(io, players, socket, false);
            tableManager.closeTable(tableId, players);
            io.emit('tableClosed', { tableId });
            socket.emit('systemMessage', `Masa başarıyla kapatıldı.`);
        } else if (isParticipant) {
            handlePlayerLeaveTable(io, players, socket, false);
        }
    });

    // 5. OYUNU İZLE
    socket.on('spectateTable', (tableId) => {
        if (!players[socket.id] || typeof tableId !== 'string') return;
        let game = gameCoordinator.getActiveGame(tableId);
        if (!game) {
            socket.emit('gameError', "Bu masada şu anda izlenebilecek bir oyun yok.");
            return;
        }
        if (game.players.includes(socket.id)) {
            socket.emit('gameError', "Zaten bu masada oynuyorsunuz!");
            return;
        }
        leaveTable(socket, true);

        if (!game.spectators) game.spectators = [];
        if (!game.spectators.includes(socket.id)) game.spectators.push(socket.id);

        let gameType = tableId.startsWith('billiard') ? 'billiard' : (tableId.startsWith('chess') ? 'chess' : (tableId.startsWith('tavla') ? 'tavla' : (tableId.startsWith('okey101') ? 'okey101' : (tableId.startsWith('xox') ? 'xox' : (tableId.startsWith('amiral') ? 'amiral' : (tableId.startsWith('dost_kazigi') ? 'dost_kazigi' : 'batak'))))));
        socket.emit('startGame', gameType);

        if (gameType === 'batak') {
            gameCoordinator.sendBatakUpdate(game, io, players);
        } else if (gameType === 'dost_kazigi') {
            gameCoordinator.sendDostKazigiUpdate(game, io, players);
        } else if (gameType === 'billiard') {
            socket.emit('billiardUpdate', {
                balls: game.balls,
                turnIndex: game.turnIndex,
                players: game.players,
                playerSuits: game.playerSuits,
                playerProfiles: game.playerProfiles || {},
                ballInHand: game.ballInHand,
                winner: game.winner,
                gameOver: game.gameOver,
                isSpectator: true,
                tableId: game.tableId,
                turnTimeout: 30,
                disconnectedPlayers: game.disconnectedPlayers || {}
            });
        } else if (gameType === 'tavla') {
            gameCoordinator.sendTavlaUpdate(game, io);
        } else if (gameType === 'okey101') {
            gameCoordinator.sendOkey101Update(game, io, players);
        } else if (gameType === 'xox') {
            gameCoordinator.sendXoxUpdate(game, io);
        } else if (gameType === 'amiral') {
            gameCoordinator.sendAmiralUpdate(game, io);
        } else if (gameType === 'chess') {
            gameCoordinator.sendChessUpdate(game, io);
        }

        io.to(tableId).emit('systemMessage', `👁️ ${players[socket.id]?.name || "Biri"} masayı izlemeye başladı.`);
    });

    // 6. MASA REAKSİYONU
    socket.on('tableReaction', (data) => {
        if (!players[socket.id] || !data || typeof data.tableId !== 'string') return;
        if (!checkRateLimit(socket, 'tableReaction', 5, 3000)) return;
        let tableId = data.tableId;
        let game = gameCoordinator.getActiveGame(tableId);
        if (game && (game.players.includes(socket.id) || (game.spectators && game.spectators.includes(socket.id)))) {
            let senderName = players[socket.id]?.name || "Biri";
            let reactionObj = { sender: senderName, text: dataManager.sanitizeString(String(data.reaction || ''), 50) };
            game.players.forEach(pid => io.to(pid).emit('showReaction', reactionObj));
            if (game.spectators) {
                game.spectators.forEach(sid => io.to(sid).emit('showReaction', reactionObj));
            }
        }
    });

    // 7. MASA OYUNLARI HAMLELERİ (src/handlers/boardGameActionHandler.js)
    // Batak, Dost Kazığı, Bilardo, Tavla, XOX, Amiral Battı, Satranç, 101 Okey
    registerBoardGameActionHandlers(io, socket, players);

    socket.on('assignBotToVacantSeat', (data) => {
        if (!players[socket.id]) return;
        let instance = gameCoordinator.getOkey101Instance(socket.id);
        if (instance && instance.game) {
            let targetPid = data ? data.targetPlayerId : null;
            let game = instance.game;
            let dPlayers = game.disconnectedPlayers || {};
            let seatIdx = -1;
            if (targetPid && dPlayers[targetPid]) {
                seatIdx = dPlayers[targetPid].seatIndex;
            } else if (data && data.seatIndex !== undefined) {
                const candidateIdx = parseInt(data.seatIndex, 10);
                const candidatePid = (Number.isInteger(candidateIdx) && candidateIdx >= 0 && candidateIdx < game.players.length) ? game.players[candidateIdx] : null;
                if (candidatePid && dPlayers[candidatePid]) {
                    seatIdx = candidateIdx;
                    targetPid = candidatePid;
                }
            } else {
                let firstDPid = Object.keys(dPlayers)[0];
                if (firstDPid) {
                    targetPid = firstDPid;
                    seatIdx = dPlayers[firstDPid].seatIndex;
                }
            }

            if (seatIdx !== -1 && seatIdx >= 0 && seatIdx < game.players.length && targetPid && dPlayers[targetPid]) {
                let botId = `bot_${Date.now()}_${Math.floor(Math.random()*1000)}`;
                let botNames = [
                    "🤖 Çaycı İsmail", "🤖 Mahmut Emmi", "🤖 Dayı Recep", "🤖 Berber Niyazi", 
                    "🤖 Muhtar Remzi", "🤖 Kasap Şevket", "🤖 Kahveci Veli", "🤖 Taksici Hayri"
                ];
                let usedNames = Object.values(game.playerProfiles || {}).map(p => p.name);
                let available = botNames.filter(n => !usedNames.includes(n));
                let botName = available.length > 0 ? available[Math.floor(Math.random()*available.length)] : `🤖 Bot ${Math.floor(Math.random()*90)+10}`;

                transferSeat(game, targetPid, botId, {
                    name: botName,
                    isBot: true,
                    color: "#8b5cf6",
                    replacedName: dPlayers[targetPid].name
                }, tableManager.getTable(game.tableId));

                players[botId] = {
                    name: botName,
                    isBot: true,
                    color: "#8b5cf6"
                };

                let alertMsg = `🤖 Boş koltuğu ${botName} devraldı ve oyuna dahil oldu!`;
                game.players.forEach(pid => io.to(pid).emit('systemMessage', alertMsg));
                if (game.spectators) game.spectators.forEach(sid => io.to(sid).emit('systemMessage', alertMsg));

                gameCoordinator.sendOkey101Update(game, io, players);

                // Eğer sıra bottaysa hemen hamle zamanlayıcısını tetikle
                if (game.players[game.turnIndex] === botId) {
                    gameCoordinator.startOkey101AfkTimer(game, io, players);
                }
            }
        }
    });

    // 11. MASADAN AYRILMA (LEAVE TABLE)
    socket.on('leaveTable', () => {
        leaveTable(socket, false);
    });

    // 12. RECONNECT (Kendi Eski Koltuğuna Geri Dönüş)
    socket.on('acceptReconnect', (tableId) => {
        if (typeof tableId === 'object' && tableId !== null) tableId = tableId.tableId;
        let game = gameCoordinator.getActiveGame(tableId);
        if (!players[socket.id]) return;
        if (!game) {
            socket.emit('gameError', 'Bu masa artık açık değil.');
            return;
        }

        if (game.players.includes(socket.id)) return; // Zaten koltuğunda

        const displayName = players[socket.id].name;
        const myName = displayName.toLowerCase();
        const sameName = (n) => typeof n === 'string' && n.toLowerCase() === myName;

        // Koltuk ya "bağlantısı koptu" olarak bekliyordur ya da ayrılınca yerine bot geçmiştir
        let oldPid = Object.keys(game.disconnectedPlayers || {}).find(pid => sameName(game.disconnectedPlayers[pid]?.name))
            || game.players.find(pid => game.playerProfiles?.[pid]?.isBot && sameName(game.playerProfiles[pid].replacedName));

        if (!oldPid || !game.players.includes(oldPid)) {
            socket.emit('gameError', "Eski koltuğunuz artık mevcut değil veya başka biri devraldı.");
            return;
        }

        // Başka bir masada ya da lobideyse önce oradan ayrıl
        leaveTable(socket, true);
        if (gameCoordinator.getActiveGame(tableId) !== game || !game.players.includes(oldPid)) return;

        gameCoordinator.clearTableCleanupTimer(tableId);

        // Kullanıcı masadan düştüğünde geri geldiğinde tekrar para vermesin:
        if (!game.paidPlayers) game.paidPlayers = {};
        game.paidPlayers[myName] = true;

        transferSeat(game, oldPid, socket.id, {
            name: displayName,
            color: players[socket.id].color || "#fff",
            isBot: false
        }, tableManager.getTable(tableId));
        if (oldPid.startsWith('bot_')) delete players[oldPid];
        if (game.duelHold && Object.keys(game.disconnectedPlayers || {}).length === 0) {
            clearDuelHold(game);
            [...game.players, ...(game.spectators || [])].forEach(id => io.to(id).emit('duelHoldEnd', { tableId }));
        }
        restartTurnTimer(game, tableId);

        let gameType = tableId.startsWith('billiard') ? 'billiard' : (tableId.startsWith('chess') ? 'chess' : (tableId.startsWith('tavla') ? 'tavla' : (tableId.startsWith('okey101') ? 'okey101' : (tableId.startsWith('xox') ? 'xox' : (tableId.startsWith('amiral') ? 'amiral' : (tableId.startsWith('dost_kazigi') ? 'dost_kazigi' : 'batak'))))));
        socket.emit('startGame', gameType);

        if (gameType === 'batak') {
            gameCoordinator.sendBatakUpdate(game, io, players);
        } else if (gameType === 'tavla') {
            gameCoordinator.sendTavlaUpdate(game, io);
        } else if (gameType === 'okey101') {
            gameCoordinator.sendOkey101Update(game, io, players);
        } else if (gameType === 'xox') {
            gameCoordinator.sendXoxUpdate(game, io);
        } else if (gameType === 'amiral') {
            gameCoordinator.sendAmiralUpdate(game, io);
        } else if (gameType === 'chess') {
            gameCoordinator.sendChessUpdate(game, io);
        } else if (gameType === 'dost_kazigi') {
            gameCoordinator.sendDostKazigiUpdate(game, io, players);
        } else if (gameType === 'billiard') {
            socket.emit('billiardUpdate', {
                balls: game.balls,
                turnIndex: game.turnIndex,
                players: game.players,
                playerSuits: game.playerSuits,
                playerProfiles: game.playerProfiles || {},
                ballInHand: game.ballInHand,
                winner: game.winner,
                gameOver: game.gameOver,
                tableId: game.tableId,
                turnTimeout: 30,
                disconnectedPlayers: game.disconnectedPlayers || {}
            });
        }

        game.players.forEach(pid => {
            if (pid !== socket.id) io.to(pid).emit('systemMessage', `✅ ${players[socket.id].name} masaya geri döndü, oyun devam ediyor!`);
        });
    });

    socket.on('declineReconnect', (tableId) => {
        let game = gameCoordinator.getActiveGame(tableId);
        if (game && players[socket.id]) {
            let myName = players[socket.id].name;
            game.players.forEach(pid => {
                if (pid !== socket.id) io.to(pid).emit('systemMessage', `ℹ️ ${myName} masaya dönmedi.`);
            });
            const heldPid = game.duelHold && Object.keys(game.disconnectedPlayers || {}).find(pid => game.disconnectedPlayers[pid]?.name === myName);
            if (heldPid) closeFreeDuel(io, players, tableId, game, heldPid, myName);
        }
    });

    // 13. BOŞALAN VEYA BOT KOLTUĞU DEVRALMA (Bot Yerine Otur)
    socket.on('takeoverSeat', (data) => {
        if (!data || !data.tableId || !players[socket.id]) return;
        let tableId = data.tableId;
        let game = gameCoordinator.getActiveGame(tableId);

        if (game && game.duelHold) {
            socket.emit('gameError', `${game.duelHold.name} masaya dönebilir, koltuğu kısa süre tutuluyor.`);
            return;
        }

        // Henüz başlamamış, lobide bekleyen masada bot yerine oturma:
        if (!game) {
            let table = tableManager.getTable(tableId);
            if (!table) return;
            if (table.players.includes(socket.id)) {
                socket.emit('gameError', "Zaten bu masada oturuyorsunuz!");
                return;
            }

            const bet = Number(table.bet) || 0;
            if (bet > 0) {
                const uKey = (dataManager.findUserKey ? dataManager.findUserKey(players[socket.id].name) : null) || players[socket.id].name;
                const uData = dataManager.persistentData.users[uKey];
                if (!canPlayBetGame(uData)) {
                    socket.emit('gameError', `🎮 ${BET_GAME_LEVEL_MESSAGE}`);
                    return;
                }
                const curMoney = Number.isFinite(Number(uData?.money)) ? Number(uData.money) : 0;
                if (curMoney < bet) {
                    socket.emit('gameError', `Yetersiz bakiye! Bu masa için ${bet} TL gerekiyor (Mevcut: ${curMoney} TL).`);
                    return;
                }
            }

            const isBotPid = (pid) => typeof pid === 'string' && (pid.startsWith('bot_') || players[pid]?.isBot);
            let targetPid = data.oldPid;
            let botIdx = -1;
            if (targetPid && isBotPid(targetPid)) {
                botIdx = table.players.findIndex(p => p === targetPid);
            }
            if (botIdx === -1) {
                botIdx = table.players.findIndex(p => isBotPid(p));
            }

            if (botIdx !== -1) {
                let replacedBotPid = table.players[botIdx];
                if (!isBotPid(replacedBotPid)) return;
                // Önceki masadan ayrıl; bu masadaki bot koltuğu hâlâ yerinde mi diye tekrar bak
                leaveTable(socket, true);
                botIdx = table.players.indexOf(replacedBotPid);
                if (botIdx === -1 || gameCoordinator.getActiveGame(tableId)) return;
                let botName = players[replacedBotPid]?.name || "Bot";
                table.players[botIdx] = socket.id;
                delete players[replacedBotPid];

                table.players.forEach(pid => {
                    io.to(pid).emit('updateTableLobby', { name: table.name, count: table.players.length, min: table.min, tableId: tableId, bet: table.bet || 0 });
                });
                io.to(players[socket.id].room).emit('systemMessage', `🪑 ${players[socket.id].name}, ${botName} yerine masaya oturdu!`);

                if (table.players.length === table.min) {
                    gameCoordinator.startGameForTable(tableId, table, players[socket.id].room, io, players);
                }
                return;
            }
            socket.emit('gameError', "Bu masada devralınabilecek bir bot koltuğu yok.");
            return;
        }

        if (game.players.includes(socket.id)) {
            socket.emit('gameError', "Zaten bu masada oynuyorsunuz!");
            return;
        }

        // Yalnızca bot koltuğu ya da bağlantısı kopmuş oyuncunun koltuğu devralınabilir; canlı oyuncununki asla
        const isBotSeatPid = (pid) => pid.startsWith('bot_') || !!game.playerProfiles?.[pid]?.isBot;
        const isDisconnectedPid = (pid) => Object.prototype.hasOwnProperty.call(game.disconnectedPlayers || {}, pid);
        let oldPid = (typeof data.oldPid === 'string' && game.players.includes(data.oldPid)
            && (isBotSeatPid(data.oldPid) || isDisconnectedPid(data.oldPid))) ? data.oldPid : null;
        if (!oldPid) {
            oldPid = game.players.find(isDisconnectedPid) || game.players.find(isBotSeatPid) || null;
        }
        if (!oldPid) {
            socket.emit('gameError', "Devralınabilecek boş veya bot koltuğu bulunamadı.");
            return;
        }
        let isBotSeat = isBotSeatPid(oldPid);

        let newName = players[socket.id].name;
        let oldName = game.playerProfiles[oldPid]?.name || (isBotSeat ? "Bot" : "Eski Oyuncu");

        // Masa bahsi kontrolü ve mükerrer para kesimini engelleme:
        if (!game.paidPlayers) game.paidPlayers = {};
        let alreadyPaid = !!game.paidPlayers[newName.toLowerCase()];

        // Ödülü dağıtılmış (biten) oyunda bahis alınmaz; rövanş bahsi herkesten birlikte tahsil edilir
        const potSettled = game.bet > 0 && !(game.pot > 0);

        if (!alreadyPaid && !potSettled && game.bet && game.bet > 0) {
            let userKey = dataManager.findUserKey(newName);
            let userObj = userKey ? dataManager.persistentData.users[userKey] : null;
            if (!canPlayBetGame(userObj)) {
                socket.emit('gameError', `🎮 ${BET_GAME_LEVEL_MESSAGE}`);
                return;
            }
            let currentMoney = userObj ? (userObj.money || 0) : 0;
            if (currentMoney < game.bet) {
                socket.emit('gameError', `Yetersiz bakiye! Bu masanın bahsi ${game.bet} TL, sizin bakiyeniz: ${currentMoney} TL.`);
                return;
            }
            // Bakiye yeterli: önceki masadan şimdi ayrıl
            leaveTable(socket, true);
            if (gameCoordinator.getActiveGame(tableId) !== game || !game.players.includes(oldPid)) return;
            if (userObj) {
                userObj.money -= game.bet;
                players[socket.id].money = userObj.money;
                socket.emit('moneyUpdate', userObj.money);
            }
            game.pot = (game.pot || 0) + game.bet;
            game.paidPlayers[newName.toLowerCase()] = true;
            dataManager.savePersistentData();
        } else {
            leaveTable(socket, true);
            if (gameCoordinator.getActiveGame(tableId) !== game || !game.players.includes(oldPid)) return;
            game.paidPlayers[newName.toLowerCase()] = true;
        }

        gameCoordinator.clearTableCleanupTimer(tableId);

        transferSeat(game, oldPid, socket.id, {
            name: newName,
            color: players[socket.id].color || "#fff",
            isBot: false
        }, tableManager.getTable(tableId));
        if (isBotSeat && players[oldPid]) delete players[oldPid];
        restartTurnTimer(game, tableId);

        let gameType = tableId.startsWith('billiard') ? 'billiard' : (tableId.startsWith('chess') ? 'chess' : (tableId.startsWith('tavla') ? 'tavla' : (tableId.startsWith('okey101') ? 'okey101' : (tableId.startsWith('xox') ? 'xox' : (tableId.startsWith('amiral') ? 'amiral' : (tableId.startsWith('dost_kazigi') ? 'dost_kazigi' : 'batak'))))));
        socket.emit('startGame', gameType);

        if (gameType === 'batak') {
            gameCoordinator.sendBatakUpdate(game, io, players);
        } else if (gameType === 'tavla') {
            gameCoordinator.sendTavlaUpdate(game, io);
        } else if (gameType === 'okey101') {
            gameCoordinator.sendOkey101Update(game, io, players);
        } else if (gameType === 'xox') {
            gameCoordinator.sendXoxUpdate(game, io);
        } else if (gameType === 'amiral') {
            gameCoordinator.sendAmiralUpdate(game, io);
        } else if (gameType === 'chess') {
            gameCoordinator.sendChessUpdate(game, io);
        } else if (gameType === 'dost_kazigi') {
            gameCoordinator.sendDostKazigiUpdate(game, io, players);
        } else if (gameType === 'billiard') {
            io.to(socket.id).emit('billiardUpdate', {
                balls: game.balls,
                turnIndex: game.turnIndex,
                players: game.players,
                playerSuits: game.playerSuits,
                playerProfiles: game.playerProfiles || {},
                ballInHand: game.ballInHand,
                winner: game.winner,
                gameOver: game.gameOver,
                tableId: game.tableId,
                turnTimeout: 30,
                disconnectedPlayers: game.disconnectedPlayers || {}
            });
        }

        let takeoverMsg = isBotSeat
            ? `🤖 ${newName}, ${oldName} yerine masadaki koltuğa oturdu!`
            : `🪑 ${newName}, ${oldName} yerine masadaki boş koltuğa oturdu!`;
        [...game.players, ...(game.spectators || [])].forEach(pid => io.to(pid).emit('systemMessage', takeoverMsg));
    });

    // 14. EL BOZMA OYLAMASI BAŞLATMA (BATAK & 101 OKEY)
    socket.on('requestVoidHand', (data) => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'requestVoidHand', 1, 8000)) {
            socket.emit('gameError', "Lütfen tekrar el bozma oylaması başlatmak için birkaç saniye bekleyin.");
            return;
        }

        let tableId = (typeof data === 'object' && data ? data.tableId : data) || null;
        let game = null;
        if (tableId) {
            game = gameCoordinator.getActiveGame(tableId);
        }
        if (!game) {
            let batakInst = gameCoordinator.getBatakInstance(socket.id);
            if (batakInst) game = batakInst.game;
        }
        if (!game) {
            let okeyInst = gameCoordinator.getOkey101Instance(socket.id);
            if (okeyInst) game = okeyInst.game;
        }

        if (!game || !game.players || !game.players.includes(socket.id)) {
            socket.emit('gameError', "Aktif bir Batak veya 101 Okey masasında değilsiniz!");
            return;
        }

        let isBatak = (game.isBatak4 !== undefined || game.hiddenCards !== undefined || (game.tableId && game.tableId.startsWith('batak')));
        let isOkey = (game.mode !== undefined || (game.tableId && game.tableId.startsWith('okey101')));

        if (!isBatak && !isOkey) {
            socket.emit('gameError', "El bozma özelliği yalnızca Batak ve 101 Okey masalarında geçerlidir!");
            return;
        }

        if (game.gameOver || game.setEnded || game.waitingTrickClear || game.roundTransition) {
            socket.emit('gameError', "El tamamlanırken el bozulamaz!");
            return;
        }

        if (game.voidHandVote) {
            socket.emit('gameError', "Masanızda zaten aktif bir el bozma oylaması sürüyor!");
            return;
        }

        gameCoordinator.startVoidHandVote(game, socket.id, io, players);
    });

    // 15. EL BOZMA OYLAMASINA YANIT VERME (KABUL / RET)
    socket.on('respondVoidHandVote', (data) => {
        if (!players[socket.id] || !data) return;
        let accept = !!data.accept;
        let tableId = data.tableId || null;

        let game = null;
        if (tableId) {
            game = gameCoordinator.getActiveGame(tableId);
        }
        if (!game) {
            let batakInst = gameCoordinator.getBatakInstance(socket.id);
            if (batakInst) game = batakInst.game;
        }
        if (!game) {
            let okeyInst = gameCoordinator.getOkey101Instance(socket.id);
            if (okeyInst) game = okeyInst.game;
        }

        if (!game || !game.voidHandVote || !game.players.includes(socket.id)) return;

        gameCoordinator.handleVoidHandVoteResponse(game, socket.id, accept, io, players);
    });
}

module.exports = { registerGameActionHandlers, handlePlayerLeaveTable, handleTableGameEndXP };
