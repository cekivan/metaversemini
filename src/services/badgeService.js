// src/services/badgeService.js - Rozet Eşik Tabloları, Seviye Ödülleri & Oyun İstatistik Takibi

const BADGE_TIER_TABLES = {
    gamer: [
        { level: 1, min: 1, max: 9, title: "Acemi Oyuncu" },
        { level: 2, min: 10, max: 24, title: "Masa yancısı" },
        { level: 3, min: 25, max: 49, title: "Kıdemli Oyuncu" },
        { level: 4, min: 50, max: 99, title: "Uzman Oyuncu" },
        { level: 5, min: 100, max: 199, title: "Usta Oyuncu" },
        { level: 6, min: 200, max: 349, title: "Büyük Usta" },
        { level: 7, min: 350, max: 599, title: "Racon Kesici" },
        { level: 8, min: 600, max: 999, title: "Şampiyon" },
        { level: 9, min: 1000, max: 1499, title: "Hükümdar" },
        { level: 10, min: 1500, max: 9999999, title: "Oyunbaz" }
    ],
    botanic: [
        { level: 1, min: 1, max: 14, title: "Acemi Bahçıvan" },
        { level: 2, min: 15, max: 49, title: "Çırak Bahçıvan" },
        { level: 3, min: 50, max: 99, title: "Kıdemli Bahçıvan" },
        { level: 4, min: 100, max: 199, title: "Uzman Bahçıvan" },
        { level: 5, min: 200, max: 399, title: "Usta Bahçıvan" },
        { level: 6, min: 400, max: 749, title: "Botanik Uzmanı" },
        { level: 7, min: 750, max: 1249, title: "Çiçek Üstadı" },
        { level: 8, min: 1250, max: 1999, title: "Botanik Şampiyonu" },
        { level: 9, min: 2000, max: 3499, title: "Flora Hükümdarı" },
        { level: 10, min: 3500, max: 9999999, title: "Efsanevi Botanikçi" }
    ],
    fish: [
        { level: 1, min: 1, max: 24, title: "Acemi Balıkçı" },
        { level: 2, min: 25, max: 99, title: "Çırak Balıkçı" },
        { level: 3, min: 100, max: 199, title: "Kıdemli Balıkçı" },
        { level: 4, min: 200, max: 399, title: "Uzman Balıkçı" },
        { level: 5, min: 400, max: 799, title: "Usta Balıkçı" },
        { level: 6, min: 800, max: 1599, title: "Kaptan Balıkçı" },
        { level: 7, min: 1600, max: 3199, title: "Deniz Kurdu" },
        { level: 8, min: 3200, max: 5999, title: "Okyanus Avcısı" },
        { level: 9, min: 6000, max: 9999, title: "Denizler Hükümdarı" },
        { level: 10, min: 10000, max: 9999999, title: "Poseidon'un Varisi" }
    ],
    mining: [
        { level: 1, min: 1, max: 24, title: "Acemi Madenci" },
        { level: 2, min: 25, max: 99, title: "Çırak Madenci" },
        { level: 3, min: 100, max: 199, title: "Kıdemli Madenci" },
        { level: 4, min: 200, max: 399, title: "Uzman Madenci" },
        { level: 5, min: 400, max: 799, title: "Usta Madenci" },
        { level: 6, min: 800, max: 1599, title: "Cevher Avcısı" },
        { level: 7, min: 1600, max: 3199, title: "Derin Kazıcı" },
        { level: 8, min: 3200, max: 5999, title: "Maden Şampiyonu" },
        { level: 9, min: 6000, max: 9999, title: "Yeraltı Hükümdarı" },
        { level: 10, min: 10000, max: 9999999, title: "Efsanevi Kazıcı" }
    ],
    resident: [
        { level: 1, min: 1, max: 3, title: "Yeni Sakin" },
        { level: 2, min: 4, max: 7, title: "1 Haftalık" },
        { level: 3, min: 8, max: 14, title: "2 Haftalık" },
        { level: 4, min: 15, max: 30, title: "1 Aylık" },
        { level: 5, min: 31, max: 60, title: "2 Aylık" },
        { level: 6, min: 61, max: 90, title: "3 Aylık" },
        { level: 7, min: 91, max: 180, title: "Kıdemli Sakin" },
        { level: 8, min: 181, max: 270, title: "Vatandaş" },
        { level: 9, min: 271, max: 365, title: "Onursal Sakin" },
        { level: 10, min: 366, max: 9999999, title: "Metaverse Kurucusu" }
    ]
};
BADGE_TIER_TABLES.fishing = BADGE_TIER_TABLES.fish;

