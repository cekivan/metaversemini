// src/rooms/roomRegistry.js - Deklaratif Oda Yaşam Döngüsü, Giriş Kuralları ve Geçerlilik Kayıt Defteri
const { ROOM_SPAWN_MAP, getDemoHouseConfig } = require('../config/roomSpawns');

const STATIC_VALID_ROOMS = new Set([
    ...Object.keys(ROOM_SPAWN_MAP),
    'optik',
    'optika',
    'avm_kat1',
    'avm_kat2'
]);

/**
 * Oda adının geçerli bir statik oda, ev odası veya AVM mağazası olup olmadığını doğrular.
 */
function isValidRoom(roomName) {
    if (!roomName || typeof roomName !== 'string') return false;
    if (roomName.length > 64) return false;
    if (STATIC_VALID_ROOMS.has(roomName)) return true;
    if (roomName.startsWith('house_') && /^house_[a-zA-Z0-9_ ğüşıöçĞÜŞİÖÇ\-]+$/.test(roomName)) return true;
    if (roomName.startsWith('avm_magaza_') && /^avm_magaza_[a-z0-9_]+$/.test(roomName)) return true;
    return false;
}

/**
 * Oyuncunun hedef odaya giriş şartlarını (durum kilitleri, İSG baret/yelek, VİP Seviye 2, Ev Gizliliği vb.) denetler.
 * @returns {{ allowed: boolean, error?: string }}
 */
function canEnterRoom(newRoom, pObj, dataManager = null) {
    if (!pObj) return { allowed: false };
    if (!isValidRoom(newRoom)) {
        return { allowed: false, error: 'Geçersiz mekan adı!' };
    }

    const now = Date.now();
    if (pObj.zombieStunnedUntil > now) {
        return { allowed: false, error: 'Zombi sersemliği bitene kadar odadan ayrılamazsın.' };
    }
    if ((pObj.isAshed || pObj.isElectrocuted) && now < (pObj.ashedUntil || 0)) {
        return { allowed: false, error: '💀 Kül halindeyken mekan değiştiremezsiniz! Küllerinizden doğmayı bekleyin.' };
    }

    // VİP Club Seviye 2 Denetimi
    if (newRoom === 'vip_club') {
        const pLevel = Number(pObj.level) || 1;
        const isAdmin = (dataManager && typeof dataManager.isUserAdmin === 'function') ? dataManager.isUserAdmin(pObj.name) : !!pObj.isAdmin;
        if (pLevel < 2 && !isAdmin) {
            return { allowed: false, error: '🔒 VİP CLUB\'a girebilmek için en az 2. Seviye (Level 2) olmalısınız!' };
        }
    }

    // Ev Gizliliği ve Sahiplik Denetimi (locked / friends)
    if (newRoom.startsWith('house_') && dataManager && typeof dataManager.parseHouseRoom === 'function') {
        const parsed = dataManager.parseHouseRoom(newRoom);
        if (parsed && parsed.owner !== 'ornek' && parsed.owner !== 'demo') {
            const ownerKey = (typeof dataManager.findUserKey === 'function' ? dataManager.findUserKey(parsed.owner) : null) || parsed.owner;
            const ownerData = dataManager.persistentData?.users?.[ownerKey];
            if (!ownerData) {
                return { allowed: false, error: '🚪 Böyle bir ev bulunamadı!' };
            }
            const targetType = parsed.houseType;
            const targetHouse = (ownerData.houses && targetType && ownerData.houses[targetType])
                || (!targetType && ownerData.houses && Object.values(ownerData.houses)[0])
                || (ownerData.house && (!targetType || ownerData.house.type === targetType) ? ownerData.house : null);
            if (!targetHouse) {
                return { allowed: false, error: '🏠 Bu oyuncu bu tipte bir eve sahip değil!' };
            }
            const isOwner = pObj.name && pObj.name.toLowerCase() === ownerKey.toLowerCase();
            const isStaff = (dataManager && typeof dataManager.isUserStaff === 'function') ? dataManager.isUserStaff(pObj.name) : !!(pObj.isAdmin || pObj.isMod);
            const priv = targetHouse.privacy || 'public';
            if (!isOwner && !isStaff) {
                if (priv === 'locked') {
                    return { allowed: false, error: '🔒 Bu evin kapısı kilitli! Yalnızca ev sahibi girebilir.' };
                }
                if (priv === 'friends') {
                    const friends = Array.isArray(ownerData.friends) ? ownerData.friends : [];
                    const isFriend = friends.some(f => (typeof f === 'string' ? f : f?.username || '').toLowerCase() === (pObj.name || '').toLowerCase());
                    if (!isFriend) {
                        return { allowed: false, error: '👥 Bu ev yalnızca ev sahibinin arkadaşlarına açıktır!' };
                    }
                }
            }
        }
    }

    // Kaya Madeni İSG (İş Sağlığı ve Güvenliği) Denetimi
    if (newRoom === 'mine_cave') {
        const hat = pObj.hat || (pObj.avatar && pObj.avatar.hat) || '';
        const shirt = pObj.shirt || (pObj.avatar && pObj.avatar.shirt) || pObj.color || '';
        const outfit = pObj.outfit || (pObj.avatar && pObj.avatar.outfit) || '';

        const hasHardhat = typeof hat === 'string' && (hat.startsWith('baret_') || hat.startsWith('hats_baret_'));
        const hasVest =
            (typeof shirt === 'string' && (shirt.startsWith('vest_reflector_') || shirt.startsWith('tshirts_vest_reflector_') || shirt.startsWith('shirts_vest_reflector_'))) ||
            (typeof outfit === 'string' && (outfit.startsWith('vest_reflector_') || outfit.startsWith('tshirts_vest_reflector_') || outfit.startsWith('shirts_vest_reflector_')));

        if (!hasHardhat || !hasVest) {
            const errReason = (!hasHardhat && !hasVest)
                ? 'Baretsiz ve reflektörlü yeleksiz almam gençler!'
                : (!hasHardhat ? 'Baretsiz almam gençler! Baret olmadan madene girilemez.' : 'Reflektörlü yeleksiz almam gençler! Yelek olmadan madene girilemez.');
            return {
                allowed: false,
                error: `⚠️ ${errReason} İSG Şefi Semihus Aydınus madene girişinize izin vermedi.`
            };
        }
    }

    return { allowed: true };
}

