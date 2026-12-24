// public/js/core/viewportZoomUI.js - Mekanlar Açılır Menüsü ve Ekran / Oyun İçi (Modal) Zoom Yöneticisi
let currentGameZoom = 100;
let hasSavedGameZoom = false;
try {
    const savedZoom = localStorage.getItem('mm_canvasZoom');
    if (savedZoom) {
        const parsed = parseInt(savedZoom, 10);
        if (!isNaN(parsed) && parsed >= 60 && parsed <= 220) {
            currentGameZoom = parsed;
            hasSavedGameZoom = true;
        }
    }
} catch (e) {}
window.currentGameZoom = currentGameZoom;

function _getDom(id) {
    return window.DOMCache ? window.DOMCache.get(id) : document.getElementById(id);
}

function _isCurrentRoomWide() {
    const r = (typeof currentRoom !== 'undefined' && currentRoom) ? currentRoom : window.currentRoom;
    if (window.ClientRoomRegistry && typeof window.ClientRoomRegistry.isWideScreenRoom === 'function') {
        return window.ClientRoomRegistry.isWideScreenRoom(r);
    }
    return false;
}

function _closeHudDropdown(menuId, arrowId) {
    const m = _getDom(menuId);
    if (m) {
        m.style.display = 'none';
        m.classList.remove('active');
    }
    const a = _getDom(arrowId);
    if (a) a.style.transform = 'rotate(0deg)';
}

// 👥 SOSYAL AÇILIR MENÜSÜ KONTROLLERİ (Çevrimiçi + Arkadaşlar + Sıralama)
window.closeSocialMenu = function () {
    _closeHudDropdown('socialDropdownMenu', 'socialArrow');
};

window.toggleSocialMenu = function (e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const menu = _getDom('socialDropdownMenu');
    if (!menu) return;
    const isShown = menu.style.display === 'flex' || menu.classList.contains('active');
    if (isShown) {
        _closeHudDropdown('socialDropdownMenu', 'socialArrow');
    } else {
        _closeHudDropdown('placesDropdownMenu', 'placesArrow');
        _closeHudDropdown('zoomDropdownMenu', 'zoomArrow');
        menu.style.display = 'flex';
        menu.classList.add('active');
        const arrow = _getDom('socialArrow');
        if (arrow) arrow.style.transform = 'rotate(180deg)';
    }
};

// 🗺️ MEKANLAR AÇILIR MENÜSÜ KONTROLLERİ
window.togglePlacesMenu = function (e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const menu = _getDom('placesDropdownMenu');
    if (menu) {
        const isShown = menu.style.display === 'flex' || menu.classList.contains('active');
        if (isShown) {
            _closeHudDropdown('placesDropdownMenu', 'placesArrow');
        } else {
            _closeHudDropdown('socialDropdownMenu', 'socialArrow');
            _closeHudDropdown('zoomDropdownMenu', 'zoomArrow');
            menu.style.display = 'flex';
            menu.classList.add('active');
            const arrow = _getDom('placesArrow');
            if (arrow) arrow.style.transform = 'rotate(180deg)';
            if (window.WorldRadar && typeof window.WorldRadar.onMenuOpen === 'function') {
                window.WorldRadar.onMenuOpen();
            }
        }
    }
};

window.selectPlace = function (place) {
    const menu = _getDom('placesDropdownMenu');
    if (menu) {
        menu.style.display = 'none';
        menu.classList.remove('active');
    }
    const arrow = _getDom('placesArrow');
    if (arrow) arrow.style.transform = 'rotate(0deg)';
    if (place === 'housing_portal') {
        if (typeof openHousingPortalModal === 'function') openHousingPortalModal();
        return;
    }
    if (typeof changeRoom === 'function') {
        changeRoom(place);
    }
};

