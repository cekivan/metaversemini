// public/js/core/hudShell.js
// Birleşik Oyun Çerçevesi (64px Sol Şerit + Sabit Üst Bar + Aktif Süreler + Canlı Avatar Portresi)

(function () {
    'use strict';

    const XP_RING_CIRCUMFERENCE = 150.8; // 2 * PI * 24

    const ROOM_LABELS = {
        sokak: 'Meydan',
        cadde: 'Cadde',
        cadde2: 'Cadde 2',
        sahil: 'Sahil',
        sahilv2: 'Sahil V2',
        sahil_yolu: 'Sahil Yolu',
        star_caddesi: 'Star Caddesi',
        meydanv2: 'Meydan V2',
        meydan_neon: 'Yeni Meydan 1',
        avm_kat1: 'AVM Kat 1',
        avm_kat2: 'AVM Kat 2',
        kafe: 'Kafe & Oyun',
        nargile: 'Nargile & 101',
        nargile_cafe: 'Nargile & 101',
        dostlar_kiraathanesi: 'Dostlar Kıraathanesi',
        emlakci: 'Emlak Ofisi',
        market: 'Market',
        mobilya_market: 'Mobilya Marketi',
        ganyan: 'Hipodrom',
        dedenin_yeri: 'Dedenin Yeri',
        vip_casino: 'VIP Casino',
        sanalika_cadde: '1. Cadde',
        pet_shop: 'Pet Shop',
        mine_cave: 'Maden Ocağı',
        vip_club: 'VIP Kulüp',
        optik: 'Optika',
        optika: 'Optika',
        botanic_shop: 'Botanik Sera',
        berber: 'Kuaför',
        kultur_merkezi_lobi: 'Kültür Merkezi',
        kultur_merkezi_sahne: 'Konser Sahnesi',
        kultur_merkezi_kulis: 'Kulis',
        kultur_merkezi_sinema: 'Sinema Salonu',
        avm_magaza_centilmen: 'Centilmen',
        avm_magaza_sneaker: 'Sneaker Lab',
        avm_magaza_kuafor: 'Kuaför Arda',
        avm_magaza_butik: 'Butik'
    };

    const maxDurations = {
        horse: 0,
        pickaxe: 0,
        swan: 0,
        invis: 0,
        jammer: 0
    };

    const STORAGE_KEY_RAIL_OPEN = 'mm_leftRailOpen';
    let lastAvatarFingerprint = '';
    let syncTimer = null;
    let isLeftRailOpen = true;

    function _el(id) {
        return window.DOMCache ? window.DOMCache.get(id) : document.getElementById(id);
    }

    function formatRoomLabel(roomId) {
        if (!roomId || typeof roomId !== 'string') return 'Meydan';
        if (ROOM_LABELS[roomId]) return ROOM_LABELS[roomId];
        if (roomId.startsWith('house_')) return 'Özel Ev';
        if (roomId.startsWith('avm_magaza_')) {
            const slug = roomId.replace('avm_magaza_', '').replace(/_/g, ' ');
            return slug.charAt(0).toUpperCase() + slug.slice(1);
        }
        return roomId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }

    function formatCountdown(totalSeconds) {
        const s = Math.max(0, Math.floor(totalSeconds));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${m}:${r < 10 ? '0' : ''}${r}`;
    }

    function parseCountdownToSeconds(str) {
        if (!str || typeof str !== 'string') return 0;
        const m = str.trim().match(/^(\d+):(\d{1,2})$/);
        if (!m) return 0;
        return (parseInt(m[1], 10) * 60) + parseInt(m[2], 10);
    }

    function getMyPlayerObj() {
        const id = (typeof myId !== 'undefined' && myId) ? myId : window.myId;
        const map = (typeof players !== 'undefined' && players) ? players : window.players;
        if (id && map && map[id]) return map[id];
        return null;
    }

    function getMyAvatarSnapshot() {
        const me = getMyPlayerObj();
        const base = (typeof myAvatar !== 'undefined' && myAvatar) ? myAvatar : (window.myAvatar || {});
        const av = Object.assign({}, base);
        if (me) {
            const fields = [
                'model', 'gender', 'skinColor', 'hair', 'hairColor', 'hat', 'hatColor',
                'face', 'faceColor', 'shirt', 'shirtColor', 'pants', 'shoes',
                'outfit', 'outfitColor', 'costume', 'costumeColor', 'color', 'anonMaskExpiresAt'
            ];
            for (let i = 0; i < fields.length; i++) {
                const k = fields[i];
                if (me[k] !== undefined && me[k] !== null) av[k] = me[k];
            }
        }
        if (window.myAnonMaskExpiresAt && !av.anonMaskExpiresAt) {
            av.anonMaskExpiresAt = window.myAnonMaskExpiresAt;
        }
        const gender = av.gender || window.myGender || 'male';
        av.gender = gender;
        av.isFemale = (gender === 'female');
        if (!av.model) av.model = (typeof window.selectedModelId === 'string' && window.selectedModelId) ? window.selectedModelId : 'karakter_2';
        if (!av.skinColor) av.skinColor = '#ffd1a4';
        if (av.model === 'karakter_2') {
            if (!av.shirt && !av.outfit) {
                av.shirt = av.isFemale ? 'top_k2_pastel_hoodie' : 'k2_cyber_street';
                av.shirtColor = av.shirt;
                av.color = av.shirt;
            }
            if (!av.pants && !av.outfit) {
                av.pants = av.isFemale ? 'pants_k2_cargo_mini' : 'pants_k2_tactical_jogger';
            }
            if (!av.shoes) av.shoes = av.isFemale ? 'shoes_k2_chunky_sneaker' : 'shoes_k2_skate_pro';
            if (!av.hair || av.hair === 'none') av.hair = av.isFemale ? 'hair_k2_hime_cut' : 'hair_k2_fade_pompadour';
        } else {
            if (!av.shirt && !av.outfit) {
                av.shirt = av.color || (av.isFemale ? 'dress_pink' : '#3b82f6');
                av.shirtColor = av.shirt;
                av.color = av.shirt;
            }
            if (!av.pants && !av.outfit) av.pants = av.isFemale ? av.skinColor : 'pants_classic_jeans';
            if (!av.shoes) av.shoes = av.isFemale ? 'flats' : 'sneakers';
        }
        return av;
    }

    function getAvatarFingerprint(av) {
        const hasMask = !!(av.anonMaskExpiresAt && Number(av.anonMaskExpiresAt) > Date.now());
        return [
            av.model, av.gender, av.skinColor, av.hair, av.hairColor,
            av.hat, av.hatColor, av.face, av.faceColor,
            av.shirt, av.shirtColor, av.outfit, av.outfitColor,
            av.costume, av.costumeColor, av.color, hasMask ? 'mask' : ''
        ].join('|');
    }

    function drawAvatarPortrait(force) {
        const canvas = _el('mmAvatarPortraitCanvas');
        if (!canvas) return;
        const av = getMyAvatarSnapshot();
        const fp = getAvatarFingerprint(av);
        if (!force && fp === lastAvatarFingerprint) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        // Yumuşak koyu portre arka planı
        const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 6, w * 0.5, h * 0.5, w * 0.55);
        bg.addColorStop(0, '#1e3a5f');
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const costumeId = av.costume || (av.outfit && typeof av.outfit === 'string' && av.outfit.startsWith('costume_') ? av.outfit : null);
        const isZombie = (typeof ZombieCostumeRenderer !== 'undefined' && ZombieCostumeRenderer.isCostume(costumeId));
        const isAnimal = !isZombie && (typeof AnimalCostumeRenderer !== 'undefined' && AnimalCostumeRenderer.isCostume(costumeId));
        const isK2 = !isZombie && !isAnimal && av.model === 'karakter_2' && typeof Karakter2Renderer !== 'undefined';

        let drew = false;
        ctx.save();
        try {
            if (isZombie) {
                ctx.translate(w / 2, h * 0.88);
                ctx.scale(1.65, 1.65);
                ZombieCostumeRenderer.draw(ctx, 0, 0, av, 'down', false, false, 0, true);
                drew = true;
            } else if (isAnimal) {
                ctx.translate(w / 2, h * 0.86);
                ctx.scale(1.55, 1.55);
                AnimalCostumeRenderer.draw(ctx, 0, 0, av, 'down', false, false, 0, true);
                drew = true;
            } else if (isK2) {
                // Karakter 2 yüz ve omuz kadrajı (headY = -17.0 -> 84x84 merkez = 42px)
                ctx.translate(w / 2, h * 0.89);
                ctx.scale(1.95, 1.95);
                Karakter2Renderer.draw(ctx, 0, 0, av, 'down', false, 0, 0, false, true);
                drew = true;
            } else if (typeof drawClassic2Avatar === 'function') {
                // Klasik model yüz ve şapka kadrajı (headY = -18.0 -> 84x84 merkez = 42px)
                ctx.translate(w / 2, h * 0.93);
                ctx.scale(2.05, 2.05);
                drawClassic2Avatar(ctx, 0, 0, av, 'down', false, 0, 0, false, true);
                drew = true;
            }
        } catch (err) {
            drew = false;
        }
        ctx.restore();

        if (!drew) {
            // Renderer henüz yüklenmediyse sade başlangıç silüeti
            ctx.fillStyle = av.skinColor || '#ffd1a4';
            ctx.beginPath();
            ctx.arc(w / 2, h * 0.44, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.ellipse(w / 2, h * 0.92, 24, 18, 0, Math.PI, 0);
            ctx.fill();
            return; // Renderer yüklendiğinde tekrar çizilsin diye fingerprint kaydetme
        }

        lastAvatarFingerprint = fp;
    }

    function syncRoomInfo() {
        const roomNameEl = _el('mmCurrentRoomName');
        const roomCountEl = _el('mmCurrentRoomCount');
        const room = (typeof currentRoom !== 'undefined' && currentRoom) ? currentRoom : window.currentRoom;
        if (roomNameEl) {
            roomNameEl.textContent = formatRoomLabel(room);
        }
        if (roomCountEl) {
            const map = (typeof players !== 'undefined' && players) ? players : window.players;
            const count = map ? Object.keys(map).length : 0;
            roomCountEl.textContent = String(Math.max(1, count));
        }
    }

    function syncLevelAndProfile() {
        const lc = window.LevelClient;
        const level = (lc && lc.currentLevel) ? Math.max(1, Number(lc.currentLevel)) : Math.max(1, Number(window.myLevel || 1));
        const progress = (lc && lc.currentProgress !== undefined) ? Math.max(0, Number(lc.currentProgress)) : 0;
        const target = (lc && lc.targetXP && lc.targetXP > 0) ? Number(lc.targetXP) : 20;
        const ratio = Math.max(0, Math.min(1, progress / target));

        const arcEl = _el('mmXpRingArc');
        if (arcEl) {
            const offset = XP_RING_CIRCUMFERENCE * (1 - ratio);
            arcEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
        }

        const badgeEl = _el('mmRailLevelBadge');
        if (badgeEl) badgeEl.textContent = String(level);

        const me = getMyPlayerObj();
        const username = (me && me.username) || window.myUsername || 'Oyuncu';
        const nameEl = _el('mmProfileTooltipName');
        const lvlEl = _el('mmProfileTooltipLevel');
        const xpEl = _el('mmProfileTooltipXp');
        if (nameEl) nameEl.textContent = username;
        if (lvlEl) lvlEl.textContent = `· Lv.${level}`;
        if (xpEl) {
            const pct = Math.round(ratio * 100);
            xpEl.textContent = `XP: ${progress} / ${target} (%${pct}) · Profili Aç`;
        }
    }

    function setBuffProgress(barId, secLeft, key) {
        const bar = _el(barId);
        if (!bar) return;
        if (secLeft > maxDurations[key]) maxDurations[key] = secLeft;
        const pct = maxDurations[key] > 0 ? Math.max(0, Math.min(100, (secLeft / maxDurations[key]) * 100)) : 0;
        bar.style.width = pct.toFixed(1) + '%';
    }

    function setSlotVisible(badgeEl, visible) {
        if (!badgeEl) return;
        const slot = badgeEl.closest('.mm-buff-slot');
        if (slot) slot.classList.toggle('mm-slot-hidden', !visible);
    }

    function syncBuffs() {
        const me = getMyPlayerObj();
        const now = Date.now();
        let activeCount = 0;

        // 1. At Kiralama (#horseMountActiveBadge — ganyan.js görünürlüğünü ve sayacı yönetir)
        const horseBadge = _el('horseMountActiveBadge');
        const horseVisible = !!(horseBadge && horseBadge.style.display !== 'none');
        setSlotVisible(horseBadge, horseVisible);
        if (horseVisible) {
            activeCount++;
            const mounted = !!(me && me.hasHorse);
            horseBadge.classList.toggle('is-dismounted', !mounted);
            const horseTip = _el('mmHorseTooltip');
            if (horseTip) {
                horseTip.textContent = mounted
                    ? 'Kiralık At (Üstündesin) · Tıkla: Attan İn'
                    : 'Kiralık At (İndin) · Tıkla: Ata Bin';
            }
            const timerEl = _el('horseMountCountdown');
            const sec = parseCountdownToSeconds(timerEl ? timerEl.textContent : '');
            setBuffProgress('mmHorseProgress', sec, 'horse');
        } else {
            maxDurations.horse = 0;
        }

        // 2. Madenci Kazması (#pickaxeTimerBadge — miningClient.js yönetir)
        const pickaxeBadge = _el('pickaxeTimerBadge');
        const pickaxeVisible = !!(pickaxeBadge && pickaxeBadge.style.display !== 'none');
        setSlotVisible(pickaxeBadge, pickaxeVisible);
        if (pickaxeVisible) {
            activeCount++;
            const timerEl = _el('pickaxeTimerText');
            const sec = parseCountdownToSeconds(timerEl ? timerEl.textContent : '');
            setBuffProgress('mmPickaxeProgress', sec, 'pickaxe');
        } else {
            maxDurations.pickaxe = 0;
        }

        // 3. Kuğu Tekne (#mmSwanBuffBadge)
        const swanSec = (typeof window.swanBoatSecondsLeft === 'number') ? window.swanBoatSecondsLeft : 0;
        const swanBadge = _el('mmSwanBuffBadge');
        if (swanBadge) {
            const swanVisible = swanSec > 0;
            setSlotVisible(swanBadge, swanVisible);
            if (swanVisible) {
                activeCount++;
                swanBadge.style.display = 'flex';
                const ridingSwan = !!(me && me.hasSwanBoat);
                swanBadge.classList.toggle('is-dismounted', !ridingSwan);
                const swanTxt = _el('mmSwanTimerText');
                if (swanTxt) swanTxt.textContent = formatCountdown(swanSec);
                const swanTip = _el('mmSwanTooltip');
                if (swanTip) {
                    swanTip.textContent = ridingSwan
                        ? 'Kuğu Tekne (Üstündesin) · Tıkla: İn'
                        : 'Kuğu Tekne (İndin) · Tıkla: Bin';
                }
                setBuffProgress('mmSwanProgress', swanSec, 'swan');
            } else {
                swanBadge.style.display = 'none';
                maxDurations.swan = 0;
            }
        }

        // 4. Görünmezlik Kostümü (#mmInvisBuffBadge)
        const av = (typeof myAvatar !== 'undefined' && myAvatar) ? myAvatar : (window.myAvatar || null);
        const invisExp = Math.max(
            (av && av.invisibilityExpiresAt) ? Number(av.invisibilityExpiresAt) : 0,
            (me && me.invisibilityExpiresAt) ? Number(me.invisibilityExpiresAt) : 0
        );
        const invisBadge = _el('mmInvisBuffBadge');
        if (invisBadge) {
            const invisVisible = invisExp > now;
            setSlotVisible(invisBadge, invisVisible);
            if (invisVisible) {
                activeCount++;
                const sec = Math.ceil((invisExp - now) / 1000);
                invisBadge.style.display = 'flex';
                const txt = _el('mmInvisTimerText');
                if (txt) txt.textContent = formatCountdown(sec);
                setBuffProgress('mmInvisProgress', sec, 'invis');
            } else {
                invisBadge.style.display = 'none';
                maxDurations.invis = 0;
            }
        }

        // 5. Jammer (#mmJammerBuffBadge)
        const jammerExp = Number(window.myJammerExpiresAt || (me && me.jammerExpiresAt) || 0);
        const jammerBadge = _el('mmJammerBuffBadge');
        if (jammerBadge) {
            const jammerVisible = jammerExp > now;
            setSlotVisible(jammerBadge, jammerVisible);
            if (jammerVisible) {
                activeCount++;
                const sec = Math.ceil((jammerExp - now) / 1000);
                jammerBadge.style.display = 'flex';
                const txt = _el('mmJammerTimerText');
                if (txt) txt.textContent = formatCountdown(sec);
                setBuffProgress('mmJammerProgress', sec, 'jammer');
            } else {
                jammerBadge.style.display = 'none';
                maxDurations.jammer = 0;
            }
        }

        const divider = _el('mmBuffDivider');
        if (divider) {
            divider.style.display = activeCount > 0 ? 'block' : 'none';
        }
    }

    function syncDailyRewardDot() {
        const dot = _el('mmDailyRewardDot');
        const tip = _el('mmDailyTooltip');
        const toggleBtn = _el('mmRailToggleBtn');
        const status = (window.DailyRewardClient && typeof window.DailyRewardClient.getStatus === 'function')
            ? window.DailyRewardClient.getStatus()
            : null;
        const canClaim = !!(status && status.canClaim);
        if (dot) dot.style.display = canClaim ? 'block' : 'none';
        if (tip) {
            tip.textContent = canClaim ? '🎁 Günlük Ödül Hazır!' : 'Günlük Ödül';
        }
        if (toggleBtn) {
            const reqCount = Array.isArray(window.myFriendRequests) ? window.myFriendRequests.length : 0;
            toggleBtn.classList.toggle('has-alert', canClaim || reqCount > 0);
        }
    }

    function syncAll() {
        syncRoomInfo();
        syncLevelAndProfile();
        syncBuffs();
        syncDailyRewardDot();
        drawAvatarPortrait(false);
    }

    function bindInstantBuffObservers() {
        if (typeof MutationObserver === 'undefined') return;
        const targets = [_el('horseMountActiveBadge'), _el('pickaxeTimerBadge')];
        const obs = new MutationObserver(() => syncBuffs());
        targets.forEach((node) => {
            if (node) obs.observe(node, { attributes: true, attributeFilter: ['style'] });
        });
    }

    function setLeftRailOpen(open, save = true) {
        isLeftRailOpen = !!open;
        const rail = _el('mmLeftRail');
        const toggleBtn = _el('mmRailToggleBtn');
        if (rail) {
            rail.classList.toggle('is-collapsed', !isLeftRailOpen);
        }
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', isLeftRailOpen ? 'true' : 'false');
            toggleBtn.title = isLeftRailOpen ? 'Sol Menüyü Gizle' : 'Sol Menüyü Aç';
        }
        if (!isLeftRailOpen && typeof window.closeSocialMenu === 'function') {
            window.closeSocialMenu();
        }
        if (save) {
            try {
                localStorage.setItem(STORAGE_KEY_RAIL_OPEN, isLeftRailOpen ? '1' : '0');
            } catch (e) {}
        }
    }

    function toggleLeftRail() {
        setLeftRailOpen(!isLeftRailOpen, true);
    }

    function restoreLeftRailState() {
        let initialOpen = window.innerWidth > 768;
        try {
            const saved = localStorage.getItem(STORAGE_KEY_RAIL_OPEN);
            if (saved === '1') initialOpen = true;
            else if (saved === '0') initialOpen = false;
        } catch (e) {}
        setLeftRailOpen(initialOpen, false);
    }

    function init() {
        if (syncTimer) clearInterval(syncTimer);
        restoreLeftRailState();
        bindInstantBuffObservers();
        syncAll();
        // 500ms hafif senkron döngüsü (avatar yalnızca değişince yeniden çizilir)
        syncTimer = setInterval(syncAll, 500);
    }

    window.HudShell = {
        init,
        syncAll,
        toggleLeftRail,
        setLeftRailOpen,
        refreshAvatarPortrait: () => drawAvatarPortrait(true),
        formatRoomLabel
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
