// server.js - Mini Metaverse Ana Sunucusu & Modüler Soket Orkestratörü
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const config = require('./src/config');
const dataManager = require('./src/dataManager');
const tableManager = require('./src/tableManager');
const gameCoordinator = require('./src/gameCoordinator');
const fatherPetManager = require('./src/fatherPetManager');
const { startTurnClocks } = require('./src/coordinators/turnClock');
const guestSessions = require('./src/guestSessions');
const databaseGate = require('./src/databaseGate');
const petManager = require('./src/petManager');
const { getRoomSpawn } = require('./src/config/roomSpawns');
const { canEnterRoom, handleRoomExitCleanup, syncHouseRoomOnEnter } = require('./src/rooms/roomRegistry');
const { movePlayerToRoom } = require('./src/rooms/roomTransition');
const { checkRateLimit, getClientIp } = require('./src/utils/securityUtils');
const { createStaticAssets } = require('./src/utils/staticAssets');

// Handler Modülleri
const { registerAuthHandlers } = require('./src/handlers/authHandler');
const { registerSocialHandlers } = require('./src/handlers/socialHandler');
const { registerHousingHandlers } = require('./src/handlers/housingHandler');
const { registerEconomyHandlers, handleEconomyDisconnect, playerSwanTimers, clearKiraathaneDrinkForPlayer } = require('./src/handlers/economyHandler');
const { registerFishingHandlers } = require('./src/handlers/fishingHandler');
const { registerAdminHandlers } = require('./src/handlers/adminHandler');
const { registerGameActionHandlers, handlePlayerLeaveTable } = require('./src/handlers/gameActionHandler');
const { registerVoiceHandlers, cleanupSocketVoice } = require('./src/handlers/voiceHandler');
const { registerBlackjackHandlers, removePlayerFromBlackjack } = require('./src/handlers/blackjackHandler');
const { registerRouletteHandlers } = require('./src/handlers/rouletteHandler');
const { registerSlotHandlers } = require('./src/handlers/slotHandler');
const { initGanyanEngine, registerGanyanHandlers, handleGanyanDisconnect } = require('./src/handlers/ganyanHandler');
const { initNargileLounge, registerNargileLoungeHandlers, handlePlayerDisconnect: handleNargileDisconnect } = require('./src/handlers/nargileLoungeHandler');
const { registerPetShopHandlers } = require('./src/handlers/petShopHandler');
const { registerVipClubHandlers } = require('./src/handlers/vipClubHandler');
const { registerKulturMerkeziHandlers, handleHallExit, handleKulturDisconnect } = require('./src/handlers/kulturMerkeziHandler');
const { startBotanicEngine, registerBotanicHandlers } = require('./src/handlers/botanicHandler');
const { startMiningEngine, registerMiningHandlers } = require('./src/handlers/miningHandler');
const { registerZeusHandlers } = require('./src/handlers/zeusHandler');
const { registerDailyRewardHandlers } = require('./src/handlers/dailyRewardHandler');
const adManager = require('./src/adManager');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Metin dosyaları sıkıştırılmış ve içerik özetli sürümle; görseller ve diğer her şey express.static ile
app.use(createStaticAssets(path.join(__dirname, 'public'), { versionSources: ['js/lazyLoader.js'] }));
app.use(express.static(path.join(__dirname, 'public')));
// Geliştirici Varlık Kaydetme Uç Noktası (Yalnızca açıkça ALLOW_DEV_ASSET_UPLOAD=true iken yerel geliştirme için)
// Büyük gövde yalnızca bu uç noktada ve izin denetiminden sonra okunur
function requireLocalDev(req, res, next) {
    const isLocal = req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1';
    if (process.env.ALLOW_DEV_ASSET_UPLOAD !== 'true' || !isLocal) {
        return res.status(403).json({ error: 'Bu geliştirici endpointi güvenlik nedeniyle devre dışıdır.' });
    }
    next();
}
app.post('/api/dev/save-pet-asset', requireLocalDev, express.json({ limit: '10mb' }), (req, res) => {
    try {
        const { filename, base64 } = req.body;
        if (!filename || !base64) return res.status(400).json({ error: 'Missing filename or base64' });
        const cleanName = path.basename(filename);
        if (!/^[a-zA-Z0-9_\-\.]+\.(png|jpg|jpeg)$/i.test(cleanName)) {
            return res.status(400).json({ error: 'Geçersiz dosya adı veya uzantısı! Yalnızca PNG/JPG desteklenir.' });
        }
        const targetFolder = path.join(__dirname, 'public', 'assets', 'pets');
        if (!fs.existsSync(targetFolder)) fs.mkdirSync(targetFolder, { recursive: true });
        const filePath = path.join(targetFolder, cleanName);
        const raw = base64.replace(/^data:image\/\w+;base64,/, '');
        fs.writeFileSync(filePath, Buffer.from(raw, 'base64'));
        console.log(`[PetAsset] Saved sprite asset to: ${filePath}`);
        return res.json({ success: true, filePath });
    } catch (err) {
        console.error('[PetAsset] Error saving asset:', err);
        return res.status(500).json({ error: err.message });
    }
});

