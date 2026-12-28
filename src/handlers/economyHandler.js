const config = require('../config');
const dataManager = require('../dataManager');
const petManager = require('../petManager');
const { checkRateLimit, getOwn } = require('../utils/securityUtils');
const { registerMysteryBoxHandlers } = require('./mysteryBoxHandler');
const { MAX_LOOKS, normalizeModel, cleanK4C, looksOf } = require('../config/avatarModels');

// Kuğu Bisikleti 5 Dakikalık Kiralama Zamanlayıcıları Havuzu
const playerSwanTimers = {};
// Dostlar Kıraathanesi İçecek 3 Dakikalık Elde Tutma Zamanlayıcıları
const playerKiraathaneDrinkTimers = {};
// Tropik Sahil Barı Kokteyl 5 Dakikalık (300sn) Elde Tutma Zamanlayıcıları
const playerCocktailTimers = {};

function sanitizeHexColor(val, fallback = null) {
    if (!val || typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
    return fallback;
}

// Eskiden mağazadan renkli alınmış saç (ör. hair_..._x__red) o renkle ücretsiz takılabilir
const HAIR_VARIANT_IDS = {
    '#dc2626': 'red', '#1e3a8a': 'navy', '#facc15': 'blonde', '#10b981': 'green', '#0284c7': 'blue',
    '#18181b': 'black', '#ffffff': 'white', '#ec4899': 'pink', '#9333ea': 'purple', '#92400e': 'brown'
};
function ownsHairVariant(userData, hairId, hex) {
    const variant = Object.prototype.hasOwnProperty.call(HAIR_VARIANT_IDS, hex) ? HAIR_VARIANT_IDS[hex] : null;
    return !!variant && !!hairId && Array.isArray(userData.inventory)
        && userData.inventory.some(k => typeof k === 'string' && k.endsWith(`${hairId}__${variant}`));
}

function registerEconomyHandlers(io, socket, players, helpers) {
    const { playerFishingTimers, playerTeaTimers, givePlayerTeaWithTimer, getAdminOnlineUsers, getAdminSanctionsList, getPlayersInRoom } = helpers;

    // 1. GARDIROR VE KIYAFET SATIN ALMA
    socket.on('buyWardrobeItem', (data) => {
        if (!players[socket.id] || !data) return;
        if (!checkRateLimit(socket, 'buyWardrobe', 5, 2000)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        if (typeof data.category !== 'string' || typeof data.id !== 'string') return;
        let cat = data.category.trim();
        let itemId = data.id.trim();
        if (!cat || !itemId || itemId.length > 64) return;
        if (['__proto__', 'constructor', 'prototype', 'toString', 'valueOf'].includes(itemId) || ['__proto__', 'constructor', 'prototype'].includes(cat)) return;

        let normCat = (cat === 'watch' || cat === 'watches') ? 'watches' : ((cat === 'hair' || cat === 'hairs') ? 'hair' : (cat.endsWith('s') ? cat : (cat + 's')));
        let singleCat = (cat === 'watches' || cat === 'watch') ? 'watch' : ((cat === 'hair' || cat === 'hairs') ? 'hair' : (cat.endsWith('s') ? cat.slice(0, -1) : cat));

        const priceTable = config.WARDROBE_ITEM_PRICES || {};
        const ownPrice = (k) => (k && Object.prototype.hasOwnProperty.call(priceTable, k) && typeof priceTable[k] === 'number' && Number.isFinite(priceTable[k])) ? priceTable[k] : undefined;

        let itemKey = `${normCat}_${itemId}`;
        let altKey = itemId.startsWith(normCat + '_') ? itemId : null;

        // Botanik ve VİP Karaborsa eşyaları gardırop mağazasından satın alınamaz
        const FORBIDDEN_WARDROBE_PROPS = new Set(['zeus_yildirimi', 'mug_knife', 'jammer', 'anon_mask', 'izbandut', 'doberman', 'pet_doberman', 'bitki_suyu', 'organik_gubre']);
        if (normCat === 'props' && itemId !== 'none') {
            const cleanProp = itemId.replace(/^props_/, '');
            if (FORBIDDEN_WARDROBE_PROPS.has(cleanProp) || cleanProp.startsWith('cicek_') || cleanProp.startsWith('fide_') || cleanProp.startsWith('tohum_')) {
                socket.emit('gameError', 'Bu özel eşya gardıroptan satın alınamaz!');
                return;
            }
        }

        let resolvedPrice = ownPrice(itemKey);
        if (resolvedPrice === undefined && altKey) {
            const pAlt = ownPrice(altKey);
            if (pAlt !== undefined) {
                resolvedPrice = pAlt;
                itemKey = altKey;
            }
        }
        if (resolvedPrice === undefined) resolvedPrice = ownPrice(`hats_${itemId}`);
        if (resolvedPrice === undefined) resolvedPrice = ownPrice(itemId);

        let isFree = (resolvedPrice === 0 || itemId === 'none' || itemId === 'watch_none' || itemId === '#facc15' || itemId === '#3b82f6' || itemId === 'pants_classic_jeans' || ((singleCat === 'hair' || singleCat === 'hat') && itemId === 'none'));
        if (resolvedPrice === undefined) {
            if (normCat === 'props' && itemId !== 'none') {
                socket.emit('gameError', 'Geçersiz eşya!');
                return;
            }
            if (!isFree) {
                socket.emit('gameError', 'Bu eşya katalogda bulunamadı!');
                return;
            }
            resolvedPrice = 0;
        }
        let itemCost = resolvedPrice;

        if (normCat === 'props' && itemId !== 'none') {
            const curMoney = Number.isFinite(Number(userData.money)) ? Number(userData.money) : 0;
            if (curMoney < itemCost) {
                socket.emit('gameError', `Yetersiz bakiye! Bu eşya ${itemCost} TL. Bakiyeniz: ${curMoney} TL.`);
                return;
            }
            userData.money = curMoney - itemCost;
            if (players[socket.id]) players[socket.id].money = userData.money;
            if (!userData.propInventory) userData.propInventory = {};
            userData.propInventory[itemKey] = (userData.propInventory[itemKey] || 0) + 1;

            if (!userData.inventory) userData.inventory = [];
            if (!userData.inventory.includes(itemKey)) userData.inventory.push(itemKey);

            if (itemId === 'cay') {
                givePlayerTeaWithTimer(socket.id, username, 300000);
                dataManager.recordQuestProgress(username, 'drink_tea', 1);
            } else {
                userData.avatar.heldItem = itemId;
                players[socket.id].heldItem = itemId;
            }

            dataManager.savePersistentData();
            socket.emit('moneyUpdate', userData.money);
            socket.emit('propInventoryUpdate', userData.propInventory);
            socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });
            io.to(players[socket.id].room).emit('playerAvatarChange', {
                id: socket.id,
                avatar: userData.avatar,
                heldItem: players[socket.id].heldItem
            });
            socket.emit('systemMessage', `✅ 1 adet ${itemId} satın aldın! Çantandaki toplam: ${userData.propInventory[itemKey]} adet.`);
            return;
        }

        // Sanalika Stili Renk Eşleştirmesi ve Normalizasyonu
        const COLOR_MAP = {
            'original': 'original',
            'red': '#dc2626',
            'blonde': '#facc15',
            'green': '#10b981',
            'blue': '#0284c7',
            'navy': '#1e3a8a',
            'black': '#18181b',
            'white': '#ffffff',
            'pink': '#ec4899',
            'purple': '#9333ea',
            'brown': '#92400e',
            '#dc2626': '#dc2626',
            '#facc15': '#facc15',
            '#10b981': '#10b981',
            '#0284c7': '#0284c7',
            '#1e3a8a': '#1e3a8a',
            '#18181b': '#18181b',
            '#ffffff': '#ffffff',
            '#ec4899': '#ec4899',
            '#9333ea': '#9333ea',
            '#92400e': '#92400e'
        };
        const COLOR_TO_ID = {
            'original': 'original',
            'red': 'red',
            '#dc2626': 'red',
            'navy': 'navy',
            '#1e3a8a': 'navy',
            'blonde': 'blonde',
            '#facc15': 'blonde',
            'green': 'green',
            '#10b981': 'green',
            'blue': 'blue',
            '#0284c7': 'blue',
            'black': 'black',
            '#18181b': 'black',
            'white': 'white',
            '#ffffff': 'white',
            'pink': 'pink',
            '#ec4899': 'pink',
            'purple': 'purple',
            '#9333ea': 'purple',
            'brown': 'brown',
            '#92400e': 'brown'
        };

        const rawColor = data.color || (singleCat === 'hat' ? data.hairColor : (singleCat === 'face' ? data.faceColor : null)) || 'original';
        let colorId = getOwn(COLOR_TO_ID, rawColor) || 'original';
        let colorHex = getOwn(COLOR_MAP, rawColor) || 'original';
        // Saç yalnız berberde, parayla boyanır; buradan yeni renk alınamaz
        if (singleCat === 'hair' && !ownsHairVariant(userData, itemId, colorHex)) {
            colorId = 'original';
            colorHex = 'original';
        }

        // Renk varyantı destekleyen giyim kategorileri (props, skins ve kostümler hariç)
        const supportsVariants = !['props', 'skins', 'costumes'].includes(normCat) && !itemId.startsWith('costume_');
        const variantKey = (supportsVariants && colorId !== 'original') ? `${itemKey}__${colorId}` : itemKey;

        // Görünmezlik süreli bir güçtür: aktif süre yoksa mağazadan süresiz kuşanılamaz (saveDressingOutfit ile aynı kural)
        if ((itemId === 'costume_invisibility' || itemId === 'invisibility') && !(userData.invisibilityExpiresAt > Date.now())) {
            socket.emit('gameError', '👻 Görünmezlik Kostümü süreniz dolmuş veya satın alınmamış! VİP CLUB\'dan satın alabilirsiniz.');
            return;
        }

        let isAlreadyOwned = isFree || (userData.inventory && (
            userData.inventory.includes(variantKey) ||
            userData.inventory.includes(itemKey) ||
            (colorId === 'original' && userData.inventory.includes(itemKey))
        ));

        if (!isAlreadyOwned) {
            const curMoney = Number.isFinite(Number(userData.money)) ? Number(userData.money) : 0;
            if (curMoney < itemCost) {
                socket.emit('gameError', `Yetersiz bakiye! Bu eşya ${itemCost} TL. Bakiyeniz: ${curMoney} TL.`);
                return;
            }
            userData.money = curMoney - itemCost;
            if (players[socket.id]) players[socket.id].money = userData.money;
            if (!userData.inventory) userData.inventory = [];
            const keyToPush = (supportsVariants && colorId !== 'original') ? variantKey : itemKey;
            if (!userData.inventory.includes(keyToPush)) userData.inventory.push(keyToPush);
            if (!userData.inventory.includes(itemKey)) userData.inventory.push(itemKey);
        }

        if (singleCat === 'hat') {
            userData.avatar.hat = itemId;
            players[socket.id].hat = itemId;
            userData.avatar.hatColor = colorHex;
            players[socket.id].hatColor = colorHex;
        } else if (singleCat === 'hair') {
            userData.avatar.hair = itemId;
            players[socket.id].hair = itemId;
            if (colorHex !== 'original') userData.avatar.hairColor = colorHex; // Aksi hâlde saç boyası yeni modelde de kalır
            players[socket.id].hairColor = userData.avatar.hairColor;
        } else if (singleCat === 'face') {
            userData.avatar.face = itemId;
            players[socket.id].face = itemId;
            userData.avatar.faceColor = colorHex;
            players[socket.id].faceColor = colorHex;
        } else if (singleCat === 'skin') {
            userData.avatar.skinColor = itemId;
            players[socket.id].skinColor = itemId;
        } else if (singleCat === 'outfit') {
            userData.avatar.outfit = itemId;
            userData.avatar.outfitColor = colorHex;
            userData.avatar.shirtColor = colorHex;
            userData.avatar.color = colorHex;
            userData.avatar.shirt = null; // Takım giyildiğinde ayrık tişört çıkar
            userData.avatar.pants = null; // Takım giyildiğinde ayrık pantolon çıkar
            players[socket.id].outfit = itemId;
            players[socket.id].outfitColor = colorHex;
            players[socket.id].color = colorHex;
            players[socket.id].shirt = null;
            players[socket.id].pants = null;
        } else if (singleCat === 'tshirt' || singleCat === 'shirt') {
            userData.avatar.shirt = itemId;
            userData.avatar.shirtColor = colorHex;
            userData.avatar.color = colorHex;
            userData.avatar.outfit = null; // Tişört giyildiğinde takım çıkar
            if (!userData.avatar.pants) {
                userData.avatar.pants = (userData.avatar.model === 'karakter_2' ? 'pants_k2_tactical_jogger' : 'pants_classic_jeans');
            }
            players[socket.id].shirt = itemId;
            players[socket.id].shirtColor = colorHex;
            players[socket.id].color = colorHex;
            players[socket.id].outfit = null;
            players[socket.id].pants = userData.avatar.pants;
        } else if (singleCat === 'pant') {
            userData.avatar.pants = itemId;
            userData.avatar.pantsColor = colorHex;
            userData.avatar.outfit = null; // Pantolon giyildiğinde takım çıkar
            if (!userData.avatar.shirt) {
                userData.avatar.shirt = (userData.avatar.model === 'karakter_2' ? 'k2_cyber_street' : '#3b82f6');
                userData.avatar.shirtColor = userData.avatar.shirt;
                userData.avatar.color = userData.avatar.shirt;
            }
            players[socket.id].pants = itemId;
            players[socket.id].pantsColor = colorHex;
            players[socket.id].outfit = null;
            players[socket.id].shirt = userData.avatar.shirt;
            players[socket.id].color = userData.avatar.color;
        } else if (singleCat === 'shoe') {
            userData.avatar.shoes = itemId;
            userData.avatar.shoesColor = colorHex;
            players[socket.id].shoes = itemId;
            players[socket.id].shoesColor = colorHex;
        } else if (singleCat === 'watch') {
            userData.avatar.watch = itemId;
            players[socket.id].watch = itemId;
        } else if (singleCat === 'costume' || normCat === 'costumes' || (itemId && itemId.startsWith('costume_'))) {
            if (itemId === 'costume_none' || itemId === 'none') {
                userData.avatar.costume = null;
                players[socket.id].costume = null;
            } else {
                userData.avatar.costume = itemId;
                players[socket.id].costume = itemId;
            }
        } else if (singleCat === 'prop' || normCat === 'props') {
            userData.avatar.heldItem = itemId;
            players[socket.id].heldItem = itemId;
            if (itemId === 'none') {
                if (players[socket.id].hasTea) players[socket.id].hasTea = false;
                if (playerTeaTimers && playerTeaTimers[socket.id]) {
                    clearTimeout(playerTeaTimers[socket.id]);
                    delete playerTeaTimers[socket.id];
                }
                userData.teaExpiresAt = null;
                socket.emit('systemMessage', "✋ Elindeki eşyayı bıraktın.");
            }
        }

        dataManager.saveUserData(username);

        socket.emit('moneyUpdate', userData.money);
        socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });
        if (normCat === 'props') {
            socket.emit('propInventoryUpdate', userData.propInventory || {});
        }

        let updatedAvatar = userData.avatar;
        io.to(players[socket.id].room).emit('playerAvatarChange', {
            id: socket.id,
            avatar: updatedAvatar,
            model: updatedAvatar.model || 'classic_2',
            hat: updatedAvatar.hat,
            face: updatedAvatar.face,
            skinColor: updatedAvatar.skinColor,
            hairColor: updatedAvatar.hairColor,
            hatColor: updatedAvatar.hatColor,
            faceColor: updatedAvatar.faceColor,
            outfitColor: updatedAvatar.outfitColor,
            shirtColor: updatedAvatar.shirtColor,
            pantsColor: updatedAvatar.pantsColor,
            shoesColor: updatedAvatar.shoesColor,
            color: updatedAvatar.color,
            shirt: updatedAvatar.shirt,
            pants: updatedAvatar.pants,
            outfit: updatedAvatar.outfit,
            heldItem: updatedAvatar.heldItem,
            shoes: updatedAvatar.shoes,
            watch: updatedAvatar.watch,
            costume: updatedAvatar.costume,
            gender: updatedAvatar.gender
        });
    });

    // 1.04 KIYAFETLERİM (SANALİKA DRESSING ROOM - SAHİP OLUNAN KIYAFETLERİ KAYDETME)
    const FREE_AVATAR_DEFAULTS = new Set([
        'none', 'costume_none', 'watch_none', 'bere', 'sneakers',
        'pants_classic_jeans', 'pants_k2_tactical_jogger', 'k2_cyber_street',
        '#facc15', '#ffd1a4', '#3b82f6', 'original'
    ]);
    function userOwnsAvatarPart(userData, normCats, itemVal) {
        if (itemVal === null || itemVal === undefined || itemVal === '') return true;
        if (typeof itemVal !== 'string' || itemVal.length > 64) return false;
        if (FREE_AVATAR_DEFAULTS.has(itemVal)) return true;
        const priceTable = config.WARDROBE_ITEM_PRICES || {};
        const inv = Array.isArray(userData.inventory) ? userData.inventory : [];
        const cats = Array.isArray(normCats) ? normCats : [normCats];
        const candidates = [itemVal];
        for (const c of cats) {
            candidates.push(`${c}_${itemVal}`);
        }
        for (const key of candidates) {
            if (Object.prototype.hasOwnProperty.call(priceTable, key) && priceTable[key] === 0) return true;
            if (inv.includes(key)) return true;
            if (inv.some(owned => typeof owned === 'string' && owned.startsWith(`${key}__`))) return true;
        }
        return false;
    }

    socket.on('saveDressingOutfit', (data) => {
        if (!players[socket.id] || !data || !data.avatar) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData || !userData.avatar) return;

        const newAv = data.avatar;
        if (newAv.model !== undefined) {
            let validModel = normalizeModel(newAv.model);
            userData.avatar.model = validModel;
            players[socket.id].model = validModel;
        }
        if (userData.avatar.model === 'k4c') {
            userData.avatar.k4c = cleanK4C(newAv.k4c, userData.avatar.k4c, userData.gender === 'female');
        }
        if (newAv.hat !== undefined && userOwnsAvatarPart(userData, ['hats'], newAv.hat)) userData.avatar.hat = newAv.hat;
        if (newAv.hair !== undefined && userOwnsAvatarPart(userData, ['hair', 'hats'], newAv.hair)) {
            userData.avatar.hair = newAv.hair;
            players[socket.id].hair = newAv.hair;
        }
        if (newAv.face !== undefined && userOwnsAvatarPart(userData, ['faces'], newAv.face)) userData.avatar.face = newAv.face;
        if (newAv.hairColor !== undefined) {
            const safeColor = sanitizeHexColor(newAv.hairColor);
            if (safeColor && ownsHairVariant(userData, userData.avatar.hair, safeColor)) userData.avatar.hairColor = safeColor;
        }
        const wantsInvisibility = (newAv.outfit === 'costume_invisibility' || newAv.costume === 'costume_invisibility');
        const hasActiveInvisibility = !!(userData.invisibilityExpiresAt && userData.invisibilityExpiresAt > Date.now());
        if (newAv.outfit !== undefined && newAv.outfit !== null && newAv.outfit !== 'none') {
            if (newAv.outfit === 'costume_invisibility') {
                if (hasActiveInvisibility) {
                    userData.avatar.outfit = 'costume_invisibility';
                    userData.avatar.shirt = null;
                    userData.avatar.pants = null;
                    players[socket.id].shirt = null;
                    players[socket.id].pants = null;
                }
            } else if (userOwnsAvatarPart(userData, ['outfits', 'costumes', 'shirts'], newAv.outfit)) {
                userData.avatar.outfit = newAv.outfit;
                userData.avatar.shirtColor = newAv.outfit;
                userData.avatar.color = newAv.outfit;
                userData.avatar.shirt = null; // Takım giyildiğinde tişört ve pantolon çıkar
                userData.avatar.pants = null;
                players[socket.id].shirt = null;
                players[socket.id].pants = null;
            }
        } else {
            userData.avatar.outfit = null;
            players[socket.id].outfit = null;
            if (newAv.shirt !== undefined && userOwnsAvatarPart(userData, ['tshirts', 'shirts'], newAv.shirt)) {
                userData.avatar.shirt = newAv.shirt;
                userData.avatar.shirtColor = newAv.shirt;
                userData.avatar.color = newAv.shirt;
            }
            if (newAv.pants !== undefined && userOwnsAvatarPart(userData, ['pants'], newAv.pants)) userData.avatar.pants = newAv.pants;
        }
        if (newAv.shoes !== undefined && userOwnsAvatarPart(userData, ['shoes'], newAv.shoes)) userData.avatar.shoes = newAv.shoes;
        if (newAv.skinColor !== undefined && userOwnsAvatarPart(userData, ['skins'], newAv.skinColor)) userData.avatar.skinColor = newAv.skinColor;
        if (newAv.watch !== undefined && userOwnsAvatarPart(userData, ['watches'], newAv.watch)) userData.avatar.watch = newAv.watch;
        if (newAv.hatColor !== undefined) {
            const sc = sanitizeHexColor(newAv.hatColor);
            if (sc) userData.avatar.hatColor = sc;
        }
        if (newAv.faceColor !== undefined) {
            const sc = sanitizeHexColor(newAv.faceColor);
            if (sc) userData.avatar.faceColor = sc;
        }
        if (newAv.outfitColor !== undefined) {
            const sc = sanitizeHexColor(newAv.outfitColor);
            if (sc) userData.avatar.outfitColor = sc;
        }
        if (newAv.shirtColor !== undefined) {
            const sc = sanitizeHexColor(newAv.shirtColor);
            if (sc) userData.avatar.shirtColor = sc;
        }
        if (newAv.pantsColor !== undefined) {
            const sc = sanitizeHexColor(newAv.pantsColor);
            if (sc) userData.avatar.pantsColor = sc;
        }
        if (newAv.shoesColor !== undefined) {
            const sc = sanitizeHexColor(newAv.shoesColor);
            if (sc) userData.avatar.shoesColor = sc;
        }

        if (newAv.costume !== undefined) {
            if (newAv.costume === null || newAv.costume === 'none' || newAv.costume === 'costume_none') {
                userData.avatar.costume = null;
                players[socket.id].costume = null;
            } else if (newAv.costume === 'costume_invisibility') {
                userData.avatar.costume = hasActiveInvisibility ? 'costume_invisibility' : null;
                players[socket.id].costume = userData.avatar.costume;
            } else if (userOwnsAvatarPart(userData, ['costumes', 'outfits'], newAv.costume)) {
                userData.avatar.costume = newAv.costume;
                players[socket.id].costume = newAv.costume;
            }
        } else if (typeof userData.avatar.outfit === 'string' && userData.avatar.outfit.startsWith('costume_') && userData.avatar.outfit !== 'costume_invisibility') {
            userData.avatar.costume = userData.avatar.outfit;
            players[socket.id].costume = userData.avatar.outfit;
        } else {
            userData.avatar.costume = null;
            players[socket.id].costume = null;
        }

        // Görünmezlik kostümü kontrolü: Yalnızca aktif (satın alınmış) süresi varsa takılı kalır; asla ücretsiz süre basılmaz!
        if (wantsInvisibility && hasActiveInvisibility) {
            userData.avatar.outfit = 'costume_invisibility';
            players[socket.id].outfit = 'costume_invisibility';
            players[socket.id].invisibilityExpiresAt = userData.invisibilityExpiresAt;
        } else if (wantsInvisibility && !hasActiveInvisibility) {
            userData.avatar.outfit = null;
            userData.avatar.costume = null;
            players[socket.id].outfit = null;
            players[socket.id].costume = null;
            userData.invisibilityExpiresAt = 0;
            players[socket.id].invisibilityExpiresAt = 0;
            socket.emit('gameError', '👻 Görünmezlik Kostümü süreniz dolmuş veya satın alınmamış! VİP CLUB\'dan satın alabilirsiniz.');
        } else {
            // Görünmezlik kostümü seçilmemişse sadece kostüm çıkarılır, kalan satın alınmış süre SİLİNMEZ!
            if (players[socket.id].outfit === 'costume_invisibility') {
                players[socket.id].outfit = null;
            }
            if (userData.avatar.outfit === 'costume_invisibility') {
                userData.avatar.outfit = null;
            }
            if (!hasActiveInvisibility) {
                userData.invisibilityExpiresAt = 0;
                players[socket.id].invisibilityExpiresAt = 0;
            } else {
                players[socket.id].invisibilityExpiresAt = userData.invisibilityExpiresAt;
            }
        }

        // Player nesnesini senkronize et
        Object.assign(players[socket.id], userData.avatar);

        dataManager.savePersistentData();

        socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });
        io.to(players[socket.id].room).emit('playerAvatarChange', {
            id: socket.id,
            avatar: userData.avatar,
            model: userData.avatar.model || 'classic_2',
            hat: userData.avatar.hat,
            hair: userData.avatar.hair,
            face: userData.avatar.face,
            skinColor: userData.avatar.skinColor,
            hairColor: userData.avatar.hairColor,
            color: userData.avatar.color,
            shirt: userData.avatar.shirt,
            pants: userData.avatar.pants,
            outfit: userData.avatar.outfit,
            heldItem: userData.avatar.heldItem,
            shoes: userData.avatar.shoes,
            hatColor: userData.avatar.hatColor,
            faceColor: userData.avatar.faceColor,
            outfitColor: userData.avatar.outfitColor,
            shirtColor: userData.avatar.shirtColor,
            pantsColor: userData.avatar.pantsColor,
            shoesColor: userData.avatar.shoesColor,
            watch: userData.avatar.watch,
            costume: userData.avatar.costume,
            gender: userData.avatar.gender
        });
        socket.emit('systemMessage', "✨ Kıyafet kombinasyonunuz başarıyla kaydedildi!");
    });

    // 1.045 KOMBİNLER: üstündekini kaydet / sil. Giymek istemcide seçilip saveDressingOutfit ile yapılır.
    const LOOK_PARTS = { hat: ['hats'], hair: ['hair', 'hats'], face: ['faces'], watch: ['watches'], shoes: ['shoes'], outfit: ['outfits', 'costumes', 'shirts'], shirt: ['tshirts', 'shirts'], pants: ['pants'] };
    const LOOK_COLORS = ['hat', 'hair', 'face', 'outfit', 'shirt', 'pants', 'shoes'];
    function looksOwner() {
        if (!players[socket.id]) return null;
        const username = players[socket.id].name;
        const uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        return dataManager.persistentData.users[uKey] || null;
    }
    function cleanLook(userData, av, model) {
        if (model === 'k4c') return { k4c: cleanK4C(av.k4c, null, userData.gender === 'female') };
        const look = {};
        for (const part of Object.keys(LOOK_PARTS)) {
            const v = av[part];
            const known = typeof v === 'string' && v !== 'costume_invisibility' && userOwnsAvatarPart(userData, LOOK_PARTS[part], v);
            look[part] = known ? v : (['outfit', 'shirt', 'pants'].includes(part) ? null : 'none');
        }
        if (look.outfit === 'none') look.outfit = null;
        if (look.outfit) look.shirt = look.pants = null;
        for (const part of LOOK_COLORS) look[part + 'Color'] = sanitizeHexColor(av[part + 'Color'], 'original');
        // Berberde alınan boya kombine girmez (ücretli); yalnızca renkli satın alınmış saç rengi saklanır
        look.hairColor = ownsHairVariant(userData, look.hair, look.hairColor) ? look.hairColor : null;
        return look;
    }
    const sameLook = (a, b) => Object.keys(b).every(k => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null));

    socket.on('saveLook', (data) => {
        const userData = looksOwner();
        if (!userData || !data || !data.avatar || typeof data.avatar !== 'object') return;
        if (!checkRateLimit(socket, 'saveLook', 10, 5000)) return;
        const model = normalizeModel(data.avatar.model);
        const looks = looksOf(userData);
        const list = Array.isArray(looks[model]) ? looks[model] : [];
        const look = cleanLook(userData, data.avatar, model);
        if (list.some(l => sameLook(l, look))) return socket.emit('looksUpdate', { looks, note: 'Bu kombin zaten kayıtlı' });
        if (list.length >= MAX_LOOKS) return socket.emit('looksUpdate', { looks, note: `En fazla ${MAX_LOOKS} kombin kaydedebilirsin` });
        const lastId = list.reduce((m, l) => Math.max(m, parseInt(String(l.id).replace(/\D/g, ''), 10) || 0), 0);
        looks[model] = [...list, { id: 'k' + (lastId + 1), ...look }];
        userData.looks = looks;
        dataManager.savePersistentData();
        socket.emit('looksUpdate', { looks, note: 'Kombin kaydedildi' });
    });

    socket.on('deleteLook', (data) => {
        const userData = looksOwner();
        if (!userData || !data || typeof data.id !== 'string') return;
        if (!checkRateLimit(socket, 'deleteLook', 10, 5000)) return;
        const model = normalizeModel(data.model);
        const looks = looksOf(userData);
        if (!Array.isArray(looks[model])) return;
        looks[model] = looks[model].filter(l => l.id !== data.id);
        userData.looks = looks;
        dataManager.savePersistentData();
        socket.emit('looksUpdate', { looks });
    });

    // 1.05 BERBERDE SAÇ BOYAMA (ücretli)
    socket.on('setAvatarHairColor', (data) => {
        if (!players[socket.id] || !data || !data.hairColor) return;
        if (!checkRateLimit(socket, 'dyeHair', 3, 2000)) return;
        const dyePrices = config.HAIR_DYE_PRICES;
        const safeHair = typeof data.hairColor === 'string' ? data.hairColor.trim().toLowerCase() : '';
        if (!Object.prototype.hasOwnProperty.call(dyePrices, safeHair)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData || !userData.avatar) return;

        if (userData.avatar.hairColor === safeHair) return; // Zaten bu renk; ikinci kez ücret alınmaz
        const price = dyePrices[safeHair];
        const curMoney = Number.isFinite(Number(userData.money)) ? Number(userData.money) : 0;
        if (curMoney < price) {
            socket.emit('gameError', `Yetersiz bakiye! Bu saç boyası ${price} TL. Bakiyeniz: ${curMoney} TL.`);
            socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });
            return;
        }
        userData.money = curMoney - price;
        players[socket.id].money = userData.money;
        userData.avatar.hairColor = safeHair;
        players[socket.id].hairColor = safeHair;
        dataManager.savePersistentData();
        socket.emit('moneyUpdate', userData.money);
        socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });

        io.to(players[socket.id].room).emit('playerAvatarChange', {
            id: socket.id,
            avatar: userData.avatar,
            hairColor: safeHair
        });
    });

    // 1.1 AVATAR VÜCUT MODELİ (HER ZAMAN KLASİK 2)
    socket.on('setAvatarModel', (data) => {
        if (!players[socket.id]) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        let model = normalizeModel(data && data.model);
        if (!userData.avatar) userData.avatar = {};
        userData.avatar.model = model;
        if (model === 'k4c') {
            userData.avatar.k4c = cleanK4C(null, userData.avatar.k4c, userData.gender === 'female');
            players[socket.id].k4c = userData.avatar.k4c;
        }
        players[socket.id].model = model;

        dataManager.savePersistentData();

        socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });
        io.to(players[socket.id].room).emit('playerAvatarChange', {
            id: socket.id,
            avatar: userData.avatar,
            model: model,
            shirt: userData.avatar.shirt,
            pants: userData.avatar.pants,
            outfit: userData.avatar.outfit,
            watch: userData.avatar.watch
        });
    });

    // 2. KUĞU DENİZ BİSİKLETİ KİRALAMA (5 DAKİKA SÜRE)
    socket.on('rentSwanBoat', () => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'rentSwanBoat', 2, 5000)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        if (players[socket.id].hasSwanBoat) {
            socket.emit('gameError', "Zaten Kuğu Deniz Bisikleti kiraladınız!");
            return;
        }
        if (players[socket.id].hasHorse) {
            socket.emit('gameError', "⚠️ Binek atındayken Kuğu Deniz Bisikleti kiralayamazsınız! Önce attan inmelisiniz.");
            return;
        }
        if (!(userData.money >= 20)) {
            socket.emit('gameError', "Kuğu Deniz Bisikleti kiralamak için 20 TL gerekiyor! Bakiyeniz yetersiz.");
            return;
        }

        userData.money -= 20;
        players[socket.id].money = userData.money;
        players[socket.id].hasSwanBoat = true;
        dataManager.savePersistentData();

        const SWAN_DURATION_SECONDS = 300; // 5 dakika (5 * 60)
        if (playerSwanTimers[socket.id]) {
            clearTimeout(playerSwanTimers[socket.id]);
        }

        playerSwanTimers[socket.id] = setTimeout(() => {
            if (!players[socket.id]) return;
            players[socket.id].hasSwanBoat = false;
            delete playerSwanTimers[socket.id];

            io.to(players[socket.id].room).emit('playerSwanBoatUpdate', { id: socket.id, hasSwanBoat: false });
            socket.emit('swanBoatExpired');
            socket.emit('systemMessage', "🦢 Kuğu bisikleti kiralama süreniz (5 dakika) sona erdi!");

            // Eğer oyuncu denizdeyse, suda mahsur kalmaması için güvenle iskeleye/kumsala al
            if (players[socket.id].room === 'sahil') {
                let px = players[socket.id].x;
                let py = players[socket.id].y;
                let onPier = (px >= 70 && px <= 555 && py >= 150 && py <= 235);
                let onSand = (py >= 370 && px >= 210) || (py >= 260 && px >= 340) || (py >= 180 && px >= 440) || (py >= 120 && px >= 550) || (px >= 640);
                if (!onPier && !onSand) {
                    players[socket.id].x = 420;
                    players[socket.id].y = 350;
                    io.to('sahil').emit('playerMoved', { id: socket.id, x: 420, y: 350 });
                }
            } else if (players[socket.id].room === 'sahilv2') {
                players[socket.id].x = 740;
                players[socket.id].y = 390;
                io.to('sahilv2').emit('playerMoved', { id: socket.id, x: 740, y: 390 });
            }
        }, SWAN_DURATION_SECONDS * 1000);

        socket.emit('moneyUpdate', userData.money);
        socket.emit('swanBoatRented', { duration: SWAN_DURATION_SECONDS });
        io.to(players[socket.id].room).emit('playerSwanBoatUpdate', { id: socket.id, hasSwanBoat: true });
        socket.emit('systemMessage', "🦢 Tebrikler! 20 TL'ye Kuğu Deniz Bisikleti kiraladın. (Süre: 5 Dakika)");
    });

    socket.on('toggle_swan_boat', (data) => {
        if (!players[socket.id]) return;
        const wantMount = !!(data && data.mounted);
        if (wantMount) {
            if (players[socket.id].hasHorse) {
                socket.emit('gameError', "⚠️ Kuğu'ya binmek için önce attan inmelisiniz!");
                return;
            }
            if (!playerSwanTimers[socket.id]) {
                socket.emit('gameError', "⚠️ Kuğu kiralama süreniz bulunmuyor!");
                return;
            }
            players[socket.id].hasSwanBoat = true;
            io.to(players[socket.id].room).emit('playerSwanBoatUpdate', { id: socket.id, hasSwanBoat: true });
        } else {
            players[socket.id].hasSwanBoat = false;
            io.to(players[socket.id].room).emit('playerSwanBoatUpdate', { id: socket.id, hasSwanBoat: false });

            // Eğer oyuncu denizdeyse, suda mahsur kalmaması için güvenle iskeleye/kumsala al
            if (players[socket.id].room === 'sahil') {
                let px = players[socket.id].x;
                let py = players[socket.id].y;
                let onPier = (px >= 70 && px <= 555 && py >= 150 && py <= 235);
                let onSand = (py >= 370 && px >= 210) || (py >= 260 && px >= 340) || (py >= 180 && px >= 440) || (py >= 120 && px >= 550) || (px >= 640);
                if (!onPier && !onSand) {
                    players[socket.id].x = 420;
                    players[socket.id].y = 350;
                    io.to('sahil').emit('playerMoved', { id: socket.id, x: 420, y: 350 });
                }
            } else if (players[socket.id].room === 'sahilv2') {
                players[socket.id].x = 740;
                players[socket.id].y = 390;
                io.to('sahilv2').emit('playerMoved', { id: socket.id, x: 740, y: 390 });
            }
        }
    });

    // 2.1 TROPİK SAHİL KOKTEYL BARI SATIN ALMA
    socket.on('buyCocktail', (data) => {
        if (!players[socket.id] || !data) return;
        if (!checkRateLimit(socket, 'buyCocktail', 5, 2000)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        const COCKTAILS = {
            'coconut': { name: 'Tropik Hindistan Cevizi Kokteyli', price: 25, icon: '🥥', chatText: 'Buz gibi Tropik Hindistan Cevizi Kokteyli yudumluyorum! 🌴' },
            'pineapple': { name: 'Buzlu Ananaslı Frappé', price: 30, icon: '🍍', chatText: 'Taze Buzlu Ananaslı Frappé harika! 🍍' },
            'mojito': { name: 'Çilekli Sahil Mojito', price: 35, icon: '🍓', chatText: 'Çilekli Sahil Mojito ile serinliyorum! 🍓' },
            'sunset': { name: 'Sunset Horizon (Güneş Batımı)', price: 45, icon: '🍹', chatText: 'Lüks Sunset Horizon kokteyli yudumluyorum! 🌅' },
            'lemonade': { name: 'Buzlu Nane & Limonata', price: 20, icon: '🍋', chatText: 'Buz gibi nane limonatamı yudumluyorum! 🍋' }
        };

        let item = getOwn(COCKTAILS, data.id);
        if (!item) return;

        if ((userData.money || 0) < item.price) {
            socket.emit('gameError', `Yetersiz bakiye! Bu içecek ${item.price} TL. Bakiyeniz: ${userData.money || 0} TL.`);
            return;
        }

        userData.money = Math.max(0, (userData.money || 0) - item.price);
        players[socket.id].money = userData.money;

        // Oyuncunun eline içeceği ver
        userData.avatar = userData.avatar || {};
        userData.avatar.heldItem = 'cocktail_' + data.id;
        players[socket.id].heldItem = 'cocktail_' + data.id;

        dataManager.savePersistentData();

        // 5 Dakikalık (300 saniye) Geçici İçecek Zamanlayıcısı
        const COCKTAIL_DURATION_MS = 5 * 60 * 1000;
        if (playerCocktailTimers[socket.id]) {
            clearTimeout(playerCocktailTimers[socket.id]);
        }
        playerCocktailTimers[socket.id] = setTimeout(() => {
            if (!players[socket.id]) return;
            delete playerCocktailTimers[socket.id];

            if (players[socket.id].heldItem === 'cocktail_' + data.id) {
                players[socket.id].heldItem = 'none';
                if (userData && userData.avatar) {
                    userData.avatar.heldItem = 'none';
                }
                dataManager.savePersistentData();
                io.to(players[socket.id].room).emit('playerAvatarChange', {
                    id: socket.id,
                    avatar: userData ? userData.avatar : {},
                    heldItem: 'none'
                });
                socket.emit('systemMessage', `🍹 Tropik ${item.name} kokteylinizi keyifle bitirdiniz!`);
            }
        }, COCKTAIL_DURATION_MS);

        socket.emit('moneyUpdate', userData.money);
        socket.emit('cocktailPurchasedSuccess', item);
        socket.emit('systemMessage', `${item.icon} [${item.name}] satın aldınız! Elinizde 5 dakika boyunca ferahlatıcı kokteyliniz duracaktır. (-${item.price} TL)`);

        let room = players[socket.id].room;
        io.to(room).emit('playerAvatarChange', { id: socket.id, avatar: userData.avatar, heldItem: players[socket.id].heldItem });
    });

    // 2.2 DOSTLAR KIRAATHANESİ İÇECEK STANDI (ÇAYCI HÜSEYİN USTA)
    socket.on('buyKiraathaneDrink', (data) => {
        if (!players[socket.id] || !data) return;
        if (!checkRateLimit(socket, 'buyKiraathaneDrink', 5, 2000)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        const KIRAATHANE_DRINKS = {
            'cay': { name: 'Taze Tavşan Kanı İnce Belli Çay', price: 5, icon: '☕', heldItem: 'cay', chatText: 'Tavşan kanı sıcacık çayımdan bir yudum aldım, afiyet olsun!' },
            'kahve': { name: 'Közde Bol Köpüklü Türk Kahvesi', price: 15, icon: '☕', heldItem: 'kahve', chatText: 'Közde pişmiş bol köpüklü Türk kahvemi yudumluyorum! 😋' },
            'gazoz': { name: 'Nostaljik Şişe Gazoz (Zafer / Niğde)', price: 12, icon: '🧊', heldItem: 'gazoz', chatText: 'Buz gibi nostaljik cam şişe gazozumu içiyorum, ferahlık bu!' },
            'limonata': { name: 'Buzlu Taze Limonata', price: 15, icon: '🍋', heldItem: 'limonata', chatText: 'Taze nane yapraklı buz gibi limonatamı yudumluyorum!' },
            'oralet': { name: 'Sıcak Kuşburnu & Oralet', price: 10, icon: '🍵', heldItem: 'oralet', chatText: 'Kıraathanenin meşhur sıcak oraletini yudumluyorum!' },
            'coconut': { name: 'Tropik Hindistan Cevizi Kokteyli', price: 25, icon: '🥥', heldItem: 'cocktail_coconut', chatText: 'Tropik hindistan cevizi içeceğimi yudumluyorum! 🌴' }
        };

        let item = getOwn(KIRAATHANE_DRINKS, data.id);
        if (!item) return;

        if ((userData.money || 0) < item.price) {
            socket.emit('gameError', `Yetersiz bakiye! Bu içecek ${item.price} TL. Bakiyeniz: ${userData.money || 0} TL.`);
            return;
        }

        userData.money = Math.max(0, (userData.money || 0) - item.price);
        players[socket.id].money = userData.money;

        userData.avatar = userData.avatar || {};
        userData.avatar.heldItem = item.heldItem;
        players[socket.id].heldItem = item.heldItem;
        players[socket.id].isKiraathaneDrink = true;

        if (item.heldItem === 'cay') {
            givePlayerTeaWithTimer(socket.id, username, 180000);
            dataManager.recordQuestProgress(username, 'drink_tea', 1);
        }

        // Önceki kıraathane içecek zamanlayıcısı varsa temizle
        if (playerKiraathaneDrinkTimers[socket.id]) {
            clearTimeout(playerKiraathaneDrinkTimers[socket.id]);
            delete playerKiraathaneDrinkTimers[socket.id];
        }

        // İçeceği tam 3 dakika (180.000 ms) boyunca elinde tut, süre bitince elinden silinsin
        const DRINK_HOLD_DURATION_MS = 180000;
        playerKiraathaneDrinkTimers[socket.id] = setTimeout(() => {
            delete playerKiraathaneDrinkTimers[socket.id];
            if (!players[socket.id]) return;

            // Eğer oyuncu hala aynı içeceği tutuyorsa elinden al
            if (players[socket.id].heldItem === item.heldItem) {
                players[socket.id].heldItem = 'none';
                players[socket.id].isKiraathaneDrink = false;
                if (item.heldItem === 'cay') players[socket.id].hasTea = false;
                if (userData.avatar) userData.avatar.heldItem = 'none';
                dataManager.savePersistentData();

                let curRoom = players[socket.id].room;
                io.to(curRoom).emit('playerAvatarChange', { 
                    id: socket.id, 
                    avatar: userData.avatar, 
                    heldItem: 'none' 
                });
                socket.emit('kiraathaneDrinkExpired', { id: data.id, name: item.name });
                socket.emit('systemMessage', `☕ [${item.name}] içeceğinizi 3 dakika boyunca afiyetle bitirdiniz, bardağınızı bıraktınız.`);
            }
        }, DRINK_HOLD_DURATION_MS);

        dataManager.savePersistentData();

        socket.emit('moneyUpdate', userData.money);
        socket.emit('kiraathaneDrinkSuccess', item);
        socket.emit('systemMessage', `${item.icon} [${item.name}] satın aldınız! (3 dakika boyunca elinizde olacak) (-${item.price} TL)`);

        let room = players[socket.id].room;
        io.to(room).emit('playerAvatarChange', { id: socket.id, avatar: userData.avatar, heldItem: players[socket.id].heldItem });
    });

    // 4. LİDERLİK TABLOSU
    socket.on('getLeaderboard', () => {
        const isHuman = (name) => name && !name.startsWith('🤖') && !name.startsWith('bot_') && !name.includes('🤖') && !name.toLowerCase().includes('dayı') && !name.toLowerCase().includes('ismail') && !name.toLowerCase().includes('emmi');

        let topBilliard = Object.entries(dataManager.persistentData.leaderboard.billiard || {})
            .filter(([name]) => isHuman(name))
            .map(([name, wins]) => ({ name, wins }))
            .sort((a, b) => b.wins - a.wins).slice(0, 5);

        let topBatak = Object.entries(dataManager.persistentData.leaderboard.batak || {})
            .filter(([name]) => isHuman(name))
            .map(([name, score]) => ({ name, score }))
            .sort((a, b) => b.score - a.score).slice(0, 5);

        let topTavla = Object.entries(dataManager.persistentData.leaderboard.tavla || {})
            .filter(([name]) => isHuman(name))
            .map(([name, wins]) => ({ name, wins }))
            .sort((a, b) => b.wins - a.wins).slice(0, 5);

        let topOkey101 = Object.entries(dataManager.persistentData.leaderboard.okey101 || {})
            .filter(([name]) => isHuman(name))
            .map(([name, wins]) => ({ name, wins }))
            .sort((a, b) => b.wins - a.wins).slice(0, 5);

        let topChess = Object.entries(dataManager.persistentData.leaderboard.chess || {})
            .filter(([name]) => isHuman(name))
            .map(([name, wins]) => ({ name, wins }))
            .sort((a, b) => b.wins - a.wins).slice(0, 5);

        socket.emit('leaderboardData', {
            billiard: topBilliard,
            batak: topBatak,
            tavla: topTavla,
            okey101: topOkey101,
            chess: topChess
        });
    });

    // 6. GÜNLÜK GÖREVLER (DAILY QUESTS)
    socket.on('getDailyQuests', async () => { try {
        if (!players[socket.id]) return;
        let username = players[socket.id].name;
        let quests = await dataManager.getUserDailyQuests(username);
        socket.emit('dailyQuestsData', quests); } catch (err) { console.error('[Economy] getDailyQuests hatası:', err); }
    });

    socket.on('claimDailyQuest', async (questId) => {
        if (!players[socket.id] || !questId) return;
        if (!checkRateLimit(socket, 'claimDailyQuest', 5, 3000)) return;
        let username = players[socket.id].name;
        let res; try { res = await dataManager.claimQuestReward(username, questId); } catch (err) { console.error('[Economy] claimDailyQuest hatası:', err); return; }
        if (res.success) {
            if (players[socket.id]) players[socket.id].money = res.newMoney;
            socket.emit('moneyUpdate', res.newMoney);
            socket.emit('dailyQuestsData', res.quests);
            socket.emit('systemMessage', res.msg);
        } else {
            socket.emit('gameError', res.msg);
        }
    });

    // 6.5 HOŞ GELDİN REHBERİ (PAKET C1: Tek Seferlik Sunucu Doğrulamalı +250 TL Ödül)
    socket.on('getOnboardingStatus', () => {
        if (!players[socket.id]) return;
        const status = dataManager.getOnboardingStatus(players[socket.id].name);
        socket.emit('onboardingStatusData', status);
    });

    // Dolap/mağaza penceresi yalnızca istemcide açıldığı için bu adımı istemci bildirir
    socket.on('onboardingStyleOpened', () => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'onboardingStyleOpened', 5, 5000)) return;
        dataManager.markOnboardingStep(players[socket.id].name, 'style');
    });

    socket.on('claimOnboardingReward', async () => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'claimOnboardingReward', 3, 5000)) return;
        const username = players[socket.id].name;
        let res;
        try {
            res = await dataManager.claimOnboardingReward(username);
        } catch (err) {
            console.error('[Economy] claimOnboardingReward hatası:', err);
            return;
        }
        if (res.success) {
            if (players[socket.id]) players[socket.id].money = res.newMoney;
            socket.emit('moneyUpdate', res.newMoney);
            socket.emit('onboardingStatusData', { claimed: true, reward: res.reward });
            socket.emit('onboardingRewardResult', res);
        } else {
            socket.emit('onboardingRewardResult', res);
        }
    });

    // 7. SKİN SETLERİ (AION 2 PRESET 1 - 2 - 3)
    socket.on('saveSkinSet', (data) => {
        if (!players[socket.id] || !data) return;
        if (!checkRateLimit(socket, 'saveSkinSet', 10, 2000)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        let slot = parseInt(data.slot) || 1;
        if (slot < 1 || slot > 3) slot = 1;

        if (!userData.skinSets) userData.skinSets = {};

        // Yalnızca sunucudaki mevcut (doğrulanmış) avatarı veya sahip olunan parçaları slot'a kaydet
        let reqAv = (data.avatar && typeof data.avatar === 'object') ? data.avatar : userData.avatar;
        let baseAv = userData.avatar || {};
        let safeModel = (reqAv.model === 'karakter_2' || reqAv.model === 'character_2') ? 'karakter_2' : normalizeModel(baseAv.model);
        let safeHat = userOwnsAvatarPart(userData, ['hats'], reqAv.hat) ? (reqAv.hat || 'bere') : (baseAv.hat || 'bere');
        let safeHair = userOwnsAvatarPart(userData, ['hair', 'hats'], reqAv.hair) ? (reqAv.hair || 'none') : (baseAv.hair || 'none');
        let safeFace = userOwnsAvatarPart(userData, ['faces'], reqAv.face) ? (reqAv.face || 'none') : (baseAv.face || 'none');
        let safeSkin = userOwnsAvatarPart(userData, ['skins'], reqAv.skinColor) ? (reqAv.skinColor || '#facc15') : (baseAv.skinColor || '#facc15');
        let safeShirt = userOwnsAvatarPart(userData, ['tshirts', 'shirts'], reqAv.shirt) ? (reqAv.shirt || '#3b82f6') : (baseAv.shirt || '#3b82f6');
        let safePants = userOwnsAvatarPart(userData, ['pants'], reqAv.pants) ? (reqAv.pants || 'pants_classic_jeans') : (baseAv.pants || 'pants_classic_jeans');
        let safeOutfit = (reqAv.outfit && reqAv.outfit !== 'costume_invisibility' && userOwnsAvatarPart(userData, ['outfits', 'costumes', 'shirts'], reqAv.outfit)) ? reqAv.outfit : null;
        let safeWatch = userOwnsAvatarPart(userData, ['watches'], reqAv.watch) ? (reqAv.watch || 'none') : (baseAv.watch || 'none');
        let safeShoes = userOwnsAvatarPart(userData, ['shoes'], reqAv.shoes) ? (reqAv.shoes || 'sneakers') : (baseAv.shoes || 'sneakers');
        let safeHeld = (reqAv.heldItem === 'none' || !reqAv.heldItem || (userData.propInventory && userData.propInventory[`props_${reqAv.heldItem}`] > 0) || (userData.inventory && userData.inventory.includes(`props_${reqAv.heldItem}`))) ? (reqAv.heldItem || 'none') : (baseAv.heldItem || 'none');
        let cleanSetName = dataManager.sanitizeString(String(data.name || (slot === 1 ? 'Masa / Racon' : slot === 2 ? 'Sahil / Rahat' : 'Şehir / Özel')), 25);

        userData.skinSets[slot] = {
            model: safeModel,
            hat: safeHat,
            hair: safeHair,
            face: safeFace,
            skinColor: safeSkin,
            color: safeShirt,
            shirt: safeShirt,
            pants: safePants,
            outfit: safeOutfit,
            watch: safeWatch,
            heldItem: safeHeld,
            shoes: safeShoes,
            isSaved: true,
            name: cleanSetName || (`Set ${slot}`)
        };

        dataManager.savePersistentData();
        socket.emit('skinSetsUpdate', { skinSets: userData.skinSets, activeSlot: slot });
        socket.emit('systemMessage', `💾 Mevcut kombinin ${slot}. Skin Setine başarıyla kaydedildi!`);
    });

    socket.on('applySkinSet', (data) => {
        if (!players[socket.id] || !data) return;
        if (!checkRateLimit(socket, 'applySkinSet', 10, 1000)) return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;

        let slot = parseInt(data.slot) || 1;
        if (!userData.skinSets || !userData.skinSets[slot]) {
            socket.emit('gameError', `${slot}. Skin Seti henüz oluşturulmamış! Önce gardıroptan bu sete bir kombin kaydedin.`);
            return;
        }

        let chosenSet = userData.skinSets[slot];
        let baseAv = userData.avatar || {};
        userData.avatar = {
            ...baseAv,
            model: (chosenSet.model === 'karakter_2' || chosenSet.model === 'character_2') ? 'karakter_2' : (baseAv.model || 'classic_2'),
            hat: userOwnsAvatarPart(userData, ['hats'], chosenSet.hat) ? (chosenSet.hat || 'bere') : (baseAv.hat || 'bere'),
            hair: userOwnsAvatarPart(userData, ['hair', 'hats'], chosenSet.hair) ? (chosenSet.hair || 'none') : (baseAv.hair || 'none'),
            face: userOwnsAvatarPart(userData, ['faces'], chosenSet.face) ? (chosenSet.face || 'none') : (baseAv.face || 'none'),
            skinColor: userOwnsAvatarPart(userData, ['skins'], chosenSet.skinColor) ? (chosenSet.skinColor || '#facc15') : (baseAv.skinColor || '#facc15'),
            color: userOwnsAvatarPart(userData, ['tshirts', 'shirts'], chosenSet.color) ? (chosenSet.color || '#3b82f6') : (baseAv.color || '#3b82f6'),
            shirt: userOwnsAvatarPart(userData, ['tshirts', 'shirts'], chosenSet.shirt) ? (chosenSet.shirt || '#3b82f6') : (baseAv.shirt || '#3b82f6'),
            pants: userOwnsAvatarPart(userData, ['pants'], chosenSet.pants) ? (chosenSet.pants || 'pants_classic_jeans') : (baseAv.pants || 'pants_classic_jeans'),
            outfit: (chosenSet.outfit && chosenSet.outfit !== 'costume_invisibility' && userOwnsAvatarPart(userData, ['outfits', 'costumes', 'shirts'], chosenSet.outfit)) ? chosenSet.outfit : null,
            watch: userOwnsAvatarPart(userData, ['watches'], chosenSet.watch) ? (chosenSet.watch || 'none') : (baseAv.watch || 'none'),
            heldItem: (chosenSet.heldItem === 'none' || !chosenSet.heldItem || (userData.propInventory && userData.propInventory[`props_${chosenSet.heldItem}`] > 0) || (userData.inventory && userData.inventory.includes(`props_${chosenSet.heldItem}`))) ? (chosenSet.heldItem || 'none') : 'none',
            shoes: userOwnsAvatarPart(userData, ['shoes'], chosenSet.shoes) ? (chosenSet.shoes || 'sneakers') : (baseAv.shoes || 'sneakers')
        };

        // Nesneyi yenisiyle değiştirme: diğer modüller aynı oyuncu nesnesini tutuyor olabilir
        Object.assign(players[socket.id], {
            model: userData.avatar.model,
            hat: userData.avatar.hat,
            hair: userData.avatar.hair,
            face: userData.avatar.face,
            skinColor: userData.avatar.skinColor,
            color: userData.avatar.color,
            shirt: userData.avatar.shirt,
            pants: userData.avatar.pants,
            outfit: userData.avatar.outfit,
            watch: userData.avatar.watch,
            costume: userData.avatar.costume,
            heldItem: userData.avatar.heldItem,
            shoes: userData.avatar.shoes
        });

        dataManager.savePersistentData();

        socket.emit('wardrobeUpdate', {
            avatar: userData.avatar,
            inventory: userData.inventory,
            skinSets: userData.skinSets,
            activeSlot: slot
        });

        io.to(players[socket.id].room).emit('playerAvatarChange', {
            id: socket.id,
            avatar: userData.avatar,
            model: userData.avatar.model,
            hat: userData.avatar.hat,
            face: userData.avatar.face,
            skinColor: userData.avatar.skinColor,
            color: userData.avatar.color,
            shirt: userData.avatar.shirt,
            pants: userData.avatar.pants,
            outfit: userData.avatar.outfit,
            watch: userData.avatar.watch,
            costume: userData.avatar.costume,
            heldItem: userData.avatar.heldItem,
            shoes: userData.avatar.shoes
        });

        socket.emit('systemMessage', `⚡ ${slot}. Skin Seti kuşandın: "${chosenSet.name || ('Set ' + slot)}"`);
    });

    // 8. ŞANSLI KUTU (MYSTERY BOX) MEKANİĞİ (Modüler src/handlers/mysteryBoxHandler.js)
    registerMysteryBoxHandlers(io, socket, players, dataManager);

    socket.on('disconnect', () => {
        if (playerKiraathaneDrinkTimers[socket.id]) {
            clearTimeout(playerKiraathaneDrinkTimers[socket.id]);
            delete playerKiraathaneDrinkTimers[socket.id];
        }
        if (playerCocktailTimers[socket.id]) {
            clearTimeout(playerCocktailTimers[socket.id]);
            delete playerCocktailTimers[socket.id];
        }
    });
}

