// public/js/renderers/wardrobe/garmentCatalog.js
// Evrensel, avatardan bağımsız veri tabanlı kıyafet kataloğu.
// Her parça sabit piksel yerine oransal kalıp verisi (kesim, kol oranı, boy oranı, yaka, baskı) taşır;
// standart rig sözleşmesi sunan her karaktere (K4C, gelecekteki K5/K6, uzun/kısa/geniş bedenler) otomatik uyar.
(function (global) {
    'use strict';

    const TOPS = {
        tee_street_04: {
            id: 'tee_street_04',
            name: 'Sokak Tişörtü 04',
            cut: 'tshirt',
            sleeveRatio: 0.68,     // üst kolun %68'i (kısa kol)
            sleeveEase: 0.72,      // hafif rahat/oversize kol payı
            torsoEase: 0.55,       // gövde dışına taşan hafif döküm
            hemRatio: 0.98,        // kalça hizasına kadar (0=omuz, 1=kalça)
            collar: 'crew',
            color: '#1e293b',
            accent: '#38bdf8',
            printFront: 'K4',
            printBack: '04'
        },
        hoodie_urban: {
            id: 'hoodie_urban',
            name: 'Urban Hoodie',
            cut: 'hoodie',
            sleeveRatio: 0.94,     // tam uzun kol + ribana manşet
            sleeveEase: 0.85,
            torsoEase: 0.85,
            hemRatio: 1.04,
            collar: 'hood',
            cuff: true,
            pocket: 'kangaroo',
            color: '#27272a',
            accent: '#f59e0b',
            printFront: null,
            printBack: '04'
        },
        crop_sport: {
            id: 'crop_sport',
            name: 'Spor Crop',
            cut: 'crop',
            sleeveRatio: 0.0,      // kolsuz
            sleeveEase: 0.0,
            torsoEase: 0.15,
            hemRatio: 0.38,        // göbek üstünde biter (göbek açıkta)
            collar: 'scoop',
            color: '#be123c',
            accent: '#fda4af',
            printFront: null,
            printBack: null
        },
        shirt_classic: {
            id: 'shirt_classic',
            name: 'Klasik Gömlek',
            cut: 'shirt',
            sleeveRatio: 0.92,
            sleeveEase: 0.50,
            torsoEase: 0.40,
            hemRatio: 0.96,
            collar: 'v_shirt',
            buttons: true,
            cuff: true,
            color: '#e2e8f0',
            accent: '#475569',
            printFront: null,
            printBack: null
        },
        jacket_bomber: {
            id: 'jacket_bomber',
            name: 'Bomber Ceket',
            cut: 'bomber',
            sleeveRatio: 0.94,
            sleeveEase: 0.90,
            torsoEase: 0.95,
            hemRatio: 1.00,
            collar: 'rib',
            cuff: true,
            zipper: true,
            color: '#3f4f3c',
            accent: '#ea580c',
            printFront: null,
            printBack: 'TK'
        }
    };

    const BOTTOMS = {
        pants_cargo: {
            id: 'pants_cargo',
            name: 'Kargo Pantolon',
            cut: 'pants',
            lengthRatio: 0.95,     // bileğe kadar tam boy
            ease: 0.65,
            cuff: true,
            cargoPocket: true,
            belt: true,
            color: '#273142',
            accent: '#64748b'
        },
        jeans_classic: {
            id: 'jeans_classic',
            name: 'Klasik Kot',
            cut: 'pants',
            lengthRatio: 0.97,
            ease: 0.42,
            cuff: false,
            cargoPocket: false,
            belt: true,
            seamStitch: true,
            color: '#2b5288',
            accent: '#d97706'
        },
        shorts_street: {
            id: 'shorts_street',
            name: 'Sokak Şortu',
            cut: 'shorts',
            lengthRatio: 0.56,     // dizin hemen üstünde
            ease: 0.58,
            sideStripe: true,
            belt: false,
            color: '#334155',
            accent: '#f8fafc'
        },
        skirt_pleated: {
            id: 'skirt_pleated',
            name: 'Pilili Etek',
            cut: 'skirt',
            lengthRatio: 0.62,     // uyluğun %62'si
            flare: 2.2,
            pleats: true,
            color: '#6b2140',
            accent: '#f472b6'
        }
    };

    const SHOES = {
        sneaker_street: {
            id: 'sneaker_street',
            name: 'Street Sneaker',
            cut: 'sneaker',
            color: '#dc2626',
            bodyColor: '#f8fafc',
            soleColor: '#ffffff',
            accent: '#18181b'
        },
        sneaker_runner: {
            id: 'sneaker_runner',
            name: 'Sport Runner',
            cut: 'runner',
            color: '#475569',
            bodyColor: '#cbd5e1',
            soleColor: '#f8fafc',
            accent: '#0ea5e9'
        },
        boot_urban: {
            id: 'boot_urban',
            name: 'Urban Bot',
            cut: 'boot',
            color: '#18181b',
            bodyColor: '#27272a',
            soleColor: '#09090b',
            accent: '#71717a'
        }
    };

    const PRESETS = {
        street: { name: 'Sokak Takımı', top: 'tee_street_04', bottom: 'pants_cargo', shoes: 'sneaker_street' },
        urban: { name: 'Urban Hoodie', top: 'hoodie_urban', bottom: 'jeans_classic', shoes: 'sneaker_runner' },
        sport: { name: 'Spor Kombin', top: 'crop_sport', bottom: 'shorts_street', shoes: 'sneaker_street' },
        chic: { name: 'Etek & Gömlek', top: 'shirt_classic', bottom: 'skirt_pleated', shoes: 'boot_urban' },
        bomber: { name: 'Bomber Set', top: 'jacket_bomber', bottom: 'pants_cargo', shoes: 'boot_urban' }
    };

    global.GarmentCatalog = {
        tops: TOPS,
        bottoms: BOTTOMS,
        shoes: SHOES,
        presets: PRESETS,
        resolve(slot, id, colorOverride) {
            if (!id || id === 'none') return null;
            const table = slot === 'top' ? TOPS : (slot === 'bottom' ? BOTTOMS : (slot === 'shoes' ? SHOES : null));
            const base = table && table[id];
            if (!base) return null;
            if (!colorOverride) return base;
            return Object.assign({}, base, { color: colorOverride });
        }
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = global.GarmentCatalog;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