// Hafif sunucu event-loop gecikme örneklemesi (/perf ölçeri için, unref ile test çıkışını bloklamaz)
let _lastElTick = Date.now();
let _serverEventLoopLagMs = 0;
const _elLagInterval = setInterval(() => {
    const now = Date.now();
    _serverEventLoopLagMs = Math.max(0, (now - _lastElTick) - 2000);
    _lastElTick = now;
}, 2000);
if (typeof _elLagInterval.unref === 'function') _elLagInterval.unref();

// Çevrimiçi Oyuncular Havuzu
const players = {};
dataManager.setServerContext(io, players);

const {
    getPlayersInRoom,
    givePlayerTeaWithTimer,
    getPlayerDetailedLocation,
    getAdminOnlineUsers,
    getAdminSanctionsList,
    playerFishingTimers,
    playerTeaTimers
} = require('./src/utils/playerHelpers');

function getRoomPlayers(roomName) {
    return getPlayersInRoom(players, roomName);
}

function getRoomPlayerCounts() {
    const counts = { housing_portal: 0 };
    for (const sid in players) {
        const p = players[sid];
        if (!p || !p.name || sid.startsWith('bot_') || p.isBot || p.name.startsWith('🤖')) continue;
        const r = p.room || 'sokak';
        counts[r] = (counts[r] || 0) + 1;
        if (r.startsWith('house_')) {
            counts.housing_portal += 1;
        }
    }
    return counts;
}

// Oda doluluğu herkese gider: art arda oda değişimleri tek yayında birleşir
// Kalabalık sunucuda (40+ çevrimiçi) 1.5 sn birleştirme ile global io.emit trafiğini ~%90 azaltır
let roomCountsTimer = null;
function broadcastRoomCounts() {
    if (roomCountsTimer) return;
    const totalOnline = Object.keys(players).length;
    const delayMs = totalOnline >= 40 ? 1500 : 200;
    roomCountsTimer = setTimeout(() => {
        roomCountsTimer = null;
        io.emit('roomCountsUpdate', getRoomPlayerCounts());
    }, delayMs);
}

// Yürüyüş yayını: aynı odadaki adımlar tek pakette toplanır (N oyuncuda N² yerine N paket).
// Kalabalıkta dinamik aralık (33ms -> 60ms -> 80ms) ile 500 oyuncuda sunucu CPU/bant genişliği korunur.
// Durma, oturma ve ışınlanma beklemeden 'playerMoved' ile gider; sıraları bu yüzden bozulmaz.
const MOVE_FLUSH_MS = 33;
const pendingMoves = new Map(); // socketId -> oda
let moveFlushTimer = null;

