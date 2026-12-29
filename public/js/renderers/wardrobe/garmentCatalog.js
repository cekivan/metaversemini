// public/js/renderers/wardrobe/garmentCatalog.js
// Evrensel, avatardan bağımsız veri tabanlı kıyafet kataloğu (Universal Rig Contract v2).
// Oyundaki TÜM üst, alt, takım/elbise, İSG yeleği ve ayakkabıları oransal kalıp tarifleriyle tanımlar;
// standart rig sözleşmesi sunan her karaktere (K4C, gelecekteki K5/K6, uzun/kısa/chibi) otomatik uyar.
(function (global) {
    'use strict';

    const TOPS = {
        // --- K4C Başlangıç Parçaları ---
        tee_street_04: { id: 'tee_street_04', name: 'Sokak Tişörtü 04', cut: 'tshirt', sleeveRatio: 0.68, sleeveEase: 0.72, torsoEase: 0.55, hemRatio: 0.98, collar: 'crew', color: '#1e293b', accent: '#38bdf8', printFront: 'K4', printBack: '04' },
        hoodie_urban:  { id: 'hoodie_urban',  name: 'Urban Hoodie',     cut: 'hoodie', sleeveRatio: 0.94, sleeveEase: 0.85, torsoEase: 0.85, hemRatio: 1.04, collar: 'hood', cuff: true, pocket: 'kangaroo', color: '#27272a', accent: '#f59e0b', printFront: null, printBack: '04' },
        crop_sport:    { id: 'crop_sport',    name: 'Spor Crop',        cut: 'crop',   sleeveRatio: 0.0,  sleeveEase: 0.0,  torsoEase: 0.15, hemRatio: 0.38, collar: 'scoop', color: '#be123c', accent: '#fda4af' },
        shirt_classic: { id: 'shirt_classic', name: 'Klasik Gömlek',    cut: 'shirt',  sleeveRatio: 0.92, sleeveEase: 0.50, torsoEase: 0.40, hemRatio: 0.96, collar: 'v_shirt', buttons: true, cuff: true, color: '#e2e8f0', accent: '#475569' },
        jacket_bomber: { id: 'jacket_bomber', name: 'Bomber Ceket',     cut: 'bomber', sleeveRatio: 0.94, sleeveEase: 0.90, torsoEase: 0.95, hemRatio: 1.00, collar: 'rib', cuff: true, zipper: true, color: '#3f4f3c', accent: '#ea580c', printBack: 'TK' },

        // --- Klasik Mağaza Üstleri ---
        polo:        { id: 'polo',        name: 'Beyaz Polo',   cut: 'shirt',  sleeveRatio: 0.62, sleeveEase: 0.45, torsoEase: 0.42, hemRatio: 0.96, collar: 'v_shirt', buttons: true, color: '#f8fafc', accent: '#1e3a8a' },
        hoodie:      { id: 'hoodie',      name: 'İndigo Hoodie',cut: 'hoodie', sleeveRatio: 0.94, sleeveEase: 0.82, torsoEase: 0.82, hemRatio: 1.02, collar: 'hood', cuff: true, pocket: 'kangaroo', color: '#6366f1', accent: '#e0e7ff' },
        leather:     { id: 'leather',     name: 'Deri Ceket',   cut: 'bomber', sleeveRatio: 0.94, sleeveEase: 0.72, torsoEase: 0.75, hemRatio: 0.98, collar: 'v_shirt', cuff: true, zipper: true, color: '#18181b', accent: '#94a3b8' },
        skirt_crop:  { id: 'skirt_crop',  name: 'Pembe Crop',   cut: 'crop',   sleeveRatio: 0.0,  sleeveEase: 0.0,  torsoEase: 0.16, hemRatio: 0.42, collar: 'scoop', color: '#f43f5e', accent: '#fda4af' },
        skirt_denim: { id: 'skirt_denim', name: 'Kot Ceket',    cut: 'bomber', sleeveRatio: 0.86, sleeveEase: 0.60, torsoEase: 0.58, hemRatio: 0.88, collar: 'v_shirt', buttons: true, cuff: true, color: '#38bdf8', accent: '#e0f2fe' },

        // --- K2 Sokak & Moda Üstleri ---
        k2_cyber_street:         { id: 'k2_cyber_street',         name: 'Cyber Street',     cut: 'tshirt', sleeveRatio: 0.72, sleeveEase: 0.75, torsoEase: 0.62, hemRatio: 1.00, collar: 'crew', color: '#0f172a', accent: '#06b6d4', printFront: 'CY', printBack: '09' },
        k2_graffiti_oversize:    { id: 'k2_graffiti_oversize',    name: 'Grafiti Oversize', cut: 'tshirt', sleeveRatio: 0.78, sleeveEase: 0.92, torsoEase: 0.85, hemRatio: 1.06, collar: 'crew', color: '#18181b', accent: '#f97316', printFront: 'GR', printBack: 'XX' },
        top_k2_cyber_crop:       { id: 'top_k2_cyber_crop',       name: 'Siber Crop',       cut: 'crop',   sleeveRatio: 0.58, sleeveEase: 0.40, torsoEase: 0.20, hemRatio: 0.40, collar: 'crew', color: '#06b6d4', accent: '#0f172a' },
        top_k2_grunge_oversize:  { id: 'top_k2_grunge_oversize',  name: 'Grunge Oversize',  cut: 'tshirt', sleeveRatio: 0.80, sleeveEase: 0.95, torsoEase: 0.90, hemRatio: 1.08, collar: 'crew', color: '#4c1d95', accent: '#c084fc' },
        top_k2_pastel_hoodie:    { id: 'top_k2_pastel_hoodie',    name: 'Pastel Hoodie',    cut: 'hoodie', sleeveRatio: 0.94, sleeveEase: 0.88, torsoEase: 0.86, hemRatio: 1.04, collar: 'hood', cuff: true, pocket: 'kangaroo', color: '#f472b6', accent: '#fdf2f8' },
        top_k2_urban_hoodie:     { id: 'top_k2_urban_hoodie',     name: 'Mat Siyah Hoodie', cut: 'hoodie', sleeveRatio: 0.94, sleeveEase: 0.88, torsoEase: 0.86, hemRatio: 1.04, collar: 'hood', cuff: true, pocket: 'kangaroo', color: '#18181b', accent: '#facc15' },
        top_k2_y2k_butterfly_crop:{ id: 'top_k2_y2k_butterfly_crop', name: 'Y2K Kelebek Crop', cut: 'crop', sleeveRatio: 0.42, sleeveEase: 0.30, torsoEase: 0.16, hemRatio: 0.38, collar: 'scoop', color: '#ffffff', accent: '#ec4899', printFront: '🦋' },
        top_k2_boxy_street_tee:  { id: 'top_k2_boxy_street_tee',  name: 'Boxy Sokak Tişört',cut: 'tshirt', sleeveRatio: 0.74, sleeveEase: 0.85, torsoEase: 0.78, hemRatio: 0.96, collar: 'crew', color: '#18181b', accent: '#e2e8f0' },
        top_k2_corset_bustier:   { id: 'top_k2_corset_bustier',   name: 'Korse Büstiyer',   cut: 'crop',   sleeveRatio: 0.0,  sleeveEase: 0.0,  torsoEase: 0.10, hemRatio: 0.62, collar: 'scoop', buttons: true, color: '#f8fafc', accent: '#cbd5e1' },
        top_k2_asymmetric_cutout:{ id: 'top_k2_asymmetric_cutout',name: 'Asimetrik Bluz',   cut: 'crop',   sleeveRatio: 0.88, sleeveEase: 0.36, torsoEase: 0.22, hemRatio: 0.56, collar: 'scoop', color: '#0f172a', accent: '#e11d48' },

        // --- İSG Reflektör Yelekleri (4 Renk — EN ISO 20471) ---
        vest_reflector_yellow: { id: 'vest_reflector_yellow', name: 'Sarı İSG Yeleği',    cut: 'vest', sleeveRatio: 0.58, sleeveEase: 0.45, torsoEase: 0.65, hemRatio: 0.98, collar: 'v_shirt', zipper: true, reflectiveStripes: true, color: '#84cc16', sleeveColor: '#334155', accent: '#e2e8f0' },
        vest_reflector_orange: { id: 'vest_reflector_orange', name: 'Turuncu İSG Yeleği', cut: 'vest', sleeveRatio: 0.58, sleeveEase: 0.45, torsoEase: 0.65, hemRatio: 0.98, collar: 'v_shirt', zipper: true, reflectiveStripes: true, color: '#f97316', sleeveColor: '#334155', accent: '#e2e8f0' },
        vest_reflector_blue:   { id: 'vest_reflector_blue',   name: 'Mavi İSG Yeleği',    cut: 'vest', sleeveRatio: 0.58, sleeveEase: 0.45, torsoEase: 0.65, hemRatio: 0.98, collar: 'v_shirt', zipper: true, reflectiveStripes: true, color: '#2563eb', sleeveColor: '#334155', accent: '#e2e8f0' },
        vest_reflector_red:    { id: 'vest_reflector_red',    name: 'Kırmızı İSG Yeleği', cut: 'vest', sleeveRatio: 0.58, sleeveEase: 0.45, torsoEase: 0.65, hemRatio: 0.98, collar: 'v_shirt', zipper: true, reflectiveStripes: true, color: '#dc2626', sleeveColor: '#334155', accent: '#e2e8f0' }
    };

    const BOTTOMS = {
        // --- K4C Başlangıç Parçaları ---
        pants_cargo:    { id: 'pants_cargo',    name: 'Kargo Pantolon', cut: 'pants',  lengthRatio: 0.95, ease: 0.62, cuff: true,  cargoPocket: true,  cargoStyle: 'classic', belt: true,  color: '#273142', accent: '#64748b' },
        jeans_classic:  { id: 'jeans_classic',  name: 'Klasik Kot',     cut: 'pants',  lengthRatio: 0.97, ease: 0.42, cuff: false, cargoPocket: false, belt: true,  seamStitch: true, color: '#2b5288', accent: '#d97706' },
        shorts_street:  { id: 'shorts_street',  name: 'Sokak Şortu',    cut: 'shorts', lengthRatio: 0.56, ease: 0.58, sideStripe: true, belt: false, color: '#334155', accent: '#f8fafc' },
        skirt_pleated:  { id: 'skirt_pleated',  name: 'Pilili Etek',    cut: 'skirt',  lengthRatio: 0.62, flare: 2.2, pleats: true, color: '#6b2140', accent: '#f472b6' },

        // --- Klasik Mağaza Altları ---
        pants_classic_jeans:       { id: 'pants_classic_jeans',       name: 'Klasik Mavi Jean', cut: 'pants', lengthRatio: 0.96, ease: 0.44, belt: true, seamStitch: true, color: '#2563eb', accent: '#f59e0b' },
        pants_classic_black:       { id: 'pants_classic_black',       name: 'Kumaş Siyah',      cut: 'pants', lengthRatio: 0.97, ease: 0.40, belt: true, color: '#1e293b', accent: '#475569' },
        pants_classic_beige:       { id: 'pants_classic_beige',       name: 'Bej Chino',        cut: 'pants', lengthRatio: 0.96, ease: 0.46, belt: true, color: '#d4b996', accent: '#78350f' },
        pants_classic_cargo_olive: { id: 'pants_classic_cargo_olive', name: 'Zeytin Kargo',     cut: 'pants', lengthRatio: 0.95, ease: 0.60, cuff: true, cargoPocket: true, cargoStyle: 'utility', belt: true, color: '#4d5d3b', accent: '#2f3e22' },
        pants_classic_white_skirt: { id: 'pants_classic_white_skirt', name: 'Beyaz Etek',       cut: 'skirt', lengthRatio: 0.60, flare: 2.3, pleats: true, color: '#ffffff', accent: '#cbd5e1' },

        // --- K2 Sokak & Moda Altları ---
        pants_k2_tactical_jogger: { id: 'pants_k2_tactical_jogger', name: 'Taktik Jogger',    cut: 'pants', lengthRatio: 0.94, ease: 0.58, cuff: true,  cargoPocket: true, cargoStyle: 'tactical',  kneeSeam: true, belt: true, color: '#283344', accent: '#94a3b8' },
        pants_k2_skater_cargo:    { id: 'pants_k2_skater_cargo',    name: 'Skater Kargo',     cut: 'pants', lengthRatio: 0.96, ease: 0.76, cuff: false, cargoPocket: true, cargoStyle: 'skater',    kneeDistress: true, walletChain: true, belt: true, color: '#3f3f46', accent: '#cbd5e1' },
        pants_k2_cargo_mini:      { id: 'pants_k2_cargo_mini',      name: 'Kargo Mini Etek',  cut: 'skirt', lengthRatio: 0.48, flare: 1.8, pleats: false, color: '#1e293b', accent: '#64748b' },
        pants_k2_flared_jeans:    { id: 'pants_k2_flared_jeans',    name: 'İspanyol Paça',    cut: 'pants', lengthRatio: 0.98, ease: 0.68, belt: true, seamStitch: true, color: '#1d4ed8', accent: '#93c5fd' },
        pants_k2_goth_fishnet:    { id: 'pants_k2_goth_fishnet',    name: 'Gotik Fileli Alt', cut: 'pants', lengthRatio: 0.96, ease: 0.36, fishnet: true, belt: true, color: '#18181b', accent: '#9333ea' },
        pants_k2_parachute_cargo: { id: 'pants_k2_parachute_cargo', name: 'Paraşüt Kargo',    cut: 'pants', lengthRatio: 0.96, ease: 0.86, cuff: true,  cargoPocket: true, cargoStyle: 'parachute', kneeSeam: true, belt: true, color: '#d4b996', accent: '#78716c' },
        pants_k2_wide_leg_denim:  { id: 'pants_k2_wide_leg_denim',  name: 'Bol Paça Denim',   cut: 'pants', lengthRatio: 0.98, ease: 0.80, belt: true, seamStitch: true, color: '#0284c7', accent: '#bae6fd' },
        pants_k2_low_rise_flare:  { id: 'pants_k2_low_rise_flare',  name: 'Füme Flare',       cut: 'pants', lengthRatio: 0.98, ease: 0.62, belt: true, color: '#1e293b', accent: '#64748b' },
        pants_k2_leather_cargo:   { id: 'pants_k2_leather_cargo',   name: 'Siyah Deri Kargo', cut: 'pants', lengthRatio: 0.96, ease: 0.56, cargoPocket: true, cargoStyle: 'leather', leatherSheen: true, belt: true, color: '#18181b', accent: '#a1a1aa' }
    };

    // --- TÜM TAKIM ELBİSELER, ELBİSELER & KOMBİN SETLER (26 Adet) ---
    const suit = (color, accent, pantsCol, extra = {}) => ({
        top: Object.assign({ cut: 'shirt', sleeveRatio: 0.94, sleeveEase: 0.60, torsoEase: 0.60, hemRatio: 1.02, collar: 'v_shirt', lapel: true, innerColor: '#f8fafc', buttons: true, cuff: true, color, accent }, extra),
        bottom: { cut: 'pants', lengthRatio: 0.97, ease: 0.44, belt: true, color: pantsCol || color, accent }
    });
    const dress = (color, accent, opts = {}) => ({
        top: { cut: 'shirt', sleeveRatio: opts.sleeveRatio !== undefined ? opts.sleeveRatio : 0.45, sleeveEase: 0.35, torsoEase: 0.25, hemRatio: 0.72, collar: 'scoop', color, accent },
        bottom: { cut: 'dress_skirt', lengthRatio: opts.skirtLen || 0.95, flare: opts.flare || 2.8, pleats: opts.pleats !== false, polkaDots: !!opts.polkaDots, color, accent }
    });

    const OUTFITS = {
        // Classic 2 Özel Takımlar
        outfit_c2_gentleman:   suit('#334155', '#f59e0b', '#1e293b', { tie: true }),
        outfit_c2_street_cool: {
            top: { cut: 'bomber', sleeveRatio: 0.94, sleeveEase: 0.85, torsoEase: 0.82, hemRatio: 1.00, collar: 'rib', cuff: true, zipper: true, color: '#0f766e', accent: '#f8fafc' },
            bottom: { cut: 'pants', lengthRatio: 0.96, ease: 0.50, belt: true, seamStitch: true, color: '#1e3a8a', accent: '#38bdf8' }
        },
        outfit_c2_casual_polo: {
            top: { cut: 'shirt', sleeveRatio: 0.62, sleeveEase: 0.48, torsoEase: 0.45, hemRatio: 0.96, collar: 'v_shirt', buttons: true, color: '#1e3a8a', accent: '#f8fafc' },
            bottom: { cut: 'pants', lengthRatio: 0.96, ease: 0.46, belt: true, color: '#d4b996', accent: '#78350f' }
        },
        outfit_c2_femme_chic:  suit('#ec4899', '#fbcfe8', '#1e293b', { sleeveRatio: 0.82, hemRatio: 0.94 }),

        // K2 Özel Takım & Elbiseler
        outfit_k2_tuxedo:          suit('#18181b', '#dc2626', '#09090b', { bowtie: true }),
        outfit_k2_street_overcoat: suit('#27272a', '#f59e0b', '#18181b', { hemRatio: 1.24, torsoEase: 0.85 }),
        outfit_k2_techwear_bomber: {
            top: { cut: 'bomber', sleeveRatio: 0.94, sleeveEase: 0.90, torsoEase: 0.90, hemRatio: 1.02, collar: 'hood', cuff: true, zipper: true, color: '#18181b', accent: '#f97316' },
            bottom: { cut: 'pants', lengthRatio: 0.95, ease: 0.64, cuff: true, cargoPocket: true, cargoStyle: 'tactical', kneeSeam: true, belt: true, color: '#0f172a', accent: '#f97316' }
        },
        outfit_k2_cyber_chic: {
            top: { cut: 'crop', sleeveRatio: 0.86, sleeveEase: 0.55, torsoEase: 0.35, hemRatio: 0.56, collar: 'crew', zipper: true, color: '#c084fc', accent: '#38bdf8' },
            bottom: { cut: 'skirt', lengthRatio: 0.58, flare: 2.3, pleats: true, color: '#1e1b4b', accent: '#c084fc' }
        },
        outfit_k2_kpop_rebel: {
            top: { cut: 'bomber', sleeveRatio: 0.92, sleeveEase: 0.72, torsoEase: 0.65, hemRatio: 0.84, collar: 'v_shirt', zipper: true, color: '#18181b', accent: '#ec4899' },
            bottom: { cut: 'skirt', lengthRatio: 0.54, flare: 2.2, pleats: true, color: '#18181b', accent: '#f43f5e' }
        },
        dress_k2_scarlet_gala:  dress('#dc2626', '#fef08a', { sleeveRatio: 0.0,  skirtLen: 1.38, flare: 3.6 }),
        dress_k2_cyber_street:  dress('#0ea5e9', '#0f172a', { sleeveRatio: 0.56, skirtLen: 0.74, flare: 2.5 }),
        dress_k2_goth_grunge:   dress('#581c87', '#18181b', { sleeveRatio: 0.88, skirtLen: 0.82, flare: 2.8 }),
        outfit_k2_cat: {
            top: { cut: 'hoodie', sleeveRatio: 0.94, sleeveEase: 0.70, torsoEase: 0.65, hemRatio: 1.00, collar: 'hood', cuff: true, color: '#18181b', accent: '#f472b6' },
            bottom: { cut: 'pants', lengthRatio: 0.95, ease: 0.45, cuff: true, color: '#18181b', accent: '#f472b6' }
        },

        // Klasik Elbise & Kombinler
        dress_pink:              dress('#ec4899', '#fbcfe8', { sleeveRatio: 0.48, skirtLen: 0.86, flare: 2.8 }),
        dress_black:             dress('#18181b', '#facc15', { sleeveRatio: 0.78, skirtLen: 1.18, flare: 2.6 }),
        dress_red:               dress('#e11d48', '#fecdd3', { sleeveRatio: 0.0,  skirtLen: 0.92, flare: 3.0 }),
        dress_emerald:           dress('#059669', '#a7f3d0', { sleeveRatio: 0.90, skirtLen: 1.24, flare: 3.1 }),
        dress_lavender:          dress('#c084fc', '#f3e8ff', { sleeveRatio: 0.48, skirtLen: 0.88, flare: 2.9 }),
        dress_bridal:            dress('#ffffff', '#e2e8f0', { sleeveRatio: 0.90, skirtLen: 1.44, flare: 4.0 }),
        dress_vintage_polka:     dress('#dc2626', '#ffffff', { sleeveRatio: 0.48, skirtLen: 0.96, flare: 3.2, polkaDots: true }),
        dress_ocean_blue:        dress('#06b6d4', '#cffafe', { sleeveRatio: 0.45, skirtLen: 1.12, flare: 3.2 }),
        outfit_goth:             dress('#581c87', '#18181b', { sleeveRatio: 0.90, skirtLen: 0.76, flare: 2.5 }),
        outfit_business:         suit('#fb7185', '#f8fafc', '#1e293b', { sleeveRatio: 0.82 }),
        outfit_boho:             dress('#ea580c', '#fed7aa', { sleeveRatio: 0.78, skirtLen: 1.16, flare: 3.4 }),
        outfit_sporty: {
            top: { cut: 'tshirt', sleeveRatio: 0.56, sleeveEase: 0.55, torsoEase: 0.48, hemRatio: 0.90, collar: 'crew', color: '#38bdf8', accent: '#ffffff' },
            bottom: { cut: 'shorts', lengthRatio: 0.54, ease: 0.50, sideStripe: true, color: '#1e293b', accent: '#38bdf8' }
        },
        outfit_turtleneck_skirt: {
            top: { cut: 'shirt', sleeveRatio: 0.92, sleeveEase: 0.48, torsoEase: 0.45, hemRatio: 0.88, collar: 'rib', cuff: true, color: '#fef3c7', accent: '#d6c3a5' },
            bottom: { cut: 'skirt', lengthRatio: 0.64, flare: 2.3, pleats: true, color: '#78350f', accent: '#fde68a' }
        }
    };

    const SHOES = {
        // K4C Başlangıç
        sneaker_street: { id: 'sneaker_street', name: 'Street Sneaker', cut: 'sneaker', color: '#dc2626', bodyColor: '#f8fafc', soleColor: '#ffffff', accent: '#18181b' },
        sneaker_runner: { id: 'sneaker_runner', name: 'Sport Runner',   cut: 'runner',  color: '#475569', bodyColor: '#cbd5e1', soleColor: '#f8fafc', accent: '#0ea5e9' },
        boot_urban:     { id: 'boot_urban',     name: 'Urban Bot',      cut: 'boot',    color: '#18181b', bodyColor: '#27272a', soleColor: '#09090b', accent: '#71717a' },
        // K2 & Ortak Mağaza
        shoes_k2_high_sneakers:  { id: 'shoes_k2_high_sneakers',  name: 'Bileklikli Sneaker', cut: 'sneaker',   color: '#dc2626', bodyColor: '#ffffff', soleColor: '#ffffff', accent: '#18181b' },
        shoes_k2_nb_runner:      { id: 'shoes_k2_nb_runner',      name: 'Miras Grisi Runner', cut: 'runner',    color: '#64748b', bodyColor: '#e2e8f0', soleColor: '#f8fafc', accent: '#1e293b' },
        shoes_k2_chunky_sneaker: { id: 'shoes_k2_chunky_sneaker', name: 'Chunky Sneaker',     cut: 'sneaker',   color: '#ffffff', bodyColor: '#f8fafc', soleColor: '#e2e8f0', accent: '#0ea5e9' },
        shoes_k2_skate_pro:      { id: 'shoes_k2_skate_pro',      name: 'Skate Pro',          cut: 'sneaker',   color: '#18181b', bodyColor: '#27272a', soleColor: '#ffffff', accent: '#f8fafc' },
        shoes_k2_goth_boots:     { id: 'shoes_k2_goth_boots',     name: 'Gotik Platform Bot', cut: 'high_boot', color: '#18181b', bodyColor: '#09090b', soleColor: '#09090b', accent: '#94a3b8' },
        // Klasik Mağaza
        sneakers:          { id: 'sneakers',          name: 'Beyaz Sneaker',      cut: 'sneaker',   color: '#0284c7', bodyColor: '#ffffff', soleColor: '#ffffff', accent: '#0284c7' },
        classic:           { id: 'classic',           name: 'Siyah Kösele',       cut: 'classic',   color: '#1c1917', bodyColor: '#1c1917', soleColor: '#78350f', accent: '#52525b' },
        boots:             { id: 'boots',             name: 'Deri Bot',           cut: 'boot',      color: '#78350f', bodyColor: '#78350f', soleColor: '#1c1917', accent: '#b45309' },
        heels:             { id: 'heels',             name: 'Kırmızı Topuklu',    cut: 'heel',      color: '#dc2626', bodyColor: '#dc2626', soleColor: '#18181b', accent: '#fca5a5' },
        heels_gold:        { id: 'heels_gold',        name: 'Altın Topuklu',      cut: 'heel',      color: '#facc15', bodyColor: '#facc15', soleColor: '#78350f', accent: '#fef08a' },
        boots_thigh_high:  { id: 'boots_thigh_high',  name: 'Uzun Çizme',         cut: 'high_boot', color: '#18181b', bodyColor: '#18181b', soleColor: '#09090b', accent: '#475569' },
        sandals_gladiator: { id: 'sandals_gladiator', name: 'Gladyatör Sandalet', cut: 'heel',      color: '#78350f', bodyColor: '#92400e', soleColor: '#451a03', accent: '#fef08a' },
        flats:             { id: 'flats',             name: 'Pembe Babet',        cut: 'classic',   color: '#ec4899', bodyColor: '#ec4899', soleColor: '#9d174d', accent: '#fbcfe8' }
    };

    const PRESETS = {
        street: { name: 'Sokak Takımı', top: 'tee_street_04', bottom: 'pants_cargo', shoes: 'sneaker_street' },
        urban:  { name: 'Urban Hoodie', top: 'hoodie_urban',  bottom: 'jeans_classic', shoes: 'sneaker_runner' },
        sport:  { name: 'Spor Kombin',  top: 'crop_sport',    bottom: 'shorts_street', shoes: 'sneaker_street' },
        chic:   { name: 'Etek & Gömlek',top: 'shirt_classic', bottom: 'skirt_pleated', shoes: 'boot_urban' },
        bomber: { name: 'Bomber Set',   top: 'jacket_bomber', bottom: 'pants_cargo',   shoes: 'boot_urban' }
    };

    function _stripPrefix(id, prefixes) {
        let k = String(id || '');
        for (const p of prefixes) {
            if (k.startsWith(p)) return k.slice(p.length);
        }
        return k;
    }

    function _validColor(c) {
        return (c && c !== 'original' && c !== 'none' && typeof c === 'string' && c.startsWith('#')) ? c : null;
    }

    global.GarmentCatalog = {
        tops: TOPS,
        bottoms: BOTTOMS,
        outfits: OUTFITS,
        shoes: SHOES,
        presets: PRESETS,
        resolve(slot, id, colorOverride) {
            if (!id || id === 'none') return null;
            const col = _validColor(colorOverride);
            if (slot === 'top') {
                const key = _stripPrefix(id, ['tshirts_', 'shirts_']);
                if (key.startsWith('#')) {
                    return { id: key, name: 'Tişört', cut: 'tshirt', sleeveRatio: 0.65, sleeveEase: 0.55, torsoEase: 0.50, hemRatio: 0.96, collar: 'crew', color: col || key, accent: '#f8fafc' };
                }
                const base = TOPS[key];
                if (!base) return null;
                return col ? Object.assign({}, base, { color: col }) : base;
            }
            if (slot === 'bottom') {
                const key = _stripPrefix(id, ['pants_']);
                const base = BOTTOMS[id] || BOTTOMS[key] || BOTTOMS['pants_' + key];
                if (!base) return null;
                return col ? Object.assign({}, base, { color: col }) : base;
            }
            if (slot === 'shoes') {
                const key = _stripPrefix(id, ['shoes_']);
                const base = SHOES[id] || SHOES[key] || SHOES['shoes_' + key];
                if (!base) return null;
                return col ? Object.assign({}, base, { color: col }) : base;
            }
            return null;
        },
        resolveOutfit(id, colorOverride) {
            if (!id || id === 'none' || String(id).startsWith('costume_')) return null;
            const key = _stripPrefix(id, ['outfits_']);
            const spec = OUTFITS[key];
            if (!spec) return null;
            const col = _validColor(colorOverride);
            if (!col) return spec;
            return {
                top: Object.assign({}, spec.top, { color: col }),
                bottom: (spec.bottom.cut === 'dress_skirt' || spec.bottom.color === spec.top.color)
                    ? Object.assign({}, spec.bottom, { color: col })
                    : spec.bottom
            };
        }
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = global.GarmentCatalog;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
