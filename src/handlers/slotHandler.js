// src/handlers/slotHandler.js - ⚡ Dedenin Şimşek Slotu 777 ⚡ Sunucu Mantığı
const dataManager = require('../dataManager');
const { checkRateLimit } = require('../utils/securityUtils');
const { canTransferMoney } = require('../utils/transferRules');

// Dengeli RTP (~%93.97 — sağlıklı kasa payı ve %5 ev sahibi komisyonu dengesi)
const SYMBOL_WEIGHTS = [
    { id: 'cherry', icon: '🍒', name: 'Kiraz', weight: 26 },
    { id: 'lemon', icon: '🍋', name: 'Limon', weight: 18 },
    { id: 'grape', icon: '🍇', name: 'Üzüm', weight: 19 },
    { id: 'watermelon', icon: '🍉', name: 'Karpuz', weight: 15 },
    { id: 'bell', icon: '🔔', name: 'Çan', weight: 10 },
    { id: 'diamond', icon: '💎', name: 'Elmas', weight: 6 },
    { id: 'seven', icon: '7️⃣', name: 'Yedi 777', weight: 6 }
];

const ALLOWED_BETS = [100, 250, 500, 1000, 2500, 5000];

function getRandomSymbol() {
    let totalWeight = SYMBOL_WEIGHTS.reduce((sum, s) => sum + s.weight, 0);
    let rand = Math.random() * totalWeight;
    for (let s of SYMBOL_WEIGHTS) {
        if (rand < s.weight) return s.id;
        rand -= s.weight;
    }
    return SYMBOL_WEIGHTS[0].id;
}

function evaluateSlotSpin(reels, betAmount) {
    let [r1, r2, r3] = reels;
    let multiplier = 0;
    let isJackpot = false;
    let winType = '';

    // 1. Üçlü Eşleşmeler
    if (r1 === r2 && r2 === r3) {
        switch (r1) {
            case 'seven':
                multiplier = 50;
                isJackpot = true;
                winType = '⚡ MEGA 777 JACKPOT! ⚡';
                break;
            case 'diamond':
                multiplier = 25;
                winType = '💎 ELMAS ZAFERİ! 💎';
                break;
            case 'bell':
                multiplier = 15;
                winType = '🔔 ALTIN ÇANLAR! 🔔';
                break;
            case 'watermelon':
                multiplier = 10;
                winType = '🍉 TATLI KARPUZ! 🍉';
                break;
            case 'grape':
                multiplier = 7;
                winType = '🍇 TAZE ÜZÜM! 🍇';
                break;
            case 'lemon':
                multiplier = 5;
                winType = '🍋 EKŞİ LİMON! 🍋';
                break;
            case 'cherry':
                multiplier = 4;
                winType = '🍒 3x KİRAZ! 🍒';
                break;
        }
    } else {
        // 2. Kiraz Bonusları (Herhangi 2 veya 1 Kiraz)
        let cherryCount = reels.filter(r => r === 'cherry').length;
        if (cherryCount === 2) {
            multiplier = 2;
            winType = '🍒 2x Kiraz Tesellisi';
        } else if (cherryCount === 1) {
            multiplier = 1;
            winType = '🍒 1x Kiraz İadesi';
        }
    }

    let winAmount = betAmount * multiplier;
    return {
        multiplier,
        winAmount,
        netWin: winAmount - betAmount,
        isJackpot,
        winType
    };
}

