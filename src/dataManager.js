// src/dataManager.js - Mongoose & MongoDB Destekli Kalıcı Veri ve Kimlik Doğrulama Katmanı
const fs = require('fs');
const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/User');
const databaseGate = require('./databaseGate');
const { createDirtyStore } = require('./db/dirtyProxy');
const { createAuthService, hashPassword, verifyPassword, MIN_NEW_PASSWORD_LENGTH } = require('./services/authService');
const { createQuestService } = require('./services/questService');
const { createBadgeService, BADGE_TIER_TABLES, BADGE_CONFIG, calculateBadgeTier } = require('./services/badgeService');

const DATA_FILE = config.DATA_FILE;
const BACKUP_FILE = config.BACKUP_FILE;

// --- 0. DIRTY TRACKING (Modüler src/db/dirtyProxy.js) ---
const {
    dirtyUsers,
    dirtyVersions,
    usernameLowerMap,
    RAW_TARGET,
    bumpDirty,
    unwrapProxy,
    createUsersProxy
} = createDirtyStore();

function markUserDirty(username) {
    if (!username || typeof username !== 'string') return;
    const uKey = findUserKey(username) || username;
    bumpDirty(uKey);
}

// Bellek İçi Hızlı Erişim & Çalışma Zamanı Havuzu
let persistentData = {
    users: createUsersProxy({}),
    leaderboard: {
        billiard: {},
        batak: {},
        tavla: {},
        okey101: {},
        xox: {},
        amiral: {}
    },
    botanicMarketStock: {
        papatya: 20,
        lale: 20,
        gul: 20,
        lavanta: 20,
        orkide: 20,
        aycicegi: 20
    }
};

let diskBackupTimer = null;
let isAsyncFlushing = false;
function buildSavePayload() {
    const rawUsers = (persistentData.users && persistentData.users[RAW_TARGET]) ? persistentData.users[RAW_TARGET] : persistentData.users;
    const persistUsers = {};
    if (rawUsers && typeof rawUsers === 'object') {
        for (const k of Object.keys(rawUsers)) {
            if (rawUsers[k] && !rawUsers[k].isGuest) persistUsers[k] = rawUsers[k];
        }
    }
    return {
        users: persistUsers,
        leaderboard: persistentData.leaderboard,
        botanicMarketStock: persistentData.botanicMarketStock || { papatya: 20, lale: 20, gul: 20, lavanta: 20, orkide: 20, aycicegi: 20 }
    };
}

