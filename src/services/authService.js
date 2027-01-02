// src/services/authService.js - Scrypt Şifreleme, Giriş, Kayıt, Misafir Sahiplenme & Şifre Değiştirme Servisi
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const { defaultK4C } = require('../config/avatarModels');

const MIN_NEW_PASSWORD_LENGTH = 6;
const LEGACY_MIN_PASSWORD_LENGTH = 3;
const RESERVED_PROTOTYPE_USERNAMES = new Set(['__proto__', 'constructor', 'prototype', 'tostring', 'valueof', 'hasownproperty']);
const ALLOWED_QUICK_SKINS = new Set(['#ffd1a4', '#f6c8a0', '#e0ac69', '#c68642', '#8d5524']);
const ALLOWED_QUICK_HAIRS = new Set(['#1e1b18', '#4a2e1f', '#8d5524', '#d4a359', '#9f1239']);
const USERNAME_REGEX = /^[a-zA-Z0-9_çÇğĞıİöÖşŞüÜ-]+( [a-zA-Z0-9_çÇğĞıİöÖşŞüÜ-]+)*$/;

function hashPassword(password, salt) {
    if (!salt) {
        salt = crypto.randomBytes(16).toString('hex');
    }
    const hash = crypto.scryptSync(password, salt, 32).toString('hex');
    return { hash, salt };
}

function hashPasswordAsync(password, salt) {
    return new Promise((resolve, reject) => {
        const usedSalt = salt || crypto.randomBytes(16).toString('hex');
        crypto.scrypt(password, usedSalt, 32, (err, derivedKey) => {
            if (err) return reject(err);
            resolve({ hash: derivedKey.toString('hex'), salt: usedSalt });
        });
    });
}

function verifyPassword(password, storedHash, salt) {
    if (!storedHash || !salt || typeof password !== 'string') return false;
    try {
        const hash = crypto.scryptSync(password, salt, 32).toString('hex');
        const bufA = Buffer.from(hash, 'hex');
        const bufB = Buffer.from(storedHash, 'hex');
        if (bufA.length !== bufB.length) return false;
        return crypto.timingSafeEqual(bufA, bufB);
    } catch (e) {
        return false;
    }
}

function verifyPasswordAsync(password, storedHash, salt) {
    if (!storedHash || !salt || typeof password !== 'string') return Promise.resolve(false);
    return new Promise((resolve) => {
        crypto.scrypt(password, salt, 32, (err, derivedKey) => {
            if (err) return resolve(false);
            try {
                const bufB = Buffer.from(storedHash, 'hex');
                if (derivedKey.length !== bufB.length) return resolve(false);
                resolve(crypto.timingSafeEqual(derivedKey, bufB));
            } catch (e) {
                resolve(false);
            }
        });
    });
}