function getAdaptiveMoveFlushMs(room) {
    const totalOnline = Object.keys(players).length;
    const roomMembers = room ? io.sockets.adapter.rooms.get(room) : null;
    const roomCount = roomMembers ? roomMembers.size : 0;
    if (totalOnline >= 120 || roomCount >= 30) return 80;
    if (totalOnline >= 40 || roomCount >= 15) return 60;
    return MOVE_FLUSH_MS;
}

function queueMove(socketId, room) {
    pendingMoves.set(socketId, room);
    if (!moveFlushTimer) moveFlushTimer = setTimeout(flushMoves, getAdaptiveMoveFlushMs(room));
}

function flushMoves() {
    moveFlushTimer = null;
    const byRoom = new Map();
    for (const [sid, room] of pendingMoves) {
        const p = players[sid];
        if (!p || p.room !== room) continue; // bu arada odadan ayrıldı
        if (!byRoom.has(room)) byRoom.set(room, []);
        // [kimlik, x, y, 1: yürüyor + 2: koşuyor, yön]
        byRoom.get(room).push(sid, p.x, p.y, (p.isMoving ? 1 : 0) + (p.isSprinting ? 2 : 0), p.facing || 'down');
    }
    pendingMoves.clear();
    for (const [room, moves] of byRoom) {
        const members = io.sockets.adapter.rooms.get(room);
        if (members && members.size > 1) io.to(room).emit('playersMoved', moves);
    }
}

let _onlineCountTimer = null;
function broadcastOnlineCount() {
    broadcastRoomCounts();
    if (_onlineCountTimer) return;
    const totalOnline = Object.keys(players).length;
    const delayMs = totalOnline >= 40 ? 1500 : 150;
    _onlineCountTimer = setTimeout(() => {
        _onlineCountTimer = null;
        let count = 0;
        for (const sid in players) {
            const p = players[sid];
            if (p && p.name && !sid.startsWith('bot_') && !p.isBot && !p.name.startsWith('🤖')) count++;
        }
        io.emit('onlineCountUpdate', count);
    }, delayMs);
}

const helpers = {
    getPlayersInRoom: (room) => getPlayersInRoom(players, room),
    givePlayerTeaWithTimer: (sid, uname, dur) => givePlayerTeaWithTimer(io, players, sid, uname, dur),
    getPlayerDetailedLocation: (sid, p) => getPlayerDetailedLocation(sid, p),
    getAdminOnlineUsers: () => getAdminOnlineUsers(players),
    getAdminSanctionsList: () => getAdminSanctionsList(),
    broadcastOnlineCount: () => broadcastOnlineCount(),
    broadcastRoomCounts: () => broadcastRoomCounts(),
    movePlayerToRoom: (opts) => movePlayerToRoom({
        io,
        players,
        cleanupRoomBeforeLeave: helpers.cleanupRoomBeforeLeave,
        getPlayersInRoom: helpers.getPlayersInRoom,
        broadcastRoomCounts,
        pendingMoves,
        ...opts
    }),
    cleanupRoomBeforeLeave: (oldRoom, newRoom, socket) => handleRoomExitCleanup(oldRoom, newRoom, {
        io,
        players,
        socket,
        playerFishingTimers,
        playerTeaTimers,
        playerSwanTimers,
        clearKiraathaneDrinkForPlayer,
        handlePlayerLeaveTable,
        removePlayerFromBlackjack,
        handleNargileDisconnect,
        handleHallExit
    }),
    playerFishingTimers,
    playerTeaTimers
};

// Baba Peti (Denizden Babam Çıksa Yerim) Yöneticisini Başlat
fatherPetManager.init(io, players, dataManager);

// Sevimli Evcil Hayvan (Pet Shop) Yöneticisini Başlat
petManager.init(io, players, dataManager);

// Altılı Ganyan Hipodrom Yarış Motorunu Başlat
initGanyanEngine(io, players);

// Otantik Nargile Lounge Motorunu Başlat
initNargileLounge(io, players);