let pendingAsyncFlush = false;
function flushNowSync() {
    if (diskBackupTimer) {
        clearTimeout(diskBackupTimer);
        diskBackupTimer = null;
    }
    try {
        const tempFile = `${DATA_FILE}.sync.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(tempFile, JSON.stringify(buildSavePayload()), 'utf-8');
        fs.renameSync(tempFile, DATA_FILE);
    } catch (e) {
        console.warn('Disk backup sync hatası:', e.message);
    }
}

async function flushAsync() {
    if (isAsyncFlushing) {
        pendingAsyncFlush = true;
        return;
    }
    isAsyncFlushing = true;
    try {
        const tempFile = `${DATA_FILE}.async.${process.pid}.${Date.now()}.tmp`;
        const serialized = JSON.stringify(buildSavePayload());
        await fs.promises.writeFile(tempFile, serialized, 'utf-8');
        await fs.promises.rename(tempFile, DATA_FILE);
    } catch (e) {
        console.warn('Disk backup async hatası:', e.message);
    } finally {
        isAsyncFlushing = false;
        if (pendingAsyncFlush) {
            pendingAsyncFlush = false;
            setImmediate(() => flushAsync());
        }
    }
}

function scheduleDiskBackup(immediate = false) {
    if (immediate) {
        flushNowSync();
        return;
    }
    if (diskBackupTimer) return;
    // MongoDB aktifken tüm DB'yi 2.5 sn'de bir ana thread'de JSON.stringify etmek event-loop'u dondurur;
    // üretimde yerel JSON yedeği 10 dk'da bir + süreç kapanışında alınır, yerel modda 2.5 sn korunur.
    const delayMs = (mongoose.connection.readyState === 1) ? 600000 : 2500;
    diskBackupTimer = setTimeout(() => {
        diskBackupTimer = null;
        flushAsync();
    }, delayMs);
    // Test veya graceful shutdown sırasında Node sürecini 10 dk bekletmesin (çıkışta process.on('exit') zaten diske yazar)
    if (diskBackupTimer && typeof diskBackupTimer.unref === 'function') {
        diskBackupTimer.unref();
    }
}

// Süreç kapanırken (process.exit) kalan önbelleği diske yaz; SIGINT/SIGTERM async MongoDB kaydı server.js tarafından yönetilir
process.on('exit', () => flushNowSync());

// --- 1. REGEX YARDIMCISI (Kriptografik şifreleme src/services/authService.js'e ayrıldı) ---
function escapeRegex(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// --- 2. MONGOOSE İLE VERİ TABANINA ASENKRON ANLIK KAYIT ---
// Kalıcı olarak kaydedildiyse true; veritabanı kullanılırken yazılamadıysa false döner
async function saveUserData(username, updateFields = null) {
    if (!username) return false;
    const uKey = findUserKey(username) || username;
    if (updateFields && persistentData.users[uKey]) {
        Object.assign(persistentData.users[uKey], updateFields);
    }
    // Sahiplenilmemiş geçici misafir hesapları diske / MongoDB'ye yazılmaz
    if (persistentData.users[uKey] && persistentData.users[uKey].isGuest) {
        return false;
    }
    const isPartial = !!updateFields;
    const dataToSave = updateFields || (persistentData.users[uKey] ? unwrapProxy(persistentData.users[uKey]) : null);
    if (!dataToSave) return false;

    let saved = !databaseGate.isInUse(); // Veritabanı kullanılmıyorsa yerel kayıt yeterlidir
    if (mongoose.connection.readyState === 1) {
        saved = false;
        const versionSnapshot = dirtyVersions.get(uKey) || 0;
        try {
            const updateDoc = { ...dataToSave };
            delete updateDoc._id;
            delete updateDoc.__v;
            updateDoc.username = uKey;
            updateDoc.usernameLower = String(uKey).toLowerCase();

            // İndeksli tekil anahtar (IXSCAN) — büyük/küçük harf duyarsız regex COLLSCAN yerine
            await User.updateOne(
                { username: uKey },
                { $set: updateDoc },
                { upsert: true }
            );
            saved = true;
            // Kısmi güncelleme (updateFields) diğer kirli alanları silmemelidir; tam kayıtta yalnızca yazım sırasında yeni değişiklik olmadıysa temizle
            if (!isPartial && (dirtyVersions.get(uKey) || 0) === versionSnapshot) {
                dirtyUsers.delete(uKey);
            }
        } catch (err) {
            console.error(`❌ [MONGODB HATA]: ${username} kullanıcısı kaydedilemedi:`, err.message);
        }
    }

    // Yerel data.json yedeğini daima senkronize tut
    try {
        scheduleDiskBackup();
    } catch (_) { }
    return saved;
}

// Toplu kayıtlar sırayla yazılır: biri sürerken gelen istekler tek bir sonraki kayıtta birleşir.
// (Eşzamanlı yazımlar veritabanına ters sırayla ulaşıp eski bakiyeyi geri getirebiliyordu.)
let activeBulkSave = null;
let queuedBulkSave = null;
let lastSystemStateJson = null;

async function savePersistentData(targetUsername = null, forceAll = false) {
    if (targetUsername) {
        await saveUserData(targetUsername);
        return;
    }
    if (forceAll || mongoose.connection.readyState !== 1) return writeAllPersistentData(forceAll);
    if (!activeBulkSave) {
        activeBulkSave = writeAllPersistentData(false).finally(() => { activeBulkSave = null; });
        return activeBulkSave;
    }
    if (!queuedBulkSave) {
        queuedBulkSave = activeBulkSave.then(() => {
            queuedBulkSave = null;
            return savePersistentData();
        });
    }
    return queuedBulkSave;
}

async function writeAllPersistentData(forceAll) {
    if (mongoose.connection.readyState === 1) {
        try {
            // Yalnızca verisi değişen ("dirty") kullanıcıları kaydet, değişmemiş yüzlerce kullanıcıyı yazma
            const usersToSave = forceAll ? Object.keys(persistentData.users) : Array.from(dirtyUsers);
            if (usersToSave.length > 0) {
                const versionSnapshots = new Map();
                const bulkOps = [];
                for (const uname of usersToSave) {
                    const uData = persistentData.users[uname];
                    if (!uData) continue;
                    if (uData.isGuest) { // Misafir hesapları kalıcı değildir, veritabanına yazılmaz
                        dirtyUsers.delete(uname);
                        continue;
                    }
                    versionSnapshots.set(uname, dirtyVersions.get(uname) || 0);
                    const doc = { ...unwrapProxy(uData) };
                    delete doc._id;
                    delete doc.__v;
                    doc.username = uname;
                    doc.usernameLower = String(uname).toLowerCase();
                    bulkOps.push({
                        updateOne: {
                            filter: { username: uname },
                            update: { $set: doc },
                            upsert: true
                        }
                    });
                }
                if (bulkOps.length > 0) {
                    await User.bulkWrite(bulkOps, { ordered: false });
                }
                for (const [u, snapVer] of versionSnapshots.entries()) {
                    if ((dirtyVersions.get(u) || 0) === snapVer) {
                        dirtyUsers.delete(u);
                    }
                }
            }
            // Global sistem durumunu (leaderboard & botanicMarketStock) MongoDB'de kalıcı tut (yalnızca değiştiyse)
            const systemStateJson = JSON.stringify([persistentData.leaderboard, persistentData.botanicMarketStock]);
            if (mongoose.connection.db && systemStateJson !== lastSystemStateJson) {
                await mongoose.connection.db.collection('system_state').updateOne(
                    { _id: 'global_state' },
                    {
                        $set: {
                            leaderboard: persistentData.leaderboard || { billiard: {}, batak: {}, tavla: {}, okey101: {}, xox: {}, amiral: {} },
                            botanicMarketStock: persistentData.botanicMarketStock || { papatya: 20, lale: 20, gul: 20, lavanta: 20, orkide: 20, aycicegi: 20 },
                            updatedAt: new Date()
                        }
                    },
                    { upsert: true }
                ).then(() => { lastSystemStateJson = systemStateJson; }).catch(() => { });
            }
        } catch (err) {
            console.error('❌ [MONGODB HATA]: Toplu kayıt hatası:', err.message);
        }
    }

    // Yerel data.json yedeğini ve liderlik tablosunu (leaderboard) daima senkronize tut
    try {
        scheduleDiskBackup();
    } catch (_) { }
}

// Geriye dönük uyumluluk aliasları
function savePersistentDataAtomic() {
    return savePersistentData();
}

function flushNow() {
    return savePersistentData();
}

// --- 3. VERİ YÜKLEME VE İLK KURULUMDA DATA.JSON'DAN MONGODB'YE AKTARMA ---
async function loadPersistentData() {
    if (mongoose.connection.readyState === 1) {
        try {
            const users = await User.find({}).lean();
            const rawMap = {};
            for (const u of users) {
                rawMap[u.username] = u;
            }
            persistentData.users = createUsersProxy(rawMap);
            dirtyUsers.clear();
            if (mongoose.connection.db) {
                const sysDoc = await mongoose.connection.db.collection('system_state').findOne({ _id: 'global_state' }).catch(() => null);
                if (sysDoc) {
                    if (sysDoc.leaderboard) persistentData.leaderboard = sysDoc.leaderboard;
                    if (sysDoc.botanicMarketStock) persistentData.botanicMarketStock = sysDoc.botanicMarketStock;
                }
            }
            console.log(`🍃 [MONGODB]: Kalıcı veriler MongoDB'den yüklendi (${users.length} kullanıcı).`);
            return;
        } catch (err) {
            console.error('❌ [MONGODB]: Veriler MongoDB\'den yüklenemedi:', err.message);
        }
    }

    // MongoDB bağlantısı henüz aktif değilse yerel önbellek dosyasından yükle
    if (fs.existsSync(DATA_FILE)) {
        try {
            const content = fs.readFileSync(DATA_FILE, 'utf-8');
            const parsed = JSON.parse(content);
            persistentData.users = createUsersProxy(parsed.users || {});
            dirtyUsers.clear();
            persistentData.botanicMarketStock = parsed.botanicMarketStock || { papatya: 20, lale: 20, gul: 20, lavanta: 20, orkide: 20, aycicegi: 20 };
            persistentData.leaderboard = parsed.leaderboard || { billiard: {}, batak: {}, tavla: {}, okey101: {}, xox: {}, amiral: {} };
            console.log(`📁 Yerel önbellekten veriler yüklendi (${Object.keys(persistentData.users).length} kullanıcı).`);
        } catch (e) {
            console.warn("Yerel veri okuma uyarısı:", e.message);
        }
    }
}

