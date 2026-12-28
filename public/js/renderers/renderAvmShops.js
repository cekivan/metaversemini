// public/js/renderers/renderAvmShops.js - Grand Sahil AVM 6 Özel Dükkan İç Mekan Render Motoru
// (Oyuncuların dükkanın içine girip görevli NPC'ler ile doğrudan karşı karşıya geldiği butik simülasyonu)

(function () {
    const CANV_W = 1000;
    const CANV_H = 625;

    // 6 Dükkanın Genel Yapılandırması
    const SHOPS = {
        avm_magaza_kiyafet: {
            id: 'avm_magaza_kiyafet',
            parentFloor: 'avm_kat1',
            storeName: 'CADDE MODA | Streetwear & Casual',
            themeColor: '#ec4899',
            badgeBg: 'rgba(236, 72, 153, 0.15)',
            floorType: 'rose_oak',
            category: 'tshirts',
            npc: {
                name: 'Selin',
                title: 'Moda Danışmanı',
                quote: 'Hoş geldiniz! En yeni sokak modası ve tişört koleksiyonum burada ✨',
                avatar: {
                    model: 'classic_2',
                    skinColor: '#ffe4e6',
                    isFemale: true,
                    gender: 'female',
                    hat: 'hair_bob',
                    outfit: null,
                    color: '#ec4899',
                    shirt: '#f43f5e',
                    pants: 'pants_k2_denim_flare',
                    shoes: 'sneakers',
                    action: 'idle'
                }
            }
        },
        avm_magaza_sneaker: {
            id: 'avm_magaza_sneaker',
            parentFloor: 'avm_kat1',
            storeName: 'SNEAKER LAB | Ayakkabı Dünyası',
            themeColor: '#0ea5e9',
            badgeBg: 'rgba(14, 165, 233, 0.15)',
            floorType: 'carbon_tile',
            category: 'shoes',
            npc: {
                name: 'Bora',
                title: 'Sneakerhead',
                quote: 'Selam kanka! Özel sneakerlar ve sokak botları vitrinde 👟',
                avatar: {
                    model: 'classic_2',
                    skinColor: '#ffd1a4',
                    gender: 'male',
                    hat: 'k2_skater_bucket',
                    outfit: null,
                    color: '#0284c7',
                    shirt: 'k2_cyber_street',
                    pants: 'pants_k2_skater_cargo',
                    shoes: 'shoes_k2_chunky_sneaker',
                    action: 'idle'
                }
            }
        },
        avm_magaza_sapka: {
            id: 'avm_magaza_sapka',
            parentFloor: 'avm_kat1',
            storeName: 'HEADWEAR CO. | Şapka & Bere Evi',
            themeColor: '#eab308',
            badgeBg: 'rgba(234, 179, 8, 0.15)',
            floorType: 'timber_herringbone',
            category: 'hats',
            npc: {
                name: 'Caner',
                title: 'Şapkacı',
                quote: 'Tarzınıza hava katacak en şık şapkalar ve bereler hazır 🧢',
                avatar: {
                    model: 'classic_2',
                    skinColor: '#fde047',
                    gender: 'male',
                    hat: 'bere',
                    face: 'mustache',
                    outfit: null,
                    color: '#d97706',
                    shirt: '#d97706',
                    pants: 'pants_classic_jeans',
                    shoes: 'sneakers',
                    action: 'idle'
                }
            }
        },
        avm_magaza_takim: {
            id: 'avm_magaza_takim',
            parentFloor: 'avm_kat2',
            storeName: 'SARTORIA MILANO | Özel Dikim Smokin & Gala',
            themeColor: '#a855f7',
            badgeBg: 'rgba(168, 85, 247, 0.15)',
            floorType: 'royal_velvet_mahogany',
            category: 'outfits',
            npc: {
                name: 'Centilmen Marco',
                title: 'Özel Dikim & Smokin Şefi',
                quote: 'Buona sera! En asil İtalyan smokinleri ve gala elbiseleri emrinizde 🤵',
                avatar: {
                    model: 'classic_2',
                    skinColor: '#ffd1a4',
                    gender: 'male',
                    hat: 'kasket',
                    face: 'mustache',
                    outfit: 'outfit_c2_gentleman',
                    color: '#1e1b4b',
                    shoes: 'boots',
                    action: 'idle'
                }
            }
        },
        avm_magaza_saat: {
            id: 'avm_magaza_saat',
            parentFloor: 'avm_kat2',
            storeName: 'CHRONOS HAUTE HORLOGERIE | VIP Saat & Mücevher',
            themeColor: '#38bdf8',
            badgeBg: 'rgba(56, 189, 248, 0.15)',
            floorType: 'sapphire_obsidian',
            category: 'watches',
            npc: {
                name: 'Artin Usta',
                title: 'Saat Üstadı',
                quote: 'Zaman paha biçilemez evlat. Karakter 2 için özel Astral Tourbillon saatimiz geldi ⌚',
                avatar: {
                    model: 'classic_2',
                    skinColor: '#fde047',
                    gender: 'male',
                    hat: 'sihirbaz',
                    face: 'sunglasses',
                    watch: 'watch_k2_tourbillon_astral',
                    outfit: 'outfit_c2_gentleman',
                    color: '#0369a1',
                    shoes: 'boots',
                    action: 'idle'
                }
            }
        },
        avm_magaza_berber: {
            id: 'avm_magaza_berber',
            parentFloor: 'avm_kat2',
            storeName: 'SALON DE PARIS | VIP Kuaför & Berber',
            themeColor: '#ef4444',
            badgeBg: 'rgba(239, 68, 68, 0.15)',
            floorType: 'checkerboard',
            category: 'faces',
            npc: {
                name: 'Kuaför Arda',
                title: 'Baş Stilist & Berber',
                quote: 'Saç ve sakal stiline hava katmaya hazır mısın? Koltuğa buyur 💈',
                avatar: {
                    model: 'classic_2',
                    skinColor: '#ffd1a4',
                    gender: 'male',
                    hat: 'hair_k2_fade_pompadour',
                    face: 'viking_beard',
                    outfit: null,
                    color: '#18181b',
                    shirt: '#18181b',
                    pants: 'pants_classic_black',
                    shoes: 'sneakers',
                    action: 'idle'
                }
            }
        }
    };

    // =========================================================================
    // İZOMETRİK BUTİK DİORAMASI (Optik ile aynı 2:1 geometri) — PİLOT: Cadde Moda
    // Rehber adım 3: önce boş kabuk (zemin, duvar, giriş/çıkış, çarpışma); mobilya onaydan sonra.
    // Listede olmayan mağazalar aşağıdaki eski düz çizimle çalışmaya devam eder.
    // =========================================================================

    const ISO_SHOP_IDS = new Set(['avm_magaza_kiyafet', 'avm_magaza_sneaker']);

    function isAvmIsoShop(shopId) {
        return ISO_SHOP_IDS.has(shopId);
    }

    // Mağaza başına diorama geometrisi. Karakter her yerde aynı boyutta kalır; büyük mağaza = geniş zemin.
    // Cadde Moda: arka köşe (500,255), sol (150,430), sağ (850,430), ön (500,605).
    // Sneaker Lab: zemin açıklığı 430 (≈1,5x alan); arka köşe (500,170), sol (70,385), sağ (930,385), ön (500,600).
    const SHOP_GEOMS = {
        avm_magaza_kiyafet: { topY: 85, wallH: 170, spanX: 350, spanY: 175 },
        // topY en az wallThick (8) olmalı: 0 iken üst duvar şapkası ekranın üstünde kalıyordu (zemin aynı, duvar 8 px kısa)
        avm_magaza_sneaker: { topY: 8, wallH: 162, spanX: 430, spanY: 215 }
    };
    let SD, SD_BACK, SD_LEFT, SD_RIGHT, SD_FRONT, SD_LWT, SD_RWT, SD_TOP;
    let _geomShop = null;

    // Etkin geometriyi seçer; tüm çizim/çarpışma/tıklama giriş noktaları önce bunu çağırır
    function useShopGeom(shopId) {
        const id = SHOP_GEOMS[shopId] ? shopId : 'avm_magaza_kiyafet';
        if (_geomShop === id) return;
        const g = SHOP_GEOMS[id];
        SD = { topX: 500, topY: g.topY, wallH: g.wallH, spanX: g.spanX, spanY: g.spanY, slabH: 18, wallThick: 8 };
        SD_TOP = { x: 500, y: g.topY };
        SD_BACK = { x: 500, y: g.topY + g.wallH };
        SD_LWT = { x: 500 - g.spanX, y: g.topY + g.spanY };
        SD_RWT = { x: 500 + g.spanX, y: g.topY + g.spanY };
        SD_LEFT = { x: 500 - g.spanX, y: g.topY + g.spanY + g.wallH };
        SD_RIGHT = { x: 500 + g.spanX, y: g.topY + g.spanY + g.wallH };
        SD_FRONT = { x: 500, y: SD_LEFT.y + g.spanY };
        _geomShop = id;
    }
    useShopGeom('avm_magaza_kiyafet');

    // u: arka köşeden sol köşeye, v: arka köşeden sağ köşeye [0..1]
    function sIso(u, v) {
        return { x: SD_BACK.x + SD.spanX * (v - u), y: SD_BACK.y + SD.spanY * (u + v) };
    }
    function sIsoInv(x, y) {
        const dx = (x - SD_BACK.x) / SD.spanX, dy = (y - SD_BACK.y) / SD.spanY;
        return { u: (dy - dx) / 2, v: (dy + dx) / 2 };
    }

    // Giriş/çıkış eşiği: ön-sağ kenar (v = 1), u 0.51..0.69 — Optik ve AVM girişleriyle aynı taraf
    const ISO_ENTRANCE = { u: 0.60, v: 1.0 };
    // Satış danışmanı: kasa tezgâhının önünde, açık alanda (rehber: NPC bankonun arkasına gömülmez, tam boy görünür)
    const ISO_NPC_BY_SHOP = {
        avm_magaza_kiyafet: { u: 0.36, v: 0.34 },
        avm_magaza_sneaker: { u: 0.30, v: 0.30 } // kabuk aşamasında arka orta; döşemede tezgâh önüne alınacak
    };

    // Mağazaya özel malzeme paletleri
    const ISO_THEMES = {
        avm_magaza_kiyafet: {
            floor: ['#f1dccb', '#e6c7b0', '#d6ae93'],   // Gül tonlu açık meşe
            plank: 'rgba(122, 72, 46, 0.22)',
            wallL: ['#fff8fb', '#fdeef5', '#f8dce9'],   // Pudra pembe (aydınlık sol duvar)
            wallR: ['#f6e1ea', '#eccbd9', '#dfb4c6'],   // Gölgeli sağ duvar
            trim: '#ffffff',
            baseboard: '#ec4899',
            cutL: '#f3d7e3', cutR: '#c995ab', capL: '#ffffff', capR: '#f7e6ee',
            slabL: ['#e9d3c2', '#f3e2d4', '#cdb19b'],
            slabR: ['#a8846c', '#8d6c56', '#6f5241'],
            mat: '#be185d', matStroke: '#fbcfe8', matText: '#fdf2f8',
            floorStyle: 'planks', pool: 'rgba(255, 250, 245, 0.35)'
        },
        avm_magaza_sneaker: {
            floor: ['#c3c8cf', '#adb3bc', '#929aa5'],   // Cilalı beton
            plank: 'rgba(55, 65, 81, 0.22)',
            wallL: ['#3b4657', '#344052', '#2c3646'],   // Grafit (aydınlık sol duvar)
            wallR: ['#2b3442', '#242c39', '#1c232e'],   // Gölgeli sağ duvar
            trim: '#64748b',
            baseboard: '#0ea5e9',                        // Camgöbeği neon süpürgelik
            cutL: '#4b5563', cutR: '#1f2937', capL: '#64748b', capR: '#475569',
            slabL: ['#a3a9b2', '#bcc2ca', '#858d98'],
            slabR: ['#5b6470', '#4a525d', '#3a414a'],
            mat: '#0369a1', matStroke: '#7dd3fc', matText: '#e0f2fe',
            floorStyle: 'tiles', pool: 'rgba(224, 242, 254, 0.30)'
        }
    };

    function sQuad(c, pts, fill) {
        c.fillStyle = fill;
        c.beginPath();
        c.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
        c.closePath();
        c.fill();
    }

    function drawIsoShopShell(bctx, shop, width, height) {
        const T = ISO_THEMES[shop.id];

        // 1. Arka plan vinyeti + diorama altı gölge
        const bg = bctx.createRadialGradient(500, 312, 100, 500, 312, 580);
        bg.addColorStop(0, '#0d1120'); bg.addColorStop(0.65, '#060810'); bg.addColorStop(1, '#000000');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, width, height);
        bctx.save();
        const shY = SD_FRONT.y + 9, shR = SD.spanX + 40;
        const sh = bctx.createRadialGradient(500, shY, 40, 500, shY, shR - 10);
        sh.addColorStop(0, 'rgba(0,0,0,0.85)'); sh.addColorStop(0.5, 'rgba(0,0,0,0.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        bctx.fillStyle = sh;
        bctx.beginPath(); bctx.ellipse(500, shY, shR, 55, 0, 0, Math.PI * 2); bctx.fill();
        bctx.restore();

        // 2. Zemin kaidesi (iki ön kesit yüzü)
        const sH = SD.slabH;
        let g = bctx.createLinearGradient(SD_LEFT.x, SD_LEFT.y, SD_FRONT.x, SD_FRONT.y);
        g.addColorStop(0, T.slabL[0]); g.addColorStop(0.5, T.slabL[1]); g.addColorStop(1, T.slabL[2]);
        sQuad(bctx, [SD_LEFT, SD_FRONT, { x: SD_FRONT.x, y: SD_FRONT.y + sH }, { x: SD_LEFT.x, y: SD_LEFT.y + sH }], g);
        g = bctx.createLinearGradient(SD_FRONT.x, SD_FRONT.y, SD_RIGHT.x, SD_RIGHT.y);
        g.addColorStop(0, T.slabR[0]); g.addColorStop(0.6, T.slabR[1]); g.addColorStop(1, T.slabR[2]);
        sQuad(bctx, [SD_FRONT, SD_RIGHT, { x: SD_RIGHT.x, y: SD_RIGHT.y + sH }, { x: SD_FRONT.x, y: SD_FRONT.y + sH }], g);
        bctx.strokeStyle = 'rgba(255, 250, 245, 0.85)'; bctx.lineWidth = 1.4;
        bctx.beginPath(); bctx.moveTo(SD_LEFT.x, SD_LEFT.y); bctx.lineTo(SD_FRONT.x, SD_FRONT.y); bctx.lineTo(SD_RIGHT.x, SD_RIGHT.y); bctx.stroke();

        // 3. Zemin: açık meşe parke (u ekseni boyunca tahtalar, şaşırtmalı derzler)
        bctx.save();
        bctx.beginPath(); bctx.moveTo(SD_BACK.x, SD_BACK.y); bctx.lineTo(SD_RIGHT.x, SD_RIGHT.y); bctx.lineTo(SD_FRONT.x, SD_FRONT.y); bctx.lineTo(SD_LEFT.x, SD_LEFT.y); bctx.closePath();
        bctx.clip();
        g = bctx.createLinearGradient(SD_LEFT.x, SD_BACK.y, SD_RIGHT.x, SD_FRONT.y);
        g.addColorStop(0, T.floor[0]); g.addColorStop(0.55, T.floor[1]); g.addColorStop(1, T.floor[2]);
        bctx.fillStyle = g;
        bctx.fillRect(SD_LEFT.x, SD_BACK.y, SD_RIGHT.x - SD_LEFT.x, SD_FRONT.y - SD_BACK.y);
        bctx.strokeStyle = T.plank; bctx.lineWidth = 1;
        if (T.floorStyle === 'tiles') {
            // Büyük format cilalı beton karolar (iki eksende ızgara) + hafif parlama lekeleri
            const n = 10;
            for (let i = 1; i < n; i++) {
                const t = i / n;
                let a = sIso(0, t), b = sIso(1, t);
                bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(b.x, b.y); bctx.stroke();
                a = sIso(t, 0); b = sIso(t, 1);
                bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(b.x, b.y); bctx.stroke();
            }
            bctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            [[0.3, 0.6], [0.65, 0.35], [0.7, 0.75]].forEach(([u, v]) => {
                const p = sIso(u, v);
                bctx.beginPath(); bctx.ellipse(p.x, p.y, 70, 30, 0, 0, Math.PI * 2); bctx.fill();
            });
        } else {
            // Açık meşe parke (u ekseni boyunca tahtalar, şaşırtmalı derzler)
            const rows = 18;
            for (let i = 1; i < rows; i++) {
                const t = i / rows;
                const a = sIso(0, t), b = sIso(1, t);
                bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(b.x, b.y); bctx.stroke();
            }
            for (let i = 0; i < rows; i++) {
                const v0 = i / rows, v1 = (i + 1) / rows;
                for (let u = (i % 2 ? 0.11 : 0.22); u < 1; u += 0.33) {
                    const a = sIso(u, v0), b = sIso(u, v1);
                    bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(b.x, b.y); bctx.stroke();
                }
            }
        }
        // Tavan ışığı havuzu (zemin merkezinde) + duvar dibi temas gölgesi
        const fc = sIso(0.5, 0.5);
        const pool = bctx.createRadialGradient(fc.x, fc.y, 20, fc.x, fc.y, SD.spanX * 0.75);
        pool.addColorStop(0, T.pool); pool.addColorStop(1, 'rgba(255, 255, 255, 0)');
        bctx.fillStyle = pool;
        bctx.beginPath(); bctx.ellipse(fc.x, fc.y, SD.spanX * 0.86, SD.spanY * 0.86, 0, 0, Math.PI * 2); bctx.fill();
        sQuad(bctx, [SD_BACK, SD_LEFT, sIso(1, 0.07), sIso(0, 0.07)], 'rgba(70, 40, 30, 0.10)');
        sQuad(bctx, [SD_BACK, SD_RIGHT, sIso(0.07, 1), sIso(0.07, 0)], 'rgba(60, 30, 20, 0.14)');
        bctx.restore();

        // 4. Duvarlar (sol aydınlık, sağ gölgeli)
        bctx.save();
        bctx.beginPath(); bctx.moveTo(SD_TOP.x, SD_TOP.y); bctx.lineTo(SD_LWT.x, SD_LWT.y); bctx.lineTo(SD_LEFT.x, SD_LEFT.y); bctx.lineTo(SD_BACK.x, SD_BACK.y); bctx.closePath();
        bctx.clip();
        g = bctx.createLinearGradient(SD_TOP.x, SD_TOP.y, SD_LEFT.x, SD_LEFT.y);
        g.addColorStop(0, T.wallL[0]); g.addColorStop(0.5, T.wallL[1]); g.addColorStop(1, T.wallL[2]);
        bctx.fillStyle = g; bctx.fillRect(SD_LWT.x - 10, SD_TOP.y - 10, SD.spanX + 20, SD.wallH + SD.spanY + 20);
        const shadeL = bctx.createLinearGradient(0, SD_TOP.y, 0, SD_LEFT.y - 60);
        shadeL.addColorStop(0, 'rgba(0,0,0,0.10)'); shadeL.addColorStop(0.35, 'rgba(0,0,0,0)');
        bctx.fillStyle = shadeL; bctx.fillRect(SD_LWT.x - 10, SD_TOP.y - 10, SD.spanX + 20, SD.wallH + SD.spanY + 20);
        bctx.restore();

        bctx.save();
        bctx.beginPath(); bctx.moveTo(SD_TOP.x, SD_TOP.y); bctx.lineTo(SD_RWT.x, SD_RWT.y); bctx.lineTo(SD_RIGHT.x, SD_RIGHT.y); bctx.lineTo(SD_BACK.x, SD_BACK.y); bctx.closePath();
        bctx.clip();
        g = bctx.createLinearGradient(SD_TOP.x, SD_TOP.y, SD_RIGHT.x, SD_RIGHT.y);
        g.addColorStop(0, T.wallR[0]); g.addColorStop(0.5, T.wallR[1]); g.addColorStop(1, T.wallR[2]);
        bctx.fillStyle = g; bctx.fillRect(SD_TOP.x - 10, SD_TOP.y - 10, SD.spanX + 20, SD.wallH + SD.spanY + 20);
        bctx.restore();

        // Tavan pervazı + süpürgelik (mağaza rengi) + köşe gölgesi
        bctx.lineCap = 'round';
        bctx.strokeStyle = T.trim; bctx.lineWidth = 3.5;
        bctx.beginPath(); bctx.moveTo(SD_LWT.x, SD_LWT.y); bctx.lineTo(SD_TOP.x, SD_TOP.y); bctx.lineTo(SD_RWT.x, SD_RWT.y); bctx.stroke();
        bctx.strokeStyle = T.baseboard; bctx.lineWidth = 4;
        bctx.beginPath(); bctx.moveTo(SD_LEFT.x, SD_LEFT.y); bctx.lineTo(SD_BACK.x, SD_BACK.y); bctx.lineTo(SD_RIGHT.x, SD_RIGHT.y); bctx.stroke();
        const corner = bctx.createLinearGradient(SD_TOP.x - 7, 0, SD_TOP.x + 7, 0);
        corner.addColorStop(0, 'rgba(0,0,0,0.10)'); corner.addColorStop(0.5, 'rgba(0,0,0,0.30)'); corner.addColorStop(1, 'rgba(0,0,0,0.08)');
        bctx.fillStyle = corner; bctx.fillRect(SD_TOP.x - 4, SD_TOP.y, 8, SD.wallH);

        // 5. Duvar kesit kalınlığı (dış kenarlar + üst şapkalar)
        const wT = SD.wallThick;
        sQuad(bctx, [SD_LWT, { x: SD_LWT.x - wT, y: SD_LWT.y - wT * 0.5 }, { x: SD_LEFT.x - wT, y: SD_LEFT.y - wT * 0.5 }, SD_LEFT], T.cutL);
        sQuad(bctx, [SD_RWT, { x: SD_RWT.x + wT, y: SD_RWT.y - wT * 0.5 }, { x: SD_RIGHT.x + wT, y: SD_RIGHT.y - wT * 0.5 }, SD_RIGHT], T.cutR);
        sQuad(bctx, [SD_TOP, { x: SD_TOP.x, y: SD_TOP.y - wT }, { x: SD_LWT.x - wT, y: SD_LWT.y - wT * 0.5 }, SD_LWT], T.capL);
        sQuad(bctx, [SD_TOP, { x: SD_TOP.x, y: SD_TOP.y - wT }, { x: SD_RWT.x + wT, y: SD_RWT.y - wT * 0.5 }, SD_RWT], T.capR);

        // 6. Giriş eşiği: dış mermer basamak + mağaza renginde paspas + "AVM" yönü
        const ex = sIso(ISO_ENTRANCE.u, ISO_ENTRANCE.v);
        bctx.save();
        bctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        bctx.beginPath(); bctx.ellipse(ex.x + 6, ex.y + 20, 56, 20, -0.46, 0, Math.PI * 2); bctx.fill();
        bctx.fillStyle = '#9e9078';
        bctx.beginPath(); bctx.ellipse(ex.x + 4, ex.y + 13, 52, 17, -0.46, 0, Math.PI * 2); bctx.fill();
        g = bctx.createLinearGradient(ex.x - 48, ex.y - 10, ex.x + 52, ex.y + 14);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#efe9dc'); g.addColorStop(1, '#d3c6af');
        bctx.fillStyle = g;
        bctx.beginPath(); bctx.ellipse(ex.x + 2, ex.y + 3, 52, 17, -0.46, 0, Math.PI * 2); bctx.fill();
        sQuad(bctx, [sIso(0.51, 0.93), sIso(0.69, 0.93), sIso(0.69, 1.0), sIso(0.51, 1.0)], T.mat);
        bctx.strokeStyle = T.matStroke; bctx.lineWidth = 1.4;
        bctx.stroke();
        // Paspas üzerine zemin düzleminde yazı: paspasın uzun ekseni (u) boyunca, soldan sağa yükselerek okunur
        const mc = sIso(0.60, 0.965);
        bctx.translate(mc.x, mc.y);
        bctx.transform(1, -0.5, 1, 0.5, 0, 0);
        bctx.fillStyle = T.matText;
        bctx.font = 'bold 9px sans-serif';
        bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
        bctx.fillText('ÇIKIŞ · AVM', 0, 0);
        bctx.restore();

        // 7. Mağazaya özel duvar düzeni + zemin gölgeleri (döşenmiş butikler)
        if (shop.id === 'avm_magaza_kiyafet') {
            drawKiyafetWallDecor(bctx);
            drawKiyafetFloorShadows(bctx);
        }
    }

    // =========================================================================
    // CADDE MODA DÖŞEMESİ (rehber adım 8-9): duvar düzeni (statik) + 3B katı zemin mobilyaları (derinlik sıralı)
    // =========================================================================

    const S_PAD = 0.018; // Minkowski ayak payı (iso birimi)

    function sPt(u, v, h) {
        const p = sIso(u, v);
        return { x: p.x, y: p.y - h };
    }

    function sShade(hex, k) {
        const n = parseInt(String(hex).replace('#', ''), 16);
        const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
        return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
    }

    // İzometrik katı kutu: üst + görünen +u (aydınlık) ve +v (gölgeli) yüzleri
    function sBox(c, b, color, showU, showV) {
        if (showV !== false) sQuad(c, [sPt(b.u0, b.v1, b.h0), sPt(b.u1, b.v1, b.h0), sPt(b.u1, b.v1, b.h1), sPt(b.u0, b.v1, b.h1)], sShade(color, -0.26));
        if (showU !== false) sQuad(c, [sPt(b.u1, b.v0, b.h0), sPt(b.u1, b.v1, b.h0), sPt(b.u1, b.v1, b.h1), sPt(b.u1, b.v0, b.h1)], sShade(color, -0.05));
        sQuad(c, [sPt(b.u0, b.v0, b.h1), sPt(b.u0, b.v1, b.h1), sPt(b.u1, b.v1, b.h1), sPt(b.u1, b.v0, b.h1)], sShade(color, 0.16));
    }

    // Duvar düzlemine skew: sol duvar (v=0) için isLeft, sağ duvar (u=0) için !isLeft. Yerel y yukarı negatif.
    function sWallSkew(c, base, isLeft) {
        c.translate(base.x, base.y);
        c.transform(1, isLeft ? -0.5 : 0.5, 0, 1, 0, 0);
    }

    const TEE_COLORS = ['#ec4899', '#ffffff', '#38bdf8', '#facc15', '#a855f7', '#22c55e', '#f97316', '#0f172a', '#f9a8d4'];

    // Basit tişört silüeti (duvar ya da yüz düzleminde), (x, y) omuz ortası
    function drawTeeShape(c, x, y, w, h, color) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x - w * 0.5, y + 2);
        c.lineTo(x - w * 0.2, y);
        c.quadraticCurveTo(x, y + 3, x + w * 0.2, y);
        c.lineTo(x + w * 0.5, y + 2);
        c.lineTo(x + w * 0.42, y + h * 0.32);
        c.lineTo(x + w * 0.3, y + h * 0.3);
        c.lineTo(x + w * 0.3, y + h);
        c.lineTo(x - w * 0.3, y + h);
        c.lineTo(x - w * 0.3, y + h * 0.3);
        c.lineTo(x - w * 0.42, y + h * 0.32);
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(0, 0, 0, 0.18)';
        c.lineWidth = 0.8;
        c.stroke();
    }

    // --- Statik duvar düzeni (bgCache'e girer) ---
    function drawKiyafetWallDecor(bctx) {
        // 1. Sol duvar: katlanmış tişörtlü küp raf (u 0.08..0.42)
        bctx.save();
        sWallSkew(bctx, sIso(0.25, 0), true);
        bctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        bctx.fillRect(-60, -118, 124, 104);
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(-62, -122, 124, 104);
        const cols = 4, rows = 3, cw = 124 / cols, rh = 104 / rows;
        for (let r = 0; r < rows; r++) {
            for (let k = 0; k < cols; k++) {
                const x0 = -62 + k * cw + 3, y0 = -122 + r * rh + 3;
                bctx.fillStyle = '#f3dbe6';
                bctx.fillRect(x0, y0, cw - 6, rh - 6);
                // Katlanmış tişört yığını
                for (let s = 0; s < 3; s++) {
                    bctx.fillStyle = TEE_COLORS[(r * 4 + k + s) % TEE_COLORS.length];
                    bctx.fillRect(x0 + 4, y0 + rh - 12 - s * 5, cw - 14, 4.2);
                    bctx.fillStyle = 'rgba(0,0,0,0.12)';
                    bctx.fillRect(x0 + 4, y0 + rh - 8.2 - s * 5, cw - 14, 0.8);
                }
            }
        }
        bctx.strokeStyle = '#e9c3d4';
        bctx.lineWidth = 1.5;
        bctx.strokeRect(-62, -122, 124, 104);
        bctx.restore();

        // 2. Sol duvar: askılı tişört rayı (u 0.50..0.86)
        bctx.save();
        sWallSkew(bctx, sIso(0.68, 0), true);
        bctx.strokeStyle = '#cbd5e1';
        bctx.lineWidth = 3;
        bctx.lineCap = 'round';
        bctx.beginPath(); bctx.moveTo(-62, -86); bctx.lineTo(62, -86); bctx.stroke();
        bctx.fillStyle = '#94a3b8';
        bctx.fillRect(-64, -90, 4, 10); bctx.fillRect(60, -90, 4, 10);
        for (let i = 0; i < 9; i++) {
            const x = -54 + i * 13.5;
            bctx.strokeStyle = '#64748b'; bctx.lineWidth = 1;
            bctx.beginPath(); bctx.moveTo(x, -86); bctx.lineTo(x, -82); bctx.stroke();
            drawTeeShape(bctx, x, -81, 16, 30, TEE_COLORS[i % TEE_COLORS.length]);
        }
        bctx.restore();

        // 3. Sol duvar: pembe neon "CADDE MODA" logosu (rayın üstünde)
        bctx.save();
        sWallSkew(bctx, sIso(0.62, 0), true);
        bctx.shadowColor = '#ec4899';
        bctx.shadowBlur = 14;
        bctx.fillStyle = '#ffe4f1';
        bctx.font = 'italic 900 22px sans-serif';
        bctx.textAlign = 'center';
        bctx.textBaseline = 'middle';
        bctx.fillText('CADDE MODA', 0, -134);
        bctx.shadowBlur = 6;
        bctx.strokeStyle = '#ec4899';
        bctx.lineWidth = 1.2;
        bctx.strokeText('CADDE MODA', 0, -134);
        bctx.shadowBlur = 0;
        bctx.fillStyle = '#be185d';
        bctx.font = 'bold 8px sans-serif';
        bctx.fillText('STREETWEAR · CASUAL', 0, -117);
        bctx.restore();

        // 4. Sağ duvar: altın çerçeveli boy aynası (v ≈ 0.36)
        bctx.save();
        sWallSkew(bctx, sIso(0, 0.36), false);
        bctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        bctx.beginPath(); bctx.roundRect(-20, -112, 44, 100, [20, 20, 3, 3]); bctx.fill();
        bctx.fillStyle = '#d4af37';
        bctx.beginPath(); bctx.roundRect(-23, -116, 46, 104, [22, 22, 3, 3]); bctx.fill();
        const mg = bctx.createLinearGradient(-20, -112, 20, -14);
        mg.addColorStop(0, '#f0f9ff'); mg.addColorStop(0.45, '#bae6fd'); mg.addColorStop(1, '#e0f2fe');
        bctx.fillStyle = mg;
        bctx.beginPath(); bctx.roundRect(-19, -112, 38, 96, [19, 19, 2, 2]); bctx.fill();
        bctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        bctx.beginPath(); bctx.moveTo(-12, -96); bctx.lineTo(-4, -104); bctx.lineTo(-14, -40); bctx.lineTo(-17, -48); bctx.closePath(); bctx.fill();
        bctx.restore();

        // 5. Sağ duvar: "YENİ SEZON" moda posteri (v ≈ 0.52)
        bctx.save();
        sWallSkew(bctx, sIso(0, 0.52), false);
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(-17, -118, 34, 46);
        const pg = bctx.createLinearGradient(0, -115, 0, -75);
        pg.addColorStop(0, '#f472b6'); pg.addColorStop(1, '#a855f7');
        bctx.fillStyle = pg;
        bctx.fillRect(-14, -115, 28, 40);
        drawTeeShape(bctx, 0, -110, 16, 18, '#ffffff');
        bctx.fillStyle = '#ffffff';
        bctx.font = 'bold 6px sans-serif';
        bctx.textAlign = 'center';
        bctx.fillText('YENİ SEZON', 0, -80);
        bctx.restore();

        // 6. Zemin: teşhir masası altında yuvarlak pembe halı (masanın konumunu izler)
        const tbl = KIYAFET_FURNITURE.find(d => d.id === 'table');
        const rc = sIso((tbl.u0 + tbl.u1) / 2, (tbl.v0 + tbl.v1) / 2);
        bctx.save();
        bctx.fillStyle = '#fbcfe8';
        bctx.beginPath(); bctx.ellipse(rc.x, rc.y, 64, 32, 0, 0, Math.PI * 2); bctx.fill();
        bctx.strokeStyle = '#ec4899'; bctx.lineWidth = 2;
        bctx.beginPath(); bctx.ellipse(rc.x, rc.y, 56, 28, 0, 0, Math.PI * 2); bctx.stroke();
        bctx.strokeStyle = 'rgba(236, 72, 153, 0.35)'; bctx.lineWidth = 1;
        bctx.beginPath(); bctx.ellipse(rc.x, rc.y, 44, 22, 0, 0, Math.PI * 2); bctx.stroke();
        bctx.restore();
    }

    // --- Zemin mobilyaları (tanımlar: kutular iso u/v/h; yuvarlaklar merkez + yarıçap) ---
    // Yerleşim, girişten Selin'e/aynaya/kabine/puflara/askılık arasına/logo ve raf önüne ve geri çıkışa giden
    // düz tıklama rotalarının main.js hareket benzetiminde takılmadan geçeceği şekilde seçildi.
    const KIYAFET_FURNITURE = [
        { id: 'counter', kind: 'counter', axis: 'u', u0: 0.30, u1: 0.46, v0: 0.17, v1: 0.25 },
        { id: 'rackA', kind: 'rack', axis: 'v', u0: 0.52, u1: 0.56, v0: 0.20, v1: 0.40 },
        { id: 'rackB', kind: 'rack', axis: 'v', u0: 0.74, u1: 0.78, v0: 0.20, v1: 0.40 },
        { id: 'table', kind: 'table', u0: 0.67, u1: 0.77, v0: 0.61, v1: 0.71 },
        { id: 'fitting', kind: 'fitting', axis: 'v', u0: 0.005, u1: 0.13, v0: 0.62, v1: 0.86 },
        { id: 'manA', kind: 'mannequin', u: 0.83, v: 0.60, rx: 12, ry: 6, outfit: '#ec4899' },
        { id: 'manB', kind: 'mannequin', u: 0.92, v: 0.50, rx: 12, ry: 6, outfit: '#38bdf8' },
        // Puflar kabinin sol önünde (kabin önü açık kalsın; benzetimde 22/22 rota açık)
        { id: 'poufA', kind: 'pouf', u: 0.30, v: 0.86, rx: 14, ry: 7 },
        { id: 'poufB', kind: 'pouf', u: 0.38, v: 0.88, rx: 14, ry: 7 },
        { id: 'plant', kind: 'plant', u: 0.90, v: 0.09, rx: 14, ry: 7 }
    ];

    function sAxisRange(d) {
        return d.axis === 'u' ? { a0: d.u0, a1: d.u1, c0: d.v0, c1: d.v1 } : { a0: d.v0, a1: d.v1, c0: d.u0, c1: d.u1 };
    }

    function sLocalBox(d, a0, a1, c0, c1, h0, h1) {
        return d.axis === 'u' ? { u0: a0, u1: a1, v0: c0, v1: c1, h0, h1 } : { u0: c0, u1: c1, v0: a0, v1: a1, h0, h1 };
    }

    // Kasa tezgâhı: beyaz lake gövde, pembe ön şerit, mermer tabla; üstte POS ve poşetler (ekstra çizimler)
    function counterParts(d) {
        const { a0, a1, c0, c1 } = sAxisRange(d);
        return {
            boxes: [
                { box: sLocalBox(d, a0, a1, c0, c1, 0, 34), color: '#fdf2f8' },
                { box: sLocalBox(d, a0 + 0.01, a1 - 0.01, c1 - 0.004, c1, 8, 26), color: '#ec4899' },
                { box: sLocalBox(d, a0 - 0.006, a1 + 0.006, c0 - 0.006, c1 + 0.006, 34, 38), color: '#f5f5f4' }
            ],
            extras: [
                { a: a0 + 0.05, draw: (c) => { // POS cihazı
                    const b = sLocalBox(d, a0 + 0.04, a0 + 0.065, c0 + 0.02, c0 + 0.045, 38, 46);
                    sBox(c, b, '#1e293b');
                    const sc = sPt((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, 46.5);
                    c.fillStyle = '#38bdf8'; c.beginPath(); c.ellipse(sc.x, sc.y, 4, 2, 0, 0, Math.PI * 2); c.fill();
                } },
                { a: a1 - 0.04, draw: (c) => { // Pembe alışveriş poşetleri
                    [[a1 - 0.06, '#ec4899'], [a1 - 0.035, '#ffffff']].forEach(([aa, col]) => {
                        const b = sLocalBox(d, aa, aa + 0.02, c0 + 0.015, c0 + 0.05, 38, 54);
                        sBox(c, b, col);
                        const t = sPt((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, 54);
                        c.strokeStyle = col === '#ffffff' ? '#ec4899' : '#9d174d'; c.lineWidth = 1.2;
                        c.beginPath(); c.arc(t.x, t.y, 3, Math.PI, 0); c.stroke();
                    });
                } }
            ]
        };
    }

    // Askılık: krom ayaklar + üst bar; tişörtler bar boyunca kenardan görünen paneller (ekstra çizim)
    function rackParts(d) {
        const { a0, a1, c0, c1 } = sAxisRange(d);
        const cm = (c0 + c1) / 2;
        const extras = [];
        const n = 8;
        for (let i = 0; i < n; i++) {
            const a = a0 + 0.02 + (a1 - a0 - 0.04) * (i / (n - 1));
            const col = TEE_COLORS[(i + (d.id === 'rackB' ? 3 : 0)) % TEE_COLORS.length];
            extras.push({ a, draw: (c) => {
                const p = d.axis === 'v'
                    ? [sPt(cm - 0.035, a, 58), sPt(cm + 0.035, a, 58), sPt(cm + 0.03, a, 26), sPt(cm - 0.03, a, 26)]
                    : [sPt(a, cm - 0.035, 58), sPt(a, cm + 0.035, 58), sPt(a, cm + 0.03, 26), sPt(a, cm - 0.03, 26)];
                sQuad(c, p, col);
                c.strokeStyle = 'rgba(0, 0, 0, 0.22)'; c.lineWidth = 0.8;
                c.beginPath(); c.moveTo(p[0].x, p[0].y); c.lineTo(p[1].x, p[1].y); c.lineTo(p[2].x, p[2].y); c.lineTo(p[3].x, p[3].y); c.closePath(); c.stroke();
                const hk = d.axis === 'v' ? sPt(cm, a, 62) : sPt(a, cm, 62);
                c.strokeStyle = '#64748b'; c.lineWidth = 1;
                c.beginPath(); c.moveTo(hk.x, hk.y); c.lineTo(hk.x, hk.y + 4); c.stroke();
            } });
        }
        return {
            boxes: [
                { box: sLocalBox(d, a0, a0 + 0.012, c0, c1, 0, 3), color: '#64748b' },
                { box: sLocalBox(d, a1 - 0.012, a1, c0, c1, 0, 3), color: '#64748b' },
                { box: sLocalBox(d, a0 + 0.003, a0 + 0.009, cm - 0.004, cm + 0.004, 3, 64), color: '#cbd5e1' },
                { box: sLocalBox(d, a1 - 0.009, a1 - 0.003, cm - 0.004, cm + 0.004, 3, 64), color: '#cbd5e1' },
                { box: sLocalBox(d, a0 + 0.003, a1 - 0.003, cm - 0.003, cm + 0.003, 62, 65), color: '#e2e8f0' }
            ],
            extras
        };
    }

    // Prova kabini: duvara yaslı kabin, +u yüzünde pembe kadife perde ve "PROVA" levhası (ekstra çizim)
    function fittingParts(d) {
        const { a0, a1 } = sAxisRange(d);
        return {
            boxes: [{ box: sLocalBox(d, a0, a1, d.u0, d.u1, 0, 112), color: '#fdf2f8' }],
            extras: [{ a: (a0 + a1) / 2, whole: true, draw: (c, s0, s1) => {
                c.save();
                sWallSkew(c, sIso(d.u1, (a0 + a1) / 2), false);
                // Bu dilime düşen perde parçası (yerel x = (v - vOrta) * spanX)
                const vm = (a0 + a1) / 2;
                const cx0 = (s0 - vm) * SD.spanX, cx1 = (s1 - vm) * SD.spanX;
                c.beginPath(); c.rect(cx0 - 0.5, -130, cx1 - cx0 + 1, 140); c.clip();
                const half = (a1 - a0) * SD.spanX / 2 - 6;
                const cg = c.createLinearGradient(-half, 0, half, 0);
                for (let i = 0; i <= 8; i++) cg.addColorStop(i / 8, i % 2 ? '#be185d' : '#ec4899');
                c.fillStyle = cg;
                c.fillRect(-half, -96, half * 2, 96);
                c.fillStyle = 'rgba(255, 255, 255, 0.10)';
                c.fillRect(-half, -96, half * 2, 6);
                c.fillStyle = '#d4af37';
                c.fillRect(-half - 2, -99, half * 2 + 4, 3);
                c.fillStyle = '#1e293b';
                c.beginPath(); c.roundRect(-18, -110, 36, 10, 3); c.fill();
                c.fillStyle = '#fbcfe8';
                c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                c.fillText('PROVA', 0, -105);
                c.restore();
            } }]
        };
    }

    // Uzun nesneyi eksen boyunca dilimler (uçlardan geçen oyuncuda doğru derinlik); ekstralar kendi diliminde çizilir
    function sSliceLong(d, parts) {
        const { a0, a1, c0, c1 } = sAxisRange(d);
        const n = Math.max(1, Math.ceil((a1 - a0) / 0.085));
        const out = [];
        for (let i = 0; i < n; i++) {
            const s0 = a0 + (a1 - a0) * (i / n), s1 = a0 + (a1 - a0) * ((i + 1) / n);
            const boxes = [];
            parts.boxes.forEach(pt => {
                const pa0 = d.axis === 'u' ? pt.box.u0 : pt.box.v0, pa1 = d.axis === 'u' ? pt.box.u1 : pt.box.v1;
                const ca0 = Math.max(pa0, s0 - (i > 0 ? 0.0015 : 0)), ca1 = Math.min(pa1, s1);
                if (ca1 <= ca0) return;
                const isEnd = ca1 >= pa1 - 1e-6;
                const b = Object.assign({}, pt.box);
                if (d.axis === 'u') { b.u0 = ca0; b.u1 = ca1; } else { b.v0 = ca0; b.v1 = ca1; }
                boxes.push({ box: b, color: pt.color, showU: d.axis === 'u' ? isEnd : true, showV: d.axis === 'v' ? isEnd : true });
            });
            // "whole" ekstralar her dilimde kendi aralığıyla (s0..s1) kırpılarak çizilir
            const extras = parts.extras.filter(e => e.whole || (e.a >= s0 && (e.a < s1 || i === n - 1)));
            const mid = (s0 + s1) / 2, cm = (c0 + c1) / 2;
            const base = d.axis === 'u' ? sIso(mid, cm) : sIso(cm, mid);
            out.push({ sortY: base.y - 3, boxes, extras, s0, s1 });
        }
        return out;
    }

    function drawShopPlant(c, d) {
        const p = sIso(d.u, d.v), potH = 20;
        const g = c.createLinearGradient(p.x - d.rx, 0, p.x + d.rx, 0);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f3e8ee'); g.addColorStop(1, '#c9b3bf');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(p.x, p.y, d.rx, d.ry, 0, 0, Math.PI);
        c.lineTo(p.x - d.rx, p.y - potH);
        c.ellipse(p.x, p.y - potH, d.rx, d.ry, 0, Math.PI, 0, true);
        c.closePath(); c.fill();
        c.fillStyle = '#3f2a17';
        c.beginPath(); c.ellipse(p.x, p.y - potH, d.rx - 2.5, d.ry - 1.5, 0, 0, Math.PI * 2); c.fill();
        [[-10, -50, 12], [10, -52, 11], [0, -64, 12], [-12, -38, 10], [12, -40, 10], [0, -44, 12]].forEach(([dx, dy, r]) => {
            const lg = c.createRadialGradient(p.x + dx - r * 0.4, p.y + dy - r * 0.5, 1, p.x + dx, p.y + dy, r);
            lg.addColorStop(0, '#4ade80'); lg.addColorStop(0.6, '#16a34a'); lg.addColorStop(1, '#14532d');
            c.fillStyle = lg;
            c.beginPath(); c.arc(p.x + dx, p.y + dy, r, 0, Math.PI * 2); c.fill();
        });
    }

    function drawMannequin(c, d) {
        const p = sIso(d.u, d.v);
        // Taban + direk
        c.fillStyle = '#334155';
        c.beginPath(); c.ellipse(p.x, p.y, 11, 5.5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#94a3b8';
        c.fillRect(p.x - 1.2, p.y - 30, 2.4, 30);
        // Kot pantolon
        c.fillStyle = '#1d4ed8';
        c.fillRect(p.x - 7, p.y - 46, 6, 18); c.fillRect(p.x + 1, p.y - 46, 6, 18);
        // Üst: hoodie/ceket
        c.fillStyle = d.outfit;
        c.beginPath(); c.roundRect(p.x - 10, p.y - 70, 20, 26, 4); c.fill();
        c.fillRect(p.x - 13, p.y - 68, 4, 18); c.fillRect(p.x + 9, p.y - 68, 4, 18);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(p.x - 1, p.y - 68, 2, 20);
        // Boyun + yumurta başlık
        c.fillStyle = '#e7e5e4';
        c.fillRect(p.x - 2, p.y - 74, 4, 5);
        c.beginPath(); c.ellipse(p.x, p.y - 81, 6, 8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.12)';
        c.beginPath(); c.ellipse(p.x + 2, p.y - 80, 3.5, 7, 0, 0, Math.PI * 2); c.fill();
    }

    function drawPouf(c, d) {
        const p = sIso(d.u, d.v), H = 16;
        const g = c.createLinearGradient(p.x - d.rx, 0, p.x + d.rx, 0);
        g.addColorStop(0, '#f472b6'); g.addColorStop(0.6, '#db2777'); g.addColorStop(1, '#9d174d');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(p.x, p.y, d.rx, d.ry, 0, 0, Math.PI);
        c.lineTo(p.x - d.rx, p.y - H);
        c.ellipse(p.x, p.y - H, d.rx, d.ry, 0, Math.PI, 0, true);
        c.closePath(); c.fill();
        c.fillStyle = '#f9a8d4';
        c.beginPath(); c.ellipse(p.x, p.y - H, d.rx, d.ry, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#be185d';
        c.beginPath(); c.arc(p.x, p.y - H, 1.6, 0, Math.PI * 2); c.fill();
    }

    function drawDisplayTable(c, d) {
        sBox(c, { u0: d.u0, u1: d.u1, v0: d.v0, v1: d.v1, h0: 0, h1: 24 }, '#f5f5f4');
        sBox(c, { u0: d.u0 + 0.01, u1: d.u1 - 0.01, v0: d.v0 + 0.01, v1: d.v1 - 0.01, h0: 2, h1: 20 }, '#e7d7c9');
        // Katlı tişört yığınları
        [[0.25, 0.3], [0.7, 0.3], [0.25, 0.72], [0.7, 0.72]].forEach(([fu, fv], i) => {
            const u = d.u0 + (d.u1 - d.u0) * fu, v = d.v0 + (d.v1 - d.v0) * fv;
            for (let s = 0; s < 3; s++) {
                sBox(c, { u0: u - 0.016, u1: u + 0.016, v0: v - 0.016, v1: v + 0.016, h0: 24 + s * 3.2, h1: 27 + s * 3.2 }, TEE_COLORS[(i * 2 + s) % TEE_COLORS.length]);
            }
        });
    }

    // Mobilya sprite önbelleği (statik parçalar bir kez çizilir)
    function sMakeSprite(bounds, paint) {
        const m = 6;
        const x0 = Math.floor(bounds.minX - m), y0 = Math.floor(bounds.minY - m);
        const cv = window.SharpCanvas.wrap(document.createElement('canvas'));
        cv.width = Math.max(1, Math.ceil(bounds.maxX - bounds.minX + m * 2));
        cv.height = Math.max(1, Math.ceil(bounds.maxY - bounds.minY + m * 2));
        const c = cv.getContext('2d');
        c.translate(-x0, -y0);
        paint(c);
        return { cv, x0, y0 };
    }

    function sBoundsOfBoxes(boxes, extraUp) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        boxes.forEach(({ box: b }) => [b.u0, b.u1].forEach(u => [b.v0, b.v1].forEach(v => [b.h0, b.h1 + (extraUp || 0)].forEach(h => {
            const p = sPt(u, v, h);
            minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
        }))));
        return { minX: minX - 20, minY, maxX: maxX + 20, maxY };
    }

    let _kiyafetItems = null;
    function getKiyafetFurnitureItems() {
        if (_kiyafetItems) return _kiyafetItems;
        const items = [];
        KIYAFET_FURNITURE.forEach(d => {
            if (d.kind === 'counter' || d.kind === 'rack' || d.kind === 'fitting') {
                const parts = d.kind === 'counter' ? counterParts(d) : (d.kind === 'rack' ? rackParts(d) : fittingParts(d));
                sSliceLong(d, parts).forEach(sl => {
                    const sp = sMakeSprite(sBoundsOfBoxes(sl.boxes, 24), c => {
                        sl.boxes.forEach(bx => sBox(c, bx.box, bx.color, bx.showU, bx.showV));
                        sl.extras.forEach(e => e.draw(c, sl.s0, sl.s1));
                    });
                    items.push({ sortY: sl.sortY, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
                });
            } else {
                const center = (d.kind === 'table') ? sIso((d.u0 + d.u1) / 2, (d.v0 + d.v1) / 2) : sIso(d.u, d.v);
                const paint = { table: drawDisplayTable, mannequin: drawMannequin, pouf: drawPouf, plant: drawShopPlant }[d.kind];
                const up = { table: 50, mannequin: 95, pouf: 26, plant: 82 }[d.kind];
                const sp = sMakeSprite({ minX: center.x - 45, maxX: center.x + 45, minY: center.y - up, maxY: center.y + 20 }, c => paint(c, d));
                items.push({ sortY: center.y, draw: (ctx) => ctx.drawImage(sp.cv, sp.x0, sp.y0) });
            }
        });
        _kiyafetItems = items;
        return items;
    }

    // Zemin gölgeleri (statik; oyuncular üstünden geçer)
    function drawKiyafetFloorShadows(bctx) {
        KIYAFET_FURNITURE.forEach(d => {
            if (d.u0 !== undefined) {
                const e = 0.01;
                sQuad(bctx, [sIso(d.u0 - e, d.v0 - e), sIso(d.u0 - e, d.v1 + 2 * e), sIso(d.u1 + 2 * e, d.v1 + 2 * e), sIso(d.u1 + 2 * e, d.v0 - e)], 'rgba(60, 30, 20, 0.16)');
            } else {
                const p = sIso(d.u, d.v);
                bctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
                bctx.beginPath(); bctx.ellipse(p.x + 3, p.y + 2, d.rx + 6, d.ry + 3, 0, 0, Math.PI * 2); bctx.fill();
                bctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
                bctx.beginPath(); bctx.ellipse(p.x, p.y, d.rx - 2, d.ry - 1.5, 0, 0, Math.PI * 2); bctx.fill();
            }
        });
    }

    function checkKiyafetFurnitureCollision(fx, fy) {
        const iso = sIsoInv(fx, fy);
        for (const d of KIYAFET_FURNITURE) {
            if (d.u0 !== undefined) {
                if (iso.u > d.u0 - S_PAD && iso.u < d.u1 + S_PAD && iso.v > d.v0 - S_PAD && iso.v < d.v1 + S_PAD) return true;
            } else {
                const p = sIso(d.u, d.v), rx = d.rx + 7, ry = d.ry + 3.5;
                if (((fx - p.x) * (fx - p.x)) / (rx * rx) + ((fy - p.y) * (fy - p.y)) / (ry * ry) <= 1) return true;
            }
        }
        return false;
    }

    // Puf koltukları: puf merkezinde; oturan oyuncunun sortY'si (y+15) pufun önünde kalsın
    function buildKiyafetSeats() {
        return KIYAFET_FURNITURE.filter(d => d.kind === 'pouf').map(d => {
            const p = sIso(d.u, d.v);
            return { x: Math.round(p.x), y: Math.round(p.y - 21 + 8), facing: 'down-left', label: 'Cadde Moda Kadife Puf' };
        });
    }

    // Prova kabini + ayna: "Kıyafetlerim" deneme penceresini açar
    function isOnFittingOrMirror(x, y) {
        const f = KIYAFET_FURNITURE.find(d => d.id === 'fitting');
        const fc = sIso((f.u0 + f.u1) / 2, (f.v0 + f.v1) / 2);
        if (Math.abs(x - fc.x) <= 50 && y >= fc.y - 125 && y <= fc.y + 20) return true;
        const m = sIso(0, 0.36);
        return Math.abs(x - m.x) <= 24 && y >= m.y - 118 && y <= m.y - 10;
    }

    function isOnCounter(x, y) {
        const d = KIYAFET_FURNITURE.find(k => k.id === 'counter');
        const iso = sIsoInv(x, y + 30); // tezgâh üstüne tıklama ~30 px yüksekte
        return iso.u >= d.u0 - 0.02 && iso.u <= d.u1 + 0.02 && iso.v >= d.v0 - 0.03 && iso.v <= d.v1 + 0.05;
    }

    // =========================================================================
    // SELİN — Moda Danışmanı (rehber NPC standardı: 1.25x, tam boy, çift gölge, mesleki aksesuar,
    // nefes/göz kırpma/etrafı süzme, 8 dönen replik, tıklamada selamlama, hover'da parlayan isim kartı)
    // =========================================================================

    const SELIN_LINES = [
        'Hoş geldin! Yeni sezon tişörtler raflarda ✨',
        'Pembe bu sezonun rengi, söylemedi deme 💗',
        'Prova kabini sağda, istediğin kadar dene!',
        'Kombin mi lazım? Bir tişört, bir de gülümseme yeter 😄',
        'Askıdakilere bak, her renkten var 👕',
        'Aynaya bir bak, bugün harika görünüyorsun!',
        'Kataloğu görmek için bana tıkla 🛍️',
        'Sokak modası burada başlar: Cadde Moda!'
    ];
    let _selinGreetUntil = 0;

    function triggerSelinGreeting() {
        _selinGreetUntil = Date.now() + 4000;
    }

    function getSelinMouse() {
        let mx = (typeof canvasMouseX !== 'undefined') ? canvasMouseX : -1;
        let my = (typeof canvasMouseY !== 'undefined') ? canvasMouseY : -1;
        const z = (typeof getRoomCameraZoom === 'function') ? getRoomCameraZoom('avm_magaza_kiyafet') : null;
        if (z && mx >= 0) { mx = (mx - z.tx) / z.k; my = (my - z.ty) / z.k; }
        return { mx, my };
    }

    function drawSelinNPC(ctx, footX, footY, now) {
        const npcX = footX, npcY = footY - 16; // groundY = npcY + 16
        const { mx, my } = getSelinMouse();
        const isHover = mx >= npcX - 30 && mx <= npcX + 30 && my >= npcY - 62 && my <= npcY + 20;

        const breathe = Math.sin(now / 480) * 1.1;
        const isBlinking = (now % 4200) < 170;
        const eyeShift = Math.sin(now / 900) * 0.9;
        const glint = Math.sin(now / 320) > 0.7;
        const skin = '#f5c6a5', hair = '#6b3420';

        ctx.save();
        ctx.translate(npcX, npcY + 16);
        ctx.scale(1.25, 1.25);
        ctx.translate(-npcX, -(npcY + 16));

        // 1. Çift katmanlı kontak gölgesi
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath(); ctx.ellipse(npcX, npcY + 16, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.beginPath(); ctx.ellipse(npcX, npcY + 15, 11, 4, 0, 0, Math.PI * 2); ctx.fill();

        // 2. Beyaz platform sneaker (pembe taban şeridi, bağcıklar)
        [-1, 1].forEach(s => {
            const sx = npcX + (s < 0 ? -8 : 1.5);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, npcY + 9.5, 6.5, 5);
            ctx.fillStyle = '#ec4899'; ctx.fillRect(sx, npcY + 13.5, 6.5, 1.4);
            ctx.fillStyle = '#e5e7eb'; ctx.fillRect(sx - 0.3, npcY + 14.9, 7.1, 2.2);
            ctx.fillStyle = '#94a3b8'; ctx.fillRect(sx + 1.5, npcY + 10.5, 3.5, 0.8);
        });

        // 3. Geniş paça kot (dikiş çizgileri, kıvrık paça)
        ctx.fillStyle = '#3b6fd8';
        ctx.beginPath(); ctx.moveTo(npcX - 8, npcY - 1); ctx.lineTo(npcX - 0.5, npcY - 1); ctx.lineTo(npcX - 0.8, npcY + 10); ctx.lineTo(npcX - 9.5, npcY + 10); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(npcX + 0.5, npcY - 1); ctx.lineTo(npcX + 8, npcY - 1); ctx.lineTo(npcX + 9.5, npcY + 10); ctx.lineTo(npcX + 0.8, npcY + 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5b8def'; ctx.fillRect(npcX - 9.5, npcY + 8.5, 8.7, 1.6); ctx.fillRect(npcX + 0.8, npcY + 8.5, 8.7, 1.6);
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(npcX - 4.5, npcY); ctx.lineTo(npcX - 5, npcY + 8); ctx.moveTo(npcX + 4.5, npcY); ctx.lineTo(npcX + 5, npcY + 8); ctx.stroke();

        // 3.5 Arka saç kütlesi (gövdenin ARKASINDA: omuzlara dökülen uzun dalgalı saç; çenenin altına taşmaz)
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.ellipse(npcX, npcY - 15 + breathe, 9.5, 10, 0, 0, Math.PI * 2); ctx.fill();

        // 4. Gövde: beyaz crop tişört (pembe "CM" logo) + açık pembe oversize ceket (klapalar)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.roundRect(npcX - 7.5, npcY - 13 + breathe, 15, 12, 3); ctx.fill();
        ctx.fillStyle = skin; ctx.fillRect(npcX - 6, npcY - 2 + breathe, 12, 1.8); // crop altı
        ctx.fillStyle = '#ec4899'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('CM', npcX, npcY - 7 + breathe);
        const jg = ctx.createLinearGradient(npcX - 11, 0, npcX + 11, 0);
        jg.addColorStop(0, '#fbcfe8'); jg.addColorStop(0.5, '#f9a8d4'); jg.addColorStop(1, '#f472b6');
        ctx.fillStyle = jg;
        ctx.beginPath(); ctx.roundRect(npcX - 11, npcY - 14 + breathe, 6.5, 17, [3, 1, 1, 2]); ctx.fill();
        ctx.beginPath(); ctx.roundRect(npcX + 4.5, npcY - 14 + breathe, 6.5, 17, [1, 3, 2, 1]); ctx.fill();
        ctx.fillStyle = '#ec4899';
        ctx.beginPath(); ctx.moveTo(npcX - 10.5, npcY - 13 + breathe); ctx.lineTo(npcX - 5, npcY - 9 + breathe); ctx.lineTo(npcX - 7, npcY - 4 + breathe); ctx.lineTo(npcX - 10.5, npcY - 6 + breathe); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(npcX + 10.5, npcY - 13 + breathe); ctx.lineTo(npcX + 5, npcY - 9 + breathe); ctx.lineTo(npcX + 7, npcY - 4 + breathe); ctx.lineTo(npcX + 10.5, npcY - 6 + breathe); ctx.closePath(); ctx.fill();
        // Mezura (boyunda, sarı terzi şeridi)
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(npcX - 4, npcY - 14 + breathe); ctx.lineTo(npcX - 4.5, npcY - 3 + breathe); ctx.moveTo(npcX + 4, npcY - 14 + breathe); ctx.lineTo(npcX + 3.8, npcY - 5 + breathe); ctx.stroke();
        ctx.fillStyle = '#a16207';
        for (let t = 0; t < 4; t++) { ctx.fillRect(npcX - 5, npcY - 12 + t * 2.4 + breathe, 1, 0.5); ctx.fillRect(npcX + 3.4, npcY - 12 + t * 2.4 + breathe, 1, 0.5); }

        // 5. Kollar: sol el belde, sağ elde askıda mini tişört (parıldayan askı)
        ctx.fillStyle = '#f9a8d4';
        ctx.fillRect(npcX - 13, npcY - 12 + breathe, 3, 9);
        ctx.fillStyle = skin;
        ctx.beginPath(); ctx.arc(npcX - 11.5, npcY - 2 + breathe, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f9a8d4';
        ctx.fillRect(npcX + 10, npcY - 12 + breathe, 3, 6);
        ctx.fillStyle = skin;
        ctx.beginPath(); ctx.arc(npcX + 13, npcY - 6 + breathe, 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = glint ? '#ffffff' : '#d4af37'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(npcX + 13, npcY - 8 + breathe); ctx.lineTo(npcX + 13, npcY - 10 + breathe); ctx.moveTo(npcX + 8.5, npcY - 6.5 + breathe); ctx.lineTo(npcX + 13, npcY - 8 + breathe); ctx.lineTo(npcX + 17.5, npcY - 6.5 + breathe); ctx.stroke();
        drawTeeShape(ctx, npcX + 13, npcY - 6.5 + breathe, 9, 10, '#38bdf8');

        // 6. Baş: boyun, yüz, uzun dalgalı saç + pembe toka, altın halka küpe, göz kırpma ve süzme
        ctx.fillStyle = skin;
        ctx.fillRect(npcX - 2.5, npcY - 17 + breathe, 5, 4);
        ctx.fillStyle = hair; // başın arkasındaki saç (yüz çemberinden yalnızca üstte ve yanlarda taşar)
        ctx.beginPath(); ctx.arc(npcX, npcY - 22 + breathe, 9, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
        ctx.fillStyle = skin;
        ctx.beginPath(); ctx.arc(npcX, npcY - 21 + breathe, 7.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.arc(npcX, npcY - 23.5 + breathe, 8.2, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); // perçem
        // Yüzü çerçeveleyen ince yan tutamlar (çene hizasında biter)
        ctx.beginPath(); ctx.ellipse(npcX - 7.6, npcY - 20 + breathe, 1.9, 5.5, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(npcX + 7.6, npcY - 20 + breathe, 1.9, 5.5, -0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ec4899'; // saç tokası
        ctx.beginPath(); ctx.ellipse(npcX + 5, npcY - 28 + breathe, 2.6, 1.6, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = glint ? '#fff7cc' : '#d4af37'; ctx.lineWidth = 0.9; // halka küpeler
        ctx.beginPath(); ctx.arc(npcX - 7.6, npcY - 18 + breathe, 1.5, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(npcX + 7.6, npcY - 18 + breathe, 1.5, 0, Math.PI * 2); ctx.stroke();
        if (isBlinking) {
            ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.moveTo(npcX - 4.2, npcY - 21 + breathe); ctx.lineTo(npcX - 1.8, npcY - 21 + breathe); ctx.moveTo(npcX + 1.8, npcY - 21 + breathe); ctx.lineTo(npcX + 4.2, npcY - 21 + breathe); ctx.stroke();
        } else {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.ellipse(npcX - 3, npcY - 21.2 + breathe, 1.6, 1.3, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(npcX + 3, npcY - 21.2 + breathe, 1.6, 1.3, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3b2314';
            ctx.beginPath(); ctx.arc(npcX - 3 + eyeShift, npcY - 21.2 + breathe, 0.9, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(npcX + 3 + eyeShift, npcY - 21.2 + breathe, 0.9, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 0.6; // kirpikler
            ctx.beginPath(); ctx.moveTo(npcX - 4.8, npcY - 22.4 + breathe); ctx.lineTo(npcX - 1.4, npcY - 22.6 + breathe); ctx.moveTo(npcX + 1.4, npcY - 22.6 + breathe); ctx.lineTo(npcX + 4.8, npcY - 22.4 + breathe); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(244, 114, 182, 0.45)'; // allık
        ctx.beginPath(); ctx.ellipse(npcX - 4.6, npcY - 18.5 + breathe, 1.6, 0.9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(npcX + 4.6, npcY - 18.5 + breathe, 1.6, 0.9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#db2777'; ctx.lineWidth = 1; // gülümseme
        ctx.beginPath(); ctx.arc(npcX, npcY - 18.6 + breathe, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        ctx.restore();

        // 7. İsim kartı (hover'da parlar)
        const tagY = footY - 16 - 72;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.beginPath(); ctx.roundRect(npcX - 58, tagY - 12, 116, 26, 7); ctx.fill();
        if (isHover) { ctx.shadowColor = '#ec4899'; ctx.shadowBlur = 12; }
        ctx.strokeStyle = isHover ? '#f9a8d4' : '#ec4899';
        ctx.lineWidth = isHover ? 2 : 1.5;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = isHover ? '#ffffff' : '#fdf2f8';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.fillText('👗 Selin', npcX, tagY - 3);
        ctx.fillStyle = '#f9a8d4';
        ctx.font = '8.5px sans-serif';
        ctx.fillText('Moda Danışmanı', npcX, tagY + 8);
        ctx.restore();

        // 8. Replik balonu: 7 sn görünür / 7 sn ara; tıklamada selamlama
        let text = null;
        if (Date.now() < _selinGreetUntil) text = 'Selam! Kataloğu açıyorum, bir göz at 🛍️';
        else if ((now % 14000) < 7000) text = SELIN_LINES[Math.floor(now / 14000) % SELIN_LINES.length];
        if (text) {
            ctx.save();
            ctx.font = 'bold 10px sans-serif';
            const bw = Math.max(130, ctx.measureText(text).width + 24), bh = 24;
            const bx = Math.max(10, Math.min(CANV_W - bw - 10, npcX - bw / 2)), by = tagY - 16 - bh;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7); ctx.fill();
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 1.4; ctx.stroke();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
            ctx.beginPath(); ctx.moveTo(npcX - 5, by + bh - 0.5); ctx.lineTo(npcX + 5, by + bh - 0.5); ctx.lineTo(npcX, by + bh + 6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fdf2f8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(text, bx + bw / 2, by + bh / 2);
            ctx.restore();
        }
    }

    // --- İzometrik butik: davranış (çarpışma, geçiş, tıklama, derinlik sıralı çizim) ---

    function isoNpcFeet() {
        const n = ISO_NPC_BY_SHOP[_geomShop] || ISO_NPC_BY_SHOP.avm_magaza_kiyafet;
        return sIso(n.u, n.v);
    }

    function checkIsoShopCollision(shopId, x, y) {
        useShopGeom(shopId);
        const fx = x, fy = y + 21;
        const iso = sIsoInv(fx, fy);
        // Giriş/çıkış açıklığı (ön-sağ kenar)
        if (iso.u >= 0.49 && iso.u <= 0.71 && iso.v >= 0.93 && iso.v <= 1.10) return false;
        // Zemin elmasının duvar ve ön kenar payları
        if (iso.u < 0.045 || iso.u > 0.955 || iso.v < 0.045 || iso.v > 0.955) return true;
        // Satış danışmanı (Minkowski elips: 17+7, 8.5+3.5)
        const n = isoNpcFeet();
        if (((fx - n.x) * (fx - n.x)) / (24 * 24) + ((fy - n.y) * (fy - n.y)) / (12 * 12) <= 1) return true;
        // Döşeme (tezgâh, askılıklar, masa, kabin, mankenler, puflar, saksı)
        if (shopId === 'avm_magaza_kiyafet' && checkKiyafetFurnitureCollision(fx, fy)) return true;
        return false;
    }

    function checkIsoShopPortalStep(shopId, p) {
        useShopGeom(shopId);
        const shop = SHOPS[shopId];
        if (!p || !shop) return false;
        const iso = sIsoInv(p.x, p.y + 21);
        if (iso.u >= 0.50 && iso.u <= 0.70 && iso.v >= 0.965) {
            if (typeof changeRoom === 'function') changeRoom(shop.parentFloor);
            return true;
        }
        return false;
    }

    // "Centilmen Marco" -> 'marco': adın AVM_NPCS'te kayıtlı olan kelimesi
    function getShopNpcKey(shop) {
        const words = shop.npc.name.toLowerCase().split(' ');
        return words.find(w => window.AVM_NPCS && Object.prototype.hasOwnProperty.call(window.AVM_NPCS, w)) || words[0];
    }

    function openIsoShopCatalog(shop) {
        if (typeof openAvmStore === 'function') openAvmStore(shop.category, getShopNpcKey(shop));
    }

    // Noktadaki tıklanabilir hedef: 'exit' | 'catalog' | 'fitting' | null (tıklama ve imleç aynı kuralı kullanır)
    function getIsoShopTarget(shopId, x, y) {
        useShopGeom(shopId);
        if (!SHOPS[shopId]) return null;
        const ex = sIso(ISO_ENTRANCE.u, ISO_ENTRANCE.v);
        if (Math.hypot(x - ex.x, y - ex.y) <= 50) return 'exit';
        const n = isoNpcFeet();
        if (Math.abs(x - n.x) <= 40 && y >= n.y - 80 && y <= n.y + 12) return 'catalog';
        if (shopId === 'avm_magaza_kiyafet') {
            if (isOnFittingOrMirror(x, y)) return 'fitting'; // Prova kabini / boy aynası -> "Kıyafetlerim"
            if (isOnCounter(x, y)) return 'catalog';         // Kasa tezgâhı
        }
        return null;
    }

    function handleIsoShopClick(shopId, clickX, clickY) {
        const target = getIsoShopTarget(shopId, clickX, clickY);
        if (!target) return false;
        const shop = SHOPS[shopId];
        if (target === 'exit') {
            if (typeof changeRoom === 'function') changeRoom(shop.parentFloor);
        } else if (target === 'fitting') {
            if (typeof openDressingRoomModal === 'function') openDressingRoomModal();
        } else {
            if (shopId === 'avm_magaza_kiyafet') triggerSelinGreeting();
            openIsoShopCatalog(shop);
        }
        return true;
    }
    window.isAvmIsoShopHover = (shopId, x, y) => !!getIsoShopTarget(shopId, x, y);

    function handleIsoShopMobileInteract(shopId, p) {
        useShopGeom(shopId);
        const shop = SHOPS[shopId];
        if (!shop || !p) return false;
        const fx = p.x, fy = p.y + 21;
        const ex = sIso(ISO_ENTRANCE.u, ISO_ENTRANCE.v);
        if (Math.hypot(fx - ex.x, fy - ex.y) <= 65) {
            if (typeof changeRoom === 'function') changeRoom(shop.parentFloor);
            return true;
        }
        const n = isoNpcFeet();
        if (Math.hypot(fx - n.x, fy - n.y) <= 70) {
            if (shopId === 'avm_magaza_kiyafet') triggerSelinGreeting();
            openIsoShopCatalog(shop);
            return true;
        }
        if (shopId === 'avm_magaza_kiyafet') {
            const f = KIYAFET_FURNITURE.find(d => d.id === 'fitting');
            const fFront = sIso(f.u1 + 0.05, (f.v0 + f.v1) / 2), mFront = sIso(0.08, 0.36);
            if (Math.hypot(fx - fFront.x, fy - fFront.y) <= 70 || Math.hypot(fx - mFront.x, fy - mFront.y) <= 45) {
                if (typeof openDressingRoomModal === 'function') openDressingRoomModal();
                return true;
            }
        }
        return false;
    }

    const _isoShopQueue = [];
    const _isoShopPlayerSlots = [];
    const _isoShopPetSlots = [];
    const _isoShopNpcSlot = { type: 'npc', sortY: 0, shop: null, draw: null };

    function drawAvmShopForegroundAndPlayers(ctx, now, playerSortPool, shopId) {
        useShopGeom(shopId);
        const shop = SHOPS[shopId];
        if (!shop) return;
        _isoShopQueue.length = 0;

        // 1. Oyuncular (sortY = ayak, oturuyorsa -6)
        let si = 0;
        if (Array.isArray(playerSortPool)) {
            for (let i = 0; i < playerSortPool.length; i++) {
                const item = playerSortPool[i];
                if (!item || !item.p) continue;
                const baseY = (item.y !== undefined) ? item.y : item.p.y;
                let sortY = baseY + 21;
                if (item.p.action === 'sitting' || item.p.isSitting) sortY -= 6;
                let slot = _isoShopPlayerSlots[si];
                if (!slot) {
                    slot = {
                        type: 'player', sortY: 0, p: null, id: null,
                        draw: function () {
                            const fn = (typeof drawAnimatedPlayer === 'function') ? drawAnimatedPlayer : window.drawAnimatedPlayer;
                            if (fn && this.p) fn(this.p, this.id);
                        }
                    };
                    _isoShopPlayerSlots[si] = slot;
                }
                slot.sortY = sortY; slot.p = item.p; slot.id = item.id;
                _isoShopQueue.push(slot);
                si++;
            }
        }

        // 2. Yoldaş petler / korumalar
        if (window.activeCompanionPets && typeof drawSingleCompanionPet === 'function') {
            let pi = 0;
            for (const petId in window.activeCompanionPets) {
                const pet = window.activeCompanionPets[petId];
                if (!pet || (pet.room && pet.room !== shopId)) continue;
                let ps = _isoShopPetSlots[pi];
                if (!ps) {
                    ps = { type: 'pet', sortY: 0, pet: null, draw: function (c, t) { if (this.pet) drawSingleCompanionPet(c, this.pet, this.pet.curX, this.pet.curY, t); } };
                    _isoShopPetSlots[pi] = ps;
                }
                ps.sortY = (typeof pet.curY === 'number') ? pet.curY : (pet.y || 0);
                ps.pet = pet;
                _isoShopQueue.push(ps);
                pi++;
            }
            window._companionPetsDrawnInDepthPool = true;
        }

        // 3. Döşeme (dilimli tezgâh/askılık/kabin + masa, manken, puf, saksı)
        if (shopId === 'avm_magaza_kiyafet') {
            const items = getKiyafetFurnitureItems();
            for (let i = 0; i < items.length; i++) _isoShopQueue.push(items[i]);
        }

        // 4. Satış danışmanı (ayak noktasıyla sıralanır)
        const n = isoNpcFeet();
        _isoShopNpcSlot.sortY = n.y;
        _isoShopNpcSlot.draw = (c, t) => {
            if (shopId === 'avm_magaza_kiyafet') { drawSelinNPC(c, n.x, n.y, t); return; }
            const myP = (typeof myId !== 'undefined' && typeof players !== 'undefined') ? players[myId] : null;
            drawFacingShopNPC(c, shop, n.x, n.y - 21, t, myP);
        };
        _isoShopQueue.push(_isoShopNpcSlot);

        _isoShopQueue.sort((a, b) => a.sortY - b.sortY);
        for (let i = 0; i < _isoShopQueue.length; i++) _isoShopQueue[i].draw(ctx, now);
    }

    // İzometrik butiklerde eski düz plandaki koltuklar kaldırılır; döşenmiş butiklerde yerine kendi koltukları gelir
    if (window.STATIC_ROOM_SEATS) {
        ISO_SHOP_IDS.forEach(id => {
            const arr = window.STATIC_ROOM_SEATS[id] || (window.STATIC_ROOM_SEATS[id] = []);
            arr.length = 0;
            if (id === 'avm_magaza_kiyafet') buildKiyafetSeats().forEach(s => arr.push(s));
        });
    }

    /**
     * Statik Mağaza İç Mekanını Çizen Fonksiyon (bgCache Dostu)
     */
    function renderStaticShopInteriorTo(bctx, shopId, width, height) {
        bctx.clearRect(0, 0, width, height);
        const shop = SHOPS[shopId];
        if (!shop) return;

        if (isAvmIsoShop(shopId)) {
            useShopGeom(shopId);
            drawIsoShopShell(bctx, shop, width || CANV_W, height || CANV_H);
            return;
        }

        // Berber Dükkanı ("Salon De Paris") İçin Özel VIP Mimari Çizim
        if (shopId === 'avm_magaza_berber') {
            drawBarberShopInterior(bctx, shop, width, height);
            return;
        }

        // 1. Zemin Döşemesi (Mağaza Konseptine Özel)
        drawShopFloor(bctx, shop.floorType, width, height);

        // 2. Arka Duvar & LED Mağaza Başlığı (y: 0..120)
        let wallGrad = bctx.createLinearGradient(0, 0, 0, 120);
        wallGrad.addColorStop(0, "#090d16");
        wallGrad.addColorStop(1, "#1e293b");
        bctx.fillStyle = wallGrad;
        bctx.fillRect(0, 0, width, 120);

        // Altın/Neon Vurgu Çıtası
        bctx.fillStyle = shop.themeColor;
        bctx.fillRect(0, 118, width, 4);

        // Mağaza LED Tabelası
        bctx.fillStyle = "rgba(15, 23, 42, 0.95)";
        bctx.beginPath();
        bctx.roundRect(width / 2 - 280, 20, 560, 48, 12);
        bctx.fill();
        bctx.strokeStyle = shop.themeColor;
        bctx.lineWidth = 2.5;
        bctx.stroke();

        bctx.fillStyle = "#ffffff";
        bctx.font = "bold 17px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText(shop.storeName, width / 2, 51);

        // 3. Yan Duvarlar & Reyon Rafları
        drawShopRacksAndVitrines(bctx, shop, width, height);

        // 4. MERKEZİ TEZGAH (Banko): x: 360..640, y: 250..305
        drawShopCounter(bctx, shop, width / 2, 280);

        // 5. Güney Çıkış Kapıları (AVM Koridoruna Dönüş)
        let exitW = 140, exitH = 26;
        let exitX = (width - exitW) / 2;
        let exitY = height - exitH;

        bctx.fillStyle = "rgba(15, 23, 42, 0.95)";
        bctx.fillRect(exitX, exitY, exitW, exitH);
        bctx.fillStyle = "#38bdf8";
        bctx.fillRect(exitX, exitY, exitW, 3);

        bctx.fillStyle = "#ffffff";
        bctx.font = "bold 11px sans-serif";
        bctx.textAlign = "center";
        let exitFloorText = (shop.parentFloor === 'avm_kat1') ? "🚪 AVM ZEMİN KATA DÖN ⬇" : "🚪 AVM 1. KATA DÖN ⬇";
        bctx.fillText(exitFloorText, width / 2, height - 8);

        // Çıkış Paspası
        bctx.fillStyle = "#334155";
        bctx.beginPath();
        bctx.roundRect(exitX + 15, height - 52, exitW - 30, 22, 4);
        bctx.fill();
        bctx.strokeStyle = shop.themeColor;
        bctx.lineWidth = 1.2;
        bctx.stroke();

        bctx.fillStyle = shop.themeColor;
        bctx.font = "bold 8.5px sans-serif";
        bctx.fillText("ÇIKIŞ", width / 2, height - 38);
    }

    /**
     * Mağaza Zemini Çizimi
     */
    function drawShopFloor(bctx, floorType, width, height) {
        if (floorType === 'rose_oak') {
            // Pudra / Açık Pembe Meşe Parke
            let grad = bctx.createLinearGradient(0, 120, 0, height);
            grad.addColorStop(0, "#fdf2f8");
            grad.addColorStop(1, "#fce7f3");
            bctx.fillStyle = grad;
            bctx.fillRect(0, 120, width, height - 120);

            bctx.strokeStyle = "rgba(244, 114, 182, 0.25)";
            bctx.lineWidth = 1;
            for (let y = 120; y <= height; y += 45) {
                bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(width, y); bctx.stroke();
            }
        } else if (floorType === 'carbon_tile') {
            // Koyu Karbon Fayans & Neon Cyan Çizgiler
            bctx.fillStyle = "#0f172a";
            bctx.fillRect(0, 120, width, height - 120);

            bctx.strokeStyle = "rgba(14, 165, 233, 0.2)";
            bctx.lineWidth = 1.2;
            for (let x = 0; x <= width; x += 50) {
                bctx.beginPath(); bctx.moveTo(x, 120); bctx.lineTo(x, height); bctx.stroke();
            }
            for (let y = 120; y <= height; y += 50) {
                bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(width, y); bctx.stroke();
            }
        } else if (floorType === 'checkerboard') {
            // Siyah-Beyaz Kuaför Damalı Zemin (Mat Antrasit & Açık Mermer)
            let size = 40;
            for (let y = 120; y < height; y += size) {
                for (let x = 0; x < width; x += size) {
                    let gx = Math.floor(x / size);
                    let gy = Math.floor((y - 120) / size);
                    let isBlack = (gx + gy) % 2 === 0;
                    bctx.fillStyle = isBlack ? "#18181b" : "#f1f5f9";
                    bctx.fillRect(x, y, size, size);

                    // Fayans Derz Çizgileri
                    bctx.strokeStyle = "rgba(0, 0, 0, 0.12)";
                    bctx.lineWidth = 0.8;
                    bctx.strokeRect(x, y, size, size);
                }
            }
        } else if (floorType === 'royal_velvet_mahogany') {
            // Maun Zemin & Kraliyet Kırmızı Kadife Halı
            bctx.fillStyle = "#451a03";
            bctx.fillRect(0, 120, width, height - 120);

            // Merkez Kırmızı Halı
            let carpetGrad = bctx.createLinearGradient(320, 0, 680, 0);
            carpetGrad.addColorStop(0, "#881337");
            carpetGrad.addColorStop(0.5, "#9f1239");
            carpetGrad.addColorStop(1, "#881337");
            bctx.fillStyle = carpetGrad;
            bctx.fillRect(320, 120, 360, height - 120);

            bctx.strokeStyle = "#facc15";
            bctx.lineWidth = 3;
            bctx.beginPath();
            bctx.moveTo(320, 120); bctx.lineTo(320, height);
            bctx.moveTo(680, 120); bctx.lineTo(680, height);
            bctx.stroke();
        } else if (floorType === 'sapphire_obsidian') {
            // Obsidyen & Safir Mermer
            let grad = bctx.createLinearGradient(0, 120, width, height);
            grad.addColorStop(0, "#020617");
            grad.addColorStop(0.5, "#082f49");
            grad.addColorStop(1, "#020617");
            bctx.fillStyle = grad;
            bctx.fillRect(0, 120, width, height - 120);

            bctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
            bctx.lineWidth = 1.5;
            for (let x = 0; x <= width; x += 60) {
                bctx.beginPath(); bctx.moveTo(x, 120); bctx.lineTo(x, height); bctx.stroke();
            }
        } else {
            // Ahşap Balıksırtı
            let grad = bctx.createLinearGradient(0, 120, 0, height);
            grad.addColorStop(0, "#78350f");
            grad.addColorStop(1, "#92400e");
            bctx.fillStyle = grad;
            bctx.fillRect(0, 120, width, height - 120);
        }
    }

    /**
     * Yan Raflar, Askılıklar ve Vitrinler
     */
    function drawShopRacksAndVitrines(bctx, shop, width, height) {
        // Sol Duvar Rafı (x: 40..240, y: 140..460)
        bctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        bctx.beginPath();
        bctx.roundRect(40, 140, 200, 320, 12);
        bctx.fill();
        bctx.strokeStyle = shop.themeColor;
        bctx.lineWidth = 2;
        bctx.stroke();

        // Sol Raf Bölmeleri
        for (let y = 190; y <= 420; y += 65) {
            bctx.fillStyle = "rgba(255, 255, 255, 0.15)";
            bctx.fillRect(50, y, 180, 4);
        }

        bctx.fillStyle = shop.themeColor;
        bctx.font = "bold 11px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("ÖZEL KOLEKSİYON", 140, 168);

        // Sağ Duvar Rafı / Prova Kabini (x: width - 240..width - 40, y: 140..460)
        let rx = width - 240;
        bctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        bctx.beginPath();
        bctx.roundRect(rx, 140, 200, 320, 12);
        bctx.fill();
        bctx.strokeStyle = shop.themeColor;
        bctx.lineWidth = 2;
        bctx.stroke();

        for (let y = 190; y <= 420; y += 65) {
            bctx.fillStyle = "rgba(255, 255, 255, 0.15)";
            bctx.fillRect(rx + 10, y, 180, 4);
        }

        bctx.fillStyle = shop.themeColor;
        bctx.font = "bold 11px sans-serif";
        bctx.fillText("VİTRİN & KABİN", rx + 100, 168);
    }

    /**
     * Merkezi Banko / Tezgah
     */
    function drawShopCounter(bctx, shop, cx, cy) {
        let cw = 280, ch = 52;
        let x = cx - cw / 2;
        let y = cy - ch / 2;

        bctx.save();
        // Tezgah Gövdesi (Lüks Ahşap & Mermer)
        let cGrad = bctx.createLinearGradient(x, 0, x + cw, 0);
        cGrad.addColorStop(0, "#1e293b");
        cGrad.addColorStop(0.5, "#334155");
        cGrad.addColorStop(1, "#1e293b");
        bctx.fillStyle = cGrad;
        bctx.beginPath();
        bctx.roundRect(x, y, cw, ch, 8);
        bctx.fill();

        // Tezgah Üst Tabla (Pirinç & Cam)
        bctx.strokeStyle = shop.themeColor;
        bctx.lineWidth = 3;
        bctx.stroke();

        // Yazar Kasa / Pos Cihazı (Sağda)
        bctx.fillStyle = "#0f172a";
        bctx.beginPath();
        bctx.roundRect(cx + 60, y + 8, 38, 26, 4);
        bctx.fill();
        bctx.fillStyle = "#22c55e";
        bctx.fillRect(cx + 65, y + 14, 28, 8);

        // Butik Alışveriş Çantası (Solda)
        bctx.fillStyle = shop.themeColor;
        bctx.beginPath();
        bctx.roundRect(cx - 95, y + 8, 30, 30, 4);
        bctx.fill();
        bctx.strokeStyle = "#ffffff";
        bctx.lineWidth = 1.5;
        bctx.beginPath();
        bctx.arc(cx - 80, y + 8, 7, Math.PI, 0);
        bctx.stroke();

        // Tezgah Üzerinde Mağaza Logosu
        bctx.fillStyle = "#ffffff";
        bctx.font = "bold 11px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("DANISMA & ODEME", cx, y + 32);
        bctx.restore();
    }

    // =========================================================================
    // SALON DE PARIS | VIP KUAFÖR & BERBER ÖZEL ÇİZİM FONKSİYONLARI
    // =========================================================================

    /**
     * Dönen Nostaljik Berber Direği (Barber Pole)
     */
    function drawBarberPole(ctx, x, y, now) {
        ctx.save();
        // Altın Pirinç Başlıklar
        ctx.fillStyle = "#d4af37";
        ctx.beginPath();
        ctx.arc(x, y - 26, 7, 0, Math.PI * 2);
        ctx.arc(x, y + 26, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x - 6, y - 24, 12, 48);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x - 5, y - 22, 10, 44);

        let offset = (now / 35) % 20;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 5, y - 22, 10, 44);
        ctx.clip();

        for (let i = -24; i < 60; i += 12) {
            let py = y - 22 + i - offset;
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(x - 5, py, 10, 5);
            ctx.fillStyle = "#0284c7";
            ctx.fillRect(x - 5, py + 5, 10, 5);
        }
        ctx.restore();

        // Cam Yansıma & Çerçeve
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x - 5, y - 22, 10, 44);
        ctx.restore();
    }

    /**
     * Berber Aynası ve Mermer İstasyonu
     */
    function drawBarberStation(bctx, cx, stationTitle) {
        let mw = 140, mh = 120;
        let mx = cx - mw / 2, my = 126;

        // 1. Kemerli Dev Berber Aynası (LED Arkadan Aydınlatmalı)
        bctx.save();
        bctx.shadowColor = "rgba(239, 68, 68, 0.35)";
        bctx.shadowBlur = 16;
        bctx.fillStyle = "#d4af37"; // Altın Varak Dış Çerçeve
        bctx.beginPath();
        bctx.roundRect(mx - 4, my - 4, mw + 8, mh + 8, [50, 50, 6, 6]);
        bctx.fill();
        bctx.restore();

        // Ayna Camı & Yansıma
        let mirrorGrad = bctx.createLinearGradient(mx, my, mx + mw, my + mh);
        mirrorGrad.addColorStop(0, "#1e293b");
        mirrorGrad.addColorStop(0.5, "#0f172a");
        mirrorGrad.addColorStop(1, "#1e293b");
        bctx.fillStyle = mirrorGrad;
        bctx.beginPath();
        bctx.roundRect(mx, my, mw, mh, [46, 46, 4, 4]);
        bctx.fill();

        // Ayna Çapraz Işık Yansıması
        bctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        bctx.beginPath();
        bctx.moveTo(mx + 20, my);
        bctx.lineTo(mx + 60, my);
        bctx.lineTo(mx + 10, my + mh);
        bctx.lineTo(mx - 30, my + mh);
        bctx.fill();

        // Ayna Başlık Rozeti
        bctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        bctx.beginPath();
        bctx.roundRect(cx - 55, my + 10, 110, 18, 4);
        bctx.fill();
        bctx.strokeStyle = "#ef4444";
        bctx.lineWidth = 1;
        bctx.stroke();

        bctx.fillStyle = "#f8fafc";
        bctx.font = "bold 8.5px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText(stationTitle, cx, my + 22);

        // 2. İtalyan Mermeri Kuaför Tezgahı (cx: 275..445 veya 555..725)
        let tw = 166, th = 36;
        let tx = cx - tw / 2, ty = 248;

        // Tezgah Gövdesi
        let tGrad = bctx.createLinearGradient(tx, ty, tx + tw, ty);
        tGrad.addColorStop(0, "#090d16");
        tGrad.addColorStop(0.5, "#1e293b");
        tGrad.addColorStop(1, "#090d16");
        bctx.fillStyle = tGrad;
        bctx.beginPath();
        bctx.roundRect(tx, ty, tw, th, 6);
        bctx.fill();

        // Üst Mermer Tabla & Altın Çıta
        bctx.fillStyle = "#d4af37";
        bctx.fillRect(tx, ty, tw, 3);

        // İki Adet Altın Kulplu Çekmece
        bctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
        bctx.lineWidth = 1;
        bctx.strokeRect(tx + 12, ty + 8, 64, 20);
        bctx.strokeRect(tx + 90, ty + 8, 64, 20);

        bctx.fillStyle = "#d4af37";
        bctx.beginPath();
        bctx.arc(tx + 44, ty + 18, 2.5, 0, Math.PI * 2);
        bctx.arc(tx + 122, ty + 18, 2.5, 0, Math.PI * 2);
        bctx.fill();

        // 3. Tezgah Üstü Aksesuarlar
        // Krom Fön Makinesi (Solda)
        bctx.fillStyle = "#334155";
        bctx.beginPath();
        bctx.roundRect(tx + 16, ty - 8, 14, 8, 2);
        bctx.fill();
        bctx.fillStyle = "#0f172a";
        bctx.fillRect(tx + 28, ty - 6, 8, 4);

        // Cam Barbicide Dezenfektan Kavanozu (Mavi Sıvı & Makaslar)
        bctx.fillStyle = "rgba(14, 165, 233, 0.7)";
        bctx.beginPath();
        bctx.roundRect(tx + 54, ty - 12, 10, 12, 2);
        bctx.fill();
        bctx.fillStyle = "#cbd5e1"; // Makas kulpları
        bctx.fillRect(tx + 56, ty - 16, 2, 5);
        bctx.fillRect(tx + 60, ty - 16, 2, 5);

        // Parfüm / Sprey Şişesi
        bctx.fillStyle = "#ef4444";
        bctx.beginPath();
        bctx.roundRect(tx + 80, ty - 10, 8, 10, 2);
        bctx.fill();
        bctx.fillStyle = "#d4af37";
        bctx.fillRect(tx + 82, ty - 13, 4, 3);

        // Katlanmış Temiz Beyaz Havlular (Sağda)
        for (let i = 0; i < 3; i++) {
            bctx.fillStyle = "#f8fafc";
            bctx.beginPath();
            bctx.roundRect(tx + 120, ty - 4 - (i * 4), 22, 4, 1.5);
            bctx.fill();
            bctx.strokeStyle = "rgba(0, 0, 0, 0.15)";
            bctx.lineWidth = 0.5;
            bctx.stroke();
        }
    }

    /**
     * Kuaför Arda Karşılama Bankosu
     */
    function drawBarberReceptionCounter(bctx, cx, cy) {
        let cw = 84, ch = 36;
        let x = cx - cw / 2, y = cy - ch / 2;

        bctx.save();
        let grad = bctx.createLinearGradient(x, 0, x + cw, 0);
        grad.addColorStop(0, "#18181b");
        grad.addColorStop(0.5, "#27272a");
        grad.addColorStop(1, "#18181b");
        bctx.fillStyle = grad;
        bctx.beginPath();
        bctx.roundRect(x, y, cw, ch, 6);
        bctx.fill();

        bctx.strokeStyle = "#ef4444";
        bctx.lineWidth = 2;
        bctx.stroke();

        // Altın Masa Zili
        bctx.fillStyle = "#d4af37";
        bctx.beginPath();
        bctx.arc(cx - 20, y + 8, 4, Math.PI, 0);
        bctx.fill();
        bctx.fillRect(cx - 23, y + 8, 6, 2);

        // Randevu Defteri
        bctx.fillStyle = "#f8fafc";
        bctx.fillRect(cx + 6, y + 4, 18, 12);
        bctx.strokeStyle = "#334155";
        bctx.lineWidth = 0.8;
        bctx.strokeRect(cx + 6, y + 4, 18, 12);

        // Ön Tabela
        bctx.fillStyle = "#f8fafc";
        bctx.font = "bold 8px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("DANIŞMA", cx, y + 26);
        bctx.restore();
    }

    /**
     * Sol Yıkama & Şampuan Ünitesi
     */
    function drawBarberWashUnit(bctx, cx, cy) {
        // Duvardaki 3 Katlı Şampuan & Keratin Rafları (x: 55..215, y: 135..195)
        for (let r = 0; r < 3; r++) {
            let ry = 145 + r * 20;
            bctx.fillStyle = "rgba(255, 255, 255, 0.2)";
            bctx.fillRect(55, ry, 155, 2.5);

            // Renkli Şampuan Şişeleri
            const colors = ["#22c55e", "#06b6d4", "#ec4899", "#f59e0b", "#8b5cf6", "#ef4444", "#3b82f6"];
            for (let s = 0; s < 7; s++) {
                bctx.fillStyle = colors[(s + r) % colors.length];
                bctx.beginPath();
                bctx.roundRect(65 + s * 20, ry - 11, 8, 11, 1.5);
                bctx.fill();
            }
        }

        // Yıkama Lavabosu (Siyah Seramik)
        bctx.fillStyle = "#020617";
        bctx.beginPath();
        bctx.ellipse(cx, 235, 28, 16, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.strokeStyle = "#475569";
        bctx.lineWidth = 1.5;
        bctx.stroke();

        // Boyun Çentiği & Krom Musluk
        bctx.fillStyle = "#334155";
        bctx.fillRect(cx - 7, 246, 14, 5);
        bctx.fillStyle = "#cbd5e1";
        bctx.beginPath();
        bctx.arc(cx, 225, 4, 0, Math.PI * 2);
        bctx.fill();

        // Yatar Deri Yıkama Koltuğu
        bctx.fillStyle = "#1e293b";
        bctx.beginPath();
        bctx.roundRect(cx - 24, 255, 48, 55, 8);
        bctx.fill();
        bctx.strokeStyle = "#334155";
        bctx.lineWidth = 1;
        bctx.stroke();

        bctx.fillStyle = "#64748b";
        bctx.font = "bold 8.5px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("ŞAMPUAN & BAKIM", cx, 325);
    }

    /**
     * Sağ Bekleme Lounge'ı
     */
    function drawBarberLounge(bctx, cx, cy) {
        // Bordo Chesterfield Deri Kanepe (x: 790..940, y: 195..265)
        let sx = cx - 75, sy = 200, sw = 150, sh = 65;
        bctx.fillStyle = "#881337"; // Bordo Deri
        bctx.beginPath();
        bctx.roundRect(sx, sy, sw, sh, 10);
        bctx.fill();

        // Kapitone Düğmeleri
        bctx.fillStyle = "#4c0519";
        for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 6; col++) {
                bctx.beginPath();
                bctx.arc(sx + 15 + col * 24, sy + 18 + row * 22, 2.5, 0, Math.PI * 2);
                bctx.fill();
            }
        }

        // Cam Dergilik Sehpa
        let tx = cx - 50, ty = 280, tw = 100, th = 30;
        bctx.fillStyle = "rgba(14, 165, 233, 0.25)";
        bctx.beginPath();
        bctx.roundRect(tx, ty, tw, th, 4);
        bctx.fill();
        bctx.strokeStyle = "#d4af37";
        bctx.lineWidth = 1.5;
        bctx.stroke();

        // Dergiler (Vogue / GQ)
        bctx.fillStyle = "#ffffff";
        bctx.fillRect(tx + 14, ty + 6, 22, 16);
        bctx.fillStyle = "#ef4444";
        bctx.fillRect(tx + 46, ty + 8, 22, 16);

        bctx.fillStyle = "#d4af37";
        bctx.font = "bold 8.5px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("VIP BEKLEME SALONU", cx, ty + 46);
    }

    /**
     * Salon De Paris Özel Statik İç Mekan Çizimi
     */
    function drawBarberShopInterior(bctx, shop, width, height) {
        // 1. Zemin: Siyah-Beyaz Kuaför Damalı Zemin
        drawShopFloor(bctx, 'checkerboard', width, height);

        // 2. Arka Duvar & LED Tabela
        let wallGrad = bctx.createLinearGradient(0, 0, 0, 125);
        wallGrad.addColorStop(0, "#090d16");
        wallGrad.addColorStop(1, "#18181b");
        bctx.fillStyle = wallGrad;
        bctx.fillRect(0, 0, width, 125);

        // Kırmızı / Altın LED Çıta
        bctx.fillStyle = "#ef4444";
        bctx.fillRect(0, 122, width, 3);
        bctx.fillStyle = "#d4af37";
        bctx.fillRect(0, 120, width, 1.5);

        // Salon De Paris LED Tabelası
        bctx.fillStyle = "rgba(15, 23, 42, 0.96)";
        bctx.beginPath();
        bctx.roundRect(width / 2 - 290, 18, 580, 52, 12);
        bctx.fill();
        bctx.strokeStyle = "#ef4444";
        bctx.lineWidth = 2.5;
        bctx.stroke();

        bctx.fillStyle = "#ffffff";
        bctx.font = "bold 17px 'Segoe UI', sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("💈 SALON DE PARIS | VIP Kuaför & Berber 💈", width / 2, 43);

        bctx.fillStyle = "#cbd5e1";
        bctx.font = "11px 'Segoe UI', sans-serif";
        bctx.fillText("Baş Stilist Arda | Saç Tasarım, Sakal Bakımı & Saç Boyama", width / 2, 60);

        // 3. Sol Berber İstasyonu (x: 360)
        drawBarberStation(bctx, 360, "İSTASYON #1 | MASTER BARBER");

        // 4. Sağ Berber İstasyonu (x: 640)
        drawBarberStation(bctx, 640, "İSTASYON #2 | VIP COLORIST");

        // 5. Kuaför Arda Karşılama & Randevu Bankosu (x: 500, y: 250..284)
        drawBarberReceptionCounter(bctx, 500, 267);

        // 6. Sol Duvar - Yıkama & Şampuan Ünitesi
        drawBarberWashUnit(bctx, 135, 240);

        // 7. Sağ Duvar - VIP Bekleme Lounge'ı
        drawBarberLounge(bctx, 865, 255);

        // 8. Güney Çıkış Kapısı
        let exitW = 140, exitH = 26;
        let exitX = (width - exitW) / 2;
        let exitY = height - exitH;

        bctx.fillStyle = "rgba(15, 23, 42, 0.95)";
        bctx.fillRect(exitX, exitY, exitW, exitH);
        bctx.fillStyle = "#ef4444";
        bctx.fillRect(exitX, exitY, exitW, 3);

        bctx.fillStyle = "#ffffff";
        bctx.font = "bold 11px sans-serif";
        bctx.textAlign = "center";
        bctx.fillText("🚪 AVM 1. KATA DÖN ⬇", width / 2, height - 8);

        // Çıkış Paspası
        bctx.fillStyle = "#1e293b";
        bctx.beginPath();
        bctx.roundRect(exitX + 15, height - 52, exitW - 30, 22, 4);
        bctx.fill();
        bctx.strokeStyle = "#ef4444";
        bctx.lineWidth = 1.2;
        bctx.stroke();

        bctx.fillStyle = "#ef4444";
        bctx.font = "bold 9px sans-serif";
        bctx.fillText("ÇIKIŞ", width / 2, height - 38);
    }

    /**
     * VIP Hidrolik Berber Koltuğu Çizimi
     */
    function drawBarberChair(ctx, cx, cy, now, players) {
        ctx.save();

        // 1. Zemin Gölgesi & Dairesel Krom Hidrolik Taban
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 18, 28, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        let baseGrad = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
        baseGrad.addColorStop(0, "#94a3b8");
        baseGrad.addColorStop(0.5, "#f8fafc");
        baseGrad.addColorStop(1, "#64748b");
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 14, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Dikey Hidrolik Piston
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(cx - 4, cy + 3, 8, 11);

        // Metal Ayak Koyma Pedalı (Footrest)
        ctx.fillStyle = "#475569";
        ctx.fillRect(cx - 18, cy + 12, 36, 4);

        // Koltuk Dolgulu Oturma Minderi (Bordo Deri)
        let seatGrad = ctx.createLinearGradient(cx - 22, 0, cx + 22, 0);
        seatGrad.addColorStop(0, "#881337");
        seatGrad.addColorStop(0.5, "#be123c");
        seatGrad.addColorStop(1, "#881337");
        ctx.fillStyle = seatGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 22, cy - 8, 44, 16, 6);
        ctx.fill();
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Krom Kolçaklar
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.roundRect(cx - 25, cy - 14, 5, 18, 2);
        ctx.roundRect(cx + 20, cy - 14, 5, 18, 2);
        ctx.fill();

        // Koltuk Doluluk Kontrolü
        let isOccupied = false;
        if (players) {
            for (let pid in players) {
                let p = players[pid];
                if (p && (p.isSitting || p.sitting) && Math.hypot(p.x - cx, p.y - cy) <= 18) {
                    isOccupied = true;
                    break;
                }
            }
        }

        if (!isOccupied) {
            // Boş Koltuk: Sırtlık ve Baş Dayama Minderi
            let backGrad = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
            backGrad.addColorStop(0, "#881337");
            backGrad.addColorStop(0.5, "#e11d48");
            backGrad.addColorStop(1, "#881337");
            ctx.fillStyle = backGrad;
            ctx.beginPath();
            ctx.roundRect(cx - 19, cy - 28, 38, 20, [8, 8, 2, 2]);
            ctx.fill();
            ctx.strokeStyle = "#fb7185";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Baş Dayama
            ctx.fillStyle = "#9f1239";
            ctx.beginPath();
            ctx.roundRect(cx - 11, cy - 35, 22, 8, 3);
            ctx.fill();
        } else {
            // Oturan Oyuncu İçin Boyundan Dökülen Lüks Berber Kesim Pelerini
            ctx.fillStyle = "#881337";
            ctx.beginPath();
            ctx.ellipse(cx, cy + 4, 25, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#e11d48";
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }

        ctx.restore();
    }

    /**
     * DİNAMİK MAĞAZA ÇEVRESİ & KARŞI KARŞIYA DURAN GÖREVLİ NPC
     */
    function drawAvmShopEnvironment(shopId) {
        if (typeof ctx === 'undefined' || !ctx || typeof canvas === 'undefined' || !canvas) return;
        const shop = SHOPS[shopId];
        if (!shop) return;

        // 1. Önbellekli Statik Arka Planı Çiz
        if (typeof bgCache !== 'undefined') {
            let bg = bgCache.getCanvas(shopId, canvas.width, canvas.height);
            ctx.drawImage(bg, 0, 0);
        }

        // İzometrik butiklerde NPC ve oyuncular derinlik kuyruğunda çizilir (drawAvmShopForegroundAndPlayers)
        if (isAvmIsoShop(shopId)) return;

        const now = Date.now();
        const myP = (typeof myId !== 'undefined' && typeof players !== 'undefined') ? players[myId] : null;

        // 2. GÖREVLİ NPC: TEZGAHIN ARKASINDA OYUNCUYLA TAM KARŞI KARŞIYA
        let npcArenaY = (shopId === 'avm_magaza_berber') ? 232 : 220;
        drawFacingShopNPC(ctx, shop, 500, npcArenaY, now, myP);

        // 3. Kuaför Dükkanında Dönen Berber Direkleri ve VIP Berber Koltukları
        if (shopId === 'avm_magaza_berber') {
            // Dönen İki Berber Direği (Sol & Sağ Duvarlar)
            drawBarberPole(ctx, 245, 195, now);
            drawBarberPole(ctx, 755, 195, now);

            // 2 Adet VIP Hidrolik Berber Koltuğu (x: 360, y: 380) ve (x: 640, y: 380)
            const allP = (typeof players !== 'undefined') ? players : null;
            drawBarberChair(ctx, 360, 380, now, allP);
            drawBarberChair(ctx, 640, 380, now, allP);
        }
    }

    /**
     * Oyuncuyla Tam Karşı Karşıya Bakan NPC Çizimi
     */
    function drawFacingShopNPC(ctx, shop, x, y, now, myP) {
        ctx.save();
        let npc = shop.npc;

        // 1. Zemin Gölgesi
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.beginPath();
        ctx.ellipse(x, y + 14, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. NPC Avatarı: Tam karşıya (DOWN) bakar!
        let breathBob = Math.sin(now / 400) * 0.8;
        let pY = y + breathBob;

        if (typeof drawClassic2Avatar === 'function') {
            drawClassic2Avatar(ctx, x, pY, npc.avatar, 'down', false, 0, 0, false, false);
        } else {
            // Fallback
            if (typeof drawAvatarLegsAndShoes === 'function') drawAvatarLegsAndShoes(ctx, x, pY, 0, npc.avatar.skinColor, npc.avatar.shoes || 'sneakers', false, false, 'down', false, npc.avatar.color);
            if (typeof drawAvatarBodyAndClothes === 'function') drawAvatarBodyAndClothes(ctx, x, pY, npc.avatar.color, npc.avatar.skinColor, 'down', false);
            if (typeof drawAvatarFaceAndEyes === 'function') drawAvatarFaceAndEyes(ctx, x, pY, npc.avatar.face || 'none', 0, 0, 'down');
            if (typeof drawAvatarHairAndHats === 'function') drawAvatarHairAndHats(ctx, x, pY, npc.avatar.hat || 'none', 'down');
        }

        // 3. İsim ve Başlık Rozeti (Nametag)
        let badgeY = pY - 34;
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.beginPath();
        ctx.roundRect(x - 70, badgeY - 14, 140, 26, 6);
        ctx.fill();
        ctx.strokeStyle = shop.themeColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10.5px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(npc.name, x, badgeY - 1);

        ctx.fillStyle = shop.themeColor;
        ctx.font = "8.5px sans-serif";
        ctx.fillText(npc.title, x, badgeY + 9);

        // 4. Konuşma Balonu (Her Zaman Aktif & Oyuncuyu Karşılar)
        let bubbleY = badgeY - 32;
        let bPulse = Math.sin(now / 300) * 2;
        ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
        ctx.beginPath();
        ctx.roundRect(x - 170, bubbleY - 14 + bPulse, 340, 28, 8);
        ctx.fill();
        ctx.strokeStyle = shop.themeColor;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Balon Oku
        ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
        ctx.beginPath();
        ctx.moveTo(x - 6, bubbleY + 14 + bPulse);
        ctx.lineTo(x + 6, bubbleY + 14 + bPulse);
        ctx.lineTo(x, bubbleY + 20 + bPulse);
        ctx.fill();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText(`"${npc.quote}"`, x, bubbleY + 3 + bPulse);

        ctx.restore();
    }

    /**
     * Dükkan İçi Çarpışma Kontrolü (Collision) - MEKAN_TASARLAMA_REHBERI fx = x, fy = y + 21
     */
    function checkAvmShopCollision(shopId, x, y) {
        if (isAvmIsoShop(shopId)) return checkIsoShopCollision(shopId, x, y);
        const fx = x;
        const fy = y + 21; // Ayak zemin temas çizgisi

        // Dış Duvar Sınırları
        if (fx < 45 || fx > 955) return true;
        if (fy < 145) return true; // Kuzey duvar süpürgeliği
        if (fy > 615 && !(fx >= 440 && fx <= 560)) return true; // Güney çıkış kapısı hariç

        // Berber Dükkanı Özel Çarpışma Haritası
        if (shopId === 'avm_magaza_berber') {
            // Sol Yıkama & Şampuan Ünitesi (fx: 40..220, fy: 160..360)
            if (fx >= 40 && fx <= 220 && fy >= 160 && fy <= 360) return true;

            // Sağ Bekleme Lounge Kanepe (fx: 780..960, fy: 210..350)
            if (fx >= 780 && fx <= 960 && fy >= 210 && fy <= 350) return true;

            // Kuaför Tezgahları & Arda'nın Karşılama Bankosu (fy: 265..305 bandı)
            if (fy >= 265 && fy <= 305) {
                // İstasyon 1 Tezgahı: fx: 270..450
                if (fx >= 270 && fx <= 450) return true;
                // Karşılama Bankosu: fx: 460..540
                if (fx >= 460 && fx <= 540) return true;
                // İstasyon 2 Tezgahı: fx: 550..730
                if (fx >= 550 && fx <= 730) return true;
            }
            return false;
        }

        // Genel Dükkanlar İçin Standart Reyonlar
        // Sol Reyon Masif Duvarı (fx: 40..240, fy: 160..480)
        if (fx >= 40 && fx <= 240 && fy >= 160 && fy <= 480) return true;

        // Sağ Reyon Masif Duvarı (fx: 760..960, fy: 160..480)
        if (fx >= 760 && fx <= 960 && fy >= 160 && fy <= 480) return true;

        // Merkezi Banko / Tezgah (fx: 355..645, fy: 265..325)
        if (fx >= 355 && fx <= 645 && fy >= 265 && fy <= 325) return true;

        return false;
    }

    /**
     * Dükkan İçi Tıklama Yönetimi
     */
    function handleAvmShopClick(shopId, clickX, clickY, p) {
        if (isAvmIsoShop(shopId)) return handleIsoShopClick(shopId, clickX, clickY);
        const shop = SHOPS[shopId];
        if (!shop) return false;

        // 1. Güney Çıkış Kapısına Tıklama (AVM Koridoruna Geri Dönüş)
        if (clickX >= 440 && clickX <= 560 && clickY >= 560) {
            if (typeof changeRoom === 'function') changeRoom(shop.parentFloor);
            return true;
        }

        // Berber Dükkanı Özel Tıklama Etkileşimleri
        if (shopId === 'avm_magaza_berber') {
            // Koltuk 1 (x: 360, y: 380) Tıklaması
            if (Math.hypot(clickX - 360, clickY - 380) <= 60) {
                if (typeof sitPlayerAt === 'function') sitPlayerAt(360, 380, 'up');
                if (typeof openBarberStudioModal === 'function') openBarberStudioModal();
                return true;
            }

            // Koltuk 2 (x: 640, y: 380) Tıklaması
            if (Math.hypot(clickX - 640, clickY - 380) <= 60) {
                if (typeof sitPlayerAt === 'function') sitPlayerAt(640, 380, 'up');
                if (typeof openBarberStudioModal === 'function') openBarberStudioModal();
                return true;
            }

            // Berber Aynalarına veya Tezgaha Tıklama
            if ((clickX >= 270 && clickX <= 450 && clickY >= 120 && clickY <= 285) ||
                (clickX >= 550 && clickX <= 730 && clickY >= 120 && clickY <= 285)) {
                if (typeof openBarberStudioModal === 'function') openBarberStudioModal();
                return true;
            }

            // Kuaför Arda'ya Tıklama
            if (Math.hypot(clickX - 500, clickY - 240) <= 80) {
                if (typeof openBarberStudioModal === 'function') openBarberStudioModal();
                return true;
            }
        }

        // 2. NPC'ye veya Tezgaha Tıklama (Kataloğu Doğrudan Aç)
        let distNpc = Math.hypot(clickX - 500, clickY - 260);
        if (distNpc <= 110 || (clickX >= 350 && clickX <= 650 && clickY >= 180 && clickY <= 320)) {
            if (typeof openAvmStore === 'function') {
                openAvmStore(shop.category, getShopNpcKey(shop));
            }
            return true;
        }

        return false;
    }

    /**
     * Dükkan İçi Mobil / E Tuşu Etkileşimi
     */
    function handleAvmShopMobileInteract(shopId, p) {
        if (!p) return false;
        if (isAvmIsoShop(shopId)) return handleIsoShopMobileInteract(shopId, p);
        const shop = SHOPS[shopId];
        if (!shop) return false;

        // Çıkış kapısı önündeyse çık
        if (p.y >= 570 && p.x >= 440 && p.x <= 560) {
            if (typeof changeRoom === 'function') changeRoom(shop.parentFloor);
            return true;
        }

        // Berber Dükkanı E tuşu / mobil etkileşimi
        if (shopId === 'avm_magaza_berber') {
            let distC1 = Math.hypot(p.x - 360, p.y - 380);
            let distC2 = Math.hypot(p.x - 640, p.y - 380);
            let distNpc = Math.hypot(p.x - 500, p.y - 300);

            if (distC1 <= 70 || distC2 <= 70 || distNpc <= 90 || p.isSitting) {
                if (distC1 <= 70 && typeof sitPlayerAt === 'function' && !p.isSitting) sitPlayerAt(360, 380, 'up');
                else if (distC2 <= 70 && typeof sitPlayerAt === 'function' && !p.isSitting) sitPlayerAt(640, 380, 'up');

                if (typeof openBarberStudioModal === 'function') {
                    openBarberStudioModal();
                    return true;
                }
            }
        }

        // Tezgah önündeyse mağazayı aç
        if (Math.hypot(p.x - 500, p.y - 310) <= 95) {
            if (typeof openAvmStore === 'function') {
                openAvmStore(shop.category, getShopNpcKey(shop));
            }
            return true;
        }

        return false;
    }

    /**
     * Dükkandan Yürüyerek Çıkış Koridoru Denetimi
     */
    function checkAvmShopPortalStep(shopId, p) {
        if (!p) return false;
        if (isAvmIsoShop(shopId)) return checkIsoShopPortalStep(shopId, p);
        const shop = SHOPS[shopId];
        if (!shop) return false;

        // Güney kapısına adım atarsa AVM'ye dön
        if (p.y >= 585 && p.x >= 440 && p.x <= 560) {
            if (typeof changeRoom === 'function') changeRoom(shop.parentFloor);
            return true;
        }

        return false;
    }

    // Global Dışa Aktarımlar
    window.SHOPS = SHOPS;
    window.renderStaticShopInteriorTo = renderStaticShopInteriorTo;
    window.drawAvmShopEnvironment = drawAvmShopEnvironment;
    window.checkAvmShopCollision = checkAvmShopCollision;
    window.handleAvmShopClick = handleAvmShopClick;
    window.handleAvmShopMobileInteract = handleAvmShopMobileInteract;
    window.checkAvmShopPortalStep = checkAvmShopPortalStep;
    window.isAvmIsoShop = isAvmIsoShop;
    window.KIYAFET_FURNITURE = KIYAFET_FURNITURE;
    window.drawAvmShopForegroundAndPlayers = drawAvmShopForegroundAndPlayers;

    // Kamera yakınlaştırması yok (kullanıcı kararı): karakter her yerde aynı boyutta kalsın. Sonraki butikler
    // ekranı dolduracak büyüklükte doğal geometriyle tasarlanacak; Cadde Moda ilk ölçüsünde kalır.
})();

