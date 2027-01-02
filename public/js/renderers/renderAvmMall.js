// public/js/renderers/renderAvmMall.js - Grand Sahil AVM (2:1 Gerçek Dimetrik İzometrik Diorama Mimarisi)
// ADIM 1: Boş Mimari Diorama Kabuğu (MEKAN_TASARLAMA_REHBERI.md & renderOptika.js Standardı)
// 1000x625 Çözünürlük, 2:1 True Dimetric Projeksiyon (26.56°, slope = ±0.50),
// 3D Yüzen Kesit Kaidesi (Floating Slab Plinth), 3D Duvar Kesit Kalınlığı ve Aydınlık Lüks Grand AVM (Seçenek A) Paleti.

(function () {
    'use strict';

    const CANV_W = 1000;
    const CANV_H = 625;

    // 2:1 Gerçek Dimetrik İzometrik Diorama Geometrisi (Optika ile aynı matematik, AVM ölçeğinde ferah)
    const DIORAMA = {
        topCornerX: 500,
        topCornerY: 28,
        wallH: 160,
        spanX: 390,
        spanY: 195, // spanX / spanY = 2.00 (Tam 2:1 Dimetrik Açı: 26.565°)
        slabH: 18,
        wallThick: 9,
        get leftWallTop() { return { x: this.topCornerX - this.spanX, y: this.topCornerY + this.spanY }; },          // (110, 223)
        get rightWallTop() { return { x: this.topCornerX + this.spanX, y: this.topCornerY + this.spanY }; },         // (890, 223)
        get floorBack() { return { x: this.topCornerX, y: this.topCornerY + this.wallH }; },                         // (500, 188)
        get floorLeft() { return { x: this.topCornerX - this.spanX, y: this.topCornerY + this.spanY + this.wallH }; },// (110, 383)
        get floorRight() { return { x: this.topCornerX + this.spanX, y: this.topCornerY + this.spanY + this.wallH }; },// (890, 383)
        get floorFront() { return { x: this.topCornerX, y: this.floorLeft.y + this.spanY }; }                        // (500, 578)
    };

    // Parametrik 2:1 İzometrik Dönüşüm Yardımcıları
    // u: Arka köşeden Sol köşeye [0..1], v: Arka köşeden Sağ köşeye [0..1]
    function isoToScreen(u, v) {
        return {
            x: DIORAMA.floorBack.x + DIORAMA.spanX * (v - u),
            y: DIORAMA.floorBack.y + DIORAMA.spanY * (u + v)
        };
    }

    function screenToIso(fx, fy) {
        const dx = (fx - DIORAMA.floorBack.x) / DIORAMA.spanX;
        const dy = (fy - DIORAMA.floorBack.y) / DIORAMA.spanY;
        return {
            u: (dy - dx) / 2,
            v: (dy + dx) / 2
        };
    }

    // Kat 2 Merkezi 2:1 İzometrik Atrium Boşluğu (u, v sınırları)
    const KAT2_VOID = {
        uMin: 0.29,
        uMax: 0.71,
        vMin: 0.29,
        vMax: 0.71
    };

    // Kat 1 Ana Giriş / Sahil Yolu Çıkış Eşiği (Ön-Sağ 2:1 Kenar: u=0.60, v=1.00 -> 656, 500)
    const MAIN_ENTRANCE = {
        u: 0.60,
        v: 1.00,
        get x() { return isoToScreen(this.u, this.v).x; }, // 656
        get y() { return isoToScreen(this.u, this.v).y; }  // 500
    };

    // Katlar Arası Geçiş Açıklığı (Arka Köşe: u=0.11, v=0.11 -> 500, 231)
    const FLOOR_TRANSITION = {
        u: 0.11,
        v: 0.11,
        get x() { return isoToScreen(this.u, this.v).x; }, // 500
        get y() { return isoToScreen(this.u, this.v).y; }  // 231
    };

    // Mağaza Kapı Eşikleri (2:1 Duvarlara Tam Hizalı Mimari Açıklıklar)
    const STORE_DOORS = {
        avm_kat1: [
            { id: 'avm_magaza_kiyafet', name: 'Cadde Moda', icon: '👕', wall: 'left', u: 0.73, v: 0.05, doorX: 235, doorY: 340, color: '#ec4899' },
            { id: 'avm_magaza_sapka',   name: 'Headwear Co.', icon: '🧢', wall: 'left', u: 0.37, v: 0.05, doorX: 375, doorY: 270, color: '#eab308' },
            { id: 'optik',              name: 'Optik Butik', icon: '👓', wall: 'right', u: 0.05, v: 0.37, doorX: 625, doorY: 270, color: '#38bdf8' },
            { id: 'avm_magaza_sneaker', name: 'Sneaker Lab', icon: '👟', wall: 'right', u: 0.05, v: 0.73, doorX: 765, doorY: 340, color: '#0ea5e9' }
        ],
        avm_kat2: [
            { id: 'avm_magaza_takim',  name: 'Sartoria Milano', icon: '🤵', wall: 'left', u: 0.73, v: 0.05, doorX: 235, doorY: 340, color: '#a855f7' },
            { id: 'avm_magaza_saat',   name: 'Chronos VIP Saat', icon: '⌚', wall: 'left', u: 0.37, v: 0.05, doorX: 375, doorY: 270, color: '#38bdf8' },
            { id: 'avm_magaza_berber', name: 'Salon De Paris', icon: '💈', wall: 'right', u: 0.05, v: 0.73, doorX: 765, doorY: 340, color: '#ef4444' }
        ]
    };

    // Tabela merkezinin kapı zemin noktasına göre yüksekliği (px) — çizim ve tıklama aynı değeri kullanır
    const SIGN_CENTER_H = 114;

    // Katlar Arası Yürüyen Merdiven (sol duvara paralel; arka köşedeki kat geçiş noktasını u=v=0.11 kapsar)
    // u: uTop (sağ duvar tarafı, yüksek uç) .. uBot (alt / giriş ucu), v: vL..vR genişlik, H: kat 1'de çıkış yüksekliği
    const ESCALATOR = {
        uTop: 0.02,
        uBot: 0.26,
        uRampTop: 0.07,   // Rampa üst ucu (üst plaka u: 0.02..0.07)
        uRampBot: 0.235,  // Rampa alt ucu (alt tarak plakası u: 0.235..0.26)
        vL: 0.05,
        vR: 0.16,
        H: 96
    };

    // İç Dükkanların Kullandığı NPC Referansları (renderAvmShops.js uyumluluğu için korunur)
    const AVM_NPCS = {
        selin: { id: 'selin', name: 'Selin', title: 'Moda Danışmanı', floor: 'avm_kat1', storeName: 'Cadde Moda Butiği', category: 'tshirts', quote: 'Hoş geldiniz! En taze sokak modası ve tişörtler burada!' },
        bora:  { id: 'bora', name: 'Bora', title: 'Sneakerhead', floor: 'avm_kat1', storeName: 'Sneaker Lab Dünyası', category: 'shoes', quote: 'Selam kanka! Özel sneakerlar ve sokak botları burada!' },
        caner: { id: 'caner', name: 'Caner', title: 'Şapkacı', floor: 'avm_kat1', storeName: 'Headwear Co. Şapka & Bere', category: 'hats', quote: 'Tarzınıza hava katacak en şık şapkalar hazır!' },
        kenan: { id: 'kenan', name: 'Optik Kenan', title: 'Gözlük Danışmanı', floor: 'avm_kat1', storeName: 'Optik Gözlük Butiği', category: 'glasses', quote: 'Lüks gözlük koleksiyonumuzla bakışlarınıza tarz katın!' },
        marco: { id: 'marco', name: 'Centilmen Marco', title: 'Özel Dikim Şefi', floor: 'avm_kat2', storeName: 'Sartoria Milano', category: 'outfits', quote: 'İtalyan zarafeti ve asil smokinler için doğru adrestesiniz.' },
        artin: { id: 'artin', name: 'Artin Usta', title: 'Saat Üstadı', floor: 'avm_kat2', storeName: 'Chronos VIP Saatçi', category: 'watches', quote: 'Zaman paha biçilemez evlat. Karakter 2 için özel Astral Tourbillon saatimiz geldi!' },
        arda:  { id: 'arda', name: 'Kuaför Arda', title: 'Baş Stilist & Berber', floor: 'avm_kat2', storeName: 'Salon De Paris VIP Berber', category: 'hats', quote: 'Saç ve sakal stiline hava katmaya hazır mısın? Koltuğa buyur!' }
    };

    window.openAvmStore = function (category, npcId) {
        const npc = AVM_NPCS[npcId];
        if (typeof openWardrobe === 'function') {
            openWardrobe();
            if (typeof switchWardrobeTab === 'function') switchWardrobeTab(category);
            if (npc && typeof showFloatingToast === 'function') showFloatingToast(`${npc.name}: "${npc.quote}"`);
        }
    };

    // =========================================================================
    // 1. BOŞ MİMARİ KABUK RENDER (2:1 İZOMETRİK DİORAMA — SEÇENEK A PALETİ)
    // =========================================================================

    /**
     * Ortak Arka Plan Vinyeti ve Diorama Altı Yumuşak Zemin Gölgesi
     */
    function drawBackdropAndShadow(ctx, width, height) {
        // Derin mimari vinyet (Aydınlık mermer/ahşap dioramayı öne çıkarır)
        const bgGrad = ctx.createRadialGradient(500, 310, 110, 500, 310, 600);
        bgGrad.addColorStop(0, '#111624');
        bgGrad.addColorStop(0.62, '#070a12');
        bgGrad.addColorStop(1, '#020308');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Diorama altı yumuşak yaygın gölge (havada sert platform hissi yerine doğal oturma)
        ctx.save();
        const shadowGrad = ctx.createRadialGradient(500, 594, 50, 500, 594, 425);
        shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
        shadowGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.40)');
        shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(500, 594, 430, 48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    /**
     * 3D Zemin Plakası Kesit Kaidesi (Floating Slab Plinth)
     */
    function drawDioramaFloorSlab(ctx, isKat2) {
        ctx.save();
        const fL = DIORAMA.floorLeft;
        const fR = DIORAMA.floorRight;
        const fF = DIORAMA.floorFront;
        const sH = DIORAMA.slabH;

        // Sol Ön Yüz (Ana ışık yönü soldan -> sıcak aydınlık traverten / meşe kesiti)
        const leftGrad = ctx.createLinearGradient(fL.x, fL.y, fF.x, fF.y);
        if (!isKat2) {
            leftGrad.addColorStop(0, '#e5dccb');
            leftGrad.addColorStop(0.5, '#f0e9db');
            leftGrad.addColorStop(1, '#c9bca3');
        } else {
            leftGrad.addColorStop(0, '#6e472b');
            leftGrad.addColorStop(0.5, '#855836');
            leftGrad.addColorStop(1, '#54351e');
        }
        ctx.fillStyle = leftGrad;
        ctx.beginPath();
        ctx.moveTo(fL.x, fL.y);
        ctx.lineTo(fF.x, fF.y);
        ctx.lineTo(fF.x, fF.y + sH);
        ctx.lineTo(fL.x, fL.y + sH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Sağ Ön Yüz (Gölgeli taraf -> 3D hacim kontrastı)
        const rightGrad = ctx.createLinearGradient(fF.x, fF.y, fR.x, fR.y);
        if (!isKat2) {
            rightGrad.addColorStop(0, '#9e9078');
            rightGrad.addColorStop(0.65, '#857761');
            rightGrad.addColorStop(1, '#685c49');
        } else {
            rightGrad.addColorStop(0, '#3e2514');
            rightGrad.addColorStop(0.65, '#2f1b0e');
            rightGrad.addColorStop(1, '#201209');
        }
        ctx.fillStyle = rightGrad;
        ctx.beginPath();
        ctx.moveTo(fF.x, fF.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.lineTo(fR.x, fR.y + sH);
        ctx.lineTo(fF.x, fF.y + sH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Üst Altın/Işık Pah Çizgisi
        ctx.strokeStyle = isKat2 ? 'rgba(234, 179, 8, 0.55)' : 'rgba(255, 252, 240, 0.90)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fL.x, fL.y);
        ctx.lineTo(fF.x, fF.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.stroke();

        // Alt Kesit Gölge Hattı
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fL.x, fL.y + sH);
        ctx.lineTo(fF.x, fF.y + sH);
        ctx.lineTo(fR.x, fR.y + sH);
        ctx.stroke();

        ctx.restore();
    }

    /**
     * 3D Kesit Duvar Kalınlığı (Wall Cut Caps — 9px)
     */
    function drawWallCutThickness(ctx, isKat2) {
        ctx.save();
        const tC = { x: DIORAMA.topCornerX, y: DIORAMA.topCornerY };
        const lWT = DIORAMA.leftWallTop;
        const rWT = DIORAMA.rightWallTop;
        const fL = DIORAMA.floorLeft;
        const fR = DIORAMA.floorRight;
        const wT = DIORAMA.wallThick;

        // Sol Duvar Dış Dikey Kesiti
        ctx.fillStyle = isKat2 ? '#475569' : '#d6cab4';
        ctx.beginPath();
        ctx.moveTo(lWT.x, lWT.y);
        ctx.lineTo(lWT.x - wT, lWT.y - wT * 0.5);
        ctx.lineTo(fL.x - wT, fL.y - wT * 0.5);
        ctx.lineTo(fL.x, fL.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.30)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Sağ Duvar Dış Dikey Kesiti
        ctx.fillStyle = isKat2 ? '#1e293b' : '#8c7e68';
        ctx.beginPath();
        ctx.moveTo(rWT.x, rWT.y);
        ctx.lineTo(rWT.x + wT, rWT.y - wT * 0.5);
        ctx.lineTo(fR.x + wT, fR.y - wT * 0.5);
        ctx.lineTo(fR.x, fR.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Sol Duvar Üst Kesit Şapkası
        ctx.fillStyle = isKat2 ? '#94a3b8' : '#faf6ee';
        ctx.beginPath();
        ctx.moveTo(tC.x, tC.y);
        ctx.lineTo(tC.x, tC.y - wT);
        ctx.lineTo(lWT.x - wT, lWT.y - wT * 0.5);
        ctx.lineTo(lWT.x, lWT.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isKat2 ? '#64748b' : '#d6cab4';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Sağ Duvar Üst Kesit Şapkası
        ctx.fillStyle = isKat2 ? '#64748b' : '#dfd4be';
        ctx.beginPath();
        ctx.moveTo(tC.x, tC.y);
        ctx.lineTo(tC.x, tC.y - wT);
        ctx.lineTo(rWT.x + wT, rWT.y - wT * 0.5);
        ctx.lineTo(rWT.x, rWT.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isKat2 ? '#475569' : '#b8a88d';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    /**
     * Kat 1 Zemin Düzlemi (Aydınlık Fildişi Carrara Mermer Kabuk + 2:1 Yapısal Izgara)
     */
    function drawKat1ShellFloor(ctx) {
        ctx.save();
        const fB = DIORAMA.floorBack;
        const fL = DIORAMA.floorLeft;
        const fR = DIORAMA.floorRight;
        const fF = DIORAMA.floorFront;

        ctx.beginPath();
        ctx.moveTo(fB.x, fB.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.lineTo(fF.x, fF.y);
        ctx.lineTo(fL.x, fL.y);
        ctx.closePath();
        ctx.clip();

        // 1. Sıcak Fildişi / Krem Carrara Mermer Taban Gradyanı (Sol-üstten gelen yumuşak atriyum ışığı)
        const baseGrad = ctx.createLinearGradient(fL.x, fB.y, fR.x, fF.y);
        baseGrad.addColorStop(0, '#f9f6ef');
        baseGrad.addColorStop(0.45, '#f2ece0');
        baseGrad.addColorStop(0.8, '#e8dfd0');
        baseGrad.addColorStop(1, '#ded3c1');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(fL.x - 10, fB.y - 10, DIORAMA.spanX * 2 + 20, DIORAMA.spanY * 2 + 20);

        // 2. Temel Hacim Işığı (Merkez Cam Kubbe Doğal Gün Işığı Havuzu)
        const domeLight = ctx.createRadialGradient(500, 383, 20, 500, 383, 270);
        domeLight.addColorStop(0, 'rgba(255, 253, 245, 0.55)');
        domeLight.addColorStop(0.6, 'rgba(254, 249, 231, 0.18)');
        domeLight.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = domeLight;
        ctx.beginPath();
        ctx.ellipse(500, 383, 270, 135, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3. 2:1 Parametrik Mermer Plaka Izgarası (8x8 — duvar açısıyla %100 aynı 2:1 izdüşüm)
        const divs = 8;
        ctx.strokeStyle = 'rgba(180, 148, 92, 0.28)';
        ctx.lineWidth = 1;
        for (let i = 1; i < divs; i++) {
            const t = i / divs;
            const a1 = isoToScreen(t, 0);
            const a2 = isoToScreen(t, 1);
            ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();

            const b1 = isoToScreen(0, t);
            const b2 = isoToScreen(1, t);
            ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
        }

        // 4. Duvar Dipleri Temas Gölgesi (Ambient Occlusion — duvar-zemin birleşimi)
        const aoL = ctx.createLinearGradient(fB.x - 180, fB.y + 90, fB.x - 150, fB.y + 130);
        aoL.addColorStop(0, 'rgba(65, 50, 30, 0.22)');
        aoL.addColorStop(1, 'rgba(65, 50, 30, 0)');
        ctx.fillStyle = aoL;
        ctx.beginPath();
        ctx.moveTo(fB.x, fB.y);
        ctx.lineTo(fL.x, fL.y);
        const lIn = isoToScreen(1, 0.08);
        const bInL = isoToScreen(0, 0.08);
        ctx.lineTo(lIn.x, lIn.y);
        ctx.lineTo(bInL.x, bInL.y);
        ctx.closePath();
        ctx.fill();

        const aoR = ctx.createLinearGradient(fB.x + 180, fB.y + 90, fB.x + 150, fB.y + 130);
        aoR.addColorStop(0, 'rgba(50, 38, 22, 0.28)');
        aoR.addColorStop(1, 'rgba(50, 38, 22, 0)');
        ctx.fillStyle = aoR;
        ctx.beginPath();
        ctx.moveTo(fB.x, fB.y);
        ctx.lineTo(fR.x, fR.y);
        const rIn = isoToScreen(0.08, 1);
        const bInR = isoToScreen(0.08, 0);
        ctx.lineTo(rIn.x, rIn.y);
        ctx.lineTo(bInR.x, bInR.y);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    /**
     * Kat 2 Zemin Düzlemi (Sıcak Ceviz Parke Kabuk + 2:1 Merkezi Atrium Boşluğu)
     */
    function drawKat2ShellFloor(ctx) {
        ctx.save();
        const fB = DIORAMA.floorBack;
        const fL = DIORAMA.floorLeft;
        const fR = DIORAMA.floorRight;
        const fF = DIORAMA.floorFront;

        ctx.beginPath();
        ctx.moveTo(fB.x, fB.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.lineTo(fF.x, fF.y);
        ctx.lineTo(fL.x, fL.y);
        ctx.closePath();
        ctx.clip();

        // 1. Sıcak Koyu Ceviz / Meşe VIP Galeri Zemini
        const woodGrad = ctx.createLinearGradient(fL.x, fB.y, fR.x, fF.y);
        woodGrad.addColorStop(0, '#5c361c');
        woodGrad.addColorStop(0.5, '#4b2a14');
        woodGrad.addColorStop(1, '#361d0d');
        ctx.fillStyle = woodGrad;
        ctx.fillRect(fL.x - 10, fB.y - 10, DIORAMA.spanX * 2 + 20, DIORAMA.spanY * 2 + 20);

        // 2. Gerçek 2:1 İzometrik Parke Şeritleri
        const strips = 14;
        ctx.strokeStyle = 'rgba(20, 10, 4, 0.34)';
        ctx.lineWidth = 1;
        for (let i = 1; i < strips; i++) {
            const t = i / strips;
            const p1 = isoToScreen(t, 0);
            const p2 = isoToScreen(t, 1);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.14)';
        for (let i = 1; i < 8; i++) {
            const t = i / 8;
            const p1 = isoToScreen(0, t);
            const p2 = isoToScreen(1, t);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }

        // 3. Merkezi 2:1 İzometrik Atrium Açıklığı (Kat 1'i Gören Kesit Boşluk)
        const vTop   = isoToScreen(KAT2_VOID.uMin, KAT2_VOID.vMin);
        const vRight = isoToScreen(KAT2_VOID.uMin, KAT2_VOID.vMax);
        const vBot   = isoToScreen(KAT2_VOID.uMax, KAT2_VOID.vMax);
        const vLeft  = isoToScreen(KAT2_VOID.uMax, KAT2_VOID.vMin);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(vTop.x, vTop.y);
        ctx.lineTo(vRight.x, vRight.y);
        ctx.lineTo(vBot.x, vBot.y);
        ctx.lineTo(vLeft.x, vLeft.y);
        ctx.closePath();
        ctx.clip();

        // Aşağıdaki Zemin Kat (Kat 1) Mermerinin Derinlikli Görüntüsü
        const belowGrad = ctx.createRadialGradient(500, 383, 15, 500, 383, 185);
        belowGrad.addColorStop(0, '#cfc6b5');
        belowGrad.addColorStop(0.75, '#9d9382');
        belowGrad.addColorStop(1, '#595146');
        ctx.fillStyle = belowGrad;
        ctx.fillRect(vLeft.x - 10, vTop.y - 10, (vRight.x - vLeft.x) + 20, (vBot.y - vTop.y) + 20);

        // Kat 2 Döşeme Kesit Kalınlığı (Üst-Sol ve Üst-Sağ İç Duvarlar)
        const depthH = 16;
        ctx.fillStyle = '#3b2110';
        ctx.beginPath();
        ctx.moveTo(vTop.x, vTop.y);
        ctx.lineTo(vLeft.x, vLeft.y);
        ctx.lineTo(vLeft.x, vLeft.y + depthH);
        ctx.lineTo(vTop.x, vTop.y + depthH);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#5c361c';
        ctx.beginPath();
        ctx.moveTo(vTop.x, vTop.y);
        ctx.lineTo(vRight.x, vRight.y);
        ctx.lineTo(vRight.x, vRight.y + depthH);
        ctx.lineTo(vTop.x, vTop.y + depthH);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        // Atrium Boşluğu Altın/Pirinç Çerçeve Bordürü
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(vTop.x, vTop.y);
        ctx.lineTo(vRight.x, vRight.y);
        ctx.lineTo(vBot.x, vBot.y);
        ctx.lineTo(vLeft.x, vLeft.y);
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
    }

    /**
     * 2:1 Sol ve Sağ Mimari Duvarlar (Seçenek A: Aydınlık Şampanya Kat 1 / Koyu VIP Kat 2)
     */
    function drawShellWalls(ctx, isKat2) {
        const tC = { x: DIORAMA.topCornerX, y: DIORAMA.topCornerY };
        const lWT = DIORAMA.leftWallTop;
        const rWT = DIORAMA.rightWallTop;
        const fL = DIORAMA.floorLeft;
        const fR = DIORAMA.floorRight;
        const fB = DIORAMA.floorBack;

        // --- SOL DUVAR (Aydınlık Yüzey) ---
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tC.x, tC.y);
        ctx.lineTo(lWT.x, lWT.y);
        ctx.lineTo(fL.x, fL.y);
        ctx.lineTo(fB.x, fB.y);
        ctx.closePath();
        ctx.clip();

        const wallLGrad = ctx.createLinearGradient(tC.x, tC.y, fL.x, fL.y);
        if (!isKat2) {
            wallLGrad.addColorStop(0, '#f3ecdf');
            wallLGrad.addColorStop(0.5, '#ece2d0');
            wallLGrad.addColorStop(1, '#dfd2bc');
        } else {
            wallLGrad.addColorStop(0, '#1e293b');
            wallLGrad.addColorStop(0.5, '#273549');
            wallLGrad.addColorStop(1, '#1a2434');
        }
        ctx.fillStyle = wallLGrad;
        ctx.fill();

        // Üst kenar yumuşak tavan gölgesi
        const topShadeL = ctx.createLinearGradient(0, tC.y, 0, fL.y - 40);
        topShadeL.addColorStop(0, 'rgba(0, 0, 0, 0.14)');
        topShadeL.addColorStop(0.35, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = topShadeL;
        ctx.fillRect(lWT.x - 10, tC.y - 10, DIORAMA.spanX + 20, DIORAMA.wallH + DIORAMA.spanY + 20);
        ctx.restore();

        // Sol Tavan Pervazı & Süpürgelik
        ctx.strokeStyle = isKat2 ? '#d4af37' : '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(tC.x, tC.y); ctx.lineTo(lWT.x, lWT.y); ctx.stroke();

        ctx.strokeStyle = isKat2 ? '#b45309' : '#c5a059';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(fB.x, fB.y); ctx.lineTo(fL.x, fL.y); ctx.stroke();

        // --- SAĞ DUVAR (Hafif Gölgeli Yüzey — 3D Köşe Kontrastı) ---
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tC.x, tC.y);
        ctx.lineTo(rWT.x, rWT.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.lineTo(fB.x, fB.y);
        ctx.closePath();
        ctx.clip();

        const wallRGrad = ctx.createLinearGradient(tC.x, tC.y, fR.x, fR.y);
        if (!isKat2) {
            wallRGrad.addColorStop(0, '#e3d7c3');
            wallRGrad.addColorStop(0.5, '#d8cab2');
            wallRGrad.addColorStop(1, '#c9b89c');
        } else {
            wallRGrad.addColorStop(0, '#162030');
            wallRGrad.addColorStop(0.5, '#1b2738');
            wallRGrad.addColorStop(1, '#111827');
        }
        ctx.fillStyle = wallRGrad;
        ctx.fill();
        ctx.restore();

        // Sağ Tavan Pervazı & Süpürgelik
        ctx.strokeStyle = isKat2 ? '#b48a28' : '#f3ede2';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(tC.x, tC.y); ctx.lineTo(rWT.x, rWT.y); ctx.stroke();

        ctx.strokeStyle = isKat2 ? '#92400e' : '#a88440';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(fB.x, fB.y); ctx.lineTo(fR.x, fR.y); ctx.stroke();

        // Arka Köşe Birleşim Gölgesi (Corner Crevice)
        const cornerGrad = ctx.createLinearGradient(tC.x - 7, 0, tC.x + 7, 0);
        cornerGrad.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
        cornerGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.48)');
        cornerGrad.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
        ctx.fillStyle = cornerGrad;
        ctx.fillRect(tC.x - 4, tC.y, 8, DIORAMA.wallH);
    }

    /**
     * Kabuk Aşaması Kapı Açıklıkları / Giriş Eşikleri
     * (Henüz mobilya/tabela/ürün yok — yalnızca kapı yönlerini ve geçit yerlerini anlatan temiz mimari boşluklar)
     */
    function drawShellDoorOpenings(ctx, floor) {
        const isKat2 = (floor === 'avm_kat2');

        // 1. Kat 1 Ana Giriş Eşiği (Sahil Yolu / Kordon — Ön-Sağ Kenar u=0.60, v=1.00)
        if (!isKat2) {
            ctx.save();
            const ex = MAIN_ENTRANCE.x;
            const ey = MAIN_ENTRANCE.y;

            // 3D Mermer Podyum Eşik Basamağı (2:1 eğimle kenara oturan dış basamak)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath();
            ctx.ellipse(ex + 6, ey + 20, 56, 20, -0.46, 0, Math.PI * 2);
            ctx.fill();

            // Basamak Dikey Yüzü
            ctx.fillStyle = '#9e9078';
            ctx.beginPath();
            ctx.ellipse(ex + 4, ey + 13, 52, 17, -0.46, 0, Math.PI * 2);
            ctx.fill();

            // Basamak Üst Mermer Yüzeyi
            const stepGrad = ctx.createLinearGradient(ex - 48, ey - 10, ex + 52, ey + 14);
            stepGrad.addColorStop(0, '#ffffff');
            stepGrad.addColorStop(0.6, '#efe9dc');
            stepGrad.addColorStop(1, '#d3c6af');
            ctx.fillStyle = stepGrad;
            ctx.beginPath();
            ctx.ellipse(ex + 2, ey + 3, 52, 17, -0.46, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#c5a059';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // 2:1 İzometrik Giriş Paspası (Zümrüt-Altın Şerit)
            const m1 = isoToScreen(0.51, 0.94);
            const m2 = isoToScreen(0.69, 0.94);
            const m3 = isoToScreen(0.69, 1.00);
            const m4 = isoToScreen(0.51, 1.00);
            ctx.fillStyle = '#065f46';
            ctx.beginPath();
            ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y);
            ctx.lineTo(m3.x, m3.y); ctx.lineTo(m4.x, m4.y);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
        }

        // 2. Mağaza Vitrinleri: zemin ışık yansıması + cam kapı + ışıklı kutu tabela
        const doors = STORE_DOORS[floor] || [];
        doors.forEach(d => {
            const isLeft = (d.wall === 'left');
            drawStoreFloorGlow(ctx, d, isKat2);
            drawStoreFront(ctx, d, isKat2);

            // Zemin Kapı Eşiği Çizgisi (2:1 eşik bandı)
            ctx.save();
            const pA = isLeft ? isoToScreen(d.u - 0.08, 0.005) : isoToScreen(0.005, d.v - 0.08);
            const pB = isLeft ? isoToScreen(d.u + 0.08, 0.005) : isoToScreen(0.005, d.v + 0.08);
            const pC = isLeft ? isoToScreen(d.u + 0.08, 0.045) : isoToScreen(0.045, d.v + 0.08);
            const pD = isLeft ? isoToScreen(d.u - 0.08, 0.045) : isoToScreen(0.045, d.v - 0.08);
            ctx.fillStyle = isKat2 ? 'rgba(212, 175, 55, 0.20)' : 'rgba(197, 160, 89, 0.25)';
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y);
            ctx.lineTo(pC.x, pC.y); ctx.lineTo(pD.x, pD.y);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });
    }

    // =========================================================================
    // 1B. MAĞAZA VİTRİNLERİ & IŞIKLI KUTU TABELALAR
    // =========================================================================

    function hexToRgba(hex, a) {
        const h = String(hex || '#ffffff').replace('#', '');
        const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
    }

    // Kapının duvar tabanındaki noktası (skew dönüşümünün orijini)
    function storeDoorBase(d) {
        return (d.wall === 'left') ? isoToScreen(d.u, 0) : isoToScreen(0, d.v);
    }

    // Duvar düzlemine oturan yerel koordinat: x duvar boyunca, y yukarı negatif
    function applyWallSkew(ctx, base, isLeftWall) {
        ctx.translate(base.x, base.y);
        ctx.transform(1, isLeftWall ? -0.5 : 0.5, 0, 1, 0, 0);
    }

    function clipToFloor(ctx) {
        const fB = DIORAMA.floorBack, fR = DIORAMA.floorRight, fF = DIORAMA.floorFront, fL = DIORAMA.floorLeft;
        ctx.beginPath();
        ctx.moveTo(fB.x, fB.y); ctx.lineTo(fR.x, fR.y); ctx.lineTo(fF.x, fF.y); ctx.lineTo(fL.x, fL.y);
        ctx.closePath();
        ctx.clip();
    }

    /**
     * Ortak ışıklı kutu tabela (duvar skew uzayında çizilir; merkez yerel (0, centerY)).
     */
    function drawLitSignPanel(ctx, label, color, centerY, width, isDarkWall) {
        const h = 26;
        const top = centerY - h / 2;
        ctx.save();

        // Duvara düşen yumuşak gölge
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath(); ctx.roundRect(-width / 2 + 3, top + 4, width, h, 5); ctx.fill();

        // Koyu panel + mağaza renginde parıltı
        ctx.shadowColor = color;
        ctx.shadowBlur = isDarkWall ? 16 : 10;
        ctx.fillStyle = 'rgba(9, 13, 24, 0.96)';
        ctx.beginPath(); ctx.roundRect(-width / 2, top, width, h, 5); ctx.fill();
        ctx.shadowBlur = 0;

        // Işıklı çerçeve + iç ince parlama çizgisi
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-width / 2 + 6, top + 3.5); ctx.lineTo(width / 2 - 6, top + 3.5); ctx.stroke();

        // Yazı (sığmazsa küçülür)
        let fs = 12;
        ctx.font = `bold ${fs}px sans-serif`;
        while (ctx.measureText(label).width > width - 14 && fs > 8) {
            fs -= 0.5;
            ctx.font = `bold ${fs}px sans-serif`;
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = color;
        ctx.shadowBlur = 6;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, 0, centerY + 0.5);
        ctx.restore();
    }

    /**
     * Kapı önüne düşen mağaza renginde zemin ışığı (yalnızca zemin içinde kalır)
     */
    function drawStoreFloorGlow(ctx, d, isKat2) {
        const isLeft = (d.wall === 'left');
        const c = isLeft ? isoToScreen(d.u, 0.07) : isoToScreen(0.07, d.v);
        ctx.save();
        clipToFloor(ctx);
        const g = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 64);
        g.addColorStop(0, hexToRgba(d.color, isKat2 ? 0.30 : 0.20));
        g.addColorStop(1, hexToRgba(d.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 66, 33, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    /**
     * Cam vitrin kapısı + üst LED şerit + ışıklı kutu tabela
     */
    function drawStoreFront(ctx, d, isKat2) {
        const isLeft = (d.wall === 'left');
        ctx.save();
        applyWallSkew(ctx, storeDoorBase(d), isLeft);

        // Dış kasa (pilastr) — kapıyı duvardan ayırır
        ctx.fillStyle = isKat2 ? '#0b1120' : '#3a3f4b';
        ctx.fillRect(-42, -99, 84, 99);

        // Mağaza içinden gelen renkli ışık (cam arkası)
        const inner = ctx.createLinearGradient(0, -94, 0, 0);
        inner.addColorStop(0, hexToRgba(d.color, 0.55));
        inner.addColorStop(0.45, hexToRgba(d.color, 0.18));
        inner.addColorStop(1, 'rgba(3, 6, 14, 0.95)');
        ctx.fillStyle = '#060a14';
        ctx.fillRect(-38, -94, 76, 94);
        ctx.fillStyle = inner;
        ctx.fillRect(-38, -94, 76, 94);

        // Cam yansımaları (iki çapraz şerit)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
        ctx.beginPath(); ctx.moveTo(-30, -94); ctx.lineTo(-18, -94); ctx.lineTo(-34, -40); ctx.lineTo(-38, -40); ctx.lineTo(-38, -70); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath(); ctx.moveTo(4, -94); ctx.lineTo(12, -94); ctx.lineTo(-6, -30); ctx.lineTo(-12, -30); ctx.closePath(); ctx.fill();

        // Çift kanat orta kayıt + kulplar
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(0, 0); ctx.stroke();
        ctx.strokeStyle = isKat2 ? '#d4af37' : '#c5a059';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-4, -36); ctx.moveTo(4, -52); ctx.lineTo(4, -36); ctx.stroke();

        // Üst LED şerit (mağaza rengi)
        ctx.save();
        ctx.shadowColor = d.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = d.color;
        ctx.fillRect(-38, -94, 76, 3.5);
        ctx.restore();

        // Kasa çerçevesi
        ctx.strokeStyle = isKat2 ? '#d4af37' : '#c5a059';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(-38, -94, 76, 94);

        // Işıklı kutu tabela
        drawLitSignPanel(ctx, `${d.icon || ''} ${d.name}`.trim(), d.color, -SIGN_CENTER_H, 116, isKat2);
        ctx.restore();
    }

    // =========================================================================
    // 1C. KATLAR ARASI YÜRÜYEN MERDİVEN
    // =========================================================================

    const ESC_RAIL_H = 26;     // Cam korkuluk yüksekliği
    const ESC_TRUSS_T = 16;    // Yan gövde kalınlığı

    // 3D nokta (u, v, yükseklik) -> ekran
    function escPt(u, v, h) {
        const p = isoToScreen(u, v);
        return { x: p.x, y: p.y - h };
    }

    // Merdiven yüksekliği: alt plaka 0, üst plaka H; uçlarda yumuşak geçiş
    function escHeightAt(u) {
        const E = ESCALATOR;
        if (u >= E.uRampBot) return 0;
        if (u <= E.uRampTop) return E.H;
        const t = (E.uRampBot - u) / (E.uRampBot - E.uRampTop);
        return E.H * (0.8 * t + 0.2 * t * t * (3 - 2 * t));
    }

    function escSamples(n) {
        const E = ESCALATOR;
        const out = [];
        for (let i = 0; i <= n; i++) out.push(E.uBot + (E.uTop - E.uBot) * (i / n));
        return out; // uBot -> uTop
    }

    // v sabit bir hat boyunca (yükseklik + ofset) çoklu çizgi yolu ekler
    function escPathAlongV(ctx, us, v, hFn, moveFirst) {
        us.forEach((u, i) => {
            const p = escPt(u, v, hFn(u));
            if (i === 0 && moveFirst) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        });
    }

    function drawEscGlassRail(ctx, us, v, hFn, isKat2) {
        ctx.save();
        ctx.beginPath();
        escPathAlongV(ctx, us, v, u => hFn(u) + ESC_RAIL_H, true);
        escPathAlongV(ctx, us.slice().reverse(), v, hFn, false);
        ctx.closePath();
        ctx.fillStyle = isKat2 ? 'rgba(148, 197, 253, 0.16)' : 'rgba(186, 230, 253, 0.22)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 242, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Siyah kauçuk küpeşte + parlama
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        escPathAlongV(ctx, us, v, u => hFn(u) + ESC_RAIL_H, true);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        escPathAlongV(ctx, us, v, u => hFn(u) + ESC_RAIL_H + 1.4, true);
        ctx.stroke();
        ctx.restore();
    }

    function drawEscStepLines(ctx, hFn) {
        const E = ESCALATOR;
        ctx.save();
        // Basamak kenarı sarı güvenlik şeritleri
        const us = escSamples(28).filter(u => u <= E.uRampBot && u >= E.uRampTop);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 1.6;
        [E.vL + 0.008, E.vR - 0.008].forEach(v => {
            ctx.beginPath();
            escPathAlongV(ctx, us, v, hFn, true);
            ctx.stroke();
        });
        for (let u = E.uRampBot - 0.012; u > E.uRampTop; u -= 0.0125) {
            const a = escPt(u, E.vL, hFn(u));
            const b = escPt(u, E.vR, hFn(u));
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(a.x, a.y + 1); ctx.lineTo(b.x, b.y + 1); ctx.stroke();
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        ctx.restore();
    }

    // Alt/üst paslanmaz tarak plakası (u0..u1 arası, yükseklik h)
    function drawEscCombPlate(ctx, u0, u1, h) {
        const E = ESCALATOR;
        const a = escPt(u0, E.vL, h), b = escPt(u0, E.vR, h), c = escPt(u1, E.vR, h), d = escPt(u1, E.vL, h);
        ctx.save();
        const g = ctx.createLinearGradient(a.x, a.y, c.x, c.y);
        g.addColorStop(0, '#e2e8f0');
        g.addColorStop(1, '#94a3b8');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Kat 1: Yukarı çıkan yürüyen merdiven (üst ucu sağ duvardaki geçiş boşluğuna girer)
     */
    function drawEscalatorUp(ctx) {
        const E = ESCALATOR;
        const us = escSamples(28);

        // 1. Zemin temas gölgesi
        ctx.save();
        const s1 = isoToScreen(E.uTop, E.vL - 0.01), s2 = isoToScreen(E.uTop, E.vR + 0.03);
        const s3 = isoToScreen(E.uBot + 0.01, E.vR + 0.03), s4 = isoToScreen(E.uBot + 0.01, E.vL - 0.01);
        ctx.fillStyle = 'rgba(40, 30, 15, 0.16)';
        ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.lineTo(s3.x, s3.y); ctx.lineTo(s4.x, s4.y); ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 2. Sağ duvarda üst kata açılan geçiş boşluğu
        ctx.save();
        const o1 = escPt(0, E.vL - 0.01, E.H - 6), o2 = escPt(0, E.vR + 0.01, E.H - 6);
        const o3 = escPt(0, E.vR + 0.01, E.H + 34), o4 = escPt(0, E.vL - 0.01, E.H + 34);
        const og = ctx.createLinearGradient(o4.x, o4.y, o1.x, o1.y);
        og.addColorStop(0, '#1e293b');
        og.addColorStop(1, '#0b1220');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.moveTo(o1.x, o1.y); ctx.lineTo(o2.x, o2.y); ctx.lineTo(o3.x, o3.y); ctx.lineTo(o4.x, o4.y); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#c5a059';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Üst katın sıcak ışığı
        ctx.fillStyle = 'rgba(253, 230, 138, 0.18)';
        ctx.beginPath(); ctx.moveTo(o4.x, o4.y); ctx.lineTo(o3.x, o3.y); ctx.lineTo(o3.x, o3.y + 10); ctx.lineTo(o4.x, o4.y + 10); ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 3. Arka (sol) cam korkuluk
        drawEscGlassRail(ctx, us, E.vL, escHeightAt, false);

        // 4. Taşıyıcı kolon (açık gövdenin altında)
        ctx.save();
        const colU = E.uRampTop + 0.03, colV = (E.vL + E.vR) / 2;
        const cb = escPt(colU, colV, 0), ct = escPt(colU, colV, escHeightAt(colU) - ESC_TRUSS_T);
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(cb.x - 5, ct.y, 10, cb.y - ct.y);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(cb.x + 1, ct.y, 4, cb.y - ct.y);
        ctx.restore();

        // 5. Basamak yüzeyi
        ctx.save();
        ctx.beginPath();
        escPathAlongV(ctx, us, E.vL, escHeightAt, true);
        escPathAlongV(ctx, us.slice().reverse(), E.vR, escHeightAt, false);
        ctx.closePath();
        const sg = ctx.createLinearGradient(0, escPt(E.uTop, E.vL, E.H).y, 0, escPt(E.uBot, E.vR, 0).y);
        sg.addColorStop(0, '#4b5563');
        sg.addColorStop(1, '#2b3039');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.restore();
        drawEscStepLines(ctx, escHeightAt);
        drawEscCombPlate(ctx, E.uBot, E.uRampBot, 0);
        drawEscCombPlate(ctx, E.uRampTop, E.uTop, E.H);

        // 6. Görünen sağ yan gövde (paslanmaz krom)
        ctx.save();
        ctx.beginPath();
        escPathAlongV(ctx, us, E.vR, escHeightAt, true);
        escPathAlongV(ctx, us.slice().reverse(), E.vR, u => Math.max(0, escHeightAt(u) - ESC_TRUSS_T), false);
        ctx.closePath();
        const tg = ctx.createLinearGradient(0, escPt(E.uTop, E.vR, E.H).y, 0, escPt(E.uBot, E.vR, 0).y);
        tg.addColorStop(0, '#e5e7eb');
        tg.addColorStop(0.5, '#cbd5e1');
        tg.addColorStop(1, '#94a3b8');
        ctx.fillStyle = tg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.75)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // 7. Ön (sağ) cam korkuluk
        drawEscGlassRail(ctx, us, E.vR, escHeightAt, false);
    }

    /**
     * Kat 2: Zemine açılmış kuyudan aşağı inen yürüyen merdiven
     */
    function drawEscalatorDown(ctx) {
        const E = ESCALATOR;
        const us = escSamples(28);
        // Görsel iniş kuyu içinde yumuşatılır: gerçek eğimde basamaklar ön kenarın arkasında kaybolur
        const depth = u => -0.3 * escHeightAt(u);
        const DEEP = 0.3 * E.H + 40;

        const r1 = isoToScreen(E.uTop, E.vL), r2 = isoToScreen(E.uTop, E.vR);
        const r3 = isoToScreen(E.uBot, E.vR), r4 = isoToScreen(E.uBot, E.vL);

        ctx.save();
        ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y); ctx.closePath();
        ctx.clip();

        // 1. Kuyu tabanı (derin karanlık)
        ctx.fillStyle = '#05070c';
        ctx.fillRect(r4.x - 20, r1.y - 20, (r2.x - r4.x) + 60, (r3.y - r1.y) + DEEP);

        // 2. Görünen iç yan duvar (v = vL) ve uç duvar (u = uTop)
        ctx.beginPath();
        escPathAlongV(ctx, us, E.vL, () => 0, true);
        escPathAlongV(ctx, us.slice().reverse(), E.vL, () => -DEEP, false);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, r1.y, 0, r1.y + DEEP);
        wg.addColorStop(0, '#5c361c');
        wg.addColorStop(1, '#120a04');
        ctx.fillStyle = wg;
        ctx.fill();

        const e1 = escPt(E.uTop, E.vL, 0), e2 = escPt(E.uTop, E.vR, 0), e3 = escPt(E.uTop, E.vR, -DEEP), e4 = escPt(E.uTop, E.vL, -DEEP);
        ctx.fillStyle = '#2a170b';
        ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.lineTo(e3.x, e3.y); ctx.lineTo(e4.x, e4.y); ctx.closePath();
        ctx.fill();

        // 3. İnen basamaklar
        ctx.beginPath();
        escPathAlongV(ctx, us, E.vL, depth, true);
        escPathAlongV(ctx, us.slice().reverse(), E.vR, depth, false);
        ctx.closePath();
        ctx.fillStyle = '#4a515c';
        ctx.fill();
        drawEscStepLines(ctx, depth);
        drawEscCombPlate(ctx, E.uBot, E.uRampBot, 0);

        // Basamaklarla birlikte aşağı inen küpeşteler (kuyu içinde)
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.6;
        [E.vL + 0.012, E.vR - 0.012].forEach(v => {
            ctx.beginPath();
            escPathAlongV(ctx, us, v, u => depth(u) + ESC_RAIL_H * 0.7, true);
            ctx.stroke();
        });

        // 4. Derinlik karartması (uzak uca doğru)
        const dg = ctx.createLinearGradient(r4.x, r4.y, r1.x, r1.y);
        dg.addColorStop(0, 'rgba(0, 0, 0, 0)');
        dg.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
        ctx.fillStyle = dg;
        ctx.fillRect(r4.x - 20, r1.y - 20, (r2.x - r4.x) + 60, (r3.y - r1.y) + DEEP);
        ctx.restore();

        // 5. Kuyu ağzı pirinç bordür
        ctx.save();
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y); ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // 6. Cam korkuluklar (giriş ucu açık): arka uzun kenar + uç kenar, sonra ön uzun kenar
        const railUs = us.filter(u => u <= E.uRampBot);
        drawEscGlassRail(ctx, railUs, E.vL, () => 0, true);
        ctx.save();
        const f1 = escPt(E.uTop, E.vL, 0), f2 = escPt(E.uTop, E.vR, 0), f3 = escPt(E.uTop, E.vR, ESC_RAIL_H), f4 = escPt(E.uTop, E.vL, ESC_RAIL_H);
        ctx.fillStyle = 'rgba(148, 197, 253, 0.16)';
        ctx.beginPath(); ctx.moveTo(f1.x, f1.y); ctx.lineTo(f2.x, f2.y); ctx.lineTo(f3.x, f3.y); ctx.lineTo(f4.x, f4.y); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(f4.x, f4.y); ctx.lineTo(f3.x, f3.y); ctx.stroke();
        ctx.restore();
        drawEscGlassRail(ctx, railUs, E.vR, () => 0, true);
    }

    /**
     * Merdiven yön tabelası (sağ duvarda, merdiven ucunun üstünde)
     */
    function drawEscalatorWayfinding(ctx, isKat2) {
        const vc = 0.13;
        ctx.save();
        applyWallSkew(ctx, isoToScreen(0, vc), false);
        const label = isKat2 ? '⬇ ZEMİN KAT' : '⬆ 1. KAT';
        drawLitSignPanel(ctx, label, '#fbbf24', isKat2 ? -120 : -(ESCALATOR.H + 48), 92, isKat2);
        ctx.restore();
    }

    // Merdivenin ekrandaki tıklanabilir silüeti (yanındaki boş zemini kapsamaz)
    function getEscalatorHitPolygon(isKat2) {
        const E = ESCALATOR;
        const topH = isKat2 ? ESC_RAIL_H : E.H + ESC_RAIL_H;
        return [
            escPt(E.uBot, E.vL, 0),
            escPt(E.uBot, E.vL, ESC_RAIL_H),
            escPt(E.uTop, E.vL, topH),
            escPt(E.uTop, E.vR, topH),
            escPt(E.uTop, E.vR, 0),
            escPt(E.uBot, E.vR, 0)
        ];
    }

    function pointInPolygon(x, y, poly) {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const a = poly[i], b = poly[j];
            if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
        }
        return inside;
    }

    // =========================================================================
    // 1D. KORİDOR DEKORU — 3B KATI NESNELER (derinlik sıralı + çarpışmalı)
    // Rehber: MEKAN_TASARLAMA_REHBERI.md "3D Katı Model ve Y-Sorting Standardı"
    // =========================================================================

    const DECOR_PAD = 0.018; // Minkowski ayak payı (iso birimi ≈ 7-8 px)

    // Uzun nesneler (bank, kanepe) "axis" yönünde uzanır; arkalık c0 (arka) tarafında, oturan yön +c'dir.
    // Yerleşim, giriş/merdiven/mağaza çıkışlarından tüm kapılara giden 30 düz tıklama rotasının
    // main.js hareket döngüsü benzetiminde takılmadan geçeceği şekilde seçildi (banklar kapı aralarında
    // duvar önünde, havuz girişten Headwear'e giden çizginin dışında).
    const AVM_DECOR = {
        avm_kat1: [
            { kind: 'fountain', u: 0.58, v: 0.46, rx: 50, ry: 25 },
            { kind: 'bench', axis: 'u', u0: 0.505, u1: 0.605, v0: 0.05, v1: 0.10 },
            { kind: 'bench', axis: 'v', u0: 0.05, u1: 0.10, v0: 0.505, v1: 0.605 },
            { kind: 'plant', u: 0.90, v: 0.08, rx: 16, ry: 8, style: 'light' },
            { kind: 'plant', u: 0.08, v: 0.90, rx: 16, ry: 8, style: 'light' },
            { kind: 'plant', u: 0.42, v: 0.90, rx: 16, ry: 8, style: 'light' },
            { kind: 'kiosk', u0: 0.765, u1: 0.835, v0: 0.80, v1: 0.83 }
        ],
        // Kat 2: galeri boşluğunun karşısına düz yürüyüş zaten mümkün değil (önceden de böyle); kanepeler
        // Chronos-Sartoria duvar koridorunu ve merdiven-Berber yolunu kapatmayacak yerlerde.
        avm_kat2: [
            { kind: 'sofa', axis: 'v', u0: 0.84, u1: 0.90, v0: 0.40, v1: 0.54, flip: true }, // Galeri boşluğuna bakar
            { kind: 'sofa', axis: 'v', u0: 0.05, u1: 0.11, v0: 0.36, v1: 0.50 },
            { kind: 'plant', u: 0.90, v: 0.08, rx: 16, ry: 8, style: 'dark' },
            { kind: 'plant', u: 0.08, v: 0.90, rx: 16, ry: 8, style: 'dark' },
            { kind: 'atriumRail' }
        ]
    };

    function shadeHex(hex, k) {
        if (window.IsoPrimitives) return window.IsoPrimitives.shadeHex(hex, k);
        const n = parseInt(String(hex).replace('#', ''), 16);
        const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
        return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
    }

    function fillQuad(ctx, a, b, c, d, fill) {
        if (window.IsoPrimitives) return window.IsoPrimitives.fillQuad(ctx, a, b, c, d, fill);
        ctx.fillStyle = fill;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
        ctx.fill();
    }

    // İzometrik katı kutu: üst yüz + görünen +u (aydınlık, sol-ön) ve +v (gölgeli, sağ-ön) yüzleri
    function drawIsoBox(ctx, b, color, showU, showV) {
        const P = escPt;
        const { u0, u1, v0, v1, h0, h1 } = b;
        if (showV !== false) fillQuad(ctx, P(u0, v1, h0), P(u1, v1, h0), P(u1, v1, h1), P(u0, v1, h1), shadeHex(color, -0.28));
        if (showU !== false) fillQuad(ctx, P(u1, v0, h0), P(u1, v1, h0), P(u1, v1, h1), P(u1, v0, h1), shadeHex(color, -0.06));
        fillQuad(ctx, P(u0, v0, h1), P(u0, v1, h1), P(u1, v1, h1), P(u1, v0, h1), shadeHex(color, 0.16));
    }

    // Nesneye ait kutuları (eksen/karşı eksen yerel koordinatlarında) dünya u/v kutusuna çevirir
    function localBox(d, a0, a1, c0, c1, h0, h1) {
        return d.axis === 'u'
            ? { u0: a0, u1: a1, v0: c0, v1: c1, h0, h1 }
            : { u0: c0, u1: c1, v0: a0, v1: a1, h0, h1 };
    }

    function getAxisRange(d) {
        return d.axis === 'u' ? { a0: d.u0, a1: d.u1, c0: d.v0, c1: d.v1 } : { a0: d.v0, a1: d.v1, c0: d.u0, c1: d.u1 };
    }

    // Bank (Kat 1): metal ayaklar + meşe oturak + meşe arkalık
    function benchBoxes(d) {
        const { a0, a1, c0, c1 } = getAxisRange(d);
        return [
            { box: localBox(d, a0 + 0.008, a0 + 0.018, c0 + 0.006, c1 - 0.004, 0, 10), color: '#475569' },
            { box: localBox(d, a1 - 0.018, a1 - 0.008, c0 + 0.006, c1 - 0.004, 0, 10), color: '#475569' },
            { box: localBox(d, a0, a1, c0 + 0.004, c1, 10, 15), color: '#b07a45' },
            { box: localBox(d, a0, a1, c0, c0 + 0.010, 15, 33), color: '#9a6435' }
        ];
    }

    // VIP Kanepe (Kat 2): koyu kaide + kadife arkalık + kolçaklar + minder
    function sofaBoxes(d) {
        const { a0, a1, c0, c1 } = getAxisRange(d);
        if (d.flip) { // Arkalık bakana yakın (+c) tarafta: önce minder, sonra arkalık çizilir
            return [
                { box: localBox(d, a0, a1, c0, c1, 0, 8), color: '#1f1430' },
                { box: localBox(d, a0, a0 + 0.014, c0, c1, 8, 24), color: '#5b21b6' },
                { box: localBox(d, a0 + 0.014, a1 - 0.014, c0, c1 - 0.020, 8, 16), color: '#7c3aed' },
                { box: localBox(d, a1 - 0.014, a1, c0, c1, 8, 24), color: '#5b21b6' },
                { box: localBox(d, a0, a1, c1 - 0.020, c1, 8, 34), color: '#6d28d9' }
            ];
        }
        return [
            { box: localBox(d, a0, a1, c0, c1, 0, 8), color: '#1f1430' },
            { box: localBox(d, a0, a1, c0, c0 + 0.020, 8, 34), color: '#6d28d9' },
            { box: localBox(d, a0, a0 + 0.014, c0, c1, 8, 24), color: '#5b21b6' },
            { box: localBox(d, a0 + 0.014, a1 - 0.014, c0 + 0.020, c1, 8, 16), color: '#7c3aed' },
            { box: localBox(d, a1 - 0.014, a1, c0, c1, 8, 24), color: '#5b21b6' }
        ];
    }

    // Uzun nesneyi eksen boyunca dilimler; her dilim kendi sortY'sine sahip olur (uçlardan geçen oyuncuda doğru derinlik)
    function sliceLongDecor(d, parts) {
        const { a0, a1 } = getAxisRange(d);
        const n = Math.max(1, Math.ceil((a1 - a0) / 0.085));
        const slices = [];
        for (let i = 0; i < n; i++) {
            const s0 = a0 + (a1 - a0) * (i / n);
            const s1 = a0 + (a1 - a0) * ((i + 1) / n);
            const boxes = [];
            parts.forEach(pt => {
                const pa0 = d.axis === 'u' ? pt.box.u0 : pt.box.v0;
                const pa1 = d.axis === 'u' ? pt.box.u1 : pt.box.v1;
                const ca0 = Math.max(pa0, s0 - (i > 0 ? 0.0015 : 0));
                const ca1 = Math.min(pa1, s1);
                if (ca1 <= ca0) return;
                const isEnd = ca1 >= pa1 - 1e-6;
                const b = Object.assign({}, pt.box);
                if (d.axis === 'u') { b.u0 = ca0; b.u1 = ca1; } else { b.v0 = ca0; b.v1 = ca1; }
                boxes.push({ box: b, color: pt.color, showU: d.axis === 'u' ? isEnd : true, showV: d.axis === 'v' ? isEnd : true });
            });
            const mid = (s0 + s1) / 2;
            const { c0, c1 } = getAxisRange(d);
            const cm = (c0 + c1) / 2;
            const base = d.axis === 'u' ? isoToScreen(mid, cm) : isoToScreen(cm, mid);
            // -3 px: oturağın kenarına oturan oyuncu (sortY - 6) dilimin önünde kalsın
            slices.push({ sortY: base.y - 3, boxes });
        }
        return slices;
    }

    // --- Yuvarlak / küçük nesneler ---

    function drawPlanter(ctx, d) {
        const c = isoToScreen(d.u, d.v);
        const light = d.style !== 'dark';
        const potH = 22;
        ctx.save();
        // Silindir saksı
        const pg = ctx.createLinearGradient(c.x - d.rx, 0, c.x + d.rx, 0);
        if (light) { pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.55, '#e7e2d8'); pg.addColorStop(1, '#b9b1a2'); }
        else { pg.addColorStop(0, '#a16207'); pg.addColorStop(0.5, '#78350f'); pg.addColorStop(1, '#3b1d08'); }
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, d.rx, d.ry, 0, 0, Math.PI);
        ctx.lineTo(c.x - d.rx, c.y - potH);
        ctx.ellipse(c.x, c.y - potH, d.rx, d.ry, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        // Saksı ağzı + toprak
        ctx.fillStyle = light ? '#f5f1ea' : '#b45309';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - potH, d.rx, d.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3f2a17';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - potH + 0.5, d.rx - 3, d.ry - 1.5, 0, 0, Math.PI * 2); ctx.fill();
        // Gövde
        ctx.strokeStyle = '#5b3a1e';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(c.x, c.y - potH); ctx.quadraticCurveTo(c.x - 3, c.y - potH - 22, c.x + 1, c.y - potH - 40); ctx.stroke();
        // Yaprak kümeleri (ficus): arkadan öne, ışık sol-üstten
        const blobs = [[-12, -62, 15], [12, -64, 14], [0, -76, 15], [-15, -48, 12], [15, -50, 12], [0, -56, 15], [-6, -88, 10], [8, -84, 10]];
        blobs.forEach(([dx, dy, r]) => {
            const g = ctx.createRadialGradient(c.x + dx - r * 0.4, c.y + dy - r * 0.5, 1, c.x + dx, c.y + dy, r);
            g.addColorStop(0, light ? '#4ade80' : '#22c55e');
            g.addColorStop(0.6, light ? '#16a34a' : '#15803d');
            g.addColorStop(1, light ? '#14532d' : '#052e16');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
    }

    function drawKiosk(ctx, d) {
        const P = escPt;
        const um = (d.u0 + d.u1) / 2, vm = (d.v0 + d.v1) / 2;
        ctx.save();
        // Kaide + gövde
        drawIsoBox(ctx, { u0: d.u0 - 0.006, u1: d.u1 + 0.006, v0: d.v0 - 0.006, v1: d.v1 + 0.006, h0: 0, h1: 4 }, '#94a3b8');
        drawIsoBox(ctx, { u0: d.u0, u1: d.u1, v0: d.v0, v1: d.v1, h0: 4, h1: 66 }, '#1e293b');

        // +v yüzünde parlayan dokunmatik ekran (mağaza renkleri listesi)
        const sA = P(d.u1 - 0.006, d.v1, 14), sB = P(d.u0 + 0.006, d.v1, 14);
        const sC = P(d.u0 + 0.006, d.v1, 60), sD = P(d.u1 - 0.006, d.v1, 60);
        ctx.save();
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        fillQuad(ctx, sA, sB, sC, sD, '#0c4a6e');
        ctx.restore();
        ctx.save();
        ctx.beginPath(); ctx.moveTo(sA.x, sA.y); ctx.lineTo(sB.x, sB.y); ctx.lineTo(sC.x, sC.y); ctx.lineTo(sD.x, sD.y); ctx.closePath();
        ctx.clip();
        const rows = ['#38bdf8', '#ec4899', '#eab308', '#0ea5e9', '#a855f7', '#ef4444'];
        rows.forEach((col, i) => {
            const h = 54 - i * 6.5;
            const a = P(d.u1 - 0.011, d.v1, h), b = P(d.u0 + 0.016, d.v1, h);
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        });
        ctx.restore();

        // Üstte "i" bilgi rozeti
        const top = P(um, vm, 66);
        ctx.save();
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#0284c7';
        ctx.beginPath(); ctx.arc(top.x, top.y - 12, 9, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('i', top.x, top.y - 11.5);
        ctx.restore();
        ctx.restore();
    }

    function drawCoffeeTable(ctx, d) {
        const c = isoToScreen(d.u, d.v);
        ctx.save();
        // Pirinç ayak
        ctx.fillStyle = '#a16207';
        ctx.fillRect(c.x - 3, c.y - 14, 6, 14);
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath(); ctx.ellipse(c.x, c.y, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        // Cam tabla
        ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - 16, d.rx, d.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath(); ctx.ellipse(c.x - 7, c.y - 18, 8, 2.5, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // Süs havuzu — statik katman (havza + su) ve heykel katmanı
    function drawFountainBasin(ctx, d) {
        const c = isoToScreen(d.u, d.v);
        const H = 12;
        ctx.save();
        const wg = ctx.createLinearGradient(c.x - d.rx, 0, c.x + d.rx, 0);
        wg.addColorStop(0, '#fbf8f2'); wg.addColorStop(0.55, '#e6dccb'); wg.addColorStop(1, '#b8a98f');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, d.rx, d.ry, 0, 0, Math.PI);
        ctx.lineTo(c.x - d.rx, c.y - H);
        ctx.ellipse(c.x, c.y - H, d.rx, d.ry, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(160, 128, 80, 0.55)'; ctx.lineWidth = 1; ctx.stroke();
        // Mermer kenar
        ctx.fillStyle = '#f7f3ea';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - H, d.rx, d.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c5a059'; ctx.lineWidth = 1.6; ctx.stroke();
        // Su yüzeyi
        const water = ctx.createRadialGradient(c.x - 14, c.y - H - 6, 4, c.x, c.y - H, d.rx - 7);
        water.addColorStop(0, '#a5f3fc'); water.addColorStop(0.55, '#22d3ee'); water.addColorStop(1, '#0e7490');
        ctx.fillStyle = water;
        ctx.beginPath(); ctx.ellipse(c.x, c.y - H + 1, d.rx - 7, d.ry - 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function drawFountainSculpture(ctx, d) {
        const c = isoToScreen(d.u, d.v);
        const base = c.y - 12;
        ctx.save();
        const sg = ctx.createLinearGradient(c.x - 10, 0, c.x + 10, 0);
        sg.addColorStop(0, '#fffdf7'); sg.addColorStop(1, '#bfae90');
        ctx.fillStyle = sg;
        ctx.fillRect(c.x - 6, base - 30, 12, 30);
        ctx.beginPath(); ctx.ellipse(c.x, base, 6, 3, 0, 0, Math.PI); ctx.fill();
        // Üst çanak
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(c.x, base - 30, 20, 10, 0, 0, Math.PI);
        ctx.lineTo(c.x - 20, base - 36);
        ctx.ellipse(c.x, base - 36, 20, 10, 0, Math.PI, 0, true);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath(); ctx.ellipse(c.x, base - 36, 17, 8.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c5a059'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(c.x, base - 36, 20, 10, 0, 0, Math.PI * 2); ctx.stroke();
        // Fıskiye borusu
        ctx.fillStyle = '#d6c7a8';
        ctx.fillRect(c.x - 2.5, base - 52, 5, 16);
        ctx.restore();
    }

    // Canlı su: halka dalgalar + fıskiye su yayları (her karede)
    function drawFountainWaterLive(ctx, d, now) {
        const c = isoToScreen(d.u, d.v);
        const wy = c.y - 11;
        const t = (now || 0) / 1000;
        ctx.save();
        ctx.beginPath(); ctx.ellipse(c.x, wy, d.rx - 7, d.ry - 3.5, 0, 0, Math.PI * 2); ctx.clip();
        for (let i = 0; i < 3; i++) {
            const ph = ((t * 0.5) + i / 3) % 1;
            const r = 22 + ph * (d.rx - 26);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 * (1 - ph)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(c.x, wy, r, r / 2, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        return wy;
    }

    function drawFountainJetsLive(ctx, d, now) {
        const c = isoToScreen(d.u, d.v);
        const topY = c.y - 12 - 52;
        const t = (now || 0) / 1000;
        ctx.save();
        ctx.lineCap = 'round';
        // Çanaktan aşağı süzülen su perdesi
        ctx.strokeStyle = 'rgba(207, 250, 254, 0.55)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 7; i++) {
            const ang = Math.PI * (0.15 + i * 0.1);
            const x = c.x + Math.cos(ang) * 20, y = c.y - 12 - 36 + Math.sin(ang) * 10;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(ang) * 6, y + 10, x + Math.cos(ang) * 8, c.y - 12 + Math.sin(ang) * 6); ctx.stroke();
        }
        // Tepeden fışkıran su yayları
        const pulse = 0.85 + 0.15 * Math.sin(t * 4);
        ctx.strokeStyle = 'rgba(236, 254, 255, 0.85)';
        ctx.lineWidth = 2;
        [-1, -0.45, 0.45, 1].forEach(dir => {
            ctx.beginPath();
            ctx.moveTo(c.x, topY);
            ctx.quadraticCurveTo(c.x + dir * 10, topY - 16 * pulse, c.x + dir * 17, c.y - 12 - 38);
            ctx.stroke();
        });
        ctx.fillStyle = 'rgba(236, 254, 255, 0.9)';
        ctx.beginPath(); ctx.arc(c.x, topY - 2, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // Kat 2 atrium cam korkuluğu (pirinç küpeşte); front: true -> ön iki kenar, false -> arka iki kenar
    function drawAtriumRails(ctx, front) {
        const V = KAT2_VOID, RH = 24;
        const edges = front
            ? [[V.uMin, V.vMax, V.uMax, V.vMax], [V.uMax, V.vMin, V.uMax, V.vMax]]
            : [[V.uMin, V.vMin, V.uMax, V.vMin], [V.uMin, V.vMin, V.uMin, V.vMax]];
        ctx.save();
        edges.forEach(([ua, va, ub, vb]) => {
            const a0 = escPt(ua, va, 0), b0 = escPt(ub, vb, 0), b1 = escPt(ub, vb, RH), a1 = escPt(ua, va, RH);
            fillQuad(ctx, a0, b0, b1, a1, 'rgba(165, 213, 255, 0.20)');
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(b0.x, b0.y); ctx.stroke();
            // Dikmeler
            for (let i = 0; i <= 6; i++) {
                const t = i / 6;
                const p0 = escPt(ua + (ub - ua) * t, va + (vb - va) * t, 0), p1 = escPt(ua + (ub - ua) * t, va + (vb - va) * t, RH);
                ctx.strokeStyle = 'rgba(212, 175, 55, 0.75)'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
            }
            // Pirinç küpeşte
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3.6;
            ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
            ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a1.x, a1.y - 1); ctx.lineTo(b1.x, b1.y - 1); ctx.stroke();
        });
        ctx.restore();
    }

    // Zemin gölgeleri (statik arka plana çizilir; oyuncular üstünden geçer)
    function drawDecorFloorShadows(ctx, floor) {
        const list = AVM_DECOR[floor] || [];
        ctx.save();
        clipToFloor(ctx);
        list.forEach(d => {
            if (d.kind === 'bench' || d.kind === 'sofa' || d.kind === 'kiosk') {
                const e = 0.012;
                const a = isoToScreen(d.u0 - e, d.v0 - e), b = isoToScreen(d.u0 - e, d.v1 + e * 2), c = isoToScreen(d.u1 + e * 2, d.v1 + e * 2), dd = isoToScreen(d.u1 + e * 2, d.v0 - e);
                fillQuad(ctx, a, b, c, dd, 'rgba(0, 0, 0, 0.22)');
                const a2 = isoToScreen(d.u0, d.v0), b2 = isoToScreen(d.u0, d.v1), c2 = isoToScreen(d.u1, d.v1), d2 = isoToScreen(d.u1, d.v0);
                fillQuad(ctx, a2, b2, c2, d2, d.kind === 'bench' ? 'rgba(0, 0, 0, 0.18)' : 'rgba(0, 0, 0, 0.55)');
            } else if (d.kind === 'fountain' || d.kind === 'plant' || d.kind === 'table') {
                const c = isoToScreen(d.u, d.v);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
                ctx.beginPath(); ctx.ellipse(c.x + 4, c.y + 2, d.rx + 8, d.ry + 4, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
                ctx.beginPath(); ctx.ellipse(c.x, c.y, d.rx - 1, d.ry - 1, 0, 0, Math.PI * 2); ctx.fill();
            }
        });
        ctx.restore();
    }

    // --- Dekor sprite önbelleği (statik parçalar bir kez çizilir, her karede drawImage) ---

    function makeSprite(bounds, paint) {
        const m = 6;
        const x0 = Math.floor(bounds.minX - m), y0 = Math.floor(bounds.minY - m);
        const w = Math.ceil(bounds.maxX - bounds.minX + m * 2), h = Math.ceil(bounds.maxY - bounds.minY + m * 2);
        const cv = window.SharpCanvas.wrap(document.createElement('canvas'));
        cv.width = Math.max(1, w); cv.height = Math.max(1, h);
        const c = cv.getContext('2d');
        c.translate(-x0, -y0);
        paint(c);
        return { cv, x0, y0 };
    }

    function boundsOfBoxes(boxes) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        boxes.forEach(({ box: b }) => {
            [b.u0, b.u1].forEach(u => [b.v0, b.v1].forEach(v => [b.h0, b.h1].forEach(h => {
                const p = escPt(u, v, h);
                minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
            })));
        });
        return { minX, minY, maxX, maxY };
    }

    function aroundPoint(c, left, right, up, down) {
        return { minX: c.x - left, maxX: c.x + right, minY: c.y - up, maxY: c.y + down };
    }

    const _decorItemsByFloor = {};

    function getDecorItems(floor) {
        if (_decorItemsByFloor[floor]) return _decorItemsByFloor[floor];
        const items = [];
        (AVM_DECOR[floor] || []).forEach(d => {
            if (d.kind === 'bench' || d.kind === 'sofa') {
                const parts = d.kind === 'bench' ? benchBoxes(d) : sofaBoxes(d);
                sliceLongDecor(d, parts).forEach(sl => {
                    const sp = makeSprite(boundsOfBoxes(sl.boxes), c => sl.boxes.forEach(bx => drawIsoBox(c, bx.box, bx.color, bx.showU, bx.showV)));
                    items.push({ type: 'decor', sortY: sl.sortY, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
                });
            } else if (d.kind === 'plant') {
                const c = isoToScreen(d.u, d.v);
                const sp = makeSprite(aroundPoint(c, 36, 36, 132, 12), cx => drawPlanter(cx, d));
                items.push({ type: 'decor', sortY: c.y, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
            } else if (d.kind === 'kiosk') {
                const c = isoToScreen((d.u0 + d.u1) / 2, (d.v0 + d.v1) / 2);
                const sp = makeSprite(aroundPoint(c, 40, 40, 100, 20), cx => drawKiosk(cx, d));
                items.push({ type: 'decor', sortY: c.y, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
            } else if (d.kind === 'table') {
                const c = isoToScreen(d.u, d.v);
                const sp = makeSprite(aroundPoint(c, d.rx + 4, d.rx + 4, 30, d.ry + 4), cx => drawCoffeeTable(cx, d));
                items.push({ type: 'decor', sortY: c.y, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
            } else if (d.kind === 'fountain') {
                const c = isoToScreen(d.u, d.v);
                const basin = makeSprite(aroundPoint(c, d.rx + 4, d.rx + 4, d.ry + 16, d.ry + 4), cx => drawFountainBasin(cx, d));
                const sculpt = makeSprite(aroundPoint(c, 24, 24, 70, 4), cx => drawFountainSculpture(cx, d));
                items.push({
                    type: 'decor', sortY: c.y,
                    draw: (ctx, now) => {
                        ctx.drawImage(basin.cv, basin.x0, basin.y0);
                        drawFountainWaterLive(ctx, d, now);
                        ctx.drawImage(sculpt.cv, sculpt.x0, sculpt.y0);
                        drawFountainJetsLive(ctx, d, now);
                    }
                });
            } else if (d.kind === 'atriumRail') {
                // Arka iki kenar oyuncularla sıralanır (boşluğun sol/sağ köşe hizası); ön kenarlar statik arka planda
                const corner = isoToScreen(KAT2_VOID.uMax, KAT2_VOID.vMin);
                const top = isoToScreen(KAT2_VOID.uMin, KAT2_VOID.vMin);
                const right = isoToScreen(KAT2_VOID.uMin, KAT2_VOID.vMax);
                const sp = makeSprite({ minX: corner.x, maxX: right.x, minY: top.y - 30, maxY: corner.y + 2 }, cx => drawAtriumRails(cx, false));
                items.push({ type: 'decor', sortY: corner.y, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
            }
        });
        _decorItemsByFloor[floor] = items;
        return items;
    }

    // Dekor çarpışması (ayak noktası fx, fy)
    function checkDecorCollision(floor, fx, fy) {
        const list = AVM_DECOR[floor] || [];
        const iso = screenToIso(fx, fy);
        for (const d of list) {
            if (d.kind === 'bench' || d.kind === 'sofa' || d.kind === 'kiosk') {
                if (iso.u > d.u0 - DECOR_PAD && iso.u < d.u1 + DECOR_PAD && iso.v > d.v0 - DECOR_PAD && iso.v < d.v1 + DECOR_PAD) return true;
            } else if (d.kind === 'fountain' || d.kind === 'plant' || d.kind === 'table') {
                const c = isoToScreen(d.u, d.v);
                const rx = d.rx + 7, ry = d.ry + 3.5;
                if (((fx - c.x) * (fx - c.x)) / (rx * rx) + ((fy - c.y) * (fy - c.y)) / (ry * ry) <= 1) return true;
            }
        }
        return false;
    }

    // Oturma noktaları: oturağın ön kenarında, dilim ortasında (dilim sortY'si base-3 olduğundan oturan oyuncu önde çizilir)
    function buildDecorSeats(floor) {
        const seats = [];
        (AVM_DECOR[floor] || []).forEach(d => {
            if (d.kind !== 'bench' && d.kind !== 'sofa') return;
            const { a0, a1, c0, c1 } = getAxisRange(d);
            const front = d.flip ? c0 - 0.005 : c1 + 0.005; // Oturağın açık kenarı
            const facing = d.flip ? (d.axis === 'u' ? 'up-left' : 'up-right') : (d.axis === 'u' ? 'down-right' : 'down-left');
            const label = d.kind === 'bench' ? 'AVM Dinlenme Bankı' : 'VIP Kadife Kanepe';
            [0.25, 0.75].forEach(t => {
                const a = a0 + (a1 - a0) * t;
                const feet = d.axis === 'u' ? isoToScreen(a, front) : isoToScreen(front, a);
                seats.push({ x: Math.round(feet.x), y: Math.round(feet.y - 21), facing, label });
            });
        });
        return seats;
    }

    // seatRegistry.js'deki AVM kat koltuk listelerini dekordan doldur
    if (window.STATIC_ROOM_SEATS) {
        ['avm_kat1', 'avm_kat2'].forEach(f => {
            const arr = window.STATIC_ROOM_SEATS[f] || (window.STATIC_ROOM_SEATS[f] = []);
            arr.length = 0;
            buildDecorSeats(f).forEach(s => arr.push(s));
        });
    }

    // Kiosk tıklama alanı (ekranda gövde + rozet)
    function isOnKiosk(floor, x, y) {
        const k = (AVM_DECOR[floor] || []).find(d => d.kind === 'kiosk');
        if (!k) return false;
        const c = isoToScreen((k.u0 + k.u1) / 2, (k.v0 + k.v1) / 2);
        return x >= c.x - 22 && x <= c.x + 22 && y >= c.y - 92 && y <= c.y + 6;
    }

    function renderStaticAvmKat1To(bctx, width, height) {
        width = width || CANV_W;
        height = height || CANV_H;
        bctx.clearRect(0, 0, width, height);

        drawBackdropAndShadow(bctx, width, height);
        drawDioramaFloorSlab(bctx, false);
        drawKat1ShellFloor(bctx);
        drawShellWalls(bctx, false);
        drawWallCutThickness(bctx, false);
        drawShellDoorOpenings(bctx, 'avm_kat1');
        drawDecorFloorShadows(bctx, 'avm_kat1');
        drawEscalatorUp(bctx);
        drawEscalatorWayfinding(bctx, false);
    }

    function renderStaticAvmKat2To(bctx, width, height) {
        width = width || CANV_W;
        height = height || CANV_H;
        bctx.clearRect(0, 0, width, height);

        drawBackdropAndShadow(bctx, width, height);
        drawDioramaFloorSlab(bctx, true);
        drawKat2ShellFloor(bctx);
        drawShellWalls(bctx, true);
        drawWallCutThickness(bctx, true);
        drawShellDoorOpenings(bctx, 'avm_kat2');
        drawDecorFloorShadows(bctx, 'avm_kat2');
        drawEscalatorDown(bctx);
        drawEscalatorWayfinding(bctx, true);
        drawAtriumRails(bctx, true); // Ön kenarlar: arkalarında oyuncu duramaz, statik çizilir
    }

    // =========================================================================
    // 2. DİNAMİK RENDER & ZERO-GC Y-SORTING (OYUNCULAR + YOLDAŞ PETLER)
    // =========================================================================

    function drawAvmMallEnvironment(floor) {
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (typeof bgCache !== 'undefined' && bgCache.getCanvas) {
            const bg = bgCache.getCanvas(floor, canvas.width, canvas.height);
            ctx.drawImage(bg, 0, 0);
        } else if (floor === 'avm_kat2') {
            renderStaticAvmKat2To(ctx, canvas.width, canvas.height);
        } else {
            renderStaticAvmKat1To(ctx, canvas.width, canvas.height);
        }
    }

    const _avmSortQueue = [];
    const _avmPlayerSlots = [];
    const _avmPetSlots = [];

    function drawAvmMallForegroundAndPlayers(ctx, now, playerSortPool, floor) {
        if (!ctx) return;
        now = now || Date.now();
        floor = floor || 'avm_kat1';

        _avmSortQueue.length = 0;

        // 1. Oyuncular (sortY = p.y + 21)
        let slotIdx = 0;
        const pool = (playerSortPool && Array.isArray(playerSortPool) && playerSortPool.length > 0) ? playerSortPool : null;
        if (pool) {
            for (let i = 0; i < pool.length; i++) {
                const item = pool[i];
                if (!item || !item.p) continue;
                const baseY = (item.y !== undefined) ? item.y : item.p.y;
                let sortY = baseY + 21;
                if (item.p.action === 'sitting' || item.p.isSitting) sortY -= 6;

                let slot = _avmPlayerSlots[slotIdx];
                if (!slot) {
                    slot = {
                        type: 'player',
                        sortY: 0,
                        p: null,
                        id: null,
                        draw: function () {
                            const drawFn = (typeof drawAnimatedPlayer === 'function')
                                ? drawAnimatedPlayer
                                : (window.drawAnimatedPlayer || null);
                            if (drawFn && this.p) drawFn(this.p, this.id);
                        }
                    };
                    _avmPlayerSlots[slotIdx] = slot;
                }
                slot.sortY = sortY;
                slot.p = item.p;
                slot.id = item.id;
                _avmSortQueue.push(slot);
                slotIdx++;
            }
        }

        // 2. Yoldaş Petler / Korumalar (AVM derinlik kuyruğuna dahil)
        if (window.activeCompanionPets && typeof drawSingleCompanionPet === 'function') {
            let petIdx = 0;
            for (const petId in window.activeCompanionPets) {
                const pet = window.activeCompanionPets[petId];
                if (!pet || (pet.room && pet.room !== floor)) continue;
                const petY = (typeof pet.curY === 'number') ? pet.curY : (pet.y || 0);
                let pSlot = _avmPetSlots[petIdx];
                if (!pSlot) {
                    pSlot = {
                        type: 'pet',
                        sortY: 0,
                        pet: null,
                        draw: function (c, t) {
                            if (this.pet) drawSingleCompanionPet(c, this.pet, this.pet.curX, this.pet.curY, t);
                        }
                    };
                    _avmPetSlots[petIdx] = pSlot;
                }
                pSlot.sortY = petY;
                pSlot.pet = pet;
                _avmSortQueue.push(pSlot);
                petIdx++;
            }
            window._companionPetsDrawnInDepthPool = true;
        }

        // 3. Koridor dekoru (bank, kanepe dilimleri, havuz, saksılar, kiosk, atrium arka korkuluğu)
        const decorItems = getDecorItems(floor);
        for (let i = 0; i < decorItems.length; i++) _avmSortQueue.push(decorItems[i]);

        // 4. Y-Sorting ve Çizim
        _avmSortQueue.sort((a, b) => a.sortY - b.sortY);
        for (let i = 0; i < _avmSortQueue.length; i++) {
            _avmSortQueue[i].draw(ctx, now);
        }
    }

    // =========================================================================
    // 3. 2:1 İZOMETRİK ÇARPIŞMA FİZİĞİ (DIORAMA İLE BİREBİR AYNI SINIRLAR)
    // =========================================================================

    function checkAvmKat1Collision(x, y) {
        const fx = x;
        const fy = y + 21; // Ayak zemin temas noktası
        const iso = screenToIso(fx, fy);

        // Ana Giriş Eşiği (Sahil Yolu çıkış açıklığı: u: 0.49..0.71, v: 0.94..1.10)
        if (iso.u >= 0.49 && iso.u <= 0.71 && iso.v >= 0.94 && iso.v <= 1.10) {
            return false;
        }

        // 2:1 Zemin Eşkenar Dörtgeni Sınırları (Duvar süpürgeliği & ön kesit payı)
        if (iso.u < 0.04 || iso.u > 0.96 || iso.v < 0.04 || iso.v > 0.96) {
            return true;
        }

        // Koridor dekoru (havuz, banklar, saksılar, kiosk)
        return checkDecorCollision('avm_kat1', fx, fy);
    }

    function checkAvmKat2Collision(x, y) {
        const fx = x;
        const fy = y + 21;
        const iso = screenToIso(fx, fy);

        // 2:1 Zemin Sınırları
        if (iso.u < 0.04 || iso.u > 0.96 || iso.v < 0.04 || iso.v > 0.96) {
            return true;
        }

        // Merkezi 2:1 Atrium Boşluğu (Minkowski payı ile düşme engeli)
        const pad = 0.025;
        if (iso.u >= (KAT2_VOID.uMin - pad) && iso.u <= (KAT2_VOID.uMax + pad) &&
            iso.v >= (KAT2_VOID.vMin - pad) && iso.v <= (KAT2_VOID.vMax + pad)) {
            return true;
        }

        // Koridor dekoru (kanepeler, sehpa, saksılar)
        return checkDecorCollision('avm_kat2', fx, fy);
    }

    // =========================================================================
    // 4. TIKLAMA, MOBİL ETKİLEŞİM VE KAPI GEÇİŞLERİ
    // =========================================================================

    // Noktadaki tıklanabilir hedef: 'kiosk', gidilecek oda ya da null (tıklama ve imleç aynı kuralı kullanır)
    function getAvmMallTarget(clickX, clickY, curRoom) {
        // 0. Dijital AVM Rehberi kioskü
        if (isOnKiosk(curRoom, clickX, clickY)) return 'kiosk';

        // 1. Kat 1 Ana Giriş / Sahil Yolu Çıkışı
        if (curRoom === 'avm_kat1' && Math.hypot(clickX - MAIN_ENTRANCE.x, clickY - MAIN_ENTRANCE.y) <= 48) return 'sahil_yolu';

        // 2. Arka Köşe Kat Geçişi / Yürüyen Merdiven (Kat 1 <-> Kat 2)
        const onEscalator = pointInPolygon(clickX, clickY, getEscalatorHitPolygon(curRoom === 'avm_kat2'));
        if (onEscalator || Math.hypot(clickX - FLOOR_TRANSITION.x, clickY - FLOOR_TRANSITION.y) <= 44) {
            return (curRoom === 'avm_kat1') ? 'avm_kat2' : 'avm_kat1';
        }

        // 3. Mağaza Kapı Nişleri ve Işıklı Tabelaları
        const doors = STORE_DOORS[curRoom] || [];
        for (const d of doors) {
            const base = storeDoorBase(d);
            const onSign = Math.abs(clickX - base.x) <= 56 && Math.abs(clickY - (base.y - SIGN_CENTER_H)) <= 34;
            if (onSign || Math.hypot(clickX - d.doorX, clickY - (d.doorY - 35)) <= 46 || Math.hypot(clickX - d.doorX, clickY - d.doorY) <= 42) {
                return d.id;
            }
        }

        return null;
    }

    function handleAvmMallClick(clickX, clickY, curRoom) {
        const target = getAvmMallTarget(clickX, clickY, curRoom);
        if (!target) return false;
        if (target === 'kiosk') window.openAvmDirectoryModal();
        else if (typeof changeRoom === 'function') changeRoom(target);
        return true;
    }
    window.isAvmMallHover = (x, y, room) => !!getAvmMallTarget(x, y, room);

    function handleAvmMallMobileInteract(curRoom) {
        const myP = (typeof myId !== 'undefined' && typeof players !== 'undefined') ? players[myId] : null;
        if (!myP) return false;

        // Kioskün yanındaysa AVM rehberini aç
        const kiosk = (AVM_DECOR[curRoom] || []).find(d => d.kind === 'kiosk');
        if (kiosk) {
            const kc = isoToScreen((kiosk.u0 + kiosk.u1) / 2, (kiosk.v0 + kiosk.v1) / 2);
            if (Math.hypot(myP.x - kc.x, (myP.y + 21) - kc.y) <= 60) {
                window.openAvmDirectoryModal();
                return true;
            }
        }

        if (curRoom === 'avm_kat1' && Math.hypot(myP.x - MAIN_ENTRANCE.x, (myP.y + 21) - MAIN_ENTRANCE.y) <= 65) {
            if (typeof changeRoom === 'function') changeRoom('sahil_yolu');
            return true;
        }

        if (Math.hypot(myP.x - FLOOR_TRANSITION.x, (myP.y + 21) - FLOOR_TRANSITION.y) <= 55) {
            const targetFloor = (curRoom === 'avm_kat1') ? 'avm_kat2' : 'avm_kat1';
            if (typeof changeRoom === 'function') changeRoom(targetFloor);
            return true;
        }

        const doors = STORE_DOORS[curRoom] || [];
        for (const d of doors) {
            if (Math.hypot(myP.x - d.doorX, (myP.y + 21) - d.doorY) <= 58) {
                if (typeof changeRoom === 'function') changeRoom(d.id);
                return true;
            }
        }

        return false;
    }

    function checkAvmMallPortalStep(p) {
        if (!p) return false;
        const curRoom = (typeof currentRoom !== 'undefined') ? currentRoom : 'avm_kat1';
        const fx = p.x;
        const fy = p.y + 21;
        const iso = screenToIso(fx, fy);

        if (curRoom === 'avm_kat1' && iso.u >= 0.50 && iso.u <= 0.70 && iso.v >= 0.96) {
            if (typeof changeRoom === 'function') changeRoom('sahil_yolu');
            return true;
        }

        // Kat geçişi: arka köşe ya da yürüyen merdivenin basamakları (merdivene basan oyuncu içinden yürüyüp geçmez)
        const onSteps = iso.u >= 0.05 && iso.u <= ESCALATOR.uRampBot && iso.v >= ESCALATOR.vL && iso.v <= ESCALATOR.vR - 0.01;
        if ((iso.u <= 0.13 && iso.v <= 0.13) || onSteps) {
            const targetFloor = (curRoom === 'avm_kat1') ? 'avm_kat2' : 'avm_kat1';
            if (typeof changeRoom === 'function') changeRoom(targetFloor);
            return true;
        }

        const doors = STORE_DOORS[curRoom] || [];
        for (const d of doors) {
            if (Math.hypot(fx - d.doorX, fy - d.doorY) <= 34) {
                if (typeof changeRoom === 'function') changeRoom(d.id);
                return true;
            }
        }

        return false;
    }

    // Modal & Asansör Yardımcıları (HTML & diğer modüllerle uyumluluk için korunur)
    window.travelAvmElevator = function (targetFloor) {
        if (typeof changeRoom === 'function') {
            changeRoom(targetFloor);
            window.closeAvmElevatorModal();
        }
    };

    window.openAvmDirectoryModal = function () {
        const modal = document.getElementById('avmDirectoryModal');
        if (modal) modal.style.display = 'flex';
    };

    window.closeAvmDirectoryModal = function () {
        const modal = document.getElementById('avmDirectoryModal');
        if (modal) modal.style.display = 'none';
    };

    window.openAvmElevatorModal = function () {
        const modal = document.getElementById('avmElevatorModal');
        if (modal) modal.style.display = 'flex';
    };

    window.closeAvmElevatorModal = function () {
        const modal = document.getElementById('avmElevatorModal');
        if (modal) modal.style.display = 'none';
    };

    // Dışa Aktarımlar
    window.AVM_DIORAMA = DIORAMA;
    window.avmIsoToScreen = isoToScreen;
    window.avmScreenToIso = screenToIso;
    window.renderStaticAvmKat1To = renderStaticAvmKat1To;
    window.renderStaticAvmKat2To = renderStaticAvmKat2To;
    window.drawAvmMallEnvironment = drawAvmMallEnvironment;
    window.drawAvmMallForegroundAndPlayers = drawAvmMallForegroundAndPlayers;
    window.checkAvmKat1Collision = checkAvmKat1Collision;
    window.checkAvmKat2Collision = checkAvmKat2Collision;
    window.checkAvmMallCollision = function (x, y, floor) {
        return floor === 'avm_kat2' ? checkAvmKat2Collision(x, y) : checkAvmKat1Collision(x, y);
    };
    window.handleAvmMallClick = handleAvmMallClick;
    window.handleAvmMallMobileInteract = handleAvmMallMobileInteract;
    window.checkAvmMallPortalStep = checkAvmMallPortalStep;
    window.AVM_NPCS = AVM_NPCS;
    window.AVM_DECOR = AVM_DECOR;

    // Kamera yakınlaştırması (main.js getRoomCameraZoom): diorama ekranı doldursun, giriş eşiği kadrajda kalsın.
    // 1.125x (kullanıcı kararı: ilk denenen 1.25x'ten %10 küçük), yatayda ortalı (tx = 500 * (1 - k));
    // ty: paspas/basamak (y≈540) alt kenarın içinde, tavan köşesi (y≈19) üstte görünür kalacak şekilde.
    window.ROOM_CAMERA_ZOOM = window.ROOM_CAMERA_ZOOM || {};
    window.ROOM_CAMERA_ZOOM.avm_kat1 = { k: 1.125, tx: -62.5, ty: -25 };
    window.ROOM_CAMERA_ZOOM.avm_kat2 = { k: 1.125, tx: -62.5, ty: -25 };
})();
