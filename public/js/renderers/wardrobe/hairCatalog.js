// public/js/renderers/wardrobe/hairCatalog.js
// Evrensel, avatardan bağımsız veri tabanlı saç kataloğu (Universal Head Contract v2).
// Oyundaki TÜM 26 saç modelini (K4C + Klasik + K2 + Berber) kafa oranlarıyla (rx, ry, botY, sway)
// tanımlar; K4C ve gelecekteki tüm karakterlere (K5/K6) otomatik oturur ve tüm berber boyalarını destekler.
(function (global) {
    'use strict';

    const HAIRS = {
        // --- K4C Başlangıç Saçları ---
        hair_fade_quiff: { id: 'hair_fade_quiff', name: 'Modern Fade & Tepe', style: 'fade_quiff', color: '#231c18', crownLift: 0.30, crownWidth: 1.04, fadeSides: true,  bangStyle: 'quiff',    sideLocks: 0.0,  backLength: 0.0,  tuftCount: 3, gloss: 0.18 },
        hair_wolf_messy: { id: 'hair_wolf_messy', name: 'Katlı Wolf Cut',     style: 'wolf_messy', color: '#3a2419', crownLift: 0.24, crownWidth: 1.12, fadeSides: false, bangStyle: 'textured', sideLocks: 0.72, backLength: 0.56, tuftCount: 4, gloss: 0.16 },
        hair_long_waves: { id: 'hair_long_waves', name: 'Uzun Dalgalı',       style: 'long_waves', color: '#2d1c16', crownLift: 0.18, crownWidth: 1.11, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.96, backLength: 1.28, tuftCount: 2, gloss: 0.20 },

        // --- Klasik Mağaza & Berber Saçları (11) ---
        hair_long:           { id: 'hair_long',           name: 'Uzun Düz Saç',        style: 'long_waves', color: '#3e2723', crownLift: 0.15, crownWidth: 1.09, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.94, backLength: 1.32, tuftCount: 2, gloss: 0.20 },
        hair_wavy:           { id: 'hair_wavy',           name: 'Dalgalı Saç',         style: 'long_waves', color: '#4e342e', crownLift: 0.20, crownWidth: 1.12, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.90, backLength: 1.18, tuftCount: 3, gloss: 0.22 },
        hair_ponytail:       { id: 'hair_ponytail',       name: 'At Kuyruğu',          style: 'long_waves', color: '#3e2723', crownLift: 0.20, crownWidth: 1.06, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.32, backLength: 1.05, tuftCount: 2, gloss: 0.18 },
        hair_braids:         { id: 'hair_braids',         name: 'Örgülü Saç',          style: 'long_waves', color: '#5d4037', crownLift: 0.18, crownWidth: 1.08, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.72, backLength: 0.85, tuftCount: 2, gloss: 0.16, twinTails: true },
        hair_bob:            { id: 'hair_bob',            name: 'Küt Kesim Saç',       style: 'wolf_messy', color: '#3e2723', crownLift: 0.16, crownWidth: 1.10, fadeSides: false, bangStyle: 'textured', sideLocks: 0.86, backLength: 0.42, tuftCount: 2, gloss: 0.20 },
        hair_hijab:          { id: 'hair_hijab',          name: 'Şık Başörtüsü',       style: 'long_waves', color: '#1e293b', crownLift: 0.16, crownWidth: 1.12, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.90, backLength: 0.78, tuftCount: 1, gloss: 0.12, hijab: true },
        hair_blonde_curls:   { id: 'hair_blonde_curls',   name: 'Altın Bukleli',       style: 'long_waves', color: '#facc15', crownLift: 0.22, crownWidth: 1.14, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.96, backLength: 1.30, tuftCount: 3, gloss: 0.24 },
        hair_bun_chopsticks: { id: 'hair_bun_chopsticks', name: 'Topuz & Toka',        style: 'long_waves', color: '#3e2723', crownLift: 0.18, crownWidth: 1.06, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.42, backLength: 0.15, tuftCount: 2, gloss: 0.18, topBun: true, chopsticks: true },
        hair_redhead_wavy:   { id: 'hair_redhead_wavy',   name: 'Kızıl Dalgalı',       style: 'long_waves', color: '#dc2626', crownLift: 0.20, crownWidth: 1.13, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.94, backLength: 1.24, tuftCount: 3, gloss: 0.22 },
        hair_pigtails_ribbon:{ id: 'hair_pigtails_ribbon',name: 'Kurdeleli İkili Saç', style: 'long_waves', color: '#3e2723', crownLift: 0.18, crownWidth: 1.08, fadeSides: false, bangStyle: 'textured', sideLocks: 0.45, backLength: 0.25, tuftCount: 2, gloss: 0.18, twinTails: true, ribbonColor: '#ec4899' },
        hair_curly_brown:    { id: 'hair_curly_brown',    name: 'Kıvırcık Kahve',      style: 'wolf_messy', color: '#92400e', crownLift: 0.34, crownWidth: 1.18, fadeSides: false, bangStyle: 'textured', sideLocks: 0.70, backLength: 0.58, tuftCount: 5, gloss: 0.14 },

        // --- K2 Mağaza & Berber Saçları (12) ---
        hair_k2_fade_pompadour:  { id: 'hair_k2_fade_pompadour',  name: 'Modern Fade Pompadour', style: 'fade_quiff', color: '#26150b', crownLift: 0.34, crownWidth: 1.06, fadeSides: true,  bangStyle: 'quiff',    sideLocks: 0.0,  backLength: 0.0,  tuftCount: 3, gloss: 0.20 },
        hair_k2_anime_spiky:     { id: 'hair_k2_anime_spiky',     name: 'Anime Dikenli Saç',     style: 'wolf_messy', color: '#26150b', crownLift: 0.36, crownWidth: 1.15, fadeSides: false, bangStyle: 'textured', sideLocks: 0.52, backLength: 0.42, tuftCount: 5, gloss: 0.18 },
        hair_k2_twin_tails:      { id: 'hair_k2_twin_tails',      name: 'İkili Yandan Kuyruk',   style: 'long_waves', color: '#26150b', crownLift: 0.18, crownWidth: 1.08, fadeSides: false, bangStyle: 'textured', sideLocks: 0.55, backLength: 0.30, tuftCount: 2, gloss: 0.20, twinTails: true, ribbonColor: '#f43f5e' },
        hair_k2_wavy_shoulder:   { id: 'hair_k2_wavy_shoulder',   name: 'Dalgalı Omuz Saçı',     style: 'long_waves', color: '#26150b', crownLift: 0.18, crownWidth: 1.11, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.88, backLength: 0.86, tuftCount: 3, gloss: 0.20 },
        hair_k2_hime_cut:        { id: 'hair_k2_hime_cut',        name: 'Gotik Hime Cut',        style: 'long_waves', color: '#18181b', crownLift: 0.16, crownWidth: 1.10, fadeSides: false, bangStyle: 'textured', sideLocks: 0.98, backLength: 1.32, tuftCount: 2, gloss: 0.22 },
        hair_k2_ponytail:        { id: 'hair_k2_ponytail',        name: 'Yüksek At Kuyruğu',     style: 'long_waves', color: '#26150b', crownLift: 0.22, crownWidth: 1.06, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.38, backLength: 1.12, tuftCount: 2, gloss: 0.20 },
        hair_k2_messy_bun:       { id: 'hair_k2_messy_bun',       name: 'Dağınık Sokak Topuzu',  style: 'wolf_messy', color: '#26150b', crownLift: 0.20, crownWidth: 1.08, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.52, backLength: 0.18, tuftCount: 3, gloss: 0.18, topBun: true },
        hair_k2_curtain_bangs:   { id: 'hair_k2_curtain_bangs',   name: 'Perde Kâküllü Dalgalı', style: 'long_waves', color: '#26150b', crownLift: 0.20, crownWidth: 1.12, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.85, backLength: 1.08, tuftCount: 3, gloss: 0.20 },
        hair_k2_french_bob:      { id: 'hair_k2_french_bob',      name: 'Fransız Bob & Kâkül',   style: 'wolf_messy', color: '#26150b', crownLift: 0.17, crownWidth: 1.10, fadeSides: false, bangStyle: 'textured', sideLocks: 0.84, backLength: 0.44, tuftCount: 2, gloss: 0.20 },
        hair_k2_layered_blowout: { id: 'hair_k2_layered_blowout', name: 'Hacimli Katlı Fön',     style: 'long_waves', color: '#26150b', crownLift: 0.26, crownWidth: 1.16, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.96, backLength: 1.24, tuftCount: 3, gloss: 0.24 },
        hair_k2_half_up_braid:   { id: 'hair_k2_half_up_braid',   name: 'Bohem Yarım Örgü',      style: 'long_waves', color: '#26150b', crownLift: 0.22, crownWidth: 1.12, fadeSides: false, bangStyle: 'curtain',  sideLocks: 0.82, backLength: 1.16, tuftCount: 3, gloss: 0.20 },
        hair_k2_flaming_fire:    { id: 'hair_k2_flaming_fire',    name: 'Alev Alan Yanan Saç',   style: 'wolf_messy', color: '#f97316', crownLift: 0.34, crownWidth: 1.14, fadeSides: false, bangStyle: 'quiff',    sideLocks: 0.40, backLength: 0.36, tuftCount: 5, gloss: 0.26, flaming: true }
    };

    global.HairCatalog = {
        hairs: HAIRS,
        resolve(id, colorOverride) {
            if (!id || id === 'none') return null;
            let key = String(id);
            if (key.startsWith('hair_hair_')) key = key.slice(5);
            const base = HAIRS[key];
            if (!base) return null;
            const col = (colorOverride && colorOverride !== 'original' && colorOverride !== 'none' && typeof colorOverride === 'string' && colorOverride.startsWith('#'))
                ? colorOverride
                : null;
            if (!col) return base;
            return Object.assign({}, base, { color: col });
        }
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = global.HairCatalog;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
