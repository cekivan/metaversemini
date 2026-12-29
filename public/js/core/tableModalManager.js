// public/js/core/tableModalManager.js - Oyun Masası Modalları, Küçültme/Büyütme, ESC Kapatma & Masa Çıkışı
// (main.js'ten ayrılmış modüler pencere/masa yaşam döngüsü yöneticisi)

function resetAllTableUIs() {
    window.isSpectating = false;
    window.currentActiveTableId = null;
    window.currentActiveTableBet = 0;
    if (window.leaveTableVoiceChat) window.leaveTableVoiceChat();
    const lobbyBotBtn = document.getElementById('lobbyAddBotBtn');
    if (lobbyBotBtn) lobbyBotBtn.style.display = 'none';
    if (typeof turnTimerInterval !== 'undefined' && turnTimerInterval) {
        clearInterval(turnTimerInterval);
        turnTimerInterval = null;
    }
    const tContainer = document.getElementById('turnTimerContainer');
    if (tContainer) tContainer.style.display = 'none';
    const gModal = document.getElementById('gameModal');
    if (gModal) {
        gModal.style.display = 'none';
        gModal.style.transform = 'translate(-50%, -50%)';
        gModal.style.left = '50%';
        gModal.style.top = '50%';
        gModal.style.animation = '';
    }
    const idsToHide = [
        'xoxModal', 'amiralBattiModal', 'chessModal',
        'billiardArea', 'batakArea', 'tavlaArea', 'okey101Area', 'dostKazigiArea',
        'spectatorBanner', 'billiardRematchOverlay', 'batakYazbozModal',
        'insufficientFundsModal', 'gameLeaveConfirmModal', 'tavlaOrientationModal'
    ];
    for (let i = 0; i < idsToHide.length; i++) {
        const el = document.getElementById(idsToHide[i]);
        if (el) el.style.display = 'none';
    }
    if (window.closeVoidHandModal) window.closeVoidHandModal();
    clearMinimizedGame();
}
window.resetAllTableUIs = resetAllTableUIs;

// Alta alınan pencere "game-minimized" sınıfıyla gizlenir: hamle güncellemeleri display değerini
// yeniden açsa da oyuncu "Büyüt" diyene kadar pencere geri gelmez.
function clearMinimizedGame() {
    document.querySelectorAll('.game-minimized').forEach(el => el.classList.remove('game-minimized'));
    const dock = document.getElementById('minimizedGameDock');
    if (dock) {
        dock.style.display = 'none';
        dock.classList.remove('my-turn');
    }
    window.activeMinimizedGame = null;
}
window.clearMinimizedGame = clearMinimizedGame;

window.activeMinimizedGame = null;

function getOpenGameModal() {
    const isOpen = (el) => !!el && el.style.display !== 'none' && el.style.display !== '' && !el.classList.contains('game-minimized');
    if (isOpen(document.getElementById('xoxModal'))) return { id: 'xoxModal', type: 'flex', name: '❌ XOX Düellosu' };
    if (isOpen(document.getElementById('amiralBattiModal'))) return { id: 'amiralBattiModal', type: 'flex', name: '⚓ Amiral Battı' };
    if (isOpen(document.getElementById('chessModal'))) return { id: 'chessModal', type: 'flex', name: '♟️ Satranç' };
    const game = document.getElementById('gameModal');
    if (isOpen(game)) {
        const titleEl = document.getElementById('modalTitle');
        const title = (titleEl && titleEl.innerText) ? titleEl.innerText.trim() : '🎮 Oyun Masası';
        return { id: 'gameModal', type: (game.style.display === 'flex' ? 'flex' : 'block'), name: title };
    }
    return null;
}
window.getOpenGameModal = getOpenGameModal;

function minimizeCurrentGame() {
    const openGame = getOpenGameModal();
    if (!openGame) return;

    window.activeMinimizedGame = openGame;
    if (window.Okey101_3D && window.Okey101_3D.isActive()) {
        window.Okey101_3D.hide();
    }
    const modalEl = document.getElementById(openGame.id);
    if (modalEl) modalEl.classList.add('game-minimized');

    const dock = document.getElementById('minimizedGameDock');
    const dockTitle = document.getElementById('minimizedGameTitle');
    if (dockTitle) dockTitle.innerText = openGame.name;
    if (dock) dock.style.display = 'flex';

    if (typeof showFloatingToast === 'function') {
        showFloatingToast(`🎮 ${openGame.name} alta alındı.`);
    }
}
window.minimizeCurrentGame = minimizeCurrentGame;