function buildStarterUserProfile(cleanName, gender, authObj, options = {}) {
    const isFem = (gender === 'female');
    const skin = (options.skinColor && ALLOWED_QUICK_SKINS.has(options.skinColor)) ? options.skinColor : '#ffd1a4';
    const hairCol = (options.hairColor && ALLOWED_QUICK_HAIRS.has(options.hairColor)) ? options.hairColor : null;
    const k4cDef = defaultK4C(isFem);
    return {
        username: cleanName,
        isGuest: !!options.isGuest,
        money: 1000,
        diamonds: 0,
        level: 1,
        totalXP: 0,
        dailyReward: {
            currentDay: 0,
            lastClaimDate: null,
            freezesUsed: 0,
            totalClaims: 0
        },
        gender: gender || 'male',
        auth: authObj || null,
        role: 'user',
        isAdmin: false,
        isMod: false,
        badgeUnlockOrder: ['resident'],
        minedRocksCount: 0,
        botanicHarvestCount: 0,
        gamerGamesCount: 0,
        avatar: {
            model: 'k4c',
            k4c: k4cDef,
            hat: 'none',
            hair: 'none',
            hairColor: hairCol,
            face: 'none',
            skinColor: skin,
            shirtColor: 'original',
            color: null,
            shirt: null,
            pants: null,
            shoes: 'none',
            heldItem: 'none'
        },
        inventory: isFem
            ? ['hair_k2_hime_cut', 'hair_hair_k2_hime_cut', 'skins_' + skin, 'skins_#ffd1a4', 'shirts_top_k2_pastel_hoodie', 'top_k2_pastel_hoodie', 'pants_pants_k2_cargo_mini', 'pants_k2_cargo_mini', 'shoes_shoes_k2_chunky_sneaker', 'shoes_k2_chunky_sneaker', 'face_none', 'props_none']
            : ['hair_k2_fade_pompadour', 'hair_hair_k2_fade_pompadour', 'skins_' + skin, 'skins_#ffd1a4', 'shirts_k2_cyber_street', 'k2_cyber_street', 'pants_pants_k2_tactical_jogger', 'pants_k2_tactical_jogger', 'shoes_shoes_k2_skate_pro', 'shoes_k2_skate_pro', 'face_none', 'props_none'],
        friends: [],
        friendRequests: [],
        house: null,
        houses: {},
        furnitureInventory: [],
        propInventory: {},
        likes: 0,
        dislikes: 0,
        ratings: {},
        motto: "",
        mood: 'happy',
        fishCaughtCount: 0,
        minedCount: 0,
        botanicHarvestPoints: 0,
        batakGamesCount: 0,
        okeyGamesCount: 0,
        tavlaGamesCount: 0,
        billiardGamesCount: 0,
        chessGamesCount: 0,
        amiralBattiGamesCount: 0,
        xoxGamesCount: 0,
        standupCount: 0,
        ganyanBetsCount: 0,
        createdAt: Date.now()
    };
}