// 🔍 EKRAN ZOOM / ÇÖZÜNÜRLÜK KONTROL SİSTEMİ
// Oyuncu elle bir yüzde seçmediyse ekrana göre yeniden sığdırır, seçtiyse o yüzdeyi korur.
// Geniş mekanlar (1000x625) dar olanlardan (800x500) büyük olduğu için her mekan değişiminde çağrılmalı;
// yoksa alttaki sohbet satırı ekranın dışına taşar.
window.syncGameZoom = function () {
    if (!hasSavedGameZoom && window.innerWidth > 768) {
        window.fitZoomToScreen(false);
    } else {
        window.applyGameZoom(currentGameZoom, false);
    }
};

window.initGameZoom = function () {
    window.syncGameZoom();
    if (typeof window.applyInGameZoom === 'function') {
        window.applyInGameZoom(currentInGameZoom, false);
    }
};

window.toggleZoomMenu = function (e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const menu = _getDom('zoomDropdownMenu');
    if (!menu) {
        // Paket A: Zoom artık Ayarlar → Ekran sekmesinde
        if (typeof window.openSettingsModal === 'function') window.openSettingsModal();
        if (typeof window.switchSettingsTab === 'function') window.switchSettingsTab('display');
        return;
    }
    if (menu) {
        const isShown = menu.style.display === 'flex' || menu.classList.contains('active');
        if (isShown) {
            menu.style.display = 'none';
            menu.classList.remove('active');
        } else {
            _closeHudDropdown('placesDropdownMenu', 'placesArrow');
            _closeHudDropdown('socialDropdownMenu', 'socialArrow');
            menu.style.display = 'flex';
            menu.classList.add('active');
            syncZoomUI();
        }
        const arrow = _getDom('zoomArrow');
        if (arrow) arrow.style.transform = (menu.style.display === 'flex') ? 'rotate(180deg)' : 'rotate(0deg)';
    }
};

window.applyGameZoom = function (zoomPercent, save = true) {
    if (typeof zoomPercent === 'number' || typeof zoomPercent === 'string') {
        const num = parseInt(zoomPercent, 10);
        if (!isNaN(num)) {
            currentGameZoom = Math.max(60, Math.min(220, num));
            window.currentGameZoom = currentGameZoom;
        }
    }
    if (save) {
        hasSavedGameZoom = true;
        try {
            localStorage.setItem('mm_canvasZoom', currentGameZoom);
        } catch (e) {}
    }

    const isWide = _isCurrentRoomWide();
    const baseWidth = isWide ? 1000 : 800;
    const baseHeight = isWide ? 625 : 500;
    const scaledWidth = Math.round(baseWidth * (currentGameZoom / 100));
    const isMobileLayout = window.innerWidth <= 768;
    const maxCanvasCssWidth = isMobileLayout ? 'calc(100vw - 10px)' : 'calc(100vw - 26px)';
    const targetCanvas = (typeof canvas !== 'undefined' && canvas) ? canvas : _getDom('gameCanvas');
    if (targetCanvas) {
        targetCanvas.style.setProperty('width', scaledWidth + 'px', 'important');
        targetCanvas.style.setProperty('height', 'auto', 'important');
        targetCanvas.style.setProperty('max-width', maxCanvasCssWidth);
        targetCanvas.style.setProperty('aspect-ratio', baseWidth + ' / ' + baseHeight);
    }

    syncZoomUI();

    if (window.HudShell && typeof window.HudShell.syncAll === 'function') {
        window.HudShell.syncAll();
    }

    if (typeof updateCanvasRect === 'function') {
        updateCanvasRect();
    }
};

window.stepZoom = function (delta) {
    window.applyGameZoom(currentGameZoom + delta);
};

window.handleZoomSliderInput = function (val) {
    window.applyGameZoom(val);
};

