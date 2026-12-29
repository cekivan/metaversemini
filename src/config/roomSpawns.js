// src/config/roomSpawns.js - Modüler Mekan Geçiş, Doğuş Koordinatları ve Örnek Ev Sistem Yapılandırması

/**
 * Mekanlar arası geçişte oyuncuların odaya giriş pozisyonları.
 * [HedefMekan][GeldigiMekan] -> { x, y }
 */
const ROOM_SPAWN_MAP = {
    kafe: {
        default: { x: 500, y: 530 }
    },
    sokak: {
        sahil: { x: 85, y: 250 },
        sahil_yolu: { x: 85, y: 250 }, // Sahil Yolu'ndan Meydan v1'e batıdan giriş
        cadde: { x: 720, y: 240 },
        kafe: { x: 400, y: 125 },
        nargile_cafe: { x: 670, y: 125 },
        market: { x: 717, y: 318 },
        emlakci: { x: 180, y: 125 },
        default: { x: 350, y: 230 }
    },
    cadde: {
        sokak: { x: 80, y: 230 },
        cadde2: { x: 730, y: 230 },
        ganyan: { x: 210, y: 145 },
        dedenin_yeri: { x: 585, y: 145 },
        dostlar_kiraathanesi: { x: 650, y: 315 },
        pet_shop: { x: 120, y: 320 }, // Pet Shop iç mekanından çıkınca dükkan önünde doğar
        default: { x: 400, y: 230 }
    },
    pet_shop: {
        cadde: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    },
    cadde2: {
        cadde: { x: 70, y: 235 },
        vip_club: { x: 98, y: 140 },
        mine_cave: { x: 800, y: 480 },
        botanic_shop: { x: 320, y: 190 },
        kultur_merkezi_lobi: { x: 780, y: 190 },
        default: { x: 250, y: 235 }
    },
    mine_cave: {
        cadde2: { x: 140, y: 520 },
        default: { x: 140, y: 520 }
    },
    botanic_shop: {
        cadde2: { x: 500, y: 550 },
        default: { x: 500, y: 520 }
    },
    vip_club: {
        cadde2: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    },
    optik: {
        cadde2: { x: 660, y: 438 },
        avm_kat1: { x: 660, y: 438 },
        default: { x: 660, y: 438 }
    },
    optika: {
        cadde2: { x: 660, y: 438 },
        avm_kat1: { x: 660, y: 438 },
        default: { x: 660, y: 438 }
    },
    kultur_merkezi_lobi: {
        cadde2: { x: 500, y: 550 },
        kultur_merkezi_sahne: { x: 500, y: 220 },
        kultur_merkezi_kulis: { x: 230, y: 220 },
        kultur_merkezi_sinema: { x: 770, y: 220 },
        default: { x: 500, y: 550 }
    },
    kultur_merkezi_sahne: {
        kultur_merkezi_lobi: { x: 500, y: 560 },
        kultur_merkezi_kulis: { x: 140, y: 240 },
        default: { x: 500, y: 500 }
    },
    kultur_merkezi_kulis: {
        kultur_merkezi_lobi: { x: 500, y: 550 },
        kultur_merkezi_sahne: { x: 860, y: 240 },
        default: { x: 500, y: 450 }
    },
    kultur_merkezi_sinema: {
        kultur_merkezi_lobi: { x: 500, y: 560 },
        default: { x: 500, y: 520 }
    },
    dostlar_kiraathanesi: {
        cadde: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    },
    emlakci: {
        default: { x: 400, y: 410 }
    },
    sahil: {
        sokak: { x: 680, y: 270 },
        sahil_yolu: { x: 680, y: 270 }, // Sahil Yolu'ndan Sahil v1'e doğudan giriş
        default: { x: 420, y: 350 }
    },
    ganyan: {
        default: { x: 400, y: 410 }
    },
    dedenin_yeri: {
        default: { x: 400, y: 410 }
    },
    nargile_cafe: {
        default: { x: 400, y: 390 }
    },
    market: {
        default: { x: 400, y: 420 }
    },
    sanalika_cadde: {
        default: { x: 750, y: 520 }
    },
    star_caddesi: {
        sokak: { x: 120, y: 360 },
        default: { x: 500, y: 360 }
    },
    meydanv2: {
        sokak: { x: 500, y: 350 },
        cadde: { x: 920, y: 330 },
        sahil: { x: 500, y: 560 },
        kafe: { x: 380, y: 195 },
        emlakci: { x: 140, y: 195 },
        nargile_cafe: { x: 640, y: 195 },
        market: { x: 880, y: 195 },
        housing_portal: { x: 125, y: 595 },
        sahilv2: { x: 500, y: 560 },
        sahil_yolu: { x: 500, y: 560 },
        default: { x: 500, y: 350 }
    },
    meydan_neon: {
        sokak: { x: 500, y: 440 },
        sahil: { x: 225, y: 460 },
        cadde: { x: 775, y: 460 },
        kafe: { x: 351, y: 215 },
        emlakci: { x: 221, y: 280 },
        nargile_cafe: { x: 674, y: 228 },
        market: { x: 863, y: 322 },
        housing_portal: { x: 112, y: 342 },
        default: { x: 500, y: 440 }
    },
    sahilv2: {
        sokak: { x: 900, y: 520 },
        meydanv2: { x: 900, y: 520 },
        sahil_yolu: { x: 900, y: 520 },
        cadde: { x: 900, y: 520 },
        sahil: { x: 740, y: 390 },
        default: { x: 740, y: 390 }
    },
    sahil_yolu: {
        sokak: { x: 910, y: 260 }, // Meydan v1'den girişte doğu tarafta doğar
        sahil: { x: 85, y: 260 },  // Sahil v1'den girişte batı kumsal tarafta doğar
        meydanv2: { x: 500, y: 260 },
        sahilv2: { x: 880, y: 490 },
        avm_kat1: { x: 500, y: 250 },
        default: { x: 500, y: 260 }
    },
    avm_kat1: {
        sahil_yolu: { x: 594, y: 448 },
        // Yürüyen merdivenin yanında, kat geçiş alanının (500,231 r=32) dışında doğar; içeride doğunca katlar arası sekiyordu
        avm_kat2: { x: 548, y: 262 },
        optik: { x: 582, y: 270 },
        optika: { x: 582, y: 270 },
        avm_magaza_kiyafet: { x: 278, y: 341 },
        avm_magaza_sapka: { x: 418, y: 270 },
        avm_magaza_sneaker: { x: 722, y: 341 },
        default: { x: 594, y: 448 }
    },
    avm_kat2: {
        avm_kat1: { x: 548, y: 262 }, // Merdiven yanında, kat geçiş alanının dışında
        avm_magaza_takim: { x: 278, y: 341 },
        avm_magaza_saat: { x: 418, y: 270 },
        avm_magaza_berber: { x: 722, y: 341 },
        default: { x: 548, y: 262 }
    },

    // 6 ÖZEL AVM DÜKKAN İÇ MEKANLARI
    avm_magaza_kiyafet: {
        // İzometrik butik: ön-sağ giriş eşiğinin hemen içi (iso u 0.60, v 0.86)
        avm_kat1: { x: 591, y: 489 },
        default: { x: 591, y: 489 }
    },
    avm_magaza_sneaker: {
        // İzometrik büyük butik: ön-sağ giriş eşiğinin hemen içi (iso u 0.60, v 0.86; zemin açıklığı 430)
        avm_kat1: { x: 612, y: 463 },
        default: { x: 612, y: 463 }
    },
    avm_magaza_sapka: {
        avm_kat1: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    },
    avm_magaza_takim: {
        avm_kat2: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    },
    avm_magaza_saat: {
        avm_kat2: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    },
    avm_magaza_berber: {
        avm_kat2: { x: 500, y: 530 },
        default: { x: 500, y: 530 }
    }
};

