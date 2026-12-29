// public/js/core/roomManifest.js — Tüm mekan adları, kısa sohbet etiketleri ve geniş ekran kayıt defteri (Tek Kaynak)
(function () {
    'use strict';

    const LABELS = {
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

    const SHORT_LABELS = {
        dedenin_yeri: 'Dede',
        emlakci: 'Emlak',
        kafe: 'Kafe',
        nargile_cafe: 'Nargile',
        ganyan: 'Ganyan',
        vip_casino: 'Casino',
        kultur_merkezi_lobi: 'Kültür Lobi',
        kultur_merkezi_sahne: 'Sanat Sahnesi',
        kultur_merkezi_kulis: 'VIP Kulis'
    };

    const WIDE_SCREEN_ROOMS = new Set([
        'star_caddesi',
        'meydanv2',
        'meydan_neon',
        'dostlar_kiraathanesi',
        'sahilv2',
        'kafe',
        'sahil_yolu',
        'cadde2',
        'mine_cave',
        'vip_club',
        'optik',
        'optika',
        'botanic_shop',
        'kultur_merkezi_lobi',
        'kultur_merkezi_sahne',
        'kultur_merkezi_kulis',
        'kultur_merkezi_sinema',
        'avm_kat1',
        'avm_kat2',
        'pet_shop'
    ]);

    function getRoomLabel(roomKey) {
        if (!roomKey) return 'Meydan';
        if (LABELS[roomKey]) return LABELS[roomKey];
        if (roomKey.startsWith('house_')) return 'Ev';
        if (roomKey.startsWith('avm_magaza_')) return 'AVM Mağaza';
        return roomKey;
    }

    function getShortRoomLabel(roomKey) {
        if (!roomKey) return '';
        if (SHORT_LABELS[roomKey]) return SHORT_LABELS[roomKey];
        if (LABELS[roomKey]) return LABELS[roomKey];
        if (roomKey.startsWith('house_')) return 'Ev';
        if (roomKey.startsWith('avm_magaza_')) return 'AVM';
        return roomKey;
    }

    const SUBTITLES = {
        sokak: 'Klasik Mahalle Meydanı',
        meydan_neon: 'Şehir Merkezi • Canlı Meydan',
        meydanv2: 'Geniş Meydan & Buluşma Noktası',
        kafe: 'Bilardo • Satranç • Tavla • XOX',
        dostlar_kiraathanesi: '101 Okey • Batak • Çay Ocağı',
        nargile_cafe: 'Nargile & Şark Köşesi',
        nargile: 'Nargile & Şark Köşesi',
        sahil: 'İskele • Balıkçılık • Deniz Havası',
        sahilv2: 'Kumsal • Kuğu Bisikleti • Balıkçılık',
        sahil_yolu: 'Kıyı Kordonu & Yürüyüş Yolu',
        cadde: 'Alışveriş & Çarşı Caddesi',
        cadde2: 'Yeni Cadde & Butikler',
        star_caddesi: 'Şöhretler & Etkinlik Bulvarı',
        sanalika_cadde: '1. Cadde • Şehir Hattı',
        avm_kat1: 'Grand Sahil AVM • Zemin Kat',
        avm_kat2: 'Grand Sahil AVM • 1. Kat VIP',
        dedenin_yeri: 'Blackjack • Rulet • 777 Slot',
        vip_casino: 'VIP Salon • Yüksek Bahis',
        vip_club: 'Gece Kulübü & VIP Loca',
        ganyan: 'Hipodrom • At Yarışı & Binek',
        mine_cave: 'Cevher Kazısı & Elmas Avı',
        botanic_shop: 'Tohum, Çiçek & Sera Marketi',
        pet_shop: 'Evcil Hayvanlar & Kostüm Butiği',
        optik: 'Gözlük & Aksesuar Butiği',
        optika: 'Gözlük & Aksesuar Butiği',
        berber: 'Saç Tasarımı & Boya Stüdyosu',
        emlakci: 'Konut & Bahçeli Ev Satış Ofisi',
        market: 'Günlük Eşyalar & İkramlar',
        mobilya_market: 'Ev Dekorasyonu & Şark Köşesi',
        kultur_merkezi_lobi: 'Gişe • Büfe • Etkinlik Lobisi',
        kultur_merkezi_sahne: 'Canlı Sahne & Stand-Up',
        kultur_merkezi_kulis: 'Sanatçı VIP Kulisi',
        kultur_merkezi_sinema: 'Sinema & Gösterim Salonu'
    };

    function getRoomSubtitle(roomKey) {
        if (!roomKey) return '';
        if (SUBTITLES[roomKey]) return SUBTITLES[roomKey];
        if (roomKey.startsWith('house_')) return 'Özel Konut & Yaşam Alanı';
        if (roomKey.startsWith('avm_magaza_')) return 'Grand Sahil AVM • Özel Mağaza';
        return 'Mini Metaverse';
    }

    function isWideScreenRoom(roomKey) {
        if (!roomKey || typeof roomKey !== 'string') return false;
        return WIDE_SCREEN_ROOMS.has(roomKey) || roomKey.startsWith('avm_magaza_') || roomKey.startsWith('house_');
    }

    window.RoomManifest = {
        LABELS,
        SHORT_LABELS,
        SUBTITLES,
        WIDE_SCREEN_ROOMS,
        getRoomLabel,
        getShortRoomLabel,
        getRoomSubtitle,
        isWideScreenRoom
    };
})();