function restoreMinimizedGame() {
    const minimized = window.activeMinimizedGame;
    clearMinimizedGame();

    if (minimized) {
        const modalEl = document.getElementById(minimized.id);
        if (modalEl) {
            modalEl.style.display = minimized.type || 'flex';
        }
        const okeyArea = document.getElementById('okey101Area');
        if (window.Okey101_3D && window.Okey101_3D.isPreferred3D() && okeyArea && okeyArea.style.display !== 'none') {
            window.Okey101_3D.enable3D();
        }
    } else {
        const gModal = document.getElementById('gameModal');
        if (gModal && window.currentActiveTableId) {
            gModal.style.display = 'block';
        }
    }
}
window.restoreMinimizedGame = restoreMinimizedGame;

// Oyun alttayken sıra oyuncuya gelirse küçük panel bunu söyler
(function watchMinimizedGameTurn() {
    if (typeof socket === 'undefined' || !socket || typeof socket.onAny !== 'function') return;
    const isMine = (d) => {
        if (d.gameOver || d.isSpectator) return false;
        if (typeof d.myTurn === 'boolean') return d.myTurn;
        if (typeof d.isMyTurn === 'boolean') return d.isMyTurn;
        if (d.turn && d.playerColors) return d.playerColors[socket.id] === d.turn;
        return !!(d.players && d.players[d.turnIndex] === socket.id);
    };
    const TURN_EVENTS = new Set(['okey101Update', 'batakUpdate', 'dostKazigiUpdate', 'tavlaUpdate', 'billiardUpdate', 'xoxUpdate', 'amiralUpdate', 'chessUpdate']);
    socket.onAny((ev, data) => {
        if (!window.activeMinimizedGame || !data || !TURN_EVENTS.has(ev)) return;
        const dock = document.getElementById('minimizedGameDock');
        if (!dock) return;
        const mine = isMine(data);
        if (mine && !dock.classList.contains('my-turn') && window.playSound) window.playSound('chatPop');
        dock.classList.toggle('my-turn', mine);
    });
})();

function promptLeaveCurrentGame() {
    const leaveModal = document.getElementById('gameLeaveConfirmModal');
    if (leaveModal) leaveModal.style.display = 'flex';
}
window.promptLeaveCurrentGame = promptLeaveCurrentGame;

function closeLeaveConfirmModal() {
    const leaveModal = document.getElementById('gameLeaveConfirmModal');
    if (leaveModal) leaveModal.style.display = 'none';
}
window.closeLeaveConfirmModal = closeLeaveConfirmModal;

function confirmLeaveCurrentGame() {
    closeLeaveConfirmModal();

    if (window.activeMinimizedGame) {
        const modalEl = document.getElementById(window.activeMinimizedGame.id);
        if (modalEl) modalEl.style.display = 'none';
    }
    clearMinimizedGame();

    if (typeof closeXoxModal === 'function') closeXoxModal();
    if (typeof closeAmiralBattiModal === 'function') closeAmiralBattiModal();

    leaveCurrentTable();
}
window.confirmLeaveCurrentGame = confirmLeaveCurrentGame;

