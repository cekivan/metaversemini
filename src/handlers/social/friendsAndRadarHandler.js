// src/handlers/social/friendsAndRadarHandler.js - Arkadaşlık, Çevrimiçi Oyuncular ve Canlı Dünya Radarı
const dataManager = require('../../dataManager');
const tableManager = require('../../tableManager');
const { getActiveGames } = require('../../coordinators/gameState');
const { checkRateLimit } = require('../../utils/securityUtils');

function registerFriendsAndRadarHandlers(io, socket, players, helpers = {}) {
    const { getPlayerDetailedLocation } = helpers;

    // 7. ARKADAŞLIK İSTEĞİ GÖNDERME
    socket.on('sendFriendRequest', (data) => {
        if (!players[socket.id] || !data || typeof data.targetUsername !== 'string' || !data.targetUsername) return;
        if (!checkRateLimit(socket, 'friendReq', 4, 3000)) return;
        let sender = players[socket.id];
        let senderKey = dataManager.findUserKey(sender.name) || sender.name;
        let senderData = dataManager.persistentData.users[senderKey];
        let targetUser = (data.targetUsername || "").trim();

        if (senderKey.toLowerCase() === targetUser.toLowerCase()) {
            socket.emit('gameError', "Kendinizi arkadaş olarak ekleyemezsiniz!");
            return;
        }

        let targetKey = dataManager.findUserKey(targetUser);
        if (!targetKey) {
            socket.emit('gameError', "Böyle bir kullanıcı bulunamadı!");
            return;
        }
        let targetData = dataManager.persistentData.users[targetKey];

        if (!senderData.friends) senderData.friends = [];
        if (senderData.friends.some(f => f.toLowerCase() === targetKey.toLowerCase())) {
            socket.emit('gameError', `${targetKey} zaten arkadaş listenizde!`);
            return;
        }

        if (!targetData.friendRequests) targetData.friendRequests = [];
        if (targetData.friendRequests.some(r => r.toLowerCase() === senderKey.toLowerCase())) {
            socket.emit('gameError', `${targetKey} kullanıcısına zaten bekleyen bir arkadaşlık isteğiniz var!`);
            return;
        }

        if (senderData.friendRequests && senderData.friendRequests.some(r => r.toLowerCase() === targetKey.toLowerCase())) {
            senderData.friendRequests = senderData.friendRequests.filter(r => r.toLowerCase() !== targetKey.toLowerCase());
            targetData.friendRequests = targetData.friendRequests.filter(r => r.toLowerCase() !== senderKey.toLowerCase());

            if (!senderData.friends) senderData.friends = [];
            if (!targetData.friends) targetData.friends = [];
            if (!senderData.friends.some(f => f.toLowerCase() === targetKey.toLowerCase())) senderData.friends.push(targetKey);
            if (!targetData.friends.some(f => f.toLowerCase() === senderKey.toLowerCase())) targetData.friends.push(senderKey);

            dataManager.savePersistentData();

            socket.emit('systemMessage', `👥 ${targetKey} ile karşılıklı istek gönderdiğiniz için otomatik arkadaş oldunuz!`);
            socket.emit('friendListUpdate', dataManager.getFriendListData(senderKey, players));
            socket.emit('friendRequestsUpdate', senderData.friendRequests || []);

            for (let sid in players) {
                if (players[sid]?.name && players[sid].name.toLowerCase() === targetKey.toLowerCase()) {
                    io.to(sid).emit('systemMessage', `👥 ${senderKey} arkadaşlık teklifinizi onayladı! Artık arkadaşsınız.`);
                    io.to(sid).emit('friendListUpdate', dataManager.getFriendListData(targetKey, players));
                    io.to(sid).emit('friendRequestsUpdate', targetData.friendRequests || []);
                }
            }
            return;
        }

        targetData.friendRequests.push(senderKey);
        dataManager.savePersistentData();

        socket.emit('systemMessage', `👥 ${targetKey} oyuncusuna arkadaşlık isteği gönderildi.`);

        for (let sid in players) {
            if (players[sid]?.name && players[sid].name.toLowerCase() === targetKey.toLowerCase()) {
                io.to(sid).emit('friendRequestsUpdate', targetData.friendRequests);
                io.to(sid).emit('friendRequestReceived', { fromUsername: senderKey });
                io.to(sid).emit('systemMessage', `👥 ${senderKey} sana arkadaşlık isteği gönderdi!`);
            }
        }
    });

    // 8. ARKADAŞLIK İSTEĞİNE YANIT VERME
    socket.on('respondFriendRequest', (data) => {
        if (!players[socket.id] || !data || typeof data.fromUsername !== 'string') return;
        let responder = players[socket.id];
        let responderKey = dataManager.findUserKey(responder.name) || responder.name;
        let responderData = dataManager.persistentData.users[responderKey];
        if (!responderData) return;
        let fromUser = data.fromUsername.trim();
        if (!fromUser) return;

        let fromKey = dataManager.findUserKey(fromUser);
        if (!fromKey || fromKey.toLowerCase() === responderKey.toLowerCase()) return;
        let fromData = dataManager.persistentData.users[fromKey];
        if (!fromData) return;

        const hasPendingReq = Array.isArray(responderData.friendRequests) &&
            responderData.friendRequests.some(u => typeof u === 'string' && u.toLowerCase() === fromKey.toLowerCase());
        if (!hasPendingReq) {
            socket.emit('gameError', 'Bu kullanıcıdan bekleyen bir arkadaşlık isteği bulunmuyor!');
            return;
        }

        if (responderData.friendRequests) {
            responderData.friendRequests = responderData.friendRequests.filter(u => u.toLowerCase() !== fromKey.toLowerCase());
        }
        if (fromData.friendRequests) {
            fromData.friendRequests = fromData.friendRequests.filter(u => u.toLowerCase() !== responderKey.toLowerCase());
        }

        if (data.accept) {
            if (!responderData.friends) responderData.friends = [];
            if (!fromData.friends) fromData.friends = [];

            if (!responderData.friends.some(f => f.toLowerCase() === fromKey.toLowerCase())) responderData.friends.push(fromKey);
            if (!fromData.friends.some(f => f.toLowerCase() === responderKey.toLowerCase())) fromData.friends.push(responderKey);

            dataManager.savePersistentData();

            socket.emit('systemMessage', `👥 ${fromKey} ile artık arkadaşsınız!`);
            socket.emit('friendListUpdate', dataManager.getFriendListData(responderKey, players));
            socket.emit('friendRequestsUpdate', responderData.friendRequests || []);

            for (let sid in players) {
                if (players[sid]?.name && players[sid].name.toLowerCase() === fromKey.toLowerCase()) {
                    io.to(sid).emit('systemMessage', `👥 ${responderKey} arkadaşlık isteğini kabul etti! Artık arkadaşsınız.`);
                    io.to(sid).emit('friendListUpdate', dataManager.getFriendListData(fromKey, players));
                    io.to(sid).emit('friendRequestsUpdate', fromData.friendRequests || []);
                }
            }
        } else {
            dataManager.savePersistentData();
            socket.emit('friendRequestsUpdate', responderData.friendRequests || []);
            socket.emit('systemMessage', `ℹ️ ${fromKey} kullanıcısının arkadaşlık isteğini sildiniz.`);
        }
    });

    // 9. ARKADAŞ SİLME
    socket.on('removeFriend', (data) => {
        if (!players[socket.id] || !data || typeof data.username !== 'string' || !data.username) return;
        let username = players[socket.id].name;
        let userKey = dataManager.findUserKey(username) || username;
        let targetKey = dataManager.findUserKey((data.username || "").trim());
        if (!targetKey) return;

        let uData = dataManager.persistentData.users[userKey];
        let tData = dataManager.persistentData.users[targetKey];

        if (uData && uData.friends) {
            uData.friends = uData.friends.filter(f => f.toLowerCase() !== targetKey.toLowerCase());
        }
        if (tData && tData.friends) {
            tData.friends = tData.friends.filter(f => f.toLowerCase() !== userKey.toLowerCase());
        }
        dataManager.savePersistentData();

        socket.emit('friendListUpdate', dataManager.getFriendListData(userKey, players));
        socket.emit('systemMessage', `👥 ${targetKey} arkadaş listenizden çıkarıldı.`);

        for (let sid in players) {
            if (players[sid]?.name && players[sid].name.toLowerCase() === targetKey.toLowerCase()) {
                io.to(sid).emit('friendListUpdate', dataManager.getFriendListData(targetKey, players));
                io.to(sid).emit('systemMessage', `ℹ️ ${userKey} seni arkadaş listesinden çıkardı.`);
            }
        }
    });

    // 10. ARKADAŞ LİSTESİ SORGULAMA
    socket.on('getFriendsList', () => {
        if (!players[socket.id]) return;
        let username = players[socket.id].name;
        let uKey = dataManager.findUserKey(username) || username;
        let uData = dataManager.persistentData.users[uKey];
        socket.emit('friendListUpdate', dataManager.getFriendListData(uKey, players));
        socket.emit('friendRequestsUpdate', uData?.friendRequests || []);
    });

    // 11. ÇEVRİMİÇİ OYUNCULARI LİSTELEME
    socket.on('getOnlinePlayers', () => {
        if (!players[socket.id]) return;

        let requester = players[socket.id];
        let requesterName = requester.name;
        let requesterKey = (dataManager.findUserKey ? dataManager.findUserKey(requesterName) : null) || requesterName;
        let requesterData = dataManager.persistentData.users[requesterKey] || {};
        let requesterFriends = Array.isArray(requesterData.friends)
            ? requesterData.friends.map(f => (typeof f === 'string' ? f : (f.name || f.username || '')).toLowerCase())
            : [];

        let list = [];
        for (let sid in players) {
            let p = players[sid];
            if (!p || !p.name) continue;
            if (sid.startsWith('bot_') || p.isBot || p.name.startsWith('🤖')) continue;

            let pKey = (dataManager.findUserKey ? dataManager.findUserKey(p.name) : null) || p.name;
            let uData = dataManager.persistentData.users[pKey] || {};
            let rawLoc = (typeof getPlayerDetailedLocation === 'function')
                ? getPlayerDetailedLocation(sid, p)
                : (p.room || 'sokak');

            let friendlyLoc = (rawLoc || '').replace(/\s*\(X:\s*-?\d+,\s*Y:\s*-?\d+\)/gi, '').trim();

            let isSelf = (sid === socket.id);
            let isFriend = requesterFriends.includes(p.name.toLowerCase());
            const isMasked = !!((p.anonMaskExpiresAt && p.anonMaskExpiresAt > Date.now()) || (uData.anonMaskExpiresAt && uData.anonMaskExpiresAt > Date.now()));

            if (isMasked && !isSelf) {
                list.push({
                    id: sid,
                    username: '???',
                    isAnon: true,
                    gender: p.gender || uData.gender || 'male',
                    room: 'hidden',
                    location: '🎭 Gizli Lokasyon',
                    isAdmin: false,
                    isMod: false,
                    role: 'anon',
                    isVip: false,
                    isFishing: false,
                    hasTea: false,
                    isSelf: false,
                    isFriend: false,
                    money: 0,
                    house: null
                });
            } else {
                list.push({
                    id: sid,
                    username: p.name,
                    isAnon: isMasked,
                    gender: p.gender || uData.gender || 'male',
                    room: p.room || 'sokak',
                    location: friendlyLoc || '🌳 Meydan',
                    isAdmin: dataManager.normalizeRole(p.role) === 'admin',
                    isMod: dataManager.normalizeRole(p.role) === 'mod',
                    role: dataManager.normalizeRole(p.role),
                    isVip: !!(uData.isVip || (p.money && p.money >= 50000)),
                    isFishing: !!p.isFishing,
                    hasTea: !!p.hasTea,
                    isSelf: isSelf,
                    isFriend: isFriend,
                    money: p.money || 0,
                    house: uData.house || (uData.houses ? Object.values(uData.houses)[0] : null)
                });
            }
        }

        list.sort((a, b) => {
            if (a.isSelf) return -1;
            if (b.isSelf) return 1;
            if (a.isFriend && !b.isFriend) return -1;
            if (!a.isFriend && b.isFriend) return 1;
            return a.username.localeCompare(b.username, 'tr');
        });

        socket.emit('onlinePlayersListUpdate', {
            total: list.length,
            players: list
        });
    });

    // 11.5 CANLI DÜNYA RADARI
    socket.on('getWorldRadar', () => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'getWorldRadar', 12, 3000)) return;

        const now = Date.now();
        const requester = players[socket.id];
        const requesterName = requester.name;
        const requesterKey = (dataManager.findUserKey ? dataManager.findUserKey(requesterName) : null) || requesterName;
        const requesterData = dataManager.persistentData.users[requesterKey] || {};
        const requesterFriends = Array.isArray(requesterData.friends)
            ? requesterData.friends.map(f => (typeof f === 'string' ? f : (f.name || f.username || '')).toLowerCase())
            : [];

        const roomCounts = { housing_portal: 0 };
        let totalOnline = 0;
        let fishingCount = 0;
        const onlineFriends = [];

        for (const sid in players) {
            const p = players[sid];
            if (!p || !p.name || sid.startsWith('bot_') || p.isBot || p.name.startsWith('🤖')) continue;
            totalOnline++;

            const pKey = (dataManager.findUserKey ? dataManager.findUserKey(p.name) : null) || p.name;
            const uData = dataManager.persistentData.users[pKey] || {};
            const isMasked = !!((p.anonMaskExpiresAt && p.anonMaskExpiresAt > now) || (uData.anonMaskExpiresAt && uData.anonMaskExpiresAt > now));
            if (isMasked && sid !== socket.id) continue;

            const r = p.room || 'sokak';
            roomCounts[r] = (roomCounts[r] || 0) + 1;
            if (r.startsWith('house_')) roomCounts.housing_portal += 1;
            if (p.isFishing && (r === 'sahil' || r === 'sahilv2' || r === 'sahil_yolu')) fishingCount++;

            if (sid !== socket.id && requesterFriends.includes(p.name.toLowerCase())) {
                onlineFriends.push({
                    id: sid,
                    username: p.name,
                    room: r,
                    isInSameRoom: r === (requester.room || 'sokak')
                });
            }
        }

        const openTables = [];
        const allTables = (typeof tableManager.getTables === 'function') ? tableManager.getTables() : {};
        const activeGames = (typeof getActiveGames === 'function') ? getActiveGames() : {};

        for (const tid in allTables) {
            const t = allTables[tid];
            if (!t) continue;
            const g = activeGames[tid];
            const isActive = !!g;
            const minP = Number(t.min) || 2;
            const category = (typeof tableManager.getGameCategory === 'function') ? tableManager.getGameCategory(t.baseType) : (t.baseType || '');
            const targetRoom = (category === 'okey101' || category === 'batak' || category === 'tavla' || category === 'dost_kazigi')
                ? 'dostlar_kiraathanesi'
                : 'kafe';

            if (!isActive) {
                const humanSeated = Array.isArray(t.players)
                    ? t.players.filter(pid => pid && !String(pid).startsWith('bot_') && !(players[pid]?.isBot)).length
                    : 0;
                const seated = Array.isArray(t.players) ? t.players.length : 0;
                if (humanSeated > 0 && seated < minP) {
                    openTables.push({
                        id: t.id,
                        name: t.name || t.baseType,
                        baseType: t.baseType,
                        category,
                        seated,
                        min: minP,
                        waitingFor: minP - seated,
                        bet: Number(t.bet) || 0,
                        isActive: false,
                        hasBotSeat: false,
                        targetRoom
                    });
                }
            } else {
                const realPlayers = (g.players || []).filter(pid => pid && !String(pid).startsWith('bot_') && !(g.playerProfiles?.[pid]?.isBot) && !(players[pid]?.isBot));
                const botSeats = (g.players || []).filter(pid => pid && (String(pid).startsWith('bot_') || g.playerProfiles?.[pid]?.isBot || players[pid]?.isBot));
                if (realPlayers.length > 0 && botSeats.length > 0) {
                    openTables.push({
                        id: t.id,
                        name: t.name || t.baseType,
                        baseType: t.baseType,
                        category,
                        seated: realPlayers.length,
                        min: minP,
                        waitingFor: botSeats.length,
                        bet: Number(t.bet) || 0,
                        isActive: true,
                        hasBotSeat: true,
                        targetRoom
                    });
                }
            }
        }

        openTables.sort((a, b) => {
            if (a.isActive !== b.isActive) return a.isActive ? 1 : -1;
            if (a.waitingFor !== b.waitingFor) return a.waitingFor - b.waitingFor;
            return b.seated - a.seated;
        });

        const PUBLIC_HUBS = ['dostlar_kiraathanesi', 'kafe', 'sokak', 'meydan_neon', 'sahilv2', 'sahil_yolu', 'avm_kat1', 'star_caddesi', 'dedenin_yeri', 'kultur_merkezi_lobi', 'cadde2'];
        let hottestRoom = null;
        let hottestCount = 0;
        const myCurRoom = requester.room || 'sokak';
        for (const r of PUBLIC_HUBS) {
            const c = roomCounts[r] || 0;
            const effective = (r === myCurRoom) ? Math.max(0, c - 1) : c;
            if (effective > hottestCount) {
                hottestCount = effective;
                hottestRoom = r;
            }
        }
        if (!hottestRoom) {
            hottestRoom = (myCurRoom === 'dostlar_kiraathanesi') ? 'sahilv2' : 'dostlar_kiraathanesi';
        }

        socket.emit('worldRadarUpdate', {
            totalOnline,
            roomCounts,
            fishingCount,
            openTables: openTables.slice(0, 6),
            onlineFriends: onlineFriends.slice(0, 8),
            hottestRoom,
            hottestCount,
            ts: now
        });
    });
}

module.exports = { registerFriendsAndRadarHandlers };
