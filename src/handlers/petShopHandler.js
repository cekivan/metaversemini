// src/handlers/petShopHandler.js - Pet Shop Satın Alma ve İletişim Soket Olayları Yöneticisi

const dataManager = require('../dataManager');
const petManager = require('../petManager');
const { checkRateLimit } = require('../utils/securityUtils');

function registerPetShopHandlers(io, socket, players) {
    socket.on('getPetShopCatalog', () => {
        socket.emit('petShopCatalog', {
            pets: petManager.PET_CONFIGS,
            durationMs: petManager.PET_DURATION_MS
        });
    });

    socket.on('getCompanionPetsInRoom', () => {
        const player = players[socket.id];
        if (!player) return;
        socket.emit('activeCompanionPets', petManager.getPetsInRoom(player.room || 'cadde'));
    });

    // 1. Evcil Hayvan Sahiplenme / Satın Alma İsteği
    socket.on('buyPet', (data) => {
        handleBuyPet(io, socket, players, data);
    });

    socket.on('requestBuyPet', (data) => {
        handleBuyPet(io, socket, players, data);
    });

    socket.on('buyCompanionPet', (data) => {
        handleBuyPet(io, socket, players, data, true);
    });

    // 2. Pet Shop Durumunu Sorgulama (Kullanıcının mevcut peti var mı?)
    socket.on('getPetShopStatus', () => {
        const player = players[socket.id];
        if (!player || !player.name) return;

        const uKey = (dataManager.findUserKey ? dataManager.findUserKey(player.name) : null) || player.name;
        const uData = dataManager.persistentData.users[uKey] || {};
        const userMoney = uData.money !== undefined ? uData.money : (player.money || 0);

        const currentPet = petManager.getPetByUsername(player.name);
        const now = Date.now();
        let activePetInfo = null;

        if (currentPet && currentPet.expiresAt > now) {
            activePetInfo = {
                petType: currentPet.petType,
                name: currentPet.name,
                emoji: currentPet.emoji,
                remainingMs: currentPet.expiresAt - now
            };
        }

        socket.emit('petShopStatus', {
            money: userMoney,
            activePet: activePetInfo
        });
    });

    // 3. İsteğe Bağlı: Peti Serbest Bırakma / Yuvaya Gönderme
    socket.on('abandonPet', () => {
        const player = players[socket.id];
        if (!player || !player.name) return;

        const currentPet = petManager.getPetByUsername(player.name);
        if (currentPet) {
            if (currentPet.petType === 'izbandut' || currentPet.petType === 'doberman') {
                socket.emit('gameError', 'VİP korumalar ve Doberman buradan bırakılamaz; eşya çantanızdan çıkarabilirsiniz.');
                return;
            }
            petManager.despawnPet(player.name, 'abandoned');
            socket.emit('systemMessage', `🐾 ${currentPet.name} sevgiyle yuvasına uğurlandı.`);
        }
    });
}

function handleBuyPet(io, socket, players, data, legacyResponse = false) {
    const buyer = players && players[socket.id];
    if (!buyer) return;
    if (!checkRateLimit(socket, 'buyPet', 4, 3000)) return;
    if (buyer.room !== 'pet_shop') {
        socket.emit('gameError', 'Evcil hayvan sahiplenmek için Pet Shop içinde olmalısınız!');
        return;
    }
    if (!data || typeof data.petType !== 'string') {
        socket.emit('gameError', "Geçersiz evcil hayvan seçimi!");
        return;
    }

    const petType = data.petType.toLowerCase().trim();
    if (petType === 'izbandut' || petType === 'doberman') {
        socket.emit('gameError', "İzbandut ve Doberman yalnızca VİP CLUB karaborsasından sahiplenilebilir!");
        return;
    }
    const config = Object.prototype.hasOwnProperty.call(petManager.PET_CONFIGS, petType) ? petManager.PET_CONFIGS[petType] : null;
    if (!config || typeof config.price !== 'number' || !Number.isFinite(config.price)) {
        socket.emit('gameError', "Böyle bir evcil hayvan Pet Shop'ta bulunmuyor!");
        return;
    }

    const player = players[socket.id];
    if (!player || !player.name) {
        socket.emit('gameError', "Oyuncu bilgisi bulunamadı!");
        return;
    }

    const username = player.name;
    const uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
    const uData = dataManager.persistentData.users[uKey];
    if (!uData) {
        socket.emit('gameError', "Kullanıcı verisi yüklenemedi!");
        return;
    }

    const userMoney = Number.isFinite(Number(uData.money)) ? Number(uData.money) : (Number(player.money) || 0);
    const cost = config.price;

    // Bakiye kontrolü
    if (userMoney < cost) {
        socket.emit('gameError', `Yetersiz bakiye! ${config.name} sahiplenmek için ${cost.toLocaleString()} TL gerekiyor. (Mevcut: ${userMoney.toLocaleString()} TL)`);
        return;
    }

    // Önce evcil hayvanı oluşturmayı dene (spawn başarısız olursa para kesilmesin)
    const newPet = petManager.spawnPet(socket.id, petType);
    if (!newPet) {
        socket.emit('gameError', 'Evcil hayvan şu an oluşturulamadı!');
        return;
    }

    // Parayı tahsil et
    uData.money = userMoney - cost;
    player.money = uData.money;
    dataManager.savePersistentData();

    // Bakiye güncellemesini istemciye bildir
    socket.emit('moneyUpdate', player.money);

    // Başarı bildirimi
    const pet = petManager.toPetDTO(newPet);
    if (legacyResponse) {
        socket.emit('petPurchaseSuccess', {
            petType,
            name: config.name,
            price: cost,
            emoji: config.emoji,
            balance: player.money,
            pet
        });
    } else {
        socket.emit('buyPetSuccess', {
            success: true,
            pet,
            message: `🎉 Tebrikler! ${config.name} (${config.emoji}) başarıyla sahiplenildi! 15 dakika boyunca yanından ayrılmayacak.`
        });
    }

    socket.emit('systemMessage', `🐾 ${config.name} sahiplendin! (-${cost.toLocaleString()} TL). 15 dakika boyunca seninle gezecek.`);
}

module.exports = {
    registerPetShopHandlers
};