function createAuthService({
    persistentData,
    dirtyUsers,
    dirtyVersions,
    unwrapProxy,
    findUserKey,
    normalizeRole,
    saveUserData,
    savePersistentData
}) {
    const pendingGuestClaims = new Set();

    // Şifre değişim sayacı: değişim başlarken ve biterken artar (tek sayı = değişim sürüyor).
    // Giriş başındaki sayı tekse ya da giriş sürerken değiştiyse eski şifre doğrulanmış olabilir; giriş reddedilir.
    const passwordVersions = new Map();
    const passwordVersionOf = (name) => passwordVersions.get(String(name).toLowerCase()) || 0;
    const bumpPasswordVersion = (name) => passwordVersions.set(String(name).toLowerCase(), passwordVersionOf(name) + 1);
    const passwordUnchangedSince = (name, version) => version % 2 === 0 && passwordVersionOf(name) === version;

    async function loginUser(rawName, password, playersOnline = {}) {
        if (!rawName || typeof rawName !== 'string') {
            return { success: false, message: "❌ Kullanıcı adı boş olamaz!" };
        }
        const cleanName = rawName.trim();
        if (!password || typeof password !== 'string' || password.length < LEGACY_MIN_PASSWORD_LENGTH) {
            return { success: false, message: `❌ Şifre en az ${LEGACY_MIN_PASSWORD_LENGTH} karakter olmalıdır!` };
        }

        const isAlreadyOnlineEarly = Object.values(playersOnline).some(
            p => p && p.name && p.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (isAlreadyOnlineEarly) {
            return {
                success: false,
                message: "⚠️ Bu hesap şu anda oyunda aktif! Eğer bu sizseniz diğer sekmeyi kapatın veya birkaç saniye bekleyin."
            };
        }

        const passwordVersionAtStart = passwordVersionOf(cleanName);
        let uData = null;
        let existingKey = null;
        let loadedFromMongo = false;
        const versionOf = (key) => (key && dirtyVersions.get(key)) || 0;
        const versionBeforeLoad = versionOf(findUserKey(cleanName));

        if (mongoose.connection.readyState === 1) {
            try {
                const dbUser = await User.findByUsername(cleanName);
                if (dbUser) {
                    uData = dbUser.toObject ? dbUser.toObject() : dbUser;
                    existingKey = uData.username;
                    loadedFromMongo = true;
                }
            } catch (e) {
                console.error('MongoDB loginUser sorgu hatası:', e.message);
            }
        }

        if (!uData) {
            existingKey = findUserKey(cleanName);
            if (existingKey) {
                uData = persistentData.users[existingKey];
            }
        }

        if (!existingKey || !uData) {
            return {
                success: false,
                message: "❌ Böyle bir hesap bulunamadı! Henüz hesabınız yoksa lütfen 'Kayıt Ol' sekmesini kullanın."
            };
        }

        const isAlreadyOnline = Object.values(playersOnline).some(
            p => p && p.name && p.name.toLowerCase() === existingKey.toLowerCase()
        );
        if (isAlreadyOnline) {
            return {
                success: false,
                message: "⚠️ Bu hesap şu anda oyunda aktif! Eğer bu sizseniz diğer sekmeyi kapatın veya birkaç saniye bekleyin."
            };
        }

        if (uData.auth && uData.auth.hash && uData.auth.salt) {
            const isValid = await verifyPasswordAsync(password, uData.auth.hash, uData.auth.salt);
            if (!isValid) {
                return { success: false, message: "❌ Şifre hatalı!" };
            }
            if (!passwordUnchangedSince(cleanName, passwordVersionAtStart)) {
                return { success: false, message: "⏳ Bu hesabın şifresi az önce değişti. Lütfen tekrar giriş yap." };
            }
            const changedMeanwhile = !!persistentData.users[existingKey] && versionOf(existingKey) !== versionBeforeLoad;
            if (loadedFromMongo && !dirtyUsers.has(existingKey) && !changedMeanwhile) {
                persistentData.users[existingKey] = uData;
            }
            const proxiedUser = persistentData.users[existingKey] || uData;
            const role = normalizeRole(proxiedUser.role);
            if (proxiedUser.isAdmin !== (role === 'admin')) proxiedUser.isAdmin = (role === 'admin');
            if (proxiedUser.isMod !== (role === 'mod')) proxiedUser.isMod = (role === 'mod');
            return {
                success: true,
                username: existingKey,
                userData: proxiedUser,
                isNew: false,
                weakPassword: password.length < MIN_NEW_PASSWORD_LENGTH
            };
        }

        console.warn(`⚠️ [GÜVENLİK]: Şifresiz legacy hesaba yetkisiz giriş engellendi: ${existingKey}`);
        return {
            success: false,
            message: "❌ Bu hesap eski veya kilitlidir. Güvenlik nedeniyle giriş yapılamaz. Lütfen yöneticiyle iletişime geçin."
        };
    }

    function createGuestUser(gender = 'male', playersOnline = {}, options = {}) {
        const cleanGender = (gender === 'female') ? 'female' : 'male';
        let guestName = '';
        for (let attempt = 0; attempt < 40; attempt++) {
            const num = Math.floor(1000 + Math.random() * 9000);
            const candidate = `Misafir_${num}`;
            const takenOnline = Object.values(playersOnline || {}).some(p => p && p.name && p.name.toLowerCase() === candidate.toLowerCase());
            if (!findUserKey(candidate) && !takenOnline) {
                guestName = candidate;
                break;
            }
        }
        if (!guestName) guestName = `Misafir_${Date.now().toString().slice(-5)}`;

        const guestObj = buildStarterUserProfile(guestName, cleanGender, null, { ...options, isGuest: true });
        persistentData.users[guestName] = guestObj;
        dirtyUsers.delete(guestName);
        return { success: true, username: guestName, userData: persistentData.users[guestName] };
    }

    function cleanupGuestUser(guestName) {
        if (!guestName) return;
        const uKey = findUserKey(guestName) || guestName;
        if (persistentData.users[uKey] && persistentData.users[uKey].isGuest) {
            delete persistentData.users[uKey];
            dirtyUsers.delete(uKey);
            dirtyVersions.delete(uKey);
        }
    }

    async function claimGuestAccount(oldGuestName, rawNewName, password, playersOnline = {}) {
        const guestLock = 'misafir:' + String(oldGuestName || '').toLowerCase().trim();
        const nameLock = 'ad:' + (typeof rawNewName === 'string' ? rawNewName.toLowerCase().trim() : '');
        if (pendingGuestClaims.has(guestLock) || pendingGuestClaims.has(nameLock)) {
            return { success: false, message: "⏳ Hesap kaydı zaten sürüyor, lütfen bekle." };
        }
        pendingGuestClaims.add(guestLock);
        pendingGuestClaims.add(nameLock);
        try {
            return await claimGuestAccountLocked(oldGuestName, rawNewName, password, playersOnline);
        } finally {
            pendingGuestClaims.delete(guestLock);
            pendingGuestClaims.delete(nameLock);
        }
    }

    async function claimGuestAccountLocked(oldGuestName, rawNewName, password, playersOnline) {
        const oldKey = findUserKey(oldGuestName) || oldGuestName;
        const oldData = persistentData.users[oldKey];
        if (!oldData || !oldData.isGuest) {
            return { success: false, message: "❌ Aktif bir misafir oturumu bulunamadı!" };
        }
        if (!rawNewName || typeof rawNewName !== 'string') {
            return { success: false, message: "❌ Yeni kullanıcı adı boş olamaz!" };
        }
        const cleanName = rawNewName.trim();
        if (cleanName.length < 2 || cleanName.length > 20) {
            return { success: false, message: "❌ Kullanıcı adı 2-20 karakter arasında olmalıdır!" };
        }
        if (RESERVED_PROTOTYPE_USERNAMES.has(cleanName.toLowerCase())) {
            return { success: false, message: "❌ Bu kullanıcı adı sistem tarafından ayrılmıştır!" };
        }
        if (!USERNAME_REGEX.test(cleanName)) {
            return { success: false, message: "❌ Kullanıcı adı yalnızca harf, rakam, boşluk, tire ve alt çizgi içerebilir!" };
        }
        if (!password || typeof password !== 'string' || password.length < MIN_NEW_PASSWORD_LENGTH) {
            return { success: false, message: `❌ Şifre en az ${MIN_NEW_PASSWORD_LENGTH} karakter olmalıdır!` };
        }

        const takenOnline = Object.values(playersOnline || {}).some(p => p && p.name && p.name.toLowerCase() === cleanName.toLowerCase());
        if (takenOnline) {
            return { success: false, message: "❌ Bu kullanıcı adı şu an başka bir oyuncu tarafından kullanılıyor! Farklı bir nick seç." };
        }
        if (mongoose.connection.readyState === 1) {
            const existing = await User.findByUsername(cleanName);
            if (existing) {
                return { success: false, message: "❌ Bu kullanıcı adı zaten alınmış! Lütfen farklı bir nick seç." };
            }
        } else if (findUserKey(cleanName)) {
            return { success: false, message: "❌ Bu kullanıcı adı zaten alınmış! Lütfen farklı bir nick seç." };
        }

        const { hash, salt } = await hashPasswordAsync(password);
        if (findUserKey(cleanName)) {
            return { success: false, message: "❌ Bu kullanıcı adı zaten alınmış! Lütfen farklı bir nick seç." };
        }
        const buildClaimed = (source) => {
            const doc = JSON.parse(JSON.stringify(unwrapProxy(source)));
            delete doc._id;
            delete doc.__v;
            doc.username = cleanName;
            doc.isGuest = false;
            doc.auth = { hash, salt };
            doc.role = 'user';
            doc.isAdmin = false;
            doc.isMod = false;
            return doc;
        };
        let snapshot = buildClaimed(oldData);

        if (mongoose.connection.readyState === 1) {
            try {
                await User.create(snapshot);
            } catch (dbErr) {
                console.error('MongoDB claimGuestAccount hatası:', dbErr.message);
                return { success: false, message: "❌ Hesap kaydedilirken veritabanı hatası oluştu!" };
            }
        }

        const liveGuest = persistentData.users[oldKey];
        if (liveGuest && liveGuest.isGuest) snapshot = buildClaimed(liveGuest);

        delete persistentData.users[oldKey];
        dirtyUsers.delete(oldKey);
        dirtyVersions.delete(oldKey);

        persistentData.users[cleanName] = snapshot;
        savePersistentData();

        return {
            success: true,
            username: cleanName,
            userData: persistentData.users[cleanName],
            message: `🎉 Harika! Hesabın "${cleanName}" adıyla kalıcı olarak kaydedildi!`
        };
    }

    async function registerUser(rawName, password, gender = 'male', options = {}) {
        const nameLock = 'ad:' + (typeof rawName === 'string' ? rawName.toLowerCase().trim() : '');
        if (pendingGuestClaims.has(nameLock)) {
            return { success: false, message: "⏳ Bu kullanıcı adı şu anda kaydediliyor, lütfen biraz bekle veya başka bir ad seç." };
        }
        pendingGuestClaims.add(nameLock);
        try {
            return await registerUserLocked(rawName, password, gender, options);
        } finally {
            pendingGuestClaims.delete(nameLock);
        }
    }

    async function registerUserLocked(rawName, password, gender, options) {
        if (!rawName || typeof rawName !== 'string') {
            return { success: false, message: "❌ Kullanıcı adı boş olamaz!" };
        }
        const cleanName = rawName.trim();
        if (cleanName.length < 2 || cleanName.length > 20) {
            return { success: false, message: "❌ Kullanıcı adı 2-20 karakter arasında olmalıdır!" };
        }
        if (RESERVED_PROTOTYPE_USERNAMES.has(cleanName.toLowerCase())) {
            return { success: false, message: "❌ Bu kullanıcı adı sistem tarafından ayrılmıştır, lütfen başka bir ad seçin!" };
        }
        if (!USERNAME_REGEX.test(cleanName)) {
            return { success: false, message: "❌ Kullanıcı adı yalnızca harf, rakam, boşluk, tire ve alt çizgi içerebilir!" };
        }
        if (!password || typeof password !== 'string' || password.length < MIN_NEW_PASSWORD_LENGTH) {
            return { success: false, message: `❌ Şifre en az ${MIN_NEW_PASSWORD_LENGTH} karakter olmalıdır!` };
        }

        if (mongoose.connection.readyState === 1) {
            const existing = await User.findByUsername(cleanName);
            if (existing) {
                return {
                    success: false,
                    message: "❌ Bu kullanıcı adı zaten alınmış! Lütfen başka bir ad seçin veya 'Giriş Yap' sekmesini kullanın."
                };
            }
        } else if (findUserKey(cleanName)) {
            return {
                success: false,
                message: "❌ Bu kullanıcı adı zaten alınmış! Lütfen başka bir ad seçin veya 'Giriş Yap' sekmesini kullanın."
            };
        }

        const { hash, salt } = await hashPasswordAsync(password);
        if (findUserKey(cleanName)) {
            return { success: false, message: "❌ Bu kullanıcı adı zaten alınmış! Lütfen başka bir ad seçin." };
        }
        const newUser = buildStarterUserProfile(cleanName, gender, { hash, salt }, { ...options, isGuest: false });

        if (mongoose.connection.readyState === 1) {
            try {
                await User.create(newUser);
            } catch (dbErr) {
                console.error('MongoDB registerUser hatası:', dbErr.message);
                return { success: false, message: "❌ Veritabanına kayıt sırasında bir hata oluştu!" };
            }
        }

        persistentData.users[cleanName] = newUser;

        return {
            success: true,
            username: cleanName,
            userData: persistentData.users[cleanName],
            isNew: true
        };
    }

    async function changeUserPassword(username, oldPassword, newPassword) {
        if (!username || !oldPassword || !newPassword ||
            typeof username !== 'string' || typeof oldPassword !== 'string' || typeof newPassword !== 'string') {
            return { success: false, message: "❌ Lütfen tüm şifre alanlarını doldurun!" };
        }
        const cleanName = username.trim();
        const passwordVersionAtStart = passwordVersionOf(cleanName);
        let uData = null;
        let uKey = null;

        if (mongoose.connection.readyState === 1) {
            const userDoc = await User.findByUsername(cleanName);
            if (userDoc) {
                uData = userDoc;
                uKey = userDoc.username;
            }
        }

        if (!uData) {
            uKey = findUserKey(cleanName);
            if (uKey) uData = persistentData.users[uKey];
        }

        if (!uKey || !uData) {
            return { success: false, message: "❌ Kullanıcı bulunamadı!" };
        }

        if (!uData.auth || !uData.auth.hash) {
            return { success: false, message: "❌ Hesabın şifresi doğrulanamadı!" };
        }

        const isOldValid = await verifyPasswordAsync(oldPassword, uData.auth.hash, uData.auth.salt);
        if (!isOldValid) {
            return { success: false, message: "❌ Mevcut eski şifrenizi yanlış girdiniz!" };
        }

        if (newPassword.length < MIN_NEW_PASSWORD_LENGTH) {
            return { success: false, message: `❌ Yeni şifre en az ${MIN_NEW_PASSWORD_LENGTH} karakter olmalıdır!` };
        }

        if (oldPassword === newPassword) {
            return { success: false, message: "❌ Yeni şifre eski şifrenizle aynı olamaz!" };
        }

        const { hash, salt } = await hashPasswordAsync(newPassword);
        if (!passwordUnchangedSince(cleanName, passwordVersionAtStart)) {
            return { success: false, message: "⏳ Şifren şu anda zaten değiştiriliyor, lütfen birazdan tekrar dene." };
        }

        const oldAuth = { hash: uData.auth.hash, salt: uData.auth.salt };
        bumpPasswordVersion(cleanName);
        try {
            const saved = await saveUserData(uKey, { auth: { hash, salt } });
            if (!saved) {
                // Kalıcı olmadı: bellekte de eski şifreye dön ki oyuncuya söylenenle gerçek durum aynı olsun
                const liveUser = persistentData.users[uKey];
                if (liveUser && liveUser.auth && liveUser.auth.hash === hash) liveUser.auth = oldAuth;
                return { success: false, message: "❌ Şifren değiştirilemedi, eski şifren geçerli. Lütfen biraz sonra tekrar dene." };
            }
        } finally {
            bumpPasswordVersion(cleanName);
        }

        return { success: true, message: "✅ Şifreniz başarıyla değiştirildi!" };
    }

    function authenticateOrRegister(rawName, password, gender = 'male', playersOnline = {}) {
        const existingKey = findUserKey(rawName);
        if (existingKey) {
            return loginUser(rawName, password, playersOnline);
        } else {
            return registerUser(rawName, password, gender);
        }
    }

    return {
        loginUser,
        createGuestUser,
        cleanupGuestUser,
        claimGuestAccount,
        registerUser,
        changeUserPassword,
        authenticateOrRegister
    };
}

module.exports = {
    createAuthService,
    hashPassword,
    hashPasswordAsync,
    verifyPassword,
    verifyPasswordAsync,
    MIN_NEW_PASSWORD_LENGTH,
    buildStarterUserProfile
};
