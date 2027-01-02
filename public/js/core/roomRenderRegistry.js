// public/js/core/roomRenderRegistry.js - Deklaratif Oda Çizici Kayıt Defteri
// worldRenderer.js (statik arka plan) ve main.js (dinamik oyun döngüsü) içindeki
// 30+ dallı if/else zincirlerinin yerini alır. Yeni oda eklemek için tek kayıt yeterlidir.
(function (global) {
    'use strict';

    const ROOM_MAP = {
        kafe:                 { staticFn: 'renderStaticOyunSalonuTo', fallbackStaticFn: 'renderStaticCafeTo', drawFn: 'drawOyunSalonuEnvironment', fallbackDrawFn: 'drawCafeEnvironment' },
        sokak:                { staticFn: 'renderStaticStreetTo', drawFn: 'drawStreetEnvironment' },
        sahil:                { staticFn: 'renderStaticBeachTo', drawFn: 'drawBeachEnvironment' },
        nargile_cafe:         { staticFn: 'renderStaticNargileCafeTo', drawFn: 'drawNargileCafeEnvironment' },
        market:               { staticFn: 'renderStaticMarketTo', drawFn: 'drawMarketEnvironment' },
        ganyan:               { staticFn: 'renderStaticGanyanTo', drawFn: 'drawGanyanEnvironment' },
        cadde:                { staticFn: 'renderStaticCaddeTo', drawFn: 'drawCaddeEnvironment' },
        dedenin_yeri:         { staticFn: 'renderStaticDedeninYeriTo', drawFn: 'drawDedeninYeriEnvironment' },
        emlakci:              { staticFn: 'renderStaticEmlakciTo', drawFn: 'drawEmlakciEnvironment' },
        dostlar_kiraathanesi: { staticFn: 'renderStaticDostlarKiraathanesiTo', drawFn: 'drawDostlarKiraathanesiEnvironment' },
        sanalika_cadde:       { staticFn: 'renderStaticSanalikaCaddeTo', drawFn: 'drawSanalikaCaddeEnvironment' },
        star_caddesi:         { staticFn: 'renderStaticStarCaddesiTo', drawFn: 'drawStarCaddesiEnvironment' },
        meydanv2:             { staticFn: 'renderStaticMeydanV2To', drawFn: 'drawMeydanV2Environment' },
        meydan_neon:          { staticFn: 'renderStaticMeydanNeonTo', drawFn: 'drawMeydanNeonEnvironment' },
        sahilv2:              { staticFn: 'renderStaticSahilV2To', drawFn: 'drawSahilV2Environment' },
        sahil_yolu:           { staticFn: 'renderStaticSahilYoluTo', drawFn: 'drawSahilYoluEnvironment' },
        cadde2:               { staticFn: 'renderStaticCadde2To', drawFn: 'drawCadde2Environment' },
        botanic_shop:         { staticFn: 'renderStaticBotanicShopTo', drawFn: 'drawBotanicShopEnvironment' },
        pet_shop:             { staticFn: 'renderStaticPetShopTo', drawFn: 'drawPetShopInteriorEnvironment' },
        vip_club:             { staticFn: 'renderStaticVipClubTo', drawFn: 'drawVipClubEnvironment' },
        mine_cave:            { staticFn: 'renderStaticMineCaveTo', drawFn: 'drawMineCaveEnvironment' },
        optik:                { staticFn: 'renderStaticOptikaTo', drawFn: 'drawOptikaEnvironment', passCtxNow: true },
        optika:               { staticFn: 'renderStaticOptikaTo', drawFn: 'drawOptikaEnvironment', passCtxNow: true },
        kultur_merkezi_lobi:   { staticFn: 'renderStaticKulturLobiTo', drawFn: 'drawKulturLobiEnvironment' },
        kultur_merkezi_sahne:  { staticFn: 'renderStaticKulturSahneTo', drawFn: 'drawKulturSahneEnvironment' },
        kultur_merkezi_kulis:  { staticFn: 'renderStaticKulturKulisTo', drawFn: 'drawKulturKulisEnvironment' },
        kultur_merkezi_sinema: { staticFn: 'renderStaticKulturSinemaTo', drawFn: 'drawKulturSinemaEnvironment' },
        avm_kat1:             { staticFn: 'renderStaticAvmKat1To', drawFn: 'drawAvmMallEnvironment', passRoomToDraw: true },
        avm_kat2:             { staticFn: 'renderStaticAvmKat2To', drawFn: 'drawAvmMallEnvironment', passRoomToDraw: true }
    };

    function register(roomKey, spec) {
        if (!roomKey || !spec) return;
        ROOM_MAP[roomKey] = spec;
    }

    function renderStatic(bctx, room, width, height) {
        if (!room) return true;
        const spec = ROOM_MAP[room];
        if (spec) {
            const fn = global[spec.staticFn];
            if (typeof fn === 'function') {
                fn(bctx, width, height);
                return true;
            }
            if (spec.fallbackStaticFn && typeof global[spec.fallbackStaticFn] === 'function') {
                global[spec.fallbackStaticFn](bctx, width, height);
            }
            return false;
        }
        if (room.startsWith('avm_magaza_')) {
            if (typeof global.renderStaticShopInteriorTo === 'function') {
                global.renderStaticShopInteriorTo(bctx, room, width, height);
                return true;
            }
            return false;
        }
        if (room.startsWith('house_')) {
            if (typeof global.renderStaticHouseTo === 'function') {
                global.renderStaticHouseTo(bctx, room.replace('house_', ''), width, height);
                return true;
            }
            return false;
        }
        return true;
    }

    function drawEnvironment(room, ctx, now) {
        if (room) {
            const spec = ROOM_MAP[room];
            if (spec) {
                const fn = global[spec.drawFn];
                if (typeof fn === 'function') {
                    if (spec.passCtxNow) fn(ctx, now);
                    else if (spec.passRoomToDraw) fn(room);
                    else fn();
                    return true;
                }
                if (spec.fallbackDrawFn && typeof global[spec.fallbackDrawFn] === 'function') {
                    global[spec.fallbackDrawFn]();
                    return true;
                }
                return false;
            }
            if (room.startsWith('avm_magaza_')) {
                if (typeof global.drawAvmShopEnvironment === 'function') {
                    global.drawAvmShopEnvironment(room);
                    return true;
                }
                return false;
            }
            if (room.startsWith('house_')) {
                if (typeof global.drawHouseEnvironment === 'function') {
                    global.drawHouseEnvironment();
                    return true;
                }
                return false;
            }
        }
        if (typeof global.drawStreetEnvironment === 'function') {
            global.drawStreetEnvironment();
            return true;
        }
        return false;
    }

    global.RoomRenderRegistry = {
        ROOM_MAP,
        register,
        renderStatic,
        drawEnvironment
    };
})(typeof window !== 'undefined' ? window : globalThis);