/**
 * Oyuncu bir odadan ayrılırken oda-özel zamanlayıcıları ve masa/etkinlik durumlarını temizler.
 */
function handleRoomExitCleanup(oldRoom, newRoom, ctx) {
    const {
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
    } = ctx;

    const pObj = players[socket.id];
    if (!pObj) return;

    if (pObj.isFishing) {
        pObj.isFishing = false;
        if (playerFishingTimers && playerFishingTimers[socket.id]) {
            clearTimeout(playerFishingTimers[socket.id]);
            delete playerFishingTimers[socket.id];
        }
    }

    // Not: playerTeaTimers oda değişiminde silinmez; böylece 5 dakikalık çay süresi diğer odalarda da normal zamanında dolup sıfırlanır.

    if ((oldRoom === 'sahil' || oldRoom === 'sahilv2') && newRoom !== oldRoom) {
        pObj.hasSwanBoat = false;
        if (playerSwanTimers && playerSwanTimers[socket.id]) {
            clearTimeout(playerSwanTimers[socket.id]);
            delete playerSwanTimers[socket.id];
        }
    }

    if (oldRoom === 'dostlar_kiraathanesi' && newRoom !== 'dostlar_kiraathanesi') {
        if (typeof clearKiraathaneDrinkForPlayer === 'function') {
            clearKiraathaneDrinkForPlayer(io, players, socket.id);
        }
    }

    if (oldRoom === 'nargile_cafe' && newRoom !== 'nargile_cafe') {
        if (typeof handleNargileDisconnect === 'function') {
            handleNargileDisconnect(socket.id);
        }
    }

    if (oldRoom === 'kultur_merkezi_sahne' && newRoom !== oldRoom && typeof handleHallExit === 'function') {
        handleHallExit(io, players, socket.id);
    }

    if (newRoom !== oldRoom) {
        if (typeof handlePlayerLeaveTable === 'function') {
            handlePlayerLeaveTable(io, players, socket, true);
        }
        if (typeof removePlayerFromBlackjack === 'function') {
            removePlayerFromBlackjack(io, socket.id, players);
        }
    }
}

/**
 * Ev odasına (`house_*`) girildiğinde ev mobilya ve sahiplik verisini büyük/küçük harf duyarsız olarak senkronize eder.
 */
function syncHouseRoomOnEnter(newRoom, socket, dataManager) {
    if (!newRoom || !newRoom.startsWith('house_')) return;
    const parsed = dataManager.parseHouseRoom(newRoom);
    if (!parsed) return;

    const isDemo = (parsed.owner === 'ornek' || parsed.owner === 'demo');
    if (isDemo) {
        const demoType = parsed.houseType || 'standart';
        const demoFurn = getDemoHouseConfig(demoType);
        socket.emit('houseDataUpdate', {
            owner: 'Örnek Daire',
            type: demoType,
            houseId: newRoom,
            furniture: demoFurn,
            isDemo: true
        });
        return;
    }

    const ownerKey = (typeof dataManager.findUserKey === 'function' ? dataManager.findUserKey(parsed.owner) : null) || parsed.owner;
    const hData = dataManager.persistentData.users[ownerKey];
    if (!hData) return;

    let targetHouse = null;
    let targetType = parsed.houseType;
    if (hData.houses && targetType && hData.houses[targetType]) {
        targetHouse = hData.houses[targetType];
    } else if (hData.houses && Object.keys(hData.houses).length > 0) {
        targetType = targetType || Object.keys(hData.houses)[0];
        targetHouse = hData.houses[targetType];
    } else if (hData.house) {
        targetHouse = hData.house;
        targetType = targetType || hData.house.type || 'standart';
    }

    if (targetHouse) {
        socket.emit('houseDataUpdate', {
            ...targetHouse,
            owner: ownerKey,
            type: targetType,
            houseId: `${ownerKey}_${targetType}`
        });
    }
}

module.exports = {
    STATIC_VALID_ROOMS,
    isValidRoom,
    canEnterRoom,
    handleRoomExitCleanup,
    syncHouseRoomOnEnter
};