function registerSlotHandlers(io, socket, players) {
    // 1. Slot Bilgisi
    socket.on('slot_init', () => {
        socket.emit('slot_info', {
            allowedBets: ALLOWED_BETS,
            symbols: SYMBOL_WEIGHTS.map(s => ({ id: s.id, icon: s.icon, name: s.name }))
        });
    });

    // 2. Çevirme (Spin)
    socket.on('slot_spin', (data) => {
        if (!players[socket.id] || !data) {
            socket.emit('slot_error', 'Geçersiz slot çevirme isteği.');
            return;
        }

        if (!checkRateLimit(socket, 'slot_spin', 1, 1000)) {
            socket.emit('slot_error', 'Lütfen çarkın durmasını bekleyin.');
            return;
        }

        let betAmount = parseInt(data.betAmount, 10);
        if (isNaN(betAmount) || betAmount < 100 || betAmount > 5000) {
            socket.emit('slot_error', "Bahis miktarı 100 TL ile 5.000 TL arasında olmalıdır.");
            return;
        }

        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) {
            socket.emit('slot_error', 'Kullanıcı verisi bulunamadı.');
            return;
        }

        // Oda & Slot Makinesi Doğrulaması (Yalnızca Dede'nin Yeri veya içinde slot_machine bulunan bir ev)
        let curRoom = (players[socket.id] && players[socket.id].room) ? players[socket.id].room : '';
        let parsed = dataManager.parseHouseRoom(curRoom);
        let houseOwnerKey = (parsed && parsed.owner) ? parsed.owner : null;
        let validHouseOwnerData = null;
        let ownerKeyClean = null;
        if (curRoom !== 'dedenin_yeri') {
            if (!parsed || !houseOwnerKey) {
                socket.emit('slot_error', "Slot makinesini yalnızca Dede'nin Yeri'nde veya slot makinesi olan bir evde oynayabilirsiniz!");
                return;
            }
            ownerKeyClean = dataManager.findUserKey(houseOwnerKey) || houseOwnerKey;
            const oData = dataManager.persistentData.users[ownerKeyClean];
            const hType = parsed.houseType || (oData?.house?.type) || 'standart';
            const hObj = (oData?.houses && oData.houses[hType]) || oData?.house;
            const hasSlotFurniture = !!(hObj && Array.isArray(hObj.furniture) && hObj.furniture.some(f => f && f.id === 'slot_machine'));
            if (!hasSlotFurniture) {
                socket.emit('slot_error', 'Bu evde kurulu bir Slot Makinesi bulunmuyor!');
                return;
            }
            validHouseOwnerData = oData;
        }

        const curMoney = Number.isFinite(Number(userData.money)) ? Number(userData.money) : 0;
        if (curMoney < betAmount) {
            socket.emit('slot_error', `Yetersiz bakiye! Bahis: ${betAmount.toLocaleString('tr-TR')} TL, Bakiyeniz: ${curMoney.toLocaleString('tr-TR')} TL.`);
            return;
        }

        // Bahsi düş
        userData.money = curMoney - betAmount;

        // 3 Çarkı Belirle
        let reels = [getRandomSymbol(), getRandomSymbol(), getRandomSymbol()];
        let evalResult = evaluateSlotSpin(reels, betAmount);

        // Kazanç varsa ekle
        if (evalResult.winAmount > 0) {
            userData.money += evalResult.winAmount;
        }

        // Ev Sahibi %5 Komisyon Mantığı (Yalnızca doğrulanmış slot makinesi bulunan başka bir oyuncunun evinde + Seviye 3 transfer kuralı)
        let commission = 0;
        if (validHouseOwnerData && ownerKeyClean && ownerKeyClean.toLowerCase() !== username.toLowerCase() && canTransferMoney(userData)) {
            commission = Math.max(1, Math.round(betAmount * 0.05));
            validHouseOwnerData.money = (Number.isFinite(Number(validHouseOwnerData.money)) ? Number(validHouseOwnerData.money) : 0) + commission;
            let ownerSocketId = Object.keys(players).find(sid => players[sid]?.name && players[sid].name.toLowerCase() === ownerKeyClean.toLowerCase());
            if (ownerSocketId) {
                players[ownerSocketId].money = validHouseOwnerData.money;
                io.to(ownerSocketId).emit('moneyUpdate', validHouseOwnerData.money);
                io.to(ownerSocketId).emit('systemMessage', `🎰 Evindeki Slot Makinesinden +${commission.toLocaleString('tr-TR')} TL (%5 komisyon) kazandın! (Oynayan: ${username})`);
                io.to(ownerSocketId).emit('toastNotification', {
                    icon: '🎰',
                    title: 'Slot Geliri!',
                    desc: `Evindeki Slot Makinesinden +${commission.toLocaleString('tr-TR')} TL (%5 komisyon) kazandın! (${username})`
                });
            }
        }

        players[socket.id].money = userData.money;
        dataManager.savePersistentData();

        // İstemciye sonucu gönder
        socket.emit('moneyUpdate', userData.money);
        socket.emit('slot_result', {
            reels,
            betAmount,
            winAmount: evalResult.winAmount,
            multiplier: evalResult.multiplier,
            netWin: evalResult.netWin,
            isJackpot: evalResult.isJackpot,
            winType: evalResult.winType,
            newBalance: userData.money,
            commissionPaid: commission,
            houseOwner: houseOwnerKey
        });

        // Jackpot kazanıldıysa mekandaki herkese (room) yayınla (broadcast)
        if (evalResult.isJackpot) {
            let currentRoom = (players[socket.id] && players[socket.id].room) ? players[socket.id].room : 'dedenin_yeri';
            let locText = houseOwnerKey ? `${houseOwnerKey}'in Evindeki Slot Makinesinde` : "777 Slotunda";
            io.to(currentRoom).emit('systemMessage', `⚡🎰 BÜYÜK JACKPOT! ${username} ${locText} tam ${evalResult.winAmount} TL KAZANDI! 🎰⚡`);
            io.to(currentRoom).emit('global_jackpot_win', {
                winner: username,
                winAmount: evalResult.winAmount,
                multiplier: evalResult.multiplier,
                room: currentRoom
            });
        }
    });

    // Geliştirici & Test Amaçlı Global Jackpot Test Tetikleyicisi (YALNIZCA ADMİN)
    socket.on('dev_test_slot_jackpot', (data) => {
        if (!players[socket.id] || !dataManager.isUserAdmin(players[socket.id].name)) {
            socket.emit('gameError', 'Bu işlem için sadece yönetici (admin) yetkisi gerekiyor!');
            return;
        }
        let username = players[socket.id].name;
        let currentRoom = players[socket.id].room || 'dedenin_yeri';
        let winAmount = Math.max(1, Math.min(1000000, parseInt(data && data.winAmount, 10) || 50000));
        io.to(currentRoom).emit('systemMessage', `⚡🎰 BÜYÜK JACKPOT! ${username} 777 Slotunda tam ${winAmount} TL KAZANDI! 🎰⚡`);
        io.to(currentRoom).emit('global_jackpot_win', {
            winner: username,
            winAmount: winAmount,
            multiplier: 50,
            room: currentRoom
        });
    });
}

module.exports = {
    registerSlotHandlers,
    evaluateSlotSpin,
    getRandomSymbol,
    SYMBOL_WEIGHTS,
    ALLOWED_BETS
};