// MongoDB'ye ilk bağlantıda data.json'daki kullanıcıları içe aktarma (başarılıysa true)
async function syncDataJsonToMongo() {
    if (mongoose.connection.readyState !== 1) return false;
    try {
        console.log('🍃 [MONGODB]: data.json ve MongoDB iki yönlü senkronize ediliyor...');

        // 1. data.json'daki kullanıcıları kontrol et:
        // KURAL: Kullanıcı hem localde hem MongoDB'de varsa MongoDB'deki veri DAİMA GERÇEKTİR ve ÖNCELİKLİDİR.
        // MongoDB'deki mevcut kullanıcılara data.json'dan ASLA veri ezme/aktarma yapılmaz.
        // Yalnızca MongoDB'de hiç var olmayan (yerelde yeni açılmış) kullanıcılar MongoDB'ye eklenir.
        if (fs.existsSync(DATA_FILE)) {
            const raw = fs.readFileSync(DATA_FILE, 'utf8');
            const parsed = JSON.parse(raw);
            const localUsers = parsed.users || {};
            let addedCount = 0;

            for (const [uname, u] of Object.entries(localUsers)) {
                try {
                    const existing = await User.findByUsername(uname);
                    if (!existing) {
                        const doc = { ...u, username: uname };
                        delete doc._id;
                        delete doc.__v;
                        await User.create(doc);
                        addedCount++;
                    }
                    // Kullanıcı MongoDB'de zaten varsa HİÇBİR ŞEY YAPMA:
                    // MongoDB'deki veriler (seviye, totalXP, para, elmas, envanter vb.) daima esastır ve dokunulmaz.
                } catch (userErr) {
                    // Tek bir kullanıcının hatası diğerlerini engellemesin
                }
            }
            if (addedCount > 0) {
                console.log(`✅ [MONGODB]: data.json içindeki ${addedCount} adet yeni kullanıcı MongoDB'ye başarıyla aktarıldı!`);
            }
        }

        // 2. Güncel kullanıcı listesini doğrudan MongoDB'den çek ve belleği güncelle (MongoDB Tek Gerçek Kaynak)
        const allUsers = await User.find({}).lean();
        const rawMap = {};
        for (const u of allUsers) {
            rawMap[u.username] = u;
        }
        persistentData.users = createUsersProxy(rawMap);
        dirtyUsers.clear();

        // Global sistem durumunu (leaderboard & botanicMarketStock) MongoDB'den yükle veya ilk kurulumda aktar
        if (mongoose.connection.db) {
            const sysCol = mongoose.connection.db.collection('system_state');
            const sysDoc = await sysCol.findOne({ _id: 'global_state' }).catch(() => null);
            if (sysDoc) {
                if (sysDoc.leaderboard) persistentData.leaderboard = sysDoc.leaderboard;
                if (sysDoc.botanicMarketStock) persistentData.botanicMarketStock = sysDoc.botanicMarketStock;
            } else {
                await sysCol.updateOne(
                    { _id: 'global_state' },
                    {
                        $set: {
                            leaderboard: persistentData.leaderboard || { billiard: {}, batak: {}, tavla: {}, okey101: {}, xox: {}, amiral: {} },
                            botanicMarketStock: persistentData.botanicMarketStock || { papatya: 20, lale: 20, gul: 20, lavanta: 20, orkide: 20, aycicegi: 20 },
                            updatedAt: new Date()
                        }
                    },
                    { upsert: true }
                ).catch(() => { });
            }
        }

        // 3. Yerel data.json dosyasını da MongoDB'deki gerçek verilerle güncelle (MongoDB öncelikli tam senkronizasyon)
        flushNowSync();
        console.log(`🍃 [MONGODB]: Canlı veriler MongoDB ile senkronize edildi (${allUsers.length} kullanıcı aktif, MongoDB öncelikli).`);
        return true;
    } catch (err) {
        console.error('❌ [MONGODB]: Senkronizasyon hatası:', err.message);
        return false;
    }
}

