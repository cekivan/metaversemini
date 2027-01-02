// public/js/renderers/k4c/k4cBridge.js — K4C karakterini oyuna bağlar (K4C'nin kendi dosyalarına dokunmaz)
// Çizim dosyaları yalnızca bir K4C görününce ya da Dolabım açılınca yüklenir; o ana kadar 2. Karakter çizilir.
// Parça listesi sunucudaki src/config/avatarModels.js ile aynı olmalı.
(function () {
    'use strict';

    const V = '?v=20270102_perf2';
    const FILES = [
        'js/renderers/k4c/karakter4cRenderer.js', 'js/renderers/k4c/k4cItems.js'
    ];

    // Dolabım sekmesi → avatar.k4c alanı
    const SLOT = { hats: 'hat', hair: 'hair', tshirts: 'shirt', pants: 'pants', shoes: 'shoes' };
    const ITEMS = {
        hats: [['k4c_hat_beanie', 'Bere', '🧶']],
        hair: [['hair_fade_quiff', 'Modern Fade', '💇‍♂️'], ['hair_wolf_messy', 'Katlı Wolf Cut', '💇'], ['hair_long_waves', 'Uzun Dalgalı', '💇‍♀️'], ['k4c_hair_swoop', 'Kısa Dalga', '👦'], ['k4c_hair_bob', 'Küt Kesim', '👩‍🦰'], ['k4c_hair_pony', 'At Kuyruğu', '👱‍♀️']],
        tshirts: [['tee_street_04', 'Sokak Tişörtü 04', '👕'], ['hoodie_urban', 'Urban Hoodie', '🧥'], ['crop_sport', 'Spor Crop', '🎽'], ['shirt_classic', 'Klasik Gömlek', '👔'], ['jacket_bomber', 'Bomber Ceket', '🧥']],
        pants: [['pants_cargo', 'Kargo Pantolon', '👖'], ['jeans_classic', 'Klasik Kot', '👖'], ['shorts_street', 'Sokak Şortu', '🩳'], ['skirt_pleated', 'Pilili Etek', '👗']],
        shoes: [['sneaker_street', 'Street Sneaker', '👟'], ['sneaker_runner', 'Sport Runner', '👟'], ['boot_urban', 'Urban Bot', '🥾']]
    };

    let loading = null;
    const ready = () => !!(window.Karakter4CRenderer && window.K4CItems && window.GarmentEngine && window.HairEngine);

    function load() {
        if (ready()) return Promise.resolve(true);
        if (!window.LazyLoader || typeof window.LazyLoader.loadScript !== 'function') {
            return Promise.resolve(false);
        }
        if (!loading) {
            loading = (async () => {
                try {
                    for (const f of FILES) await window.LazyLoader.loadScript(f + V);
                } finally {
                    loading = null;
                }
                return ready();
            })();
        }
        return loading;
    }

    const isK4C = (av) => !!av && av.model === 'k4c';

    function defaults(isFemale) {
        return isFemale
            ? { hair: 'hair_long_waves', hat: 'none', shirt: 'shirt_classic', pants: 'skirt_pleated', shoes: 'boot_urban' }
            : { hair: 'hair_fade_quiff', hat: 'none', shirt: 'tee_street_04', pants: 'pants_cargo', shoes: 'sneaker_street' };
    }

    const on = (v) => (v && v !== 'none') ? v : '';
    const tint = (v) => (v && v !== 'original' && v !== 'none' && typeof v === 'string' && v.startsWith('#')) ? v : null;
    const figures = new WeakMap(); // her karede yeni nesne üretmemek için oyuncu başına bir kopya

    // Duran/AFK uzak K4C oyuncuları için sınırlı LRU offscreen sprite önbelleği:
    // Kalabalık odada (10-50 oyuncu) sabit duran karakterleri her kare yeniden çizmek yerine
    // ~160ms aralıkla kademeli yeniler; yürüyüş, emote, konuşma veya kendi karakteri daima canlı 60 FPS çizilir.
    const SPRITE_W = 96;
    const SPRITE_H = 108;
    const SPRITE_OX = 48;
    const SPRITE_OY = 68;
    const IDLE_REFRESH_MS = 160;
    const MAX_IDLE_SPRITES = 48;
    const idleSpriteCache = new Map(); // id -> { canvas, ctx, key, dpr, drawnAt, relAnchors }
    const freeSpritePool = [];

    function _hashId(str) {
        let h = 17;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x7fffffff;
        return h;
    }

    function _acquireSprite(dpr) {
        const entry = freeSpritePool.pop() || {
            canvas: document.createElement('canvas'),
            ctx: null,
            key: '',
            dpr: 0,
            drawnAt: 0,
            relAnchors: null
        };
        if (!entry.ctx) entry.ctx = entry.canvas.getContext('2d');
        const pw = Math.round(SPRITE_W * dpr);
        const ph = Math.round(SPRITE_H * dpr);
        if (entry.canvas.width !== pw || entry.canvas.height !== ph) {
            entry.canvas.width = pw;
            entry.canvas.height = ph;
        }
        entry.dpr = dpr;
        return entry;
    }

    function evict(id) {
        if (!id) return;
        const entry = idleSpriteCache.get(id);
        if (entry) {
            idleSpriteCache.delete(id);
            if (freeSpritePool.length < MAX_IDLE_SPRITES) freeSpritePool.push(entry);
        }
        if (window.Karakter4CRenderer && typeof window.Karakter4CRenderer.evict === 'function') {
            window.Karakter4CRenderer.evict(id);
        }
    }

    function clearCache() {
        for (const entry of idleSpriteCache.values()) {
            if (freeSpritePool.length < MAX_IDLE_SPRITES) freeSpritePool.push(entry);
        }
        idleSpriteCache.clear();
    }

    function _snapshotRelativeAnchors(anchors) {
        if (!anchors) return null;
        const rel = {};
        for (const k in anchors) {
            const pt = anchors[k];
            if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') {
                rel[k] = { x: pt.x - SPRITE_OX, y: pt.y - SPRITE_OY };
            }
        }
        return rel;
    }

    function _applyRelativeAnchors(rel, x, y, target) {
        if (!rel) return null;
        const out = target || {};
        for (const k in rel) {
            const r = rel[k];
            if (!out[k]) out[k] = { x: x + r.x, y: y + r.y };
            else { out[k].x = x + r.x; out[k].y = y + r.y; }
        }
        return out;
    }

    function _isIdleCacheable(p, isMoving, isPreview) {
        if (isPreview || isMoving || !p || !p.id) return false;
        if (window.myId && p.id === window.myId) return false;
        if (p.isTalking || p.isSprinting) return false;
        const act = p.action;
        if (act && act !== 'sitting' && act !== 'sit_floor' && act !== 'afk') return false;
        return typeof document !== 'undefined';
    }

    function _makeIdleKey(f, facing, isSitting, dpr) {
        return `${dpr}|${facing}|${isSitting ? 1 : 0}|${f.gender}|${f.skinColor}|${f.expression || ''}|${f.action || ''}|${f.outfit || ''}|${f.outfitColor || ''}|${f.hair}|${f.hairColor || ''}|${f.hat}|${f.hatColor || ''}|${f.face}|${f.faceColor || ''}|${f.top}|${f.topColor || ''}|${f.bottom}|${f.bottomColor || ''}|${f.shoes}|${f.shoesColor || ''}`;
    }

    function draw(ctx, x, y, p, facing, isSitting, legSwing, cycle, isMoving, isPreview) {
        const fem = p.gender === 'female' || p.isFemale === true;
        if (!ready()) {
            load();
            if (typeof Karakter2Renderer === 'undefined') return false;
            Karakter2Renderer.draw(ctx, x, y, {
                id: p.id, gender: p.gender, isFemale: fem, skinColor: p.skinColor, model: 'karakter_2', heldItem: 'none', hat: 'none', face: 'none',
                hair: fem ? 'hair_k2_wavy_shoulder' : 'hair_k2_fade_pompadour', shirt: 'k2_cyber_street', pants: 'pants_k2_tactical_jogger', shoes: 'shoes_k2_chunky_sneaker'
            }, facing, isSitting, legSwing, cycle, isMoving, isPreview);
            return true;
        }
        const w = p.k4c || defaults(fem);
        let f = figures.get(p);
        if (!f) figures.set(p, f = {});
        f.id = p.id; f.name = p.name; f.gender = fem ? 'female' : 'male';
        f.skinColor = p.skinColor || '#ffd1a4';
        f.expression = p.expression; f.isSprinting = p.isSprinting; f.isTalking = p.isTalking; f.action = p.action;
        f.outfit = (p.outfit && p.outfit !== 'none' && !String(p.outfit).startsWith('costume_')) ? p.outfit : null;
        f.outfitColor = tint(p.outfitColor);
        f.hair = on(p.hair) || on(w.hair);
        f.hat = on(p.hat) || on(w.hat);
        f.face = on(p.face);
        f.top = on(p.shirt) || w.shirt;
        f.bottom = on(p.pants) || w.pants;
        f.shoes = on(p.shoes) || on(w.shoes);
        // Evrensel renk boyama (Berber saç boyası, Optika & gardırop renk seçimi K4C'ye doğrudan akar)
        f.hairColor = tint(p.hairColor);
        f.hatColor = tint(p.hatColor);
        f.faceColor = tint(p.faceColor);
        f.topColor = tint(p.shirtColor);
        f.bottomColor = tint(p.pantsColor);
        f.shoesColor = tint(p.shoesColor);

        const sockEng = window.SocketAttachmentEngine;
        // 1. Gövdeden önce çizilen eklentiler (ayak altı kaykay + arka açılı el eşyası / önden sırt çantası)
        if (sockEng) {
            const preSockets = p._lastAnchors || { handNear: { x: x + 7, y: y + 5 }, backPack: { x, y: y - 2 } };
            sockEng.drawUnder(ctx, x, y, p, preSockets, facing, isPreview, isMoving, isSitting, 'k4c');
        }

        let anchors = null;
        if (_isIdleCacheable(p, isMoving, isPreview)) {
            const dpr = Math.min(2, (window.SharpCanvas && typeof window.SharpCanvas.scale === 'function') ? window.SharpCanvas.scale() : 1);
            const key = _makeIdleKey(f, facing, isSitting, dpr);
            const now = Date.now();
            let entry = idleSpriteCache.get(p.id);
            const needsRedraw = !entry || entry.key !== key || entry.dpr !== dpr || (now - entry.drawnAt >= IDLE_REFRESH_MS);
            if (needsRedraw) {
                if (!entry) {
                    if (idleSpriteCache.size >= MAX_IDLE_SPRITES) {
                        const oldestId = idleSpriteCache.keys().next().value;
                        evict(oldestId);
                    }
                    entry = _acquireSprite(dpr);
                    // İlk çizimde kademeli zaman ofseti: 50 duran bot aynı karede yenilenmesin
                    entry.drawnAt = now - (_hashId(p.id) % IDLE_REFRESH_MS);
                } else {
                    const pw = Math.round(SPRITE_W * dpr);
                    const ph = Math.round(SPRITE_H * dpr);
                    if (entry.canvas.width !== pw || entry.canvas.height !== ph) {
                        entry.canvas.width = pw;
                        entry.canvas.height = ph;
                    }
                    entry.dpr = dpr;
                    entry.drawnAt = now;
                }
                entry.key = key;
                const octx = entry.ctx;
                octx.setTransform(1, 0, 0, 1, 0, 0);
                octx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
                octx.setTransform(dpr, 0, 0, dpr, 0, 0);
                const pose = Karakter4CRenderer.draw(octx, SPRITE_OX, SPRITE_OY, f, facing, isSitting, 0, 0, false, false);
                entry.relAnchors = _snapshotRelativeAnchors(pose && pose.anchors);
                idleSpriteCache.delete(p.id);
                idleSpriteCache.set(p.id, entry);
            }
            ctx.drawImage(entry.canvas, Math.round(x - SPRITE_OX), Math.round(y - SPRITE_OY), SPRITE_W, SPRITE_H);
            anchors = _applyRelativeAnchors(entry.relAnchors, x, y, p._lastAnchors);
            if (anchors) p._lastAnchors = anchors;
        } else {
            const pose = Karakter4CRenderer.draw(ctx, x, y, f, facing, isSitting, legSwing, cycle, isMoving, isPreview);
            anchors = (pose && pose.anchors) ? pose.anchors : null;
            if (anchors) p._lastAnchors = anchors;
        }

        // 2. Gövdeden sonra çizilen eklentiler (kol saati + ön/yan el eşyaları + arkadan sırt çantası)
        if (sockEng && anchors) {
            sockEng.drawOver(ctx, x, y, p, anchors, facing, isPreview, 'k4c');
        }
        return true;
    }

    window.K4CAvatar = { SLOT, ITEMS, ready, load, isK4C, defaults, draw, evict, clearCache };
})();