function getBadgeThresholdList(badgeKey, isSeniority = false) {
    if (isSeniority || badgeKey === 'resident') return BADGE_TIER_TABLES.resident;
    if (badgeKey && BADGE_TIER_TABLES[badgeKey]) return BADGE_TIER_TABLES[badgeKey];
    return BADGE_TIER_TABLES.gamer;
}

const BADGE_CONFIG = {
    botanic: {
        id: 'botanic',
        name: 'Botanik Rozeti',
        shortName: 'Botanik',
        icon: '🌿',
        statKey: 'botanicHarvestCount',
        unit: 'Hasat',
        isSeniority: false
    },
    gamer: {
        id: 'gamer',
        name: 'Oyunbaz',
        shortName: 'Oyunbaz',
        icon: '🎮',
        statKey: 'gamerGamesCount',
        unit: 'El',
        isSeniority: false
    },
    mining: {
        id: 'mining',
        name: 'Madencilik',
        shortName: 'Madencilik',
        icon: '⛏️',
        statKey: 'minedRocksCount',
        unit: 'Kaya',
        isSeniority: false
    },
    fish: {
        id: 'fish',
        name: 'Balıkçılık',
        shortName: 'Balıkçılık',
        icon: '🎣',
        statKey: 'fishCaughtCount',
        unit: 'Balık',
        isSeniority: false
    },
    standup: {
        id: 'standup',
        name: 'Stand-Up Yıldızı',
        shortName: 'Stand-Up',
        icon: '🎙️',
        statKey: 'standupCount',
        unit: 'Gösteri',
        isSeniority: false
    },
    ganyan: {
        id: 'ganyan',
        name: 'Ganyan Şampiyonu',
        shortName: 'Ganyan',
        icon: '🏇',
        statKey: 'ganyanBetsCount',
        unit: 'Kupon',
        isSeniority: false
    },
    resident: {
        id: 'resident',
        name: 'Metaverse Sakini',
        shortName: 'Sakin',
        icon: '⭐',
        statKey: 'totalXP',
        unit: 'XP',
        isSeniority: false,
        isLevel: true
    }
};
BADGE_CONFIG.fishing = BADGE_CONFIG.fish;

function calculateBadgeTier(count, isSeniority = false, badgeKey = null) {
    count = Number(count) || 0;
    if (count <= 0) return 0;
    const list = getBadgeThresholdList(badgeKey, isSeniority);
    for (const t of list) {
        if (count >= t.min && count <= t.max) {
            return t.level;
        }
    }
    return 10;
}

function getBadgeThresholdInfo(level, isSeniority = false, badgeKey = null) {
    const list = getBadgeThresholdList(badgeKey, isSeniority);
    return list.find(t => t.level === level) || list[list.length - 1];
}