// Canlı Reklam Panoları ve TV Ağı Motorunu Başlat
adManager.init(io, players);

// 🌿 Botanik Dükkanı ve Acımasız Tarım Motorunu Başlat
startBotanicEngine(io);
startMiningEngine(io);

// --- MONGODB VERİTABANI BAĞLANTISI ---
const MONGO_URI = process.env.MONGO_URI;
const USE_MONGODB = process.env.USE_MONGODB !== 'false' && MONGO_URI !== 'off';

async function connectToDatabase() {
    if (!USE_MONGODB) {
        console.log('📁 [VERİTABANI]: USE_MONGODB=false ayarlandı, yerel data.json modu aktif.');
        return;
    }

    if (!MONGO_URI || MONGO_URI.includes('<kullanici_adi>') || MONGO_URI.includes('<username>') || MONGO_URI.includes('<password>') || MONGO_URI.includes('<sifre>')) {
        console.warn('\n⚠️ [MONGODB UYARI]: .env dosyasında henüz geçerli bir MONGO_URI tanımlanmamış.');
        console.warn('👉 Proje ana dizinindeki .env dosyasını açıp kendi MongoDB Atlas linkinizi yapıştırabilirsiniz:');
        console.warn('   MONGO_URI=mongodb+srv://kullanici:sifre@cluster0.mongodb.net/mini_metaverse?retryWrites=true&w=majority\n');
        return;
    }

    // Bağlantı kurulup veriler yüklenene kadar girişler kapalıdır; aksi hâlde o sıradaki kazançlar kaybolabilir
    await databaseGate.connectUntilReady(async () => {
        console.log('🍃 MongoDB veritabanına bağlanılıyor...');
        await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2500 });
        console.log('✅ [MONGODB]: MongoDB veritabanı bağlantısı başarıyla kuruldu!');
        return dataManager.syncDataJsonToMongo();
    }, {
        onRetry: (attempt, err) => console.warn(`⚠️ [MONGODB]: ${attempt}. deneme başarısız${err ? ' (' + err.message + ')' : ''}. Girişler kapalı, ${databaseGate.RETRY_MS / 1000} sn sonra yeniden denenecek.`)
    });
}

connectToDatabase();

// --- SOKET BAĞLANTILARI ---
const activeIpSockets = new Map();

