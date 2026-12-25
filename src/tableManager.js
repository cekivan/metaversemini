// src/tableManager.js - Masa, Lobi ve Bot Koltuğu Yönetim Modülü
const config = require('./config');
const dataManager = require('./dataManager');

const baseTableConfigs = JSON.parse(JSON.stringify(config.BASE_TABLE_CONFIGS));
const tables = JSON.parse(JSON.stringify(config.DEFAULT_TABLES));

const BOT_NAMES = [
    "🤖 Çaycı İsmail", "🤖 Mahmut Emmi", "🤖 Dayı Recep", "🤖 Hasan Dayı",
    "🤖 Berber Niyazi", "🤖 Muhtar Remzi", "🤖 Kasap Şevket", "🤖 Kahveci Veli",
    "🤖 Emlakçı Seyfi", "🤖 Terzi Mithat", "🤖 Manav Şükrü", "🤖 Taksici Hayri"
];

const BOT_AVATARS = [
    { hat: 'kasket', face: 'mustache', skinColor: '#ffd1a4', color: '#10b981', heldItem: 'cay' },
    { hat: 'bere', face: 'beard', skinColor: '#facc15', color: '#3b82f6', heldItem: 'tespih' },
    { hat: 'fes', face: 'mustache', skinColor: '#d2996c', color: '#ef4444', heldItem: 'nargile' },
    { hat: 'cowboy', face: 'sunglasses', skinColor: '#8d5524', color: '#8b5cf6', heldItem: 'gazoz' },
    { hat: 'kasket', face: 'none', skinColor: '#ffd1a4', color: '#f59e0b', heldItem: 'baglama' },
    { hat: 'bere', face: 'mustache', skinColor: '#facc15', color: '#0f172a', heldItem: 'asagold' }
];

function getTables() {
    return tables;
}

const hasOwn = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);

function getTable(tableId) {
    return hasOwn(tables, tableId) ? tables[tableId] : null;
}

function getBaseTableConfigs() {
    return baseTableConfigs;
}

function getTableOptionsList(baseType, activeGames = {}, players = {}) {
    if (!hasOwn(baseTableConfigs, baseType)) return null;

    let tableList = [];
    for (let tid in tables) {
        let t = tables[tid];
        if (t.baseType === baseType) {
            let isGameActive = !!activeGames[tid];
            let currentNames = [];
            let vacantSeats = [];
            let botSeats = [];

            if (isGameActive) {
                let g = activeGames[tid];
                currentNames = g.players.map(pid => (players[pid]?.name || g.playerProfiles[pid]?.name || "Oyuncu"));
                if (g.disconnectedPlayers) {
                    for (let dPid in g.disconnectedPlayers) {
                        vacantSeats.push({
                            oldPid: dPid,
                            name: g.disconnectedPlayers[dPid].name,
                            seatIndex: g.disconnectedPlayers[dPid].seatIndex
                        });
                    }
                }
                g.players.forEach((pid, idx) => {
                    let isBot = pid.startsWith('bot_') || g.playerProfiles?.[pid]?.isBot || players[pid]?.isBot;
                    if (isBot) {
                        let bName = g.playerProfiles?.[pid]?.name || players[pid]?.name || `Bot ${idx + 1}`;
                        botSeats.push({
                            botPid: pid,
                            name: bName,
                            seatIndex: idx
                        });
                    }
                });
            } else {
                currentNames = t.players.map(pid => players[pid]?.name || "Oyuncu");
                t.players.forEach((pid, idx) => {
                    let isBot = pid.startsWith('bot_') || players[pid]?.isBot;
                    if (isBot) {
                        let bName = players[pid]?.name || `Bot ${idx + 1}`;
                        botSeats.push({
                            botPid: pid,
                            name: bName,
                            seatIndex: idx
                        });
                    }
                });
            }

            tableList.push({
                id: t.id,
                name: t.name,
                min: t.min,
                bet: t.bet || 0,
                mode: t.mode || (t.baseType === 'okey101_tekli' ? 'tekli' : (t.baseType === 'okey101' ? 'esli' : ((t.baseType === 'dost_kazigi' || t.baseType === 'dost_kazigi_3p') ? (t.deckMode || 'tek_deste') : null))),
                deckMode: t.deckMode || t.mode || ((t.baseType === 'dost_kazigi' || t.baseType === 'dost_kazigi_3p') ? 'tek_deste' : null),
                timeMode: t.timeMode || (t.baseType === 'chess' ? '10m' : null),
                pot: (t.bet || 0) * t.min,
                count: isGameActive ? t.min : t.players.length,
                isActive: isGameActive,
                players: currentNames,
                spectatorCount: (activeGames[tid]?.spectators || []).length,
                hasVacantSeat: vacantSeats.length > 0,
                vacantSeats: vacantSeats,
                hasBotSeat: botSeats.length > 0,
                botSeats: botSeats
            });
        }
    }

    return {
        baseType: baseType,
        baseName: baseTableConfigs[baseType].name,
        tables: tableList
    };
}