function closeTopmostGeneralModal() {
    const isVisible = (id) => {
        const el = document.getElementById(id);
        return el && el.style.display !== 'none' && el.style.display !== '';
    };

    if (isVisible('houseBuyConfirmModal')) { if (typeof closeHouseConfirmModal === 'function') closeHouseConfirmModal(); return true; }
    if (isVisible('slotPaytableModal')) { if (typeof toggleSlotPaytable === 'function') toggleSlotPaytable(); return true; }
    if (isVisible('miningShopModal')) { if (window.miningClient) window.miningClient.closeMiningShopModal(); return true; }
    if (isVisible('wardrobeModal')) { if (typeof closeWardrobe === 'function') closeWardrobe(); return true; }
    if (isVisible('itemInventoryModal')) { if (typeof closeItemInventoryModal === 'function') closeItemInventoryModal(); return true; }
    if (isVisible('profilePanelModal')) { if (typeof closeProfilePanelModal === 'function') closeProfilePanelModal(); return true; }
    if (isVisible('playerInteractionModal')) { if (typeof closePlayerInteractionModal === 'function') closePlayerInteractionModal(); return true; }
    if (isVisible('dressingRoomModal')) { if (typeof dressingEscape === 'function') dressingEscape(); return true; }
    if (isVisible('placesDropdownMenu')) { if (typeof togglePlacesMenu === 'function') togglePlacesMenu(); return true; }
    if (isVisible('emoteDropdownMenu')) { if (typeof toggleEmoteMenu === 'function') toggleEmoteMenu(); return true; }
    if (isVisible('sendMoneyModal')) { if (typeof closeSendMoneyModal === 'function') closeSendMoneyModal(); return true; }
    if (isVisible('giftItemModal')) { if (typeof closeGiftItemModal === 'function') closeGiftItemModal(); return true; }
    if (isVisible('onlinePlayersModal')) { if (typeof closeOnlinePlayersModal === 'function') closeOnlinePlayersModal(); return true; }
    if (isVisible('friendsListModal')) { if (typeof closeFriendsListModal === 'function') closeFriendsListModal(); return true; }
    if (isVisible('dailyQuestsModal')) { if (typeof closeDailyQuestsModal === 'function') closeDailyQuestsModal(); return true; }
    if (isVisible('realEstateModal')) { if (typeof closeRealEstateModal === 'function') closeRealEstateModal(); return true; }
    if (isVisible('maketInspectModal')) { if (typeof closeMaketInspectModal === 'function') closeMaketInspectModal(); return true; }
    if (isVisible('furnitureMarketModal')) { if (typeof closeFurnitureMarketModal === 'function') closeFurnitureMarketModal(); return true; }
    if (isVisible('housingPortalModal')) { if (typeof closeHousingPortalModal === 'function') closeHousingPortalModal(); return true; }
    if (isVisible('tableSelectModal')) { if (typeof closeTableSelectModal === 'function') closeTableSelectModal(); return true; }
    if (isVisible('leaderboardModal')) { if (typeof closeLeaderboard === 'function') closeLeaderboard(); return true; }
    if (isVisible('petShopModal')) { if (typeof closePetShopModal === 'function') closePetShopModal(); return true; }
    if (isVisible('adminPanelModal')) { if (typeof closeAdminPanel === 'function') closeAdminPanel(); return true; }
    if (isVisible('claimGuestModal')) { if (typeof closeClaimGuestModal === 'function') closeClaimGuestModal(); return true; }
    if (isVisible('changePasswordModal')) { if (typeof closeChangePasswordModal === 'function') closeChangePasswordModal(); return true; }
    if (isVisible('settingsModal')) { if (typeof closeSettingsModal === 'function') closeSettingsModal(); return true; }
    if (isVisible('mysteryBoxRewardModal')) { if (typeof closeMysteryBoxRewardModal === 'function') closeMysteryBoxRewardModal(); return true; }
    if (isVisible('ganyanKuponModal')) { if (typeof closeGanyanKuponModal === 'function') closeGanyanKuponModal(); return true; }
    if (isVisible('blackjackModal')) { if (typeof closeBlackjackModal === 'function') closeBlackjackModal(); return true; }
    if (isVisible('rouletteModal')) { if (typeof closeRouletteModal === 'function') closeRouletteModal(); return true; }
    if (isVisible('slotModal')) { if (typeof closeSlotModal === 'function') closeSlotModal(); return true; }
    if (isVisible('kiraathaneBarModal')) { if (typeof closeKiraathaneBarModal === 'function') closeKiraathaneBarModal(); return true; }
    if (isVisible('cocktailBarModal')) { if (typeof closeCocktailBarModal === 'function') closeCocktailBarModal(); return true; }
    if (isVisible('nargileMenuModal')) { if (typeof closeNargileMenuModal === 'function') closeNargileMenuModal(); return true; }
    if (isVisible('batakYazbozModal')) { if (typeof closeBatakYazbozModal === 'function') closeBatakYazbozModal(); return true; }
    if (isVisible('okey101YazbozModal')) { if (typeof closeYazbozModal === 'function') closeYazbozModal(); return true; }
    if (isVisible('vipClubEntryModal')) { if (typeof closeVipClubEntryModal === 'function') closeVipClubEntryModal(); return true; }
    if (isVisible('tekinsizTekinModal')) { if (typeof closeTekinsizTekinModal === 'function') closeTekinsizTekinModal(); return true; }

    const others = [
        'animalCostumeBoutiqueModal', 'avmDirectoryModal', 'avmElevatorModal', 'badgeLevelSystemModal',
        'barberStudioModal', 'billboardAdModal', 'botanicMarketModal', 'botanicSupplierModal',
        'editMottoModal', 'fishingResultModal', 'furniturePlacementModal', 'ganyanWinModal',
        'grantMicModal', 'horseRentalModal', 'isgSafetyShopModal', 'kulturBillboardModal',
        'kulturBufeModal', 'kulturGiseModal', 'lemonadeStandModal', 'moodPickerModal',
        'stageInviteModal', 'starCaddeInspectModal', 'stageQueueModal',
        'tavlaOrientationModal', 'updatesModal'
    ];
    for (const id of others) {
        const closeFn = window['close' + id.charAt(0).toUpperCase() + id.slice(1)];
        if (typeof closeFn === 'function' && isVisible(id)) { closeFn(); return true; }
    }

    return false;
}
window.closeTopmostGeneralModal = closeTopmostGeneralModal;