// İlk başlatma
loadPersistentData();

// --- 3.1 YETKİ KONTROLÜ ---
// Yetki YALNIZCA veritabanındaki `role` alanından okunur. Kullanıcı adı listeleri ve
// isAdmin / isMod bayrakları yetki vermez (bayraklar yalnızca role'den türetilen görüntü alanlarıdır).
// Rol değiştirmek için MongoDB'de ilgili kullanıcının `role` alanını 'admin' | 'mod' | 'user' yapın.
function normalizeRole(role) {
    if (role === 'admin') return 'admin';
    if (role === 'mod' || role === 'moderator') return 'mod';
    return 'user';
}

function getUserRole(name) {
    if (!name || typeof name !== 'string') return 'user';
    const uKey = findUserKey(name.trim());
    const u = uKey ? persistentData.users[uKey] : null;
    return u ? normalizeRole(u.role) : 'user';
}

function isUserAdmin(name) {
    return getUserRole(name) === 'admin';
}

// Yalnızca moderatörler için true döner (adminler için false); "admin veya mod" için isUserStaff kullanın.
function isUserMod(name) {
    return getUserRole(name) === 'mod';
}

function isUserStaff(name) {
    return getUserRole(name) !== 'user';
}

// --- 4. KULLANICI ARAMA & EV / ODA AYRIŞTIRICILARI ---
function findUserKey(name) {
    if (!name || typeof name !== 'string') return null;
    const lower = name.toLowerCase().trim();
    const mapped = usernameLowerMap.get(lower);
    if (mapped && Object.prototype.hasOwnProperty.call(persistentData.users, mapped)) {
        return mapped;
    }
    const found = Object.keys(persistentData.users).find(k => k.toLowerCase() === lower) || null;
    if (found) usernameLowerMap.set(lower, found);
    return found;
}

