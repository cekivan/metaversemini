// public/js/renderers/k4c/k4cBridge.js — K4C karakterini oyuna bağlar (K4C'nin kendi dosyalarına dokunmaz)
// Çizim dosyaları yalnızca bir K4C görününce ya da Dolabım açılınca yüklenir; o ana kadar 2. Karakter çizilir.
// Parça listesi sunucudaki src/config/avatarModels.js ile aynı olmalı.
(function () {
    'use strict';

    const V = '?v=20261229_rigv2d';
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

        const pose = Karakter4CRenderer.draw(ctx, x, y, f, facing, isSitting, legSwing, cycle, isMoving, isPreview);
        const anchors = (pose && pose.anchors) ? pose.anchors : null;
        if (anchors) p._lastAnchors = anchors;

        // 2. Gövdeden sonra çizilen eklentiler (kol saati + ön/yan el eşyaları + arkadan sırt çantası)
        if (sockEng && anchors) {
            sockEng.drawOver(ctx, x, y, p, anchors, facing, isPreview, 'k4c');
        }
        return true;
    }

    window.K4CAvatar = { SLOT, ITEMS, ready, load, isK4C, defaults, draw };
})();