/**
 * Emlakçı Örnek Daire Gezisi (Showroom Demo Turu) için hazır döşeli mobilya yerleşimleri.
 */
const DEMO_HOUSES = {
    standart: [
        { id: 'hali', x: 400, y: 290, rot: 0 },
        { id: 'tv', x: 400, y: 160, rot: 0 },
        { id: 'berjer', x: 280, y: 280, rot: 0 },
        { id: 'somine', x: 650, y: 165, rot: 0 },
        { id: 'bitki', x: 120, y: 165, rot: 0 }
    ],
    garden: [
        { id: 'hali', x: 280, y: 280, rot: 0, rotation: 0 },
        { id: 'sedir', x: 255, y: 265, rot: 0, rotation: 0 },
        { id: 'bitki', x: 675, y: 235, rot: 0, rotation: 0 },
        { id: 'yemek_masasi', x: 470, y: 465, rot: 0, rotation: 0 }
    ],
    pool: [
        { id: 'hali', x: 400, y: 300, rot: 0 },
        { id: 'piyano', x: 670, y: 200, rot: 0 },
        { id: 'bilgisayar', x: 150, y: 180, rot: 0 },
        { id: 'somine', x: 400, y: 160, rot: 0 },
        { id: 'berjer', x: 280, y: 300, rot: 0 },
        { id: 'berjer', x: 520, y: 300, rot: 2 }
    ]
};

/**
 * Verilen mekan geçişi için oyuncunun doğuş (spawn) koordinatlarını hesaplar.
 * @param {string} newRoom - Geçilmek istenen yeni mekan adı
 * @param {string} oldRoom - Ayrılan önceki mekan adı
 * @returns {{ x: number, y: number }}
 */
function getRoomSpawn(newRoom, oldRoom) {
    if (newRoom && newRoom.startsWith("house_")) {
        let isGarden = newRoom.endsWith('_garden') || newRoom.includes('_garden') || newRoom === 'house_ornek_garden';
        return isGarden ? { x: 390, y: 205 } : { x: 400, y: 400 };
    }
    const targetRoomConfig = ROOM_SPAWN_MAP[newRoom];
    if (!targetRoomConfig) {
        return { x: 400, y: 300 };
    }
    if (oldRoom && targetRoomConfig[oldRoom]) {
        return { ...targetRoomConfig[oldRoom] };
    }
    return { ...targetRoomConfig.default };
}

/**
 * İstenen ev tipine göre örnek daire mobilya dizilimini döndürür.
 * @param {string} demoType 
 * @returns {Array<object>}
 */
function getDemoHouseConfig(demoType) {
    return DEMO_HOUSES[demoType] || DEMO_HOUSES.standart;
}

module.exports = {
    ROOM_SPAWN_MAP,
    DEMO_HOUSES,
    getRoomSpawn,
    getDemoHouseConfig
};