function closeGameModalOnly() {
    minimizeCurrentGame();
}
window.closeGameModalOnly = closeGameModalOnly;

function leaveCurrentTable() {
    if (typeof socket !== 'undefined' && socket) {
        if (window.currentActiveTableId) {
            socket.emit('closeTable', { tableId: window.currentActiveTableId });
        }
        socket.emit('leaveTable');
    }
    window.currentActiveTableId = null;
    resetAllTableUIs();
    if (typeof showFloatingToast === 'function') {
        showFloatingToast('🚪 Masadan ayrıldınız.');
    }
}
window.leaveCurrentTable = leaveCurrentTable;

if (typeof socket !== 'undefined' && socket) {
    socket.on('opponentLeft', (data) => {
        const msg = (data && data.message) ? data.message : "Rakip masadan ayrıldı";
        if (typeof showSocialNotificationToast === 'function') {
            showSocialNotificationToast('⚠️', 'Masa Kapatıldı', msg);
        } else if (typeof showFloatingToast === 'function') {
            showFloatingToast(`⚠️ ${msg}`);
        }
        resetAllTableUIs();
    });

    socket.on('tableLeft', () => {
        window.currentActiveTableId = null;
        resetAllTableUIs();
    });

    socket.on('tableClosed', (data) => {
        const closedId = typeof data === 'object' ? data?.tableId : data;
        if (!closedId || (window.currentActiveTableId && window.currentActiveTableId === closedId)) {
            window.currentActiveTableId = null;
            resetAllTableUIs();
        }
        const tableSelectModal = document.getElementById('tableSelectModal');
        if (tableSelectModal && tableSelectModal.style.display === 'flex' && window.currentSelectedBaseType && socket) {
            socket.emit('requestTableOptions', window.currentSelectedBaseType);
        }
    });

    socket.on('kiraathaneDrinkCleared', () => {
        if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) {
            players[myId].heldItem = 'none';
        }
        if (typeof showFloatingToast === 'function') {
            showFloatingToast('☕ Kıraathane içecekleri sadece o mekana özeldir, masada bırakıldı.');
        }
    });

    socket.on('insufficientFundsWarning', (data) => {
        const modal = document.getElementById('insufficientFundsModal');
        const msgEl = document.getElementById('insufficientFundsMsg');
        if (msgEl && data && data.message) {
            msgEl.innerText = data.message;
        }
        if (modal) modal.style.display = 'flex';
        if (window.playSound) window.playSound('denied');
    });
}

function closeInsufficientFundsModal() {
    const modal = document.getElementById('insufficientFundsModal');
    if (modal) modal.style.display = 'none';
    leaveCurrentTable();
}
window.closeInsufficientFundsModal = closeInsufficientFundsModal;

function goToFreeTables() {
    const modal = document.getElementById('insufficientFundsModal');
    if (modal) modal.style.display = 'none';
    leaveCurrentTable();
    if (typeof showSocialNotificationToast === 'function') {
        showSocialNotificationToast('🆓', 'Ücretsiz Masalar', 'Masa menüsünden 0 TL bahisli ücretsiz masaları seçebilirsiniz.');
    }
}
window.goToFreeTables = goToFreeTables;