// save = true (Ayarlar'daki "Ekrana Sığdır"): elle seçilmiş yüzdeyi siler, her mekanda otomatik sığdırmaya döner.
window.fitZoomToScreen = function (save = true) {
    if (save) {
        hasSavedGameZoom = false;
        try {
            localStorage.removeItem('mm_canvasZoom');
        } catch (e) {}
    }
    const isWide = _isCurrentRoomWide();
    const baseWidth = isWide ? 1000 : 800;
    const baseHeight = isWide ? 625 : 500;
    const aspect = baseWidth / baseHeight;

    const topNav = document.querySelector('.top-nav');
    const bottomBar = _getDom('gameBottomControlBar');
    const topNavH = topNav ? topNav.offsetHeight : 40;
    const bottomH = bottomBar ? bottomBar.offsetHeight : 46;

    // Çerçevenin dış boşlukları ekran yüksekliğine göre değişir (topHud.css: 18-116px), bu yüzden sabit sayı yerine okunur.
    let outerSpace = 40;
    const shell = _getDom('mmGameShell');
    if (shell) {
        const shellStyle = getComputedStyle(shell);
        const bodyStyle = getComputedStyle(document.body);
        outerSpace = [
            shellStyle.marginTop, shellStyle.marginBottom, shellStyle.borderTopWidth, shellStyle.borderBottomWidth,
            bodyStyle.paddingTop, bodyStyle.paddingBottom
        ].reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
    }

    const maxAvailableWidth = Math.max(300, window.innerWidth - 32);
    const maxAvailableHeight = Math.max(260, window.innerHeight - topNavH - bottomH - outerSpace);

    const widthFromHeight = maxAvailableHeight * aspect;
    const optimalWidth = Math.min(maxAvailableWidth, widthFromHeight);

    // Aşağı yuvarlanır: yukarı yuvarlamak sohbet satırını ekranın dışına taşırabilir.
    let targetZoom = Math.floor((optimalWidth / baseWidth) * 100 / 5) * 5;
    targetZoom = Math.max(60, Math.min(200, targetZoom));

    window.applyGameZoom(targetZoom, false);
};