function getGameCategory(baseType) {
    if (!baseType) return '';
    let b = String(baseType).toLowerCase();
    if (b.startsWith('batak')) return 'batak';
    if (b.startsWith('okey101')) return 'okey101';
    if (b.startsWith('dost_kazigi')) return 'dost_kazigi';
    return b;
}

function createNewTable(payload, activeGames = {}, creator = {}) {
    if (!payload || !hasOwn(baseTableConfigs, payload.baseType)) {
        return { success: false, message: "Geçersiz oyun türü!" };
    }

    let baseType = payload.baseType;
    let baseConf = baseTableConfigs[baseType];
    let customName = dataManager.sanitizeString(typeof payload.name === 'string' ? payload.name.trim() : "", 28, true);
    let bet = parseInt(payload.bet, 10) || 0;
    if (bet < 0) bet = 0;
    if (bet > 5000) bet = 5000;

    // Yalnızca bilinen mod değerleri kabul edilir; tanınmayan değer yok sayılıp varsayılan kullanılır
    const pick = (value, allowed) => (allowed.includes(value) ? value : null);
    const isOkeyTable = baseType === 'okey101' || baseType === 'okey101_tekli';
    const isDeckTable = baseType === 'dost_kazigi' || baseType === 'dost_kazigi_3p';
    let mode = pick(payload.mode, isOkeyTable ? ['esli', 'tekli'] : (isDeckTable ? ['tek_deste', 'cift_deste'] : []));
    let deckMode = isDeckTable ? (pick(payload.deckMode, ['tek_deste', 'cift_deste']) || mode) : null;
    if (!mode) {
        mode = (baseType === 'okey101_tekli') ? 'tekli' : (baseType === 'okey101' ? 'esli' : ((baseType === 'dost_kazigi' || baseType === 'dost_kazigi_3p') ? 'tek_deste' : null));
    }
    if (!deckMode && (baseType === 'dost_kazigi' || baseType === 'dost_kazigi_3p')) {
        deckMode = mode || 'tek_deste';
    }

    // --- SPAM KORUMASI: AYNI OYUN TÜRÜNDE ZATEN AÇIK MASA KONTROLÜ ---
    const creatorUserId = creator?.userId || creator?.name;
    const creatorSocketId = creator?.socketId;

    if (creatorUserId || creatorSocketId) {
        const reqCategory = getGameCategory(baseType);
        for (let tid in tables) {
            let t = tables[tid];
            if (!t) continue;
            let tCategory = getGameCategory(t.baseType);
            let isSameGameType = (t.baseType === baseType || (reqCategory && tCategory === reqCategory));

            if (isSameGameType) {
                let isCreator = (
                    (creatorUserId && t.creatorUserId && String(t.creatorUserId).toLowerCase() === String(creatorUserId).toLowerCase()) ||
                    (creatorSocketId && t.creatorId && t.creatorId === creatorSocketId)
                );
                if (isCreator) {
                    return {
                        success: false,
                        message: "Bu oyunda zaten açık bir masanız var!",
                        code: "TABLE_ALREADY_EXISTS",
                        existingTableId: t.id
                    };
                }
            }
        }
    }

    let uniqueId = `${baseType}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    let tableName = customName !== "" 
        ? `${customName} (${baseConf.name})` 
        : `${baseConf.name} #${Object.keys(tables).filter(k => tables[k].baseType === baseType).length + 1}`;

    let timeMode = baseType === 'chess' ? (pick(payload.timeMode, ['10m', 'untimed']) || '10m') : null;

    tables[uniqueId] = {
        id: uniqueId,
        baseType: baseType,
        name: tableName,
        min: baseConf.min,
        bet: bet,
        pot: 0,
        mode: mode,
        deckMode: deckMode,
        timeMode: timeMode,
        players: [],
        spectators: [],
        creatorId: creatorSocketId || null,
        creatorUserId: creatorUserId || null,
        creatorName: creator?.name || 'Oyuncu',
        createdAt: Date.now()
    };

    return { success: true, tableId: uniqueId, table: tables[uniqueId] };
}

