// public/js/core/viewportZoomUI.js - Mekanlar Açılır Menüsü ve Ekran / Oyun İçi (Modal) Zoom Yöneticisi
// Yakınlaştırma: %100 = sahne ekranı tam kaplar (js/bazaar/bazaarLayout.js). Eski 'mm_canvasZoom' piksel
// genişliğine göreydi, anlamı değiştiği için yeni anahtar kullanılır.
const ZOOM_KEY = 'mm_sceneZoom';
const ZOOM_MIN = 70, ZOOM_MAX = 200;
let currentGameZoom = 100;
try {
    const parsed = parseInt(localStorage.getItem(ZOOM_KEY), 10);
    if (!isNaN(parsed) && parsed >= ZOOM_MIN && parsed <= ZOOM_MAX) currentGameZoom = parsed;
} catch (e) {}
window.currentGameZoom = currentGameZoom;

function _getDom(id) {
    return window.DOMCache ? window.DOMCache.get(id) : document.getElementById(id);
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
    if (place === 'housing_portal') {
        if (typeof openHousingPortalModal === 'function') openHousingPortalModal();
        return;
    }
    if (typeof changeRoom === 'function') {
        changeRoom(place);
    }
};

// 🔍 SAHNE YAKINLAŞTIRMA
window.syncGameZoom = function () {
    window.applyGameZoom(currentGameZoom, false);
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
    const num = parseInt(zoomPercent, 10);
    if (!isNaN(num)) {
        currentGameZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, num));
        window.currentGameZoom = currentGameZoom;
    }
    if (save) {
        try { localStorage.setItem(ZOOM_KEY, currentGameZoom); } catch (e) {}
    }
    if (window.BazaarLayout) window.BazaarLayout.snap();
    syncZoomUI();
};

window.stepZoom = function (delta) {
    window.applyGameZoom(currentGameZoom + delta);
};

window.handleZoomSliderInput = function (val) {
    window.applyGameZoom(val);
};

// Ayarlar'daki "Ekrana Sığdır": sahnenin ekranı tam kapladığı %100'e döner
window.fitZoomToScreen = function () {
    window.applyGameZoom(100);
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
        // Kartlardaki süzgeç/yenileme düğmeleri tıklanınca yeniden çizilir; o yüzden isConnected de sorulur
        if (e.target.isConnected && !dropdown.contains(e.target) && e.target !== btn && !btn?.contains(e.target)) {
            _closeHudDropdown('placesDropdownMenu');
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