function createBadgeService({ persistentData, findUserKey, savePersistentData, serverContext }) {
    function checkAndAwardBadgeLevelUp(username, badgeKey, oldCount, newCount) {
        if (!username) return;
        const userKey = findUserKey(username) || username;
        const user = persistentData.users[userKey];
        if (!user) return;

        if (badgeKey === 'fishing') badgeKey = 'fish';

        const badgeCfg = BADGE_CONFIG[badgeKey] || BADGE_CONFIG.fish;
        if (!badgeCfg) return;

        let currentCount = (newCount !== undefined && newCount !== null) ? Number(newCount) : Number(user[badgeCfg.statKey] || 0);
        if (badgeKey === 'mining') {
            currentCount = Math.max(Number(user.minedRocksCount || 0), Number(user.minedCount || 0), currentCount);
        } else if (badgeKey === 'botanic') {
            currentCount = Math.max(Number(user.botanicHarvestCount || 0), Number(user.botanicHarvestPoints || 0), currentCount);
        } else if (badgeKey === 'gamer') {
            currentCount = Math.max(Number(user.gamerGamesCount || 0), currentCount);
        } else if (badgeKey === 'fish' || badgeKey === 'fishing') {
            currentCount = Math.max(Number(user.fishCaughtCount || 0), currentCount);
        }

        const targetLevel = calculateBadgeTier(currentCount, badgeCfg.isSeniority, badgeKey);
        if (targetLevel < 1) return;

        if (!user.claimedBadgeLevels) user.claimedBadgeLevels = {};
        if (!Array.isArray(user.claimedBadgeLevels[badgeKey])) {
            user.claimedBadgeLevels[badgeKey] = [];
        }

        if (!Array.isArray(user.badgeUnlockOrder)) {
            user.badgeUnlockOrder = ['resident'];
        }
        const bUnlockKey = (badgeKey === 'fish') ? 'fishing' : badgeKey;
        if (!user.badgeUnlockOrder.includes(bUnlockKey)) {
            user.badgeUnlockOrder.push(bUnlockKey);
        }

        const targetLower = String(userKey).toLowerCase();
        let hasAwarded = false;
        for (let lvl = 1; lvl <= targetLevel; lvl++) {
            if (user.claimedBadgeLevels[badgeKey].includes(lvl)) continue;
            user.claimedBadgeLevels[badgeKey].push(lvl);
            hasAwarded = true;

            const rewardMoney = lvl * 1000;
            const rewardDiamonds = lvl * 5;

            user.money = (Number(user.money) || 0) + rewardMoney;
            user.diamonds = (Number(user.diamonds) || 0) + rewardDiamonds;

            const info = getBadgeThresholdInfo(lvl, badgeCfg.isSeniority, badgeKey);
            const rankTitle = info ? info.title : `${lvl}. Seviye`;

            const payload = {
                badgeId: bUnlockKey,
                badgeName: badgeCfg.name,
                shortName: badgeCfg.shortName,
                badgeIcon: badgeCfg.icon,
                level: lvl,
                rankTitle: rankTitle,
                rewardMoney: rewardMoney,
                rewardDiamonds: rewardDiamonds,
                newMoney: user.money,
                newDiamonds: user.diamonds
            };

            let targetSocket = null;
            if (serverContext.players) {
                for (let sId in serverContext.players) {
                    const p = serverContext.players[sId];
                    const pName = p && (p.name || p.username);
                    if (pName && String(pName).toLowerCase() === targetLower) {
                        p.money = user.money;
                        p.diamonds = user.diamonds;
                        if (serverContext.io && serverContext.io.sockets && serverContext.io.sockets.sockets) {
                            targetSocket = serverContext.io.sockets.sockets.get(sId);
                        }
                        break;
                    }
                }
            }

            if (targetSocket) {
                targetSocket.emit('badgeLevelUp', payload);
                targetSocket.emit('moneyUpdate', user.money);
                targetSocket.emit('diamondUpdate', user.diamonds);
                targetSocket.emit('systemMessage', `🎉 TEBRİKLER! ${badgeCfg.name} ${lvl}. Seviyeye ulaştınız! Ödülünüz: +${rewardMoney.toLocaleString('tr-TR')} TL & +${rewardDiamonds} Elmas!`);
            } else {
                if (!user.pendingBadgeLevelUps) user.pendingBadgeLevelUps = [];
                user.pendingBadgeLevelUps.push(payload);
            }
        }

        if (hasAwarded) {
            savePersistentData();
        }
    }

    function checkAndAwardResidentLevel(username, seniorityDays) {
        if (!username) return;
        const userKey = findUserKey(username) || username;
        const user = persistentData.users[userKey];
        if (!user) return;

        const days = Math.max(1, Number(seniorityDays) || 1);
        const lastCheckedDays = user.lastCheckedSeniorityDays !== undefined ? user.lastCheckedSeniorityDays : 0;

        checkAndAwardBadgeLevelUp(username, 'resident', lastCheckedDays, days);
        user.lastCheckedSeniorityDays = days;
    }

    function recordGamePlayed(username, gameKey, countMultiplier = 1) {
        if (!username || typeof username !== 'string') return;
        const userKey = findUserKey(username) || username;
        const user = persistentData.users[userKey];
        if (!user) return;

        const multiplier = Math.max(1, Number(countMultiplier) || 1);

        const boardGameKeys = ['gamer', 'batak', 'okey', 'okey101', 'tavla', 'billiard', 'chess', 'amiral', 'amiralbatti', 'xox', 'dostkazigi'];
        const isBoardGame = boardGameKeys.includes(gameKey);

        let oldGamerCount = 0;
        let newGamerCount = 0;

        if (isBoardGame) {
            if (user.gamerGamesCount === undefined || user.gamerGamesCount === null) {
                user.gamerGamesCount = (Number(user.batakGamesCount) || 0) +
                                      (Number(user.okeyGamesCount) || 0) +
                                      (Number(user.tavlaGamesCount) || 0) +
                                      (Number(user.billiardGamesCount) || 0) +
                                      (Number(user.chessGamesCount) || 0) +
                                      (Number(user.amiralBattiGamesCount) || 0) +
                                      (Number(user.xoxGamesCount) || 0) +
                                      (Number(user.dostKazigiGamesCount) || 0);
            }
            oldGamerCount = Number(user.gamerGamesCount) || 0;
            user.gamerGamesCount = oldGamerCount + multiplier;
            newGamerCount = user.gamerGamesCount;
        }

        const fieldMap = {
            'batak': 'batakGamesCount',
            'okey': 'okeyGamesCount',
            'okey101': 'okeyGamesCount',
            'tavla': 'tavlaGamesCount',
            'billiard': 'billiardGamesCount',
            'chess': 'chessGamesCount',
            'amiral': 'amiralBattiGamesCount',
            'amiralbatti': 'amiralBattiGamesCount',
            'xox': 'xoxGamesCount',
            'dostkazigi': 'dostKazigiGamesCount',
            'standup': 'standupCount',
            'ganyan': 'ganyanBetsCount',
            'fish': 'fishCaughtCount',
            'fishing': 'fishCaughtCount',
            'mining': 'minedRocksCount',
            'botanic': 'botanicHarvestCount'
        };

        let oldSpecificCount = 0;
        let newSpecificCount = 0;

        if (fieldMap[gameKey]) {
            const field = fieldMap[gameKey];
            oldSpecificCount = Number(user[field]) || 0;
            user[field] = oldSpecificCount + multiplier;
            newSpecificCount = user[field];
            if (gameKey === 'mining') {
                user.minedCount = Number(user.minedCount || 0) + multiplier;
            } else if (gameKey === 'botanic') {
                user.botanicHarvestPoints = Number(user.botanicHarvestPoints || 0) + multiplier;
            }
        }

        if (!Array.isArray(user.badgeUnlockOrder)) {
            user.badgeUnlockOrder = ['resident'];
        } else {
            const legacyKeys = ['batak', 'okey', 'okey101', 'tavla', 'billiard', 'chess', 'amiral', 'amiralbatti', 'xox', 'dostkazigi'];
            const normalized = [];
            let gamerFound = false;
            user.badgeUnlockOrder.forEach(k => {
                if (k === 'fish') {
                    if (!normalized.includes('fishing')) normalized.push('fishing');
                } else if (legacyKeys.includes(k) || k === 'gamer') {
                    if (!gamerFound) {
                        normalized.push('gamer');
                        gamerFound = true;
                    }
                } else if (!normalized.includes(k)) {
                    normalized.push(k);
                }
            });
            if (!normalized.includes('resident')) {
                normalized.unshift('resident');
            }
            user.badgeUnlockOrder = normalized;
        }
        const badgeKey = isBoardGame ? 'gamer' : (gameKey === 'fish' ? 'fishing' : gameKey);
        if (!user.badgeUnlockOrder.includes(badgeKey)) {
            user.badgeUnlockOrder.push(badgeKey);
        }

        savePersistentData();

        if (isBoardGame) {
            checkAndAwardBadgeLevelUp(username, 'gamer', oldGamerCount, newGamerCount);
        } else if (BADGE_CONFIG[gameKey]) {
            checkAndAwardBadgeLevelUp(username, gameKey, oldSpecificCount, newSpecificCount);
        }
    }

    return {
        checkAndAwardBadgeLevelUp,
        checkAndAwardResidentLevel,
        recordGamePlayed
    };
}

module.exports = {
    createBadgeService,
    BADGE_TIER_TABLES,
    BADGE_CONFIG,
    calculateBadgeTier,
    getBadgeThresholdInfo,
    getBadgeThresholdList
};
