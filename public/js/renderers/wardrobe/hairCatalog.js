// public/js/renderers/wardrobe/hairCatalog.js
// Evrensel, avatardan bağımsız veri tabanlı saç kataloğu.
// Her saç modeli sabit piksel yerine kafa sözleşmesinin (rig.head: rx, ry, botY, sway)
// oranlarına göre tanımlanır; K4C ve gelecekteki tüm avatarlara otomatik oturur.
(function (global) {
    'use strict';

    const HAIRS = {
        hair_fade_quiff: {
            id: 'hair_fade_quiff',
            name: 'Modern Fade & Tepe',
            style: 'fade_quiff',
            color: '#231c18',
            crownLift: 0.30,       // üst hacim yüksekliği (ry oranı)
            crownWidth: 1.04,      // üst genişlik (rx oranı)
            fadeSides: true,       // yanlarda kısa fade / undercut geçişi
            bangStyle: 'quiff',    // yukarı-yana taranmış dalgalı perçem
            sideLocks: 0.0,        // yan uzun tutam yok
            backLength: 0.0,       // arka uzun saç yok
            tuftCount: 3,          // üstte katmanlı hacim tutamları
            gloss: 0.18
        },
        hair_wolf_messy: {
            id: 'hair_wolf_messy',
            name: 'Katlı Wolf Cut',
            style: 'wolf_messy',
            color: '#3a2419',
            crownLift: 0.24,
            crownWidth: 1.12,
            fadeSides: false,
            bangStyle: 'textured', // alında doğal, gözleri kapatmayan parçalı tutamlar
            sideLocks: 0.72,       // çene/kulak hizasında yüzü çerçeveleyen yan tutamlar
            backLength: 0.56,      // enseden omuza inen katlı arka tutamlar
            tuftCount: 4,
            gloss: 0.16
        },
        hair_long_waves: {
            id: 'hair_long_waves',
            name: 'Uzun Dalgalı',
            style: 'long_waves',
            color: '#2d1c16',
            crownLift: 0.18,
            crownWidth: 1.11,
            fadeSides: false,
            bangStyle: 'curtain',  // ortadan ayrık yumuşak perde perçem
            sideLocks: 0.96,       // çeneyi saran uzun yan tutamlar
            backLength: 1.28,      // sırta dökülen uzun dalgalı saç (yürürken sallanır)
            tuftCount: 2,
            gloss: 0.20
        }
    };

    global.HairCatalog = {
        hairs: HAIRS,
        resolve(id, colorOverride) {
            if (!id || id === 'none') return null;
            const base = HAIRS[id];
            if (!base) return null;
            if (!colorOverride) return base;
            return Object.assign({}, base, { color: colorOverride });
        }
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = global.HairCatalog;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