function closeTable(tableId, playersRef = null) {
    if (!tables[tableId]) return false;

    // Masadaki botları players havuzundan temizle (Bellek sızıntısı önleme)
    if (playersRef && Array.isArray(tables[tableId].players)) {
        tables[tableId].players.forEach(pid => {
            if (typeof pid === 'string' && pid.startsWith('bot_') && playersRef[pid]) {
                delete playersRef[pid];
            }
        });
    }

    // Statik / Varsayılan masaların durumu sıfırlanır, silinmez
    if (config.DEFAULT_TABLES && config.DEFAULT_TABLES[tableId]) {
        tables[tableId].players = [];
        tables[tableId].spectators = [];
        tables[tableId].pot = 0;
        delete tables[tableId].creatorId;
        delete tables[tableId].creatorUserId;
        delete tables[tableId].creatorName;
        return true;
    }

    // Dinamik kullanıcı masasını bellekten tamamen sil (kurucunun limiti anında sıfırlanır)
    delete tables[tableId];
    return true;
}

function resetCreatorLimit(userId, baseType = null) {
    if (!userId) return 0;
    let count = 0;
    for (let tid in tables) {
        let t = tables[tid];
        if (!t) continue;
        let isOwner = (
            (t.creatorUserId && String(t.creatorUserId).toLowerCase() === String(userId).toLowerCase()) ||
            t.creatorId === userId
        );
        if (isOwner) {
            let matchesType = (!baseType || t.baseType === baseType || getGameCategory(t.baseType) === getGameCategory(baseType));
            if (matchesType) {
                closeTable(tid);
                count++;
            }
        }
    }
    return count;
}

function addBotToTable(tableId, activeGames = {}, players = {}) {
    let table = getTable(tableId);
    if (!table) {
        for (let tid in tables) {
            let cand = tables[tid];
            if (cand.baseType === tableId && !activeGames[tid] && cand.players.length < cand.min) {
                table = cand;
                tableId = tid;
                break;
            }
        }
    }
    if (!table) return { success: false, message: "Masa bulunamadı!" };
    if (activeGames[tableId]) return { success: false, message: "Bu masada oyun zaten başlamış!" };
    if (table.players.length >= table.min) return { success: false, message: "Masa zaten dolu!" };
    // Son koltuğu bot dolduracaksa masada en az bir insan olmalı (kimsesiz bot oyunu başlamasın)
    if (table.players.length + 1 >= table.min && !table.players.some(pid => !pid.startsWith('bot_'))) {
        return { success: false, message: "Son koltuk size ayrıldı: önce masaya oturun, oyun hemen başlasın!" };
    }

    // --- BAHİSLİ MASALARA OYUN BAŞINDA BOT ENGELİ ---
    // Bahisli masalara bot eklenerek haksız kazanç sağlanması önlenir. Botlar yalnızca ücretsiz oyunlara eklenebilir.
    if ((table.bet || 0) > 0) {
        return { success: false, message: "Bahisli masalara oyun başında bot eklenemez! Botlar sadece ücretsiz masalara eklenebilir." };
    }

    let botId = `bot_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    let usedNames = table.players.map(pid => players[pid]?.name);
    let availableNames = BOT_NAMES.filter(n => !usedNames.includes(n));
    let botName = availableNames.length > 0 
        ? availableNames[Math.floor(Math.random() * availableNames.length)] 
        : `🤖 Oyuncu Bot ${Math.floor(Math.random() * 90) + 10}`;

    let botAv = BOT_AVATARS[Math.floor(Math.random() * BOT_AVATARS.length)];

    players[botId] = {
        name: botName,
        isBot: true,
        x: 400, y: 400,
        color: botAv.color,
        skinColor: botAv.skinColor,
        hat: botAv.hat,
        face: botAv.face,
        heldItem: botAv.heldItem,
        gender: 'male',
        money: 99999,
        room: 'kafe'
    };

    table.players.push(botId);

    return {
        success: true,
        botId: botId,
        botName: botName,
        table: table,
        isFull: (table.players.length === table.min)
    };
}

function removePlayerFromLobbies(socketId, exceptTableId = null) {
    let affectedTables = [];
    for (let tid in tables) {
        if (tid === exceptTableId) continue; // Bağlantısı kopan oyuncunun koltuğu tutuluyor
        let t = tables[tid];
        if (t.players && t.players.includes(socketId)) {
            t.players = t.players.filter(pid => pid !== socketId);
            affectedTables.push(t);
        }
    }
    return affectedTables;
}

module.exports = {
    tables,
    baseTableConfigs,
    getTables,
    getTable,
    getBaseTableConfigs,
    getTableOptionsList,
    createNewTable,
    addBotToTable,
    removePlayerFromLobbies,
    closeTable,
    resetCreatorLimit,
    getGameCategory
};