function parseHouseRoom(roomName) {
    if (!roomName || !roomName.toLowerCase().startsWith('house_')) return null;
    let parts = roomName.substring(6).split('_');
    let last = parts[parts.length - 1]?.toLowerCase();
    let houseType = (last === 'standart' || last === 'garden' || last === 'pool') ? last : null;
    let rawOwner = houseType ? parts.slice(0, -1).join('_') : parts.join('_');
    let owner = findUserKey(rawOwner) || rawOwner;
    return { owner, houseType };
}

function getFriendListData(username, playersOnline = {}) {
    let uKey = findUserKey(username) || username;
    let uData = persistentData.users[uKey];
    if (!uData || !uData.friends) return [];
    return uData.friends.map(fName => {
        let fKey = findUserKey(fName) || fName;
        let onlinePlayer = Object.values(playersOnline).find(p => p.name && p.name.toLowerCase() === fKey.toLowerCase());
        let fData = persistentData.users[fKey];
        return {
            username: fKey,
            isOnline: !!onlinePlayer,
            room: onlinePlayer ? onlinePlayer.room : null,
            house: fData ? fData.house : null
        };
    });
}

// --- 5. GÜVENLİ GİRİŞ, KAYIT VE ŞİFRE DEĞİŞTİRME (Modüler src/services/authService.js) ---
const authService = createAuthService({
    persistentData,
    dirtyUsers,
    dirtyVersions,
    unwrapProxy,
    findUserKey,
    normalizeRole,
    saveUserData: (...args) => saveUserData(...args),
    savePersistentData: (...args) => savePersistentData(...args)
});