io.on('connection', (socket) => {
    // 0. IP Bazlı Eşzamanlı Soket Bağlantı Sınırı (Soket Flood / DoS Koruması - Maks 15 bağlantı/IP)
    const clientIp = getClientIp(socket);
    const activeCount = (activeIpSockets.get(clientIp) || 0) + 1;
    if (activeCount > 15) {
        console.warn(`⚠️ [GÜVENLİK]: IP soket bağlantı limiti aşıldı: ${clientIp} (${activeCount} soket). Bağlantı kesildi.`);
        socket.emit('gameError', "Çok fazla açık bağlantınız var! Lütfen diğer sekmeleri kapatın.");
        socket.disconnect(true);
        return;
    }
    activeIpSockets.set(clientIp, activeCount);

    // 1. Modüler Handler'ları Kaydet
    registerAuthHandlers(io, socket, players, helpers);
    registerPetShopHandlers(io, socket, players);
    registerSocialHandlers(io, socket, players, helpers);
    registerHousingHandlers(io, socket, players);
    registerEconomyHandlers(io, socket, players, helpers);
    registerFishingHandlers(io, socket, players, helpers);
    registerAdminHandlers(io, socket, players, helpers);
    registerGameActionHandlers(io, socket, players);
    registerVoiceHandlers(io, socket, players);
    registerBlackjackHandlers(io, socket, players);
    registerRouletteHandlers(io, socket, players);
    registerSlotHandlers(io, socket, players);
    registerGanyanHandlers(io, socket, players);
    registerNargileLoungeHandlers(io, socket, players);
    registerVipClubHandlers(io, socket, players, helpers);
    registerKulturMerkeziHandlers(io, socket, players, helpers);
    registerBotanicHandlers(io, socket, players, helpers);
    registerMiningHandlers(io, socket, players, helpers);
    registerZeusHandlers(io, socket, players, helpers);
    registerDailyRewardHandlers(io, socket, players, helpers);

    // Çevrimiçi Oyuncu Sayısını ve Oda Bazlı Dolulukları Gönder (Botlar hariç)
    socket.emit('onlineCountUpdate', Object.keys(players).filter(sid => {
        let p = players[sid];
        return p && p.name && !sid.startsWith('bot_') && !p.isBot && !p.name.startsWith('🤖');
    }).length);
    socket.emit('roomCountsUpdate', getRoomPlayerCounts());

    // Reklam Ağı Soket Dinleyicileri
    adManager.handleClientConnect(socket);
    socket.on('submitBillboardAd', (data) => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'submitBillboardAd', 2, 5000)) return;
        adManager.submitAd(socket, data ? data.text : '');
    });
    socket.on('getBillboardAdState', () => socket.emit('billboardAdUpdate', adManager.getState()));

    // 2. Oyuncu Hareketi (Akıcı Ağ Filtrelemesi + Hafif Hız Limiti)
    socket.on('playerMovement', (movementData) => {
        const pObj = players[socket.id];
        if (!pObj) return;
        const moveNow = Date.now();
        // Saniyede ~45 hareket paketini aşan spam'ı kes (normal 20-30Hz akıcı yürüyüşü ve durma paketini etkilemez)
        if (movementData && movementData.isMoving !== false) {
            if (!pObj._mvWinAt || (moveNow - pObj._mvWinAt) >= 1000) {
                pObj._mvWinAt = moveNow;
                pObj._mvWinCnt = 1;
            } else if (++pObj._mvWinCnt > 45) {
                return;
            }
        }
        if (pObj.zombieStunnedUntil > moveNow) return;
        // Zeus'un Yıldırımı ile Çarpılma & Kül Halinde Hareket Yasağı
        if ((pObj.isAshed || pObj.isElectrocuted) && moveNow < (pObj.ashedUntil || 0)) {
            return;
        }
        if (movementData && Number.isFinite(movementData.x) && Number.isFinite(movementData.y)) {
            // Bu alanlar odadaki herkese yayınlanır: yalnızca beklenen türleri kabul et
            if (typeof movementData.facing !== 'string' || !/^[a-z-]{1,16}$/i.test(movementData.facing)) movementData.facing = undefined;
            if (movementData.isMoving !== undefined) movementData.isMoving = !!movementData.isMoving;
            if (movementData.isSprinting !== undefined) movementData.isSprinting = !!movementData.isSprinting;
            const clampedX = Math.max(-500, Math.min(2500, movementData.x));
            const clampedY = Math.max(-500, Math.min(2500, movementData.y));
            movementData.x = clampedX;
            movementData.y = clampedY;
            let prevX = players[socket.id].x;
            let prevY = players[socket.id].y;
            let hasMoved = (prevX === undefined || prevY === undefined || Math.abs(prevX - movementData.x) > 0.05 || Math.abs(prevY - movementData.y) > 0.05);

            if (players[socket.id].isFishing && hasMoved) {
                let dx = Math.abs(prevX - movementData.x);
                let dy = Math.abs(prevY - movementData.y);
                if (dx > 3 || dy > 3) {
                    players[socket.id].isFishing = false;
                    if (playerFishingTimers[socket.id]) {
                        clearTimeout(playerFishingTimers[socket.id]);
                        delete playerFishingTimers[socket.id];
                    }
                    io.to(players[socket.id].room).emit('playerFishingState', { id: socket.id, isFishing: false });
                    socket.emit('fishingCancelled');
                }
            }

            if (players[socket.id].action === 'afk' && (movementData.isMoving || (hasMoved && (Math.abs(prevX - movementData.x) > 0.5 || Math.abs(prevY - movementData.y) > 0.5)))) {
                players[socket.id].action = null;
                io.to(players[socket.id].room).emit('playerActionUpdate', { id: socket.id, action: null });
            }

            players[socket.id].x = movementData.x;
            players[socket.id].y = movementData.y;
            let stateChanged = (movementData.isMoving !== undefined && movementData.isMoving !== players[socket.id]._lastBroadcastMoving);
            if (movementData.isMoving !== undefined) {
                players[socket.id].isMoving = movementData.isMoving;
            }
            let sprintChanged = (movementData.isSprinting !== undefined && movementData.isSprinting !== players[socket.id]._lastBroadcastSprinting);
            if (movementData.isSprinting !== undefined) {
                players[socket.id].isSprinting = movementData.isSprinting;
            }
            let facingChanged = (movementData.facing && movementData.facing !== players[socket.id].facing);
            if (movementData.facing) {
                players[socket.id].facing = movementData.facing;
            }

            if (hasMoved || stateChanged || sprintChanged || facingChanged) {
                players[socket.id]._lastBroadcastMoving = movementData.isMoving;
                players[socket.id]._lastBroadcastSprinting = movementData.isSprinting;
                if (movementData.isMoving === true) {
                    queueMove(socket.id, players[socket.id].room);
                } else {
                    pendingMoves.delete(socket.id);
                    socket.to(players[socket.id].room).emit('playerMoved', {
                        id: socket.id,
                        x: movementData.x,
                        y: movementData.y,
                        isMoving: movementData.isMoving,
                        isSprinting: movementData.isSprinting || false,
                        facing: movementData.facing || players[socket.id].facing || 'down'
                    });
                }
                fatherPetManager.updateOwnerPosition(socket.id, movementData.x, movementData.y);
                petManager.updateOwnerPosition(socket.id, movementData.x, movementData.y);
            }
        }
    });

    // 3. Mekan Değiştirme (Deklaratif RoomRegistry Yaşam Döngüsü ile)
    socket.on('changeRoom', (rawRoom) => {
        let newRoom = (typeof rawRoom === 'object' && rawRoom && rawRoom.room) ? rawRoom.room : rawRoom;
        if (!players[socket.id] || !newRoom || typeof newRoom !== 'string') return;
        if (!checkRateLimit(socket, 'changeRoom', 8, 2000)) return;

        const access = canEnterRoom(newRoom, players[socket.id], dataManager);
        if (!access.allowed) {
            if (access.error) socket.emit('gameError', access.error);
            const rejectMsg = access.error || 'Geçersiz mekan';
            socket.emit('roomChangeRejected', {
                room: players[socket.id].room,
                currentRoom: players[socket.id].room,
                reason: rejectMsg,
                message: rejectMsg
            });
            return;
        }

        movePlayerToRoom({
            io,
            socket,
            players,
            newRoom,
            emitRoomChanged: false,
            markExplore: true,
            syncHouse: true,
            cleanupRoomBeforeLeave: helpers.cleanupRoomBeforeLeave,
            getPlayersInRoom: getRoomPlayers,
            broadcastRoomCounts,
            pendingMoves
        });
    });

    // Hafif /perf RTT & Sunucu Event-Loop Gecikme Ölçümü
    socket.on('perfPing', (data) => {
        if (!checkRateLimit(socket, 'perfPing', 3, 2000)) return;
        socket.emit('perfPong', {
            t: (data && typeof data.t === 'number') ? data.t : Date.now(),
            elLagMs: _serverEventLoopLagMs
        });
    });

    // 4. Bağlantı Kopması
    socket.on('disconnect', () => {
        const curCount = activeIpSockets.get(clientIp) || 1;
        if (curCount <= 1) activeIpSockets.delete(clientIp);
        else activeIpSockets.set(clientIp, curCount - 1);

        // Bir temizlik adımı hata verse bile oyuncu kaydı mutlaka silinmeli; yoksa hesap "oyunda aktif" kalır
        const step = (label, fn) => {
            try { fn(); } catch (err) { console.error(`⚠️ [ÇIKIŞ TEMİZLİĞİ]: ${label} hatası:`, err); }
        };

        step('nargile', () => handleNargileDisconnect(socket.id));
        step('ekonomi', () => handleEconomyDisconnect(socket.id));
        step('ganyan', () => handleGanyanDisconnect(socket.id));
        step('kultur', () => handleKulturDisconnect(io, players, socket.id));
        step('baba', () => fatherPetManager.handleDisconnect(socket.id));
        step('evcil hayvan', () => petManager.handleDisconnect(socket.id));
        if (playerFishingTimers[socket.id]) {
            clearTimeout(playerFishingTimers[socket.id]);
            delete playerFishingTimers[socket.id];
        }
        if (playerTeaTimers[socket.id]) {
            clearTimeout(playerTeaTimers[socket.id]);
            delete playerTeaTimers[socket.id];
        }
        if (playerSwanTimers && playerSwanTimers[socket.id]) {
            clearTimeout(playerSwanTimers[socket.id]);
            delete playerSwanTimers[socket.id];
        }

        step('ses', () => cleanupSocketVoice(socket));

        if (players[socket.id]) {
            let pName = players[socket.id].name;
            let room = players[socket.id].room;
            let wasGuest = !!players[socket.id].isGuest;
            console.log(`${pName} oyundan ayrıldı.`);

            step('masa', () => handlePlayerLeaveTable(io, players, socket, true, { dropped: true }));
            step('blackjack', () => removePlayerFromBlackjack(io, socket.id, players));

            if (wasGuest) {
                guestSessions.hold(pName, () => dataManager.cleanupGuestUser(pName)); // 5 dk içinde dönerse sürer
            } else {
                dataManager.saveUserData(pName);
            }
            delete players[socket.id];
            pendingMoves.delete(socket.id);
            io.to(room).emit('playerDisconnected', socket.id);
            broadcastOnlineCount();
        } else {
            step('masa', () => handlePlayerLeaveTable(io, players, socket, true));
            step('blackjack', () => removePlayerFromBlackjack(io, socket.id, players));
        }
    });
});

