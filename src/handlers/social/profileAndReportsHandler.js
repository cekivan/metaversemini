// src/handlers/social/profileAndReportsHandler.js - Profil Detayları, Motto, Ruh Hali, Panel, Beğeni & Şikayet
const dataManager = require('../../dataManager');
const { checkRateLimit, getOwn } = require('../../utils/securityUtils');
const { calculateLevel, getRequiredTotalXP, getDeltaXP } = require('../../utils/levelSystem');
const { PROFILE_PANELS, isPanel, ownedPanels, ownsPanel, panelOf } = require('../../config/profilePanels');
const { addReport } = require('../../state/reportsStore');

function registerProfileAndReportsHandlers(io, socket, players) {
    // 12. OYUNCU PROFİL DETAYLARI SORGULAMA (BEĞENİ, ROZET & İSTATİSTİKLER)
    socket.on('getProfileDetails', (data) => {
        if (!players[socket.id] || !data) return;
        let targetName = (typeof data.targetName === 'string' ? data.targetName : "").trim();
        let targetSid = typeof data.targetId === 'string' ? data.targetId : null;

        let targetSocketPlayer = null;
        if (targetSid && getOwn(players, targetSid)) {
            targetSocketPlayer = players[targetSid];
            if (!targetName || targetName === '???') {
                targetName = targetSocketPlayer.name;
            }
        } else if (targetName && targetName !== '???') {
            for (let sid in players) {
                if (players[sid]?.name && players[sid].name.toLowerCase() === targetName.toLowerCase()) {
                    targetSocketPlayer = players[sid];
                    targetSid = sid;
                    break;
                }
            }
        }

        const tKey = (dataManager.findUserKey ? dataManager.findUserKey(targetName) : null) || targetName;
        const tRecord = dataManager.persistentData.users[tKey];
        if (!tRecord && !targetSocketPlayer) return;
        const tData = tRecord || {};

        const callerName = players[socket.id].name;
        const callerKey = (dataManager.findUserKey ? dataManager.findUserKey(callerName) : null) || callerName;
        const isSelf = (callerKey.toLowerCase() === (tKey ? tKey.toLowerCase() : ''));

        const isTargetMasked = !!((targetSocketPlayer && targetSocketPlayer.anonMaskExpiresAt && targetSocketPlayer.anonMaskExpiresAt > Date.now()) || (tData && tData.anonMaskExpiresAt && tData.anonMaskExpiresAt > Date.now()));

        if (isTargetMasked && !isSelf) {
            socket.emit('profileDetailsResult', {
                targetName: '???',
                targetId: targetSid,
                isSelf: false,
                isAnon: true,
                level: '🔒 Gizli',
                totalXP: 0,
                currentProgress: 0,
                targetXP: 0,
                likes: 0,
                dislikes: 0,
                userRating: null,
                motto: '🎭 Kimliği gizlenmiş gizemli yabancı...',
                mood: 'none',
                badgeUnlockOrder: [],
                badgeLevels: {},
                gameStats: null,
                mugCooldownRemMs: 0
            });
            return;
        }

        const userRating = (tData && tData.ratings && tData.ratings[callerKey.toLowerCase()]) || null;
        const createdTime = (tData && tData.createdAt) || (Date.now() - 24 * 60 * 60 * 1000);
        const seniorityDays = Math.max(1, Math.floor((Date.now() - createdTime) / (1000 * 60 * 60 * 24)));

        let gamerGames = Number(tData && tData.gamerGamesCount);
        if (isNaN(gamerGames)) {
            gamerGames = (Number(tData?.batakGamesCount) || 0) +
                         (Number(tData?.okeyGamesCount) || 0) +
                         (Number(tData?.tavlaGamesCount) || 0) +
                         (Number(tData?.billiardGamesCount) || 0) +
                         (Number(tData?.chessGamesCount) || 0) +
                         (Number(tData?.amiralBattiGamesCount) || 0) +
                         (Number(tData?.xoxGamesCount) || 0) +
                         (Number(tData?.dostKazigiGamesCount) || 0);
            if (tData) tData.gamerGamesCount = gamerGames;
        }

        const legacyBoardKeys = ['gamer', 'batak', 'okey', 'okey101', 'tavla', 'billiard', 'chess', 'amiral', 'amiralbatti', 'xox', 'dostkazigi'];
        let unlockOrder = [];
        let gamerAdded = false;

        const rawUnlockOrder = Array.isArray(tData?.badgeUnlockOrder) ? tData.badgeUnlockOrder : [];
        rawUnlockOrder.forEach(k => {
            let normalizedK = k;
            if (k === 'fish') normalizedK = 'fishing';
            if (legacyBoardKeys.includes(k) || k === 'gamer') {
                if (!gamerAdded) {
                    unlockOrder.push('gamer');
                    gamerAdded = true;
                }
            } else if (!unlockOrder.includes(normalizedK)) {
                unlockOrder.push(normalizedK);
            }
        });

        if (!unlockOrder.includes('resident')) unlockOrder.unshift('resident');
        if (gamerGames > 0 && !unlockOrder.includes('gamer')) unlockOrder.push('gamer');

        const statChecks = [
            { k: 'fishing', val: tData.fishCaughtCount },
            { k: 'standup', val: tData.standupCount },
            { k: 'ganyan', val: tData.ganyanBetsCount },
            { k: 'mining', val: (tData.minedRocksCount !== undefined ? tData.minedRocksCount : (tData.minedCount || tData.mining || 0)) },
            { k: 'botanic', val: (tData.botanicHarvestCount !== undefined ? tData.botanicHarvestCount : (tData.botanicHarvestPoints || 0)) }
        ];
        statChecks.forEach(s => {
            if (s.val && s.val > 0 && !unlockOrder.includes(s.k)) {
                unlockOrder.push(s.k);
            }
        });
        if (JSON.stringify(rawUnlockOrder) !== JSON.stringify(unlockOrder)) tData.badgeUnlockOrder = unlockOrder;

        function getUniversalTier(cnt, badgeKey = 'gamer') {
            cnt = Number(cnt) || 0;
            if (cnt <= 0) return 0;
            if (typeof dataManager !== 'undefined' && dataManager.calculateBadgeTier) {
                return dataManager.calculateBadgeTier(cnt, false, badgeKey);
            }
            if (cnt < 10) return 1;
            if (cnt < 25) return 2;
            if (cnt < 50) return 3;
            if (cnt < 100) return 4;
            if (cnt < 200) return 5;
            if (cnt < 350) return 6;
            if (cnt < 600) return 7;
            if (cnt < 1000) return 8;
            if (cnt < 1500) return 9;
            return 10;
        }

        const resolvedLevel = Math.max(1, (tData.level !== undefined && tData.level !== null) ? Number(tData.level) : (calculateLevel ? calculateLevel(tData.totalXP || 0) : 1));
        const totalXP = Number(tData.totalXP) || 0;
        const curBaseXP = (typeof getRequiredTotalXP === 'function') ? getRequiredTotalXP(resolvedLevel) : 0;
        const targetXP = (resolvedLevel < 100) ? ((typeof getDeltaXP === 'function') ? getDeltaXP(resolvedLevel + 1) : 20) : 0;
        const currentProgress = Math.max(0, totalXP - curBaseXP);

        const badgeLevels = {
            gamer: getUniversalTier(gamerGames, 'gamer'),
            fish: getUniversalTier(tData.fishCaughtCount, 'fish'),
            fishing: getUniversalTier(tData.fishCaughtCount, 'fish'),
            standup: getUniversalTier(tData.standupCount, 'standup'),
            ganyan: getUniversalTier(tData.ganyanBetsCount, 'ganyan'),
            mining: getUniversalTier(tData.minedRocksCount !== undefined ? tData.minedRocksCount : (tData.minedCount || tData.mining || 0), 'mining'),
            botanic: getUniversalTier(tData.botanicHarvestCount !== undefined ? tData.botanicHarvestCount : (tData.botanicHarvestPoints || 0), 'botanic'),
            resident: resolvedLevel,
            level: resolvedLevel,
            batak: getUniversalTier(gamerGames, 'gamer'),
            okey: getUniversalTier(gamerGames, 'gamer'),
            tavla: getUniversalTier(gamerGames, 'gamer'),
            billiard: getUniversalTier(gamerGames, 'gamer'),
            chess: getUniversalTier(gamerGames, 'gamer'),
            amiral: getUniversalTier(gamerGames, 'gamer'),
            xox: getUniversalTier(gamerGames, 'gamer')
        };

        const userStatsForSelf = isSelf ? {
            gamerGamesCount: gamerGames,
            fishCaughtCount: Number(tData.fishCaughtCount || 0),
            standupCount: Number(tData.standupCount || 0),
            ganyanBetsCount: Number(tData.ganyanBetsCount || 0),
            minedRocksCount: Number(tData.minedRocksCount !== undefined ? tData.minedRocksCount : (tData.minedCount || 0)),
            minedCount: Number(tData.minedCount || tData.mining || 0),
            botanicHarvestCount: Number(tData.botanicHarvestCount !== undefined ? tData.botanicHarvestCount : (tData.botanicHarvestPoints || 0)),
            botanicHarvestPoints: Number(tData.botanicHarvestPoints || 0),
            seniorityDays: seniorityDays,
            level: resolvedLevel,
            totalXP: totalXP,
            currentProgress: currentProgress,
            targetXP: targetXP
        } : null;

        let mugCooldownRemMs = 0;
        const callerData = dataManager.persistentData.users[callerKey];
        if (callerData && callerData.muggedTargets) {
            const lastMug = callerData.muggedTargets[targetName.toLowerCase()] || 0;
            const ONE_DAY_MS = 24 * 60 * 60 * 1000;
            const diff = Date.now() - lastMug;
            if (diff < ONE_DAY_MS) {
                mugCooldownRemMs = ONE_DAY_MS - diff;
            }
        }

        socket.emit('profileDetailsResult', {
            targetName: targetName,
            isSelf: isSelf,
            level: resolvedLevel,
            totalXP: totalXP,
            currentProgress: currentProgress,
            targetXP: targetXP,
            likes: tData.likes || 0,
            dislikes: tData.dislikes || 0,
            userRating: userRating,
            motto: tData.motto || tData.statusMessage || "",
            mood: tData.mood || 'none',
            profilePanel: panelOf(tData),
            badgeUnlockOrder: unlockOrder,
            badgeLevels: badgeLevels,
            gameStats: userStatsForSelf,
            mugCooldownRemMs: mugCooldownRemMs
        });
    });

    // 12.1 OYUNCU DURUM SÖZÜ (MOTTO / BİYOGRAFİ) GÜNCELLEME
    socket.on('updatePlayerMotto', (data) => {
        if (!players[socket.id] || !data) return;
        if (!checkRateLimit(socket, 'updatePlayerMotto', 6, 3000)) return;

        const callerName = players[socket.id].name;
        const callerKey = (dataManager.findUserKey ? dataManager.findUserKey(callerName) : null) || callerName;
        const uData = dataManager.persistentData.users[callerKey];
        if (!uData) return;

        let motto = (typeof data.motto === 'string') ? data.motto.trim().slice(0, 120) : "";
        if (dataManager.sanitizeString) {
            motto = dataManager.sanitizeString(motto);
        }
        uData.motto = motto;
        uData.statusMessage = motto;

        if (players[socket.id]) {
            players[socket.id].motto = motto;
            players[socket.id].statusMessage = motto;
        }

        dataManager.savePersistentData();

        socket.emit('playerMottoUpdated', { username: callerName, motto: motto });
        const mottoRoom = players[socket.id]?.room;
        if (mottoRoom) io.to(mottoRoom).emit('playerMottoChanged', { username: callerName, motto: motto });
    });

    // 12.15 PROFİL PANELİ
    function applyProfilePanel(uData, id, note) {
        uData.profilePanel = id;
        players[socket.id].profilePanel = id;
        dataManager.savePersistentData();
        socket.emit('profilePanelUpdate', { panel: id, owned: ownedPanels(uData), note });
        const room = players[socket.id].room;
        if (room) socket.to(room).emit('playerProfilePanel', { id: socket.id, panel: id });
    }
    function profilePanelOwner(id) {
        const p = players[socket.id];
        if (!p || !isPanel(id)) return null;
        const key = (dataManager.findUserKey ? dataManager.findUserKey(p.name) : null) || p.name;
        return dataManager.persistentData.users[key] || null;
    }
    socket.on('selectProfilePanel', (data) => {
        const id = data && data.panel, uData = profilePanelOwner(id);
        if (!uData || !checkRateLimit(socket, 'selectProfilePanel', 10, 3000) || !ownsPanel(uData, id)) return;
        applyProfilePanel(uData, id);
    });
    socket.on('buyProfilePanel', (data) => {
        const id = data && data.panel, uData = profilePanelOwner(id);
        if (!uData || !checkRateLimit(socket, 'buyProfilePanel', 5, 3000)) return;
        if (ownsPanel(uData, id)) return applyProfilePanel(uData, id);
        const { name, price } = PROFILE_PANELS[id], gems = Number(uData.diamonds) || 0;
        if (gems < price) return socket.emit('gameError', `${name} paneli ${price} elmas. ${price - gems} elmas daha lazım.`);
        uData.diamonds = gems - price;
        players[socket.id].diamonds = uData.diamonds;
        uData.profilePanels = [...ownedPanels(uData), id];
        socket.emit('diamondUpdate', uData.diamonds);
        applyProfilePanel(uData, id, `${name} paneli artık senin`);
    });

    // 12.2 OYUNCU RUH HALİ (MOOD) GÜNCELLEME
    socket.on('updatePlayerMood', (data) => {
        if (!players[socket.id] || !data || !data.mood) return;
        if (!checkRateLimit(socket, 'updatePlayerMood', 8, 2000)) return;

        const callerName = players[socket.id].name;
        const callerKey = (dataManager.findUserKey ? dataManager.findUserKey(callerName) : null) || callerName;
        const uData = dataManager.persistentData.users[callerKey];
        if (!uData) return;

        const validMoods = ['happy', 'chill', 'excited', 'party', 'love', 'tense', 'sad', 'sleepy', 'tired', 'none'];
        const mood = validMoods.includes(data.mood) ? data.mood : 'none';

        uData.mood = mood;
        if (players[socket.id]) {
            players[socket.id].mood = mood;
        }

        dataManager.savePersistentData();

        socket.emit('playerMoodUpdated', { username: callerName, mood: mood });
        const moodRoom = players[socket.id]?.room;
        if (moodRoom) io.to(moodRoom).emit('playerMoodChanged', { username: callerName, mood: mood });
    });

    // 13. OYUNCUYA BEĞENİ VEYA BEĞENMEME VERME (ratePlayer)
    socket.on('ratePlayer', async (data) => {
        try {
            if (!players[socket.id] || !data || typeof data.targetName !== 'string' || !data.targetName || !data.action) return;
            if (data.action !== 'like' && data.action !== 'dislike') return;
            if (!checkRateLimit(socket, 'ratePlayer', 5, 2000)) return;

            const callerName = players[socket.id].name;
            const callerKey = (dataManager.findUserKey ? dataManager.findUserKey(callerName) : null) || callerName;
            const targetName = (data.targetName || "").trim();
            const tKey = (dataManager.findUserKey ? dataManager.findUserKey(targetName) : null) || targetName;

            if (callerKey.toLowerCase() === tKey.toLowerCase()) {
                socket.emit('gameError', "Kendinizi oylayamazsınız!");
                return;
            }

            const tData = dataManager.persistentData.users[tKey];
            if (!tData) return;

            if (!tData.ratings) tData.ratings = {};
            if (typeof tData.likes !== 'number') tData.likes = 0;
            if (typeof tData.dislikes !== 'number') tData.dislikes = 0;

            const currentRate = tData.ratings[callerKey.toLowerCase()] || null;
            const action = data.action;

            if (currentRate === action) {
                if (action === 'like') tData.likes = Math.max(0, tData.likes - 1);
                if (action === 'dislike') tData.dislikes = Math.max(0, tData.dislikes - 1);
                delete tData.ratings[callerKey.toLowerCase()];
            } else if (currentRate && currentRate !== action) {
                if (currentRate === 'like') tData.likes = Math.max(0, tData.likes - 1);
                if (currentRate === 'dislike') tData.dislikes = Math.max(0, tData.dislikes - 1);
                if (action === 'like') tData.likes += 1;
                if (action === 'dislike') tData.dislikes += 1;
                tData.ratings[callerKey.toLowerCase()] = action;
            } else {
                if (action === 'like') tData.likes += 1;
                if (action === 'dislike') tData.dislikes += 1;
                tData.ratings[callerKey.toLowerCase()] = action;
            }

            await dataManager.saveUserData(tKey, {
                likes: tData.likes,
                dislikes: tData.dislikes,
                ratings: tData.ratings
            });

            const newRating = tData.ratings[callerKey.toLowerCase()] || null;
            socket.emit('playerRatingResult', {
                targetName: targetName,
                likes: tData.likes,
                dislikes: tData.dislikes,
                userRating: newRating
            });

            const ratePayload = {
                targetName: targetName,
                likes: tData.likes,
                dislikes: tData.dislikes
            };
            const callerRoom = players[socket.id]?.room;
            if (callerRoom) io.to(callerRoom).emit('playerRatingUpdated', ratePayload);
            const targetSid = Object.keys(players).find(sid => players[sid]?.name && players[sid].name.toLowerCase() === tKey.toLowerCase());
            const targetRoom = targetSid ? players[targetSid]?.room : null;
            if (targetRoom && targetRoom !== callerRoom) {
                io.to(targetRoom).emit('playerRatingUpdated', ratePayload);
            }
        } catch (err) {
            console.error('[Social] ratePlayer hatası:', err);
        }
    });

    // 14. OYUNCU ŞİKAYET / RAPORLAMA
    socket.on('reportPlayer', (data) => {
        const caller = players[socket.id];
        if (!caller || !data) return;

        const targetName = dataManager.sanitizeString(String(data.targetUsername || ''), 30);
        const reason = dataManager.sanitizeString(String(data.reason || 'Belirtilmedi'), 150);
        const room = dataManager.sanitizeString(String(data.room || caller.room || 'sokak'), 40);

        if (!targetName) return;
        if (targetName.toLowerCase() === caller.name.toLowerCase()) {
            socket.emit('gameError', 'Kendinizi şikayet edemezsiniz.');
            return;
        }
        if (!checkRateLimit(socket, 'reportPlayer', 1, 15000)) {
            socket.emit('gameError', 'Çok sık şikayet gönderiyorsunuz! Lütfen 15 saniye bekleyin.');
            return;
        }

        const reportEntry = {
            id: 'rep_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            reporter: caller.name,
            target: targetName,
            reason: reason || 'Belirtilmedi',
            room: room,
            createdAt: new Date().toISOString()
        };
        addReport(reportEntry);

        for (const sid in players) {
            const p = players[sid];
            if (p && (dataManager.isUserStaff ? dataManager.isUserStaff(p.name) : (p.isAdmin || p.isMod))) {
                io.to(sid).emit('newPlayerReport', reportEntry);
                io.to(sid).emit('systemMessage', `🚩 [ŞİKAYET] ${caller.name} -> ${targetName} (${room}): "${reportEntry.reason}"`);
            }
        }

        socket.emit('systemMessage', `🚩 ${targetName} hakkındaki şikayetin yetkililere iletildi. Teşekkürler!`);
    });
}

module.exports = { registerProfileAndReportsHandlers };
