// src/services/protectorService.js - İzbandut Koruma & Doberman feda/düşüm ortak servisi
const dataManager = require('../dataManager');
const petManager = require('../petManager');

/**
 * Oyuncunun aktif ve henüz feda edilmemiş en yüksek slotlu korumasını (İzbandut -> Doberman) bulur.
 */
function findActiveProtector(username) {
    if (!username) return null;
    const guards = (typeof petManager.getBodyguardsByUsername === 'function')
        ? petManager.getBodyguardsByUsername(username)
        : [];
    const availableGuards = guards.filter(g => g && !g.isSacrificing);
    if (availableGuards.length > 0) {
        return availableGuards.sort((a, b) => (b.slotIndex || 0) - (a.slotIndex || 0))[0];
    }
    const companionPet = (typeof petManager.getPetByUsername === 'function')
        ? petManager.getPetByUsername(username)
        : null;
    if (companionPet && companionPet.petType === 'doberman' && !companionPet.isSacrificing) {
        return companionPet;
    }
    return null;
}

/**
 * Feda olan İzbandut veya Doberman'ı kullanıcı envanterinden ve kalıcı alanlarından düşer.
 */
function deductProtectorFromUser(userData, protectorType) {
    if (!userData || !protectorType) return false;
    if (protectorType === 'izbandut') {
        userData.bodyguardsEquipped = Math.max(0, (userData.bodyguardsEquipped || 1) - 1);
        userData.bodyguardCount = Math.max(0, (userData.bodyguardCount || 1) - 1);
        userData.propInventory = userData.propInventory || {};
        if (userData.bodyguardCount <= 0) {
            delete userData.propInventory['props_izbandut'];
        } else {
            userData.propInventory['props_izbandut'] = userData.bodyguardCount;
        }
        return true;
    }
    if (protectorType === 'doberman') {
        userData.hasDoberman = false;
        userData.dobermanEquipped = false;
        if (userData.propInventory) {
            delete userData.propInventory['props_doberman'];
            delete userData.propInventory['props_pet_doberman'];
        }
        if (Array.isArray(userData.inventory)) {
            userData.inventory = userData.inventory.filter(i => i !== 'props_doberman' && i !== 'props_pet_doberman');
        }
        return true;
    }
    return false;
}

/**
 * Düşüm sonrası kalıcı kaydı yazar ve hedef sokete envanter + karaborsa durum güncellemesi gönderir.
 */
function saveAndNotifyProtectorConsumed({ io, players, targetSocketId, targetUsername, userData, emitShadyShopStateToSocket }) {
    if (!userData) return;
    if (targetUsername) {
        dataManager.savePersistentData(targetUsername);
    } else {
        dataManager.savePersistentData();
    }
    if (io && targetSocketId) {
        io.to(targetSocketId).emit('propInventoryUpdate', userData.propInventory || {});
        const targetSock = io.sockets && io.sockets.sockets ? io.sockets.sockets.get(targetSocketId) : null;
        if (targetSock && typeof emitShadyShopStateToSocket === 'function') {
            emitShadyShopStateToSocket(targetSock, userData, players ? players[targetSocketId] : null);
        }
    }
}

module.exports = {
    findActiveProtector,
    deductProtectorFromUser,
    saveAndNotifyProtectorConsumed
};