// Bilardo Fizik Motorunu Başlat
gameCoordinator.startBilliardPhysicsLoop(io, players);

// Tavla, XOX, Amiral Battı ve bilardoda hamle süresi
startTurnClocks(io);

// Global Güvenlik Katmanı (Uncaught Exception & Unhandled Rejection Koruması)
process.on('uncaughtException', (err) => {
    console.error('⚠️ [KRİTİK GÜVENLİK KATMANI - UNCAUGHT EXCEPTION]:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️ [KRİTİK GÜVENLİK KATMANI - UNHANDLED REJECTION]:', reason);
});

// Güvenli Kapanma (Graceful Shutdown - Hem SIGINT hem Render SIGTERM için MongoDB + Disk senkronizasyonu)
async function gracefulShutdown(signal) {
    console.log(`\n[${signal}] Sunucu kapatılıyor, canlı veriler veritabanına kaydediliyor...`);
    try {
        await dataManager.savePersistentData();
        dataManager.flushNowSync();
        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.close();
            console.log('🍃 MongoDB bağlantısı kapatıldı.');
        }
    } catch (_) {}
    process.exit(0);
}
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ [BİLGİ]: Port ${config.PORT} zaten kullanımda! Sunucu zaten arka planda açık ve çalışıyor.`);
        console.error(`👉 Tarayıcınızdan http://localhost:${config.PORT} adresine girip oyunu hemen oynayabilirsiniz.\n`);
        process.exit(0);
    } else {
        console.error('Sunucu başlatma hatası:', err);
    }
});

server.listen(config.PORT, () => {
    console.log(`Mini Metaverse Sunucusu aktif: http://localhost:${config.PORT}`);
});