const {
    loginUser,
    createGuestUser,
    cleanupGuestUser,
    claimGuestAccount,
    registerUser,
    changeUserPassword,
    authenticateOrRegister
} = authService;

// --- 6. GİRDİ SANİTİZASYON VE DOĞRULAMA (INPUT SANITIZATION) ---
function sanitizeAmount(val, min = 0, max = 100000000) {
    let num = parseInt(val, 10);
    if (isNaN(num) || !Number.isFinite(num)) return null;
    if (num < min || num > max) return null;
    return num;
}

function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function sanitizeString(str, maxLen = 100, doEscape = true) {
    if (typeof str !== 'string') return '';
    let clean = str.trim().slice(0, maxLen);
    return doEscape ? escapeHtml(clean) : clean;
}

// --- 7. GÜNLÜK GÖREVLER, HOŞ GELDİN REHBERİ & ROZETLER (Modüler Servisler) ---
let serverContext = {
    io: null,
    players: null
};

function setServerContext(io, players) {
    serverContext.io = io;
    serverContext.players = players;
}

const questService = createQuestService({
    persistentData,
    findUserKey,
    saveUserData: (...args) => saveUserData(...args),
    serverContext
});

const badgeService = createBadgeService({
    persistentData,
    findUserKey,
    savePersistentData: (...args) => savePersistentData(...args),
    serverContext
});

const {
    getUserDailyQuests,
    recordQuestProgress,
    claimQuestReward,
    getOnboardingStatus,
    markOnboardingStep,
    claimOnboardingReward
} = questService;

const {
    checkAndAwardBadgeLevelUp,
    checkAndAwardResidentLevel,
    recordGamePlayed
} = badgeService;

module.exports = {
    dirtyUsers,
    markUserDirty,
    serverContext,
    recordGamePlayed,
    setServerContext,
    checkAndAwardBadgeLevelUp,
    checkAndAwardResidentLevel,
    calculateBadgeTier,
    BADGE_CONFIG,
    BADGE_TIER_TABLES,
    persistentData,
    loadPersistentData,
    syncDataJsonToMongo,
    savePersistentData,
    saveUserData,
    savePersistentDataAtomic,
    flushNow,
    flushNowSync,
    findUserKey,
    parseHouseRoom,
    getFriendListData,
    loginUser,
    registerUser,
    createGuestUser,
    cleanupGuestUser,
    claimGuestAccount,
    changeUserPassword,
    MIN_NEW_PASSWORD_LENGTH,
    authenticateOrRegister,
    hashPassword,
    verifyPassword,
    sanitizeAmount,
    sanitizeString,
    escapeHtml,
    getUserDailyQuests,
    recordQuestProgress,
    claimQuestReward,
    getOnboardingStatus,
    markOnboardingStep,
    claimOnboardingReward,
    isUserAdmin,
    isUserMod,
    isUserStaff,
    getUserRole,
    normalizeRole,
    escapeRegex
};