function syncZoomUI() {
    const badge = _getDom('currentZoomBadge');
    if (badge) badge.textContent = currentGameZoom + '%';

    const stepVal = _getDom('zoomStepVal');
    if (stepVal) stepVal.textContent = currentGameZoom + '%';

    const sliderDisplay = _getDom('zoomSliderDisplay');
    if (sliderDisplay) sliderDisplay.textContent = currentGameZoom + '%';

    const rangeInput = _getDom('zoomRangeSlider');
    if (rangeInput && parseInt(rangeInput.value, 10) !== currentGameZoom) {
        rangeInput.value = currentGameZoom;
    }

    document.querySelectorAll('.zoom-preset-btn').forEach(btn => {
        const val = parseInt(btn.getAttribute('data-zoom'), 10);
        if (val === currentGameZoom) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}
window.syncZoomUI = syncZoomUI;

// 🔍 OYUN İÇİ (MODAL) ZOOM SİSTEMİ (Tüm Masa ve Mini Oyunlar)
let currentInGameZoom = 100;
try {
    const savedInGame = localStorage.getItem('mm_inGameZoom');
    if (savedInGame) {
        const val = parseInt(savedInGame, 10);
        if (!isNaN(val) && val >= 70 && val <= 160) {
            currentInGameZoom = val;
        }
    }
} catch (e) {}
window.currentInGameZoom = currentInGameZoom;

window.applyInGameZoom = function (zoomPercent, save = true) {
    if (typeof zoomPercent === 'number' || typeof zoomPercent === 'string') {
        const num = parseInt(zoomPercent, 10);
        if (!isNaN(num)) {
            currentInGameZoom = Math.max(70, Math.min(160, num));
            window.currentInGameZoom = currentInGameZoom;
        }
    }
    if (save) {
        try {
            localStorage.setItem('mm_inGameZoom', currentInGameZoom);
        } catch (e) {}
    }

    const scaleVal = currentInGameZoom / 100;

    // A) Dış modal konteynerleri 1:1 standart kalır
    const gameModal = _getDom('gameModal');
    if (gameModal) gameModal.style.zoom = '1';

    const amiralContent = _getDom('amiralBattiModalContent');
    if (amiralContent) amiralContent.style.zoom = '1';

    const xoxContent = _getDom('xoxModalContent');
    if (xoxContent) xoxContent.style.zoom = '1';

    const chessContent = _getDom('chessModalContent');
    if (chessContent) chessContent.style.zoom = '1';

    const bjContainer = document.querySelector('.blackjack-table-container');
    if (bjContainer) bjContainer.style.zoom = '1';

    const rouletteContainer = document.querySelector('.roulette-table-container');
    if (rouletteContainer) rouletteContainer.style.zoom = '1';

    // B) Zoom değeri yalnızca oyun içerik gövdelerine uygulanır
    const gameBody = _getDom('gameModalBody');
    if (gameBody) gameBody.style.zoom = scaleVal;

    const bjBody = _getDom('bjModalBody') || document.querySelector('.bj-felt-table');
    if (bjBody) bjBody.style.zoom = scaleVal;

    const rouletteBody = _getDom('rouletteModalBody') || document.querySelector('.roulette-main-area');
    if (rouletteBody) rouletteBody.style.zoom = scaleVal;

    const slotBody = _getDom('slotModalBody') || document.querySelector('.slot-body');
    if (slotBody) slotBody.style.zoom = scaleVal;

    const xoxBody = _getDom('xoxModalBody');
    if (xoxBody) xoxBody.style.zoom = scaleVal;

    const amiralBody = _getDom('amiralModalBody');
    if (amiralBody) amiralBody.style.zoom = scaleVal;

    const chessBody = _getDom('chessModalBody');
    if (chessBody) chessBody.style.zoom = scaleVal;

    document.querySelectorAll('.ig-zoom-badge').forEach(badge => {
        badge.textContent = currentInGameZoom + '%';
    });
};

window.stepInGameZoom = function (delta) {
    window.applyInGameZoom(currentInGameZoom + delta);
};

window.resetInGameZoom = function () {
    window.applyInGameZoom(100);
};

document.addEventListener('click', (e) => {
    const dropdown = _getDom('placesDropdownMenu');
    const btn = _getDom('placesDropdownBtn');
    if (dropdown && (dropdown.style.display === 'flex' || dropdown.classList.contains('active'))) {
        if (!dropdown.contains(e.target) && e.target !== btn && !btn?.contains(e.target)) {
            dropdown.style.display = 'none';
            dropdown.classList.remove('active');
            const arrow = _getDom('placesArrow');
            if (arrow) arrow.style.transform = 'rotate(0deg)';
        }
    }

    const socialDropdown = _getDom('socialDropdownMenu');
    const socialBtn = _getDom('socialDropdownBtn');
    if (socialDropdown && (socialDropdown.style.display === 'flex' || socialDropdown.classList.contains('active'))) {
        if (!socialDropdown.contains(e.target) && e.target !== socialBtn && !socialBtn?.contains(e.target)) {
            _closeHudDropdown('socialDropdownMenu', 'socialArrow');
        }
    }

    const zoomDropdown = _getDom('zoomDropdownMenu');
    const zoomBtn = _getDom('zoomDropdownBtn');
    if (zoomDropdown && (zoomDropdown.style.display === 'flex' || zoomDropdown.classList.contains('active'))) {
        if (!zoomDropdown.contains(e.target) && e.target !== zoomBtn && !zoomBtn?.contains(e.target)) {
            zoomDropdown.style.display = 'none';
            zoomDropdown.classList.remove('active');
            const arrow = _getDom('zoomArrow');
            if (arrow) arrow.style.transform = 'rotate(0deg)';
        }
    }
});

let _shellResizeTimer = null;
window.addEventListener('resize', () => {
    clearTimeout(_shellResizeTimer);
    _shellResizeTimer = setTimeout(() => {
        // Dokunmatik cihazda klavye açılınca da resize gelir; o sırada sahneyi küçültme.
        const el = document.activeElement;
        const isTyping = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
        if (isTyping && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
            window.applyGameZoom(currentGameZoom, false);
        } else {
            window.syncGameZoom();
        }
    }, 120);
});
