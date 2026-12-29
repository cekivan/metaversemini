const dataManager = require('../dataManager');
const tableManager = require('../tableManager');
const gameCoordinator = require('../gameCoordinator');
const fatherPetManager = require('../fatherPetManager');
const petManager = require('../petManager');
const botanicHandler = require('./botanicHandler');
const { givePlayerHorseWithTimer } = require('./ganyanHandler');
const { calculateLevel, getRequiredTotalXP, getDeltaXP } = require('../utils/levelSystem');
const { checkRateLimit } = require('../utils/securityUtils');
const guestSessions = require('../guestSessions');
const databaseGate = require('../databaseGate');
const { looksOf, defaultK4C } = require('../config/avatarModels');
const { panelOf, ownedPanels } = require('../config/profilePanels');

function registerAuthHandlers(io, socket, players, helpers) {
    const { getPlayersInRoom, givePlayerTeaWithTimer, broadcastOnlineCount } = helpers;

    // Ortak Giriş Başarılı İşlemi
    function onLoginSuccess(uData, username, extra = {}) {
        const previousModel = uData.avatar && uData.avatar.model;
        if (!uData.avatar) uData.avatar = {};
        if (!uData.avatar.model) uData.avatar.model = 'k4c';
        if (uData.avatar.model === 'k4c' && !uData.avatar.k4c) {
            uData.avatar.k4c = defaultK4C(uData.gender === 'female');
        }
        if (uData.avatar.model === 'karakter_2') {
            const isFem = (uData.gender === 'female');
            if (!uData.avatar.shirt && !uData.avatar.outfit) {
                uData.avatar.shirt = isFem ? 'top_k2_pastel_hoodie' : 'k2_cyber_street';
                uData.avatar.shirtColor = uData.avatar.shirt;
                uData.avatar.color = uData.avatar.shirt;
            }
            if (!uData.avatar.pants && !uData.avatar.outfit) {
                uData.avatar.pants = isFem ? 'pants_k2_cargo_mini' : 'pants_k2_tactical_jogger';
            }
            if (!uData.avatar.shoes) {
                uData.avatar.shoes = isFem ? 'shoes_k2_chunky_sneaker' : 'shoes_k2_skate_pro';
            }
            if (!uData.avatar.hair || uData.avatar.hair === 'none') {
                uData.avatar.hair = isFem ? 'hair_k2_hime_cut' : 'hair_k2_fade_pompadour';
            }
        }
        if (uData.avatar.hat && typeof uData.avatar.hat === 'string' && uData.avatar.hat.startsWith('hair_') && (!uData.avatar.hair || uData.avatar.hair === 'none')) {
            uData.avatar.hair = uData.avatar.hat;
            uData.avatar.hat = 'none';
        }
        if (!uData.avatar.hair) uData.avatar.hair = 'none';
        if (previousModel !== uData.avatar.model) {
            dataManager.savePersistentData();
        }

        // Bardan alınan geçici içecekler oturumla biter; çantada kendi eşyası varsa elinde kalır
        const held = uData.avatar.heldItem;
        const isBarDrink = typeof held === 'string' && (held.startsWith('cocktail_') || ['kahve', 'gazoz', 'limonata', 'oralet'].includes(held));
        if (isBarDrink && !(uData.propInventory && uData.propInventory['props_' + held] > 0)) {
            uData.avatar.heldItem = 'none';
        }

        let hasValidTea = false;
        if (uData.teaExpiresAt) {
            if (Date.now() >= uData.teaExpiresAt) {
                uData.teaExpiresAt = null;
                if (uData.avatar.heldItem === 'cay') uData.avatar.heldItem = 'none';
                if (uData.propInventory) delete uData.propInventory['props_cay'];
                dataManager.savePersistentData();
            } else {
                hasValidTea = true;
            }
        }

        let hasValidHorse = false;
        let horseRemainingMs = 0;
        if (uData.horseExpiresAt) {
            if (Date.now() >= uData.horseExpiresAt) {
                uData.horseExpiresAt = null;
                dataManager.savePersistentData();
            } else {
                hasValidHorse = true;
                horseRemainingMs = uData.horseExpiresAt - Date.now();
            }
        }

        const isK4C = uData.avatar.model === 'k4c';
        players[socket.id] = {
            name: username,
            isGuest: !!uData.isGuest,
            x: 400, y: 280,
            model: uData.avatar.model,
            k4c: uData.avatar.k4c || (isK4C ? defaultK4C(uData.gender === 'female') : undefined),
            color: isK4C ? (uData.avatar.shirtColor || 'original') : (uData.avatar.shirtColor || '#3b82f6'),
            shirt: isK4C ? (uData.avatar.shirt || null) : ((uData.avatar && uData.avatar.shirt) || (uData.avatar && uData.avatar.shirtColor) || '#3b82f6'),
            pants: isK4C ? (uData.avatar.pants || null) : ((uData.avatar && uData.avatar.pants) || 'pants_classic_jeans'),
            outfit: (uData.avatar && uData.avatar.outfit) || null,
            skinColor: uData.avatar.skinColor || '#ffd1a4',
            hat: uData.avatar.hat !== undefined ? uData.avatar.hat : (isK4C ? 'none' : 'bere'),
            hair: uData.avatar.hair || 'none',
            hairColor: (uData.avatar && uData.avatar.hairColor) || null,
            face: uData.avatar.face || 'none',
            heldItem: uData.avatar.heldItem || 'none',
            shoes: uData.avatar.shoes || 'none',
            watch: (uData.avatar && uData.avatar.watch) || 'none',
            costume: (uData.avatar && uData.avatar.costume) || null,
            gender: uData.gender || 'male',
            money: uData.money !== undefined ? uData.money : 1000,
            diamonds: uData.diamonds || 0,
            ores: uData.ores || { komur: 0, bakir: 0, demir: 0 },
            pickaxeExpiresAt: uData.pickaxeExpiresAt || null,
            mood: uData.mood || 'happy',
            profilePanel: panelOf(uData),
            msg: "",
            room: "sokak",
            hasTea: hasValidTea,
            hasHorse: hasValidHorse,
            horseExpiresAt: hasValidHorse ? uData.horseExpiresAt : undefined,
            action: hasValidTea ? 'tea' : null,
            isFishing: false,
            hasSwanBoat: false,
            // Görüntü alanları; yetki kontrolleri bunlara değil veritabanındaki role'e bakar
            isAdmin: dataManager.normalizeRole(uData.role) === 'admin',
            isMod: dataManager.normalizeRole(uData.role) === 'mod',
            role: dataManager.normalizeRole(uData.role),
            isMuted: !!(uData.muteExpiresAt && Date.now() < uData.muteExpiresAt),
            fishCaughtCount: uData.fishCaughtCount || 0,
            botanicHarvestCount: uData.botanicHarvestCount || 0,
            minedRocksCount: uData.minedRocksCount || 0,
            gamerGamesCount: uData.gamerGamesCount || 0,
            level: (uData.level !== undefined && uData.level !== null) ? Number(uData.level) : calculateLevel(uData.totalXP || 0),
            totalXP: uData.totalXP || 0,
            likes: uData.likes || 0,
            dislikes: uData.dislikes || 0,
            jammerExpiresAt: uData.jammerExpiresAt || 0,
            anonMaskExpiresAt: uData.anonMaskExpiresAt || 0,
            neonRedNickExpiresAt: uData.neonRedNickExpiresAt || 0,
            invisibilityExpiresAt: uData.invisibilityExpiresAt || 0,
            isAshed: !!(uData.isAshed && uData.ashedUntil && Date.now() < uData.ashedUntil),
            ashedUntil: (uData.ashedUntil && Date.now() < uData.ashedUntil) ? uData.ashedUntil : 0
        };

        const isAdmin = players[socket.id].isAdmin;
        const isMod = players[socket.id].isMod;
        const userRole = players[socket.id].role;

        if (hasValidTea) {
            givePlayerTeaWithTimer(socket.id, username, uData.teaExpiresAt - Date.now());
        }

        if (hasValidHorse && typeof givePlayerHorseWithTimer === 'function') {
            givePlayerHorseWithTimer(io, players, socket.id, username, horseRemainingMs, true);
        }

        socket.join("sokak");

        const pLevel = (uData.level !== undefined && uData.level !== null) ? Number(uData.level) : calculateLevel(uData.totalXP || 0);
        const pTotalXP = Number(uData.totalXP) || 0;
        const pBaseXP = getRequiredTotalXP(pLevel);
        const pDeltaXP = (pLevel < 100) ? getDeltaXP(pLevel + 1) : 0;
        const pProgress = Math.max(0, pTotalXP - pBaseXP);

        socket.emit('loginSuccess', {
            ...extra,
            money: uData.money,
            diamonds: uData.diamonds || 0,
            avatar: uData.avatar,
            inventory: uData.inventory,
            propInventory: uData.propInventory || {},
            friendRequests: uData.friendRequests || [],
            isAdmin: isAdmin,
            isMod: isMod,
            role: userRole,
            username: username,
            isGuest: !!uData.isGuest,
            friends: dataManager.getFriendListData(username, players),
            houses: uData.houses || (uData.house ? { [uData.house.type]: uData.house } : {}),
            house: uData.house,
            gender: uData.gender || 'male',
            furnitureInventory: uData.furnitureInventory || [],
            skinSets: uData.skinSets || {},
            looks: looksOf(uData),
            profilePanel: panelOf(uData),
            profilePanels: ownedPanels(uData),
            isMuted: !!(uData.muteExpiresAt && Date.now() < uData.muteExpiresAt),
            fishCaughtCount: uData.fishCaughtCount || 0,
            botanicHarvestCount: uData.botanicHarvestCount || 0,
            minedRocksCount: uData.minedRocksCount || 0,
            gamerGamesCount: uData.gamerGamesCount || 0,
            level: pLevel,
            totalXP: pTotalXP,
            currentProgress: pProgress,
            targetXP: pDeltaXP,
            likes: uData.likes || 0,
            dislikes: uData.dislikes || 0,
            muteExpiresAt: uData.muteExpiresAt || null,
            muteReason: uData.muteReason || null,
            jammerCount: uData.jammerCount || 0,
            zeusCount: uData.zeusCount || 0,
            mugKnifeCount: uData.mugKnifeCount || (uData.hasMugKnife ? 1 : 0),
            hasMugKnife: !!(uData.hasMugKnife || (uData.mugKnifeCount && uData.mugKnifeCount > 0)),
            bodyguardsEquipped: (uData.bodyguardsEquipped !== undefined) ? uData.bodyguardsEquipped : (uData.bodyguardCount || 0),
            bodyguardCount: uData.bodyguardCount || 0,
            hasDoberman: !!uData.hasDoberman,
            dobermanEquipped: (uData.dobermanEquipped !== false),
            anonMaskExpiresAt: uData.anonMaskExpiresAt || 0,
            anonMaskCount: uData.anonMaskCount || 0
        });

        // Bekleyen seviye atlama ödülleri varsa oyuncuya ilet
        if (Array.isArray(uData.pendingBadgeLevelUps) && uData.pendingBadgeLevelUps.length > 0) {
            uData.pendingBadgeLevelUps.forEach(popup => {
                socket.emit('badgeLevelUp', popup);
            });
            uData.pendingBadgeLevelUps = [];
            dataManager.savePersistentData();
        }

        fatherPetManager.handleLogin(socket, username);
        petManager.handleLogin(socket, username, uData);
        socket.emit('currentPlayers', getPlayersInRoom("sokak"));
        socket.emit('activeFatherPets', fatherPetManager.getPetsInRoom("sokak"));
        socket.emit('activeCompanionPets', petManager.getPetsInRoom("sokak"));
        socket.to("sokak").emit('newPlayer', { id: socket.id, player: players[socket.id] });
        if (typeof broadcastOnlineCount === 'function') broadcastOnlineCount();

        console.log(`${username} oyuna girdi! Bakiye: ${uData.money} TL (Admin: ${isAdmin}, Mod: ${isMod})`);

        // Devam eden oyun kontrolü (Reconnect Teklifi)
        const activeGames = gameCoordinator.getActiveGames();
        let ongoingGame = null;
        for (let tid in activeGames) {
            let g = activeGames[tid];
            if (g && g.disconnectedPlayers) {
                for (let dPid in g.disconnectedPlayers) {
                    if (g.disconnectedPlayers[dPid].name.toLowerCase() === username.toLowerCase()) {
                        ongoingGame = { tableId: tid, game: g };
                        break;
                    }
                }
            }
            // Ayrılınca yerine bot geçmişse koltuk hâlâ geri alınabilir
            if (!ongoingGame && g && g.playerProfiles && g.players.some(pid => {
                const prof = g.playerProfiles[pid];
                return prof && prof.isBot && typeof prof.replacedName === 'string' && prof.replacedName.toLowerCase() === username.toLowerCase();
            })) {
                ongoingGame = { tableId: tid, game: g };
            }
            if (ongoingGame) break;
        }

        if (ongoingGame) {
            let table = tableManager.getTable(ongoingGame.tableId);
            let tName = table ? table.name : "Masa";
            const hold = ongoingGame.game.duelHold;
            socket.emit('promptReconnect', { tableId: ongoingGame.tableId, tableName: tName, waitMs: hold ? Math.max(0, hold.until - Date.now()) : 0 });
        }
    }

    // Şifre kontrolü sürerken bağlantı kopmuş ya da aynı hesap başka sekmeden girmiş olabilir.
    // Kopmuş bağlantıya oyuncu kaydı açılırsa hesap "oyunda aktif" görünüp kilitli kalır.
    function isSessionStale(username, failEvent) {
        if (socket.connected === false) return true;
        const lower = username.toLowerCase();
        if (Object.values(players).some(p => p && p.name && p.name.toLowerCase() === lower)) {
            socket.emit(failEvent, "⚠️ Bu hesap şu anda oyunda aktif! Eğer bu sizseniz diğer sekmeyi kapatın veya birkaç saniye bekleyin.");
            return true;
        }
        return false;
    }

    // 1. MEVCUT HESAP İLE GİRİŞ
    socket.on('login', async (data) => {
        if (!checkRateLimit(socket, 'auth_login', 8, 30000)) {
            socket.emit('loginFailed', "Çok fazla giriş denemesi yaptınız! Lütfen 30 saniye bekleyin.");
            return;
        }
        if (!databaseGate.isReady()) {
            socket.emit('loginFailed', databaseGate.NOT_READY_MESSAGE);
            return;
        }
        if (!data) {
            socket.emit('loginFailed', "Giriş bilgileri eksik!");
            return;
        }

        if (players[socket.id] || socket._isAuthPending) {
            socket.emit('loginFailed', "Bu bağlantıda zaten açık veya devam eden bir oturumunuz bulunuyor!");
            return;
        }
        socket._isAuthPending = true;

        try {
            const inputName = dataManager.sanitizeString(data.name || data.username || "Oyuncu", 20, false);
            const pass = typeof data.pass === 'string' ? data.pass.trim() : (typeof data.password === 'string' ? data.password.trim() : "");

            const authResult = await dataManager.loginUser(inputName, pass, players);

            if (!authResult.success) {
                socket.emit('loginFailed', authResult.message || "Giriş başarısız!");
                return;
            }

            const username = authResult.username;
            const uData = authResult.userData;

            // Aktif Ban Kontrolü
            if (uData.banExpiresAt) {
                if (Date.now() < uData.banExpiresAt) {
                    let remainingSec = Math.ceil((uData.banExpiresAt - Date.now()) / 1000);
                    let remMin = Math.floor(remainingSec / 60);
                    let remSec = remainingSec % 60;
                    let timeStr = remMin > 0 ? `${remMin} dakika ${remSec} saniye` : `${remSec} saniye`;
                    socket.emit('loginFailed', `⛔ Hesabınız geçici olarak uzaklaştırılmıştır (Ban)!\nSebep: ${uData.banReason || 'Yönetici kararı'}\nKalan Süre: ${timeStr}`);
                    return;
                } else {
                    uData.banExpiresAt = null;
                    uData.banReason = null;
                    uData.bannedBy = null;
                    await dataManager.saveUserData(username, { banExpiresAt: null, banReason: null, bannedBy: null });
                }
            }

            if (isSessionStale(username, 'loginFailed')) return;
            onLoginSuccess(uData, username);

            // Eski kısa şifreli hesaplar giriş yapabilir ama şifre güçlendirme uyarısı alır
            if (authResult.weakPassword) {
                socket.emit('weakPasswordWarning', { minLength: dataManager.MIN_NEW_PASSWORD_LENGTH });
            }
        } catch (err) {
            console.error('[AUTH LOGIN ERROR]', err);
            socket.emit('loginFailed', "Giriş sırasında sunucu hatası oluştu, lütfen tekrar deneyin.");
        } finally {
            socket._isAuthPending = false;
        }
    });

    // 2. YENİ HESAP KAYIT (REGISTER)
    socket.on('register', async (data) => {
        if (!checkRateLimit(socket, 'auth_register', 3, 60000)) {
            socket.emit('registerFailed', "Çok sık kayıt işlemi yapıyorsunuz! Lütfen 1 dakika bekleyin.");
            return;
        }
        if (!databaseGate.isReady()) {
            socket.emit('registerFailed', databaseGate.NOT_READY_MESSAGE);
            return;
        }
        if (!data) {
            socket.emit('registerFailed', "Kayıt bilgileri eksik!");
            return;
        }

        if (players[socket.id] || socket._isAuthPending) {
            socket.emit('registerFailed', "Bu bağlantıda zaten açık veya devam eden bir oturumunuz bulunuyor!");
            return;
        }
        socket._isAuthPending = true;

        try {
            const rawName = (data.name || data.username || "").toString().trim();
            if (/[<>"'&]/.test(rawName)) {
                socket.emit('registerFailed', "Kullanıcı adında HTML/özel karakter (<, >, \", ', &) kullanılamaz!");
                return;
            }
            const inputName = dataManager.sanitizeString(rawName, 20, false);
            const pass = typeof data.pass === 'string' ? data.pass.trim() : (typeof data.password === 'string' ? data.password.trim() : "");
            const chosenGender = (data.gender === 'female') ? 'female' : 'male';
            const styleOpts = {
                skinColor: typeof data.skinColor === 'string' ? data.skinColor : undefined,
                hairColor: typeof data.hairColor === 'string' ? data.hairColor : undefined
            };

            const regResult = await dataManager.registerUser(inputName, pass, chosenGender, styleOpts);

            if (!regResult.success) {
                socket.emit('registerFailed', regResult.message || "Kayıt başarısız!");
                return;
            }

            const username = regResult.username;
            const uData = regResult.userData;
            if (isSessionStale(username, 'registerFailed')) return;
            onLoginSuccess(uData, username);
            socket.emit('systemMessage', `🎉 Hoş geldiniz ${username}! Hesabınız başarıyla oluşturuldu. Başlangıç hediyesi: 1000 TL!`);
        } catch (err) {
            console.error('[AUTH REGISTER ERROR]', err);
            socket.emit('registerFailed', "Kayıt sırasında sunucu hatası oluştu, lütfen tekrar deneyin.");
        } finally {
            socket._isAuthPending = false;
        }
    });

    // Kopan misafirin hesabı 5 dakika tutulur; anahtar geçerliyse o hesabı döndürür
    function findResumableGuest(token) {
        const name = guestSessions.nameOf(token);
        const uData = name ? dataManager.persistentData.users[name] : null;
        if (!uData || !uData.isGuest) return null;
        if (uData.banExpiresAt && Date.now() < uData.banExpiresAt) return null;
        const online = Object.values(players).some(p => p && p.name === name);
        return { name, uData, online };
    }

    function resumeGuest(guest, token) {
        guestSessions.resume(token);
        onLoginSuccess(guest.uData, guest.name, { guestToken: token });
        socket.emit('systemMessage', `⚡ Tekrar hoş geldin ${guest.name}! Kaldığın yerden devam ediyorsun.`);
    }

    // 2.4 MİSAFİRİN GERİ DÖNÜŞÜ (bağlantı koptuktan sonra aynı sekmeden)
    socket.on('guestResume', (data) => {
        if (!checkRateLimit(socket, 'auth_guestResume', 8, 30000)) {
            socket.emit('loginFailed', "Çok fazla deneme yaptınız! Lütfen 30 saniye bekleyin.");
            return;
        }
        if (!databaseGate.isReady()) {
            socket.emit('loginFailed', databaseGate.NOT_READY_MESSAGE);
            return;
        }
        if (players[socket.id] || socket._isAuthPending) return;
        const token = data && data.token;
        const guest = findResumableGuest(token);
        if (!guest) {
            socket.emit('loginFailed', "Misafir oturumunun süresi doldu. Yeni bir misafir olarak girebilirsin.");
            return;
        }
        if (guest.online) { // Sunucu eski bağlantının koptuğunu henüz fark etmedi; istemci yeniden dener
            socket.emit('loginFailed', "⚠️ Bu misafir şu anda oyunda aktif! Birkaç saniye bekleyin.");
            return;
        }
        resumeGuest(guest, token);
    });

    // 2.5 TEK TIK MİSAFİR GİRİŞİ (PAKET D: Şifresiz Hızlı Keşif)
    socket.on('guestLogin', (data) => {
        if (!checkRateLimit(socket, 'auth_guest', 5, 60000)) {
            socket.emit('loginFailed', "Çok sık misafir girişi denediniz! Lütfen 1 dakika bekleyin.");
            return;
        }
        if (!databaseGate.isReady()) {
            socket.emit('loginFailed', databaseGate.NOT_READY_MESSAGE);
            return;
        }
        if (players[socket.id] || socket._isAuthPending) {
            socket.emit('loginFailed', "Bu bağlantıda zaten açık bir oturumunuz bulunuyor!");
            return;
        }
        socket._isAuthPending = true;
        try {
            // Sayfayı yenileyen misafir aynı sekmede kaldığı hesaba döner
            const previous = findResumableGuest(data && data.token);
            if (previous && !previous.online) {
                resumeGuest(previous, data.token);
                return;
            }
            const chosenGender = (data && data.gender === 'female') ? 'female' : 'male';
            const styleOpts = {
                skinColor: (data && typeof data.skinColor === 'string') ? data.skinColor : undefined,
                hairColor: (data && typeof data.hairColor === 'string') ? data.hairColor : undefined
            };
            const res = dataManager.createGuestUser(chosenGender, players, styleOpts);
            if (!res.success) {
                socket.emit('loginFailed', res.message || "Misafir oturumu açılamadı!");
                return;
            }
            onLoginSuccess(res.userData, res.username, { guestToken: guestSessions.open(res.username) });
            socket.emit('systemMessage', `⚡ Hoş geldin ${res.username}! Misafir olarak keşfedesin — kazandıklarını korumak için üstten "💾 Hesabı Kaydet" ile nick & şifre belirleyebilirsin.`);
        } catch (err) {
            console.error('[AUTH GUEST ERROR]', err);
            socket.emit('loginFailed', "Misafir girişinde hata oluştu, lütfen tekrar deneyin.");
        } finally {
            socket._isAuthPending = false;
        }
    });

    // 2.6 MİSAFİR HESABINI SAHİPLENME (Yeni Benzersiz Nick + Şifre — Çakışma Korumalı)
    socket.on('claimGuestAccount', async (data) => {
        if (!players[socket.id] || !data) return;
        if (!players[socket.id].isGuest) {
            socket.emit('guestClaimResult', { success: false, message: 'Bu hesap zaten kalıcı bir hesaptır.' });
            return;
        }
        if (!checkRateLimit(socket, 'auth_claimGuest', 5, 60000)) {
            socket.emit('guestClaimResult', { success: false, message: 'Çok sık deneme yaptın, lütfen biraz bekle.' });
            return;
        }
        try {
            const oldName = players[socket.id].name;
            const rawName = (data.name || data.username || '').toString().trim();
            if (/[<>"'&]/.test(rawName)) {
                socket.emit('guestClaimResult', { success: false, message: 'Kullanıcı adında özel karakter (<, >, ", \', &) kullanılamaz!' });
                return;
            }
            const cleanName = dataManager.sanitizeString(rawName, 20, false);
            const pass = typeof data.pass === 'string' ? data.pass.trim() : '';

            const res = await dataManager.claimGuestAccount(oldName, cleanName, pass, players);
            if (!res.success) {
                socket.emit('guestClaimResult', { success: false, message: res.message || 'Hesap kaydedilemedi.' });
                return;
            }

            const newUsername = res.username;
            guestSessions.close(oldName);
            // Kayıt sürerken bağlantı koptuysa hesap kaydedilmiştir; oturum artık yok
            if (!players[socket.id]) return;
            players[socket.id].name = newUsername;
            players[socket.id].isGuest = false;

            // Aktif pet, çiftlik ve masa sahipliği referanslarını yeni kullanıcı adına aktar
            try {
                if (typeof fatherPetManager.renameOwner === 'function') fatherPetManager.renameOwner(oldName, newUsername);
                if (typeof petManager.renameOwner === 'function') petManager.renameOwner(oldName, newUsername);
                if (typeof botanicHandler.renameFarmOwner === 'function') botanicHandler.renameFarmOwner(oldName, newUsername);
                const allTables = tableManager.getTables ? tableManager.getTables() : {};
                for (const tid in allTables) {
                    const t = allTables[tid];
                    if (t && t.creatorUserId && String(t.creatorUserId).toLowerCase() === oldName.toLowerCase()) {
                        t.creatorUserId = newUsername;
                    }
                }
                const activeGames = gameCoordinator.getActiveGames();
                for (const tid in activeGames) {
                    const g = activeGames[tid];
                    if (g && g.playerProfiles && g.playerProfiles[socket.id]) {
                        g.playerProfiles[socket.id].name = newUsername;
                        if (g.paidPlayers && g.paidPlayers[oldName.toLowerCase()]) g.paidPlayers[newUsername.toLowerCase()] = true;
                    }
                }
            } catch (_) {}

            const room = players[socket.id].room || 'sokak';
            io.to(room).emit('playerIdentityUpdated', { id: socket.id, name: newUsername });
            if (typeof broadcastOnlineCount === 'function') broadcastOnlineCount();

            socket.emit('guestClaimResult', {
                success: true,
                username: newUsername,
                message: res.message
            });
            socket.emit('systemMessage', res.message);
            console.log(`💾 [MİSAFİR SAHİPLENDİ]: ${oldName} -> ${newUsername} (Bakiye: ${players[socket.id].money} TL)`);
        } catch (err) {
            console.error('[AUTH CLAIM GUEST ERROR]', err);
            socket.emit('guestClaimResult', { success: false, message: 'Hesap kaydedilirken sunucu hatası oluştu.' });
        }
    });

    // 3. OYUN İÇİ ŞİFRE DEĞİŞTİRME
    socket.on('changePassword', async (data) => {
        try {
            if (!players[socket.id] || !data) return;
            if (!checkRateLimit(socket, 'auth_changePass', 3, 60000)) {
                socket.emit('passwordChangeResult', { success: false, message: 'Çok sık şifre değiştirme denemesi yaptınız.' });
                return;
            }
            const username = players[socket.id].name;
            const oldPass = typeof data.oldPass === 'string' ? data.oldPass.trim() : "";
            const newPass = typeof data.newPass === 'string' ? data.newPass.trim() : "";

            const result = await dataManager.changeUserPassword(username, oldPass, newPass);

            if (result.success) {
                socket.emit('passwordChangeResult', { success: true, message: result.message });
                socket.emit('systemMessage', result.message);
            } else {
                socket.emit('passwordChangeResult', { success: false, message: result.message });
            }
        } catch (err) {
            console.error('[Auth] changePassword hatası:', err);
            socket.emit('passwordChangeResult', { success: false, message: 'Şifre değiştirilirken bir hata oluştu.' });
        }
    });

}

module.exports = { registerAuthHandlers };