function clearKiraathaneDrinkForPlayer(io, players, socketId, silent = false) {
    if (playerKiraathaneDrinkTimers[socketId]) {
        clearTimeout(playerKiraathaneDrinkTimers[socketId]);
        delete playerKiraathaneDrinkTimers[socketId];
    }
    if (!players || !players[socketId]) return;

    let p = players[socketId];
    const KIRAATHANE_HELD_ITEMS = ['cay', 'kahve', 'gazoz', 'limonata', 'kupa', 'cocktail_coconut'];
    let held = p.heldItem;
    let isKiraathaneItem = p.isKiraathaneDrink || KIRAATHANE_HELD_ITEMS.includes(held);

    if (isKiraathaneItem) {
        p.heldItem = 'none';
        p.isKiraathaneDrink = false;
        if (held === 'cay') p.hasTea = false;

        let username = p.name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (userData && userData.avatar) {
            userData.avatar.heldItem = 'none';
        }
        dataManager.savePersistentData();

        let curRoom = p.room;
        if (io) {
            io.to(curRoom).emit('playerAvatarChange', { 
                id: socketId, 
                avatar: userData ? userData.avatar : {}, 
                heldItem: 'none' 
            });
            let sock = io.sockets.sockets.get ? io.sockets.sockets.get(socketId) : null;
            if (sock) {
                sock.emit('kiraathaneDrinkCleared');
                if (!silent) {
                    sock.emit('systemMessage', '☕ Kıraathane içecekleri sadece o mekana özeldir, mekandan çıktığınız için içeceğiniz masada bırakıldı.');
                }
            }
        }
    }
}

module.exports = { registerEconomyHandlers, playerSwanTimers, playerKiraathaneDrinkTimers, clearKiraathaneDrinkForPlayer };
