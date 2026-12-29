// public/js/core/appCore.js - Merkezi İstemci Mimari Çekirdeği (DOMCache, AppEvents & ClientRoomRegistry)
(function () {
    // 1. O(1) DOM Referans Önbelleği (5.000+ satırlık DOM ağacında tekrarlı getElementById aramalarını sıfırlar)
    const _domMap = new Map();
    const DOMCache = {
        get(id) {
            if (!id) return null;
            const cached = _domMap.get(id);
            if (cached && cached.isConnected) {
                return cached;
            }
            const el = document.getElementById(id);
            if (el) {
                _domMap.set(id, el);
            } else {
                _domMap.delete(id);
            }
            return el;
        },
        invalidate(id) {
            if (id) _domMap.delete(id);
        },
        clear() {
            _domMap.clear();
        }
    };

    // 2. İstemci Yaşam Döngüsü Olay Veri Yolu (Pub/Sub Event Bus)
    const _listeners = new Map();
    const AppEvents = {
        on(event, fn) {
            if (!event || typeof fn !== 'function') return () => {};
            if (!_listeners.has(event)) _listeners.set(event, new Set());
            _listeners.get(event).add(fn);
            return () => this.off(event, fn);
        },
        off(event, fn) {
            const set = _listeners.get(event);
            if (set) set.delete(fn);
        },
        emit(event, payload) {
            const set = _listeners.get(event);
            if (!set || set.size === 0) return;
            for (const fn of set) {
                try {
                    fn(payload);
                } catch (err) {
                    console.error(`[AppEvents] '${event}' dinleyici hatası:`, err);
                }
            }
        }
    };

    // 3. Geniş Ekran (1000x625) Oda Kayıt Defteri (RoomManifest tek kaynağından beslenir)
    const FALLBACK_WIDE = new Set([
        'star_caddesi', 'meydanv2', 'meydan_neon', 'dostlar_kiraathanesi', 'sahilv2',
        'kafe', 'sahil_yolu', 'cadde2', 'mine_cave', 'vip_club', 'optik', 'optika',
        'botanic_shop', 'kultur_merkezi_lobi', 'kultur_merkezi_sahne', 'kultur_merkezi_kulis',
        'kultur_merkezi_sinema', 'avm_kat1', 'avm_kat2', 'pet_shop'
    ]);

    const ClientRoomRegistry = {
        isWideScreenRoom(roomName) {
            if (window.RoomManifest && typeof window.RoomManifest.isWideScreenRoom === 'function') {
                return window.RoomManifest.isWideScreenRoom(roomName);
            }
            if (!roomName || typeof roomName !== 'string') return false;
            return FALLBACK_WIDE.has(roomName) || roomName.startsWith('avm_magaza_') || roomName.startsWith('house_');
        }
    };

    // 4. Evrensel Sürüklenebilir Modal Yardımcı Motoru (Masaüstü + Mobil Dokunmatik & Viewport Clamping)
    function makeModalDraggable(modal, header) {
        const modalEl = typeof modal === 'string' ? DOMCache.get(modal) : modal;
        const headerEl = typeof header === 'string' ? DOMCache.get(header) : header;
        if (!modalEl || !headerEl || modalEl._draggableInit) return;
        modalEl._draggableInit = true;

        let isDragging = false;
        let startX = 0, startY = 0;
        let initialLeft = 0, initialTop = 0;
        let hasMoved = false;

        function startDrag(clientX, clientY, target) {
            if (!modalEl) return false;
            if (target && (target.tagName === 'BUTTON' || target.closest('button') || target.closest('.in-game-zoom-ctrl') || target.closest('.game-window-controls') || target.closest('.close-btn'))) {
                return false;
            }
            isDragging = true;
            hasMoved = false;
            startX = clientX;
            startY = clientY;

            const rect = modalEl.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;
            return true;
        }

        function moveDrag(clientX, clientY) {
            if (!isDragging || !modalEl) return;
            const dist = Math.hypot(clientX - startX, clientY - startY);
            if (dist > 3 && !hasMoved) {
                hasMoved = true;
                modalEl.style.animation = 'none';
                modalEl.style.transform = 'none';
                modalEl.style.margin = '0';
                modalEl.style.left = initialLeft + 'px';
                modalEl.style.top = initialTop + 'px';
                modalEl.style.right = 'auto';
                modalEl.style.bottom = 'auto';
            }
            if (!hasMoved) return;

            const dx = clientX - startX;
            const dy = clientY - startY;
            let newLeft = initialLeft + dx;
            let newTop = initialTop + dy;

            const modalW = modalEl.offsetWidth || 400;
            const maxL = Math.max(10, window.innerWidth - 60);
            const minL = Math.min(10, 10 - modalW + 80);
            const maxT = Math.max(10, window.innerHeight - 44);
            newLeft = Math.max(minL, Math.min(newLeft, maxL));
            newTop = Math.max(5, Math.min(newTop, maxT));

            modalEl.style.left = newLeft + 'px';
            modalEl.style.top = newTop + 'px';
            if (modalEl.style.right) modalEl.style.right = 'auto';
        }

        function endDrag() {
            isDragging = false;
            hasMoved = false;
        }

        headerEl.addEventListener('mousedown', (e) => {
            if (startDrag(e.clientX, e.clientY, e.target)) {
                e.preventDefault();
            }
        });
        document.addEventListener('mousemove', (e) => {
            if (isDragging) moveDrag(e.clientX, e.clientY);
        });
        document.addEventListener('mouseup', endDrag);

        headerEl.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches.length === 1) {
                startDrag(e.touches[0].clientX, e.touches[0].clientY, e.target);
            }
        }, { passive: true });
        document.addEventListener('touchmove', (e) => {
            if (isDragging && e.touches && e.touches.length === 1) {
                if (hasMoved && e.cancelable) e.preventDefault();
                moveDrag(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: false });
        document.addEventListener('touchend', endDrag);
        document.addEventListener('touchcancel', endDrag);
    }

    // Arama kutuları için sadeleştirme: "İzbandut" / "izbandut", "Çay" / "cay" aynı sayılır
    window.foldSearchText = function (text) {
        return String(text || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim();
    };

    // 5. Paylaşımlı XSS Kaçış (Escape) & Standart Hata/Bildirim Yardımcıları
    function escapeHtml(str) {
        return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[ch]));
    }

    function showGameError(msg) {
        const text = String(msg || 'Bir hata oluştu.');
        if (typeof window.showSocialNotificationToast === 'function') {
            window.showSocialNotificationToast('⚠️', 'Uyarı', text);
        } else if (typeof window.showFloatingToast === 'function') {
            window.showFloatingToast('⚠️ ' + text);
        } else if (typeof window.showInGameAlert === 'function') {
            window.showInGameAlert(text, 'Uyarı', '⚠️');
        }
    }

    function showToast(msg, type = 'info') {
        const text = String(msg || '');
        if (!text) return;
        const icon = type === 'error' ? '⚠️' : (type === 'success' ? '✅' : 'ℹ️');
        if (typeof window.showFloatingToast === 'function') {
            window.showFloatingToast(text);
        } else if (typeof window.showSocialNotificationToast === 'function') {
            window.showSocialNotificationToast(icon, type === 'error' ? 'Hata' : 'Bilgi', text);
        }
    }

    window.DOMCache = DOMCache;
    window.AppEvents = AppEvents;
    window.ClientRoomRegistry = ClientRoomRegistry;
    window.makeModalDraggable = makeModalDraggable;
    window.escapeHtml = escapeHtml;
    window.showGameError = showGameError;
    if (typeof window.showToast !== 'function') window.showToast = showToast;
})();
