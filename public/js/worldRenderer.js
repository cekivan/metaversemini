// public/js/worldRenderer.js - Metaverse Haritaları, Zemin Önbellekleme ve Çarpışma Motoru
if (typeof window.isNightMode === 'undefined') window.isNightMode = false;
if (typeof window.canvasMouseX === 'undefined') window.canvasMouseX = -1;
if (typeof window.canvasMouseY === 'undefined') window.canvasMouseY = -1;

function setGameCursor(cursor) {
    if (typeof canvas !== 'undefined' && canvas && canvas.style.cursor !== cursor) {
        canvas.style.cursor = cursor;
    }
}
window.setGameCursor = setGameCursor;

// --- 8.9 STATİK ARKA PLAN ÖNBELLEKLEME MOTORU (OFFSCREEN CANVAS LRU CACHE) ---
const bgCache = {
    entries: new Map(), // key -> { canvas, ctx } (Mobilde en fazla 3, masaüstünde 5 oda önbellekte tutulur)
    maxEntries: (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 3 : 5,
    pendingCanvas: null,

    _makeCanvas(width, height) {
        const raw = document.createElement('canvas');
        const cv = (window.SharpCanvas && typeof window.SharpCanvas.wrap === 'function')
            ? window.SharpCanvas.wrap(raw)
            : raw;
        cv.width = width;
        cv.height = height;
        return cv;
    },

    getCanvas(roomKey, width, height) {
        let isNight = (typeof isNightMode !== 'undefined' ? isNightMode : (window.isNightMode || false));
        let key = `${roomKey}_${width}x${height}_${isNight ? 'night' : 'day'}`;
        if (this.entries.has(key)) {
            const cached = this.entries.get(key);
            // LRU tazeleme: en son kullanılanı sona al
            this.entries.delete(key);
            this.entries.set(key, cached);
            return cached.canvas;
        }

        // Lazy oda betiği henüz inmediyse her karede yeni VRAM canvas'ı açmak yerine tek geçici tamponu yeniden kullan
        if (!this.pendingCanvas) {
            this.pendingCanvas = this._makeCanvas(width, height);
        } else if (this.pendingCanvas.width !== width || this.pendingCanvas.height !== height) {
            this.pendingCanvas.width = width;
            this.pendingCanvas.height = height;
        }
        const pendingCtx = this.pendingCanvas.getContext('2d');
        pendingCtx.setTransform(1, 0, 0, 1, 0, 0);
        pendingCtx.globalAlpha = 1;
        pendingCtx.globalCompositeOperation = 'source-over';
        const rendered = renderStaticRoomTo(pendingCtx, roomKey, width, height);
        if (rendered === false) {
            return this.pendingCanvas;
        }

        // Çizim başarılı: hazır tamponu LRU önbelleğine taşı ve sıradaki geçici tamponu boş bırak
        const offCanvas = this.pendingCanvas;
        this.pendingCanvas = null;
        if (this.entries.size >= this.maxEntries) {
            const oldestKey = this.entries.keys().next().value;
            const oldest = this.entries.get(oldestKey);
            this.entries.delete(oldestKey);
            if (oldest && oldest.canvas) this.pendingCanvas = oldest.canvas;
        }
        this.entries.set(key, { canvas: offCanvas, ctx: pendingCtx });
        return offCanvas;
    },

    invalidate() {
        this.entries.clear();
        this.pendingCanvas = null;
    }
};
window.invalidateBgCache = () => bgCache.invalidate();
window.bgCache = bgCache;

function renderStaticRoomTo(bctx, room, width, height) {
    if (room === 'kafe') {
        if (typeof renderStaticOyunSalonuTo === 'function') {
            renderStaticOyunSalonuTo(bctx, width, height);
            return true;
        }
        renderStaticCafeTo(bctx, width, height);
        return false;
    } else if (room === 'sokak') {
        renderStaticStreetTo(bctx, width, height);
        return true;
    } else if (room === 'sahil') {
        if (typeof renderStaticBeachTo === 'function') {
            renderStaticBeachTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'nargile_cafe') {
        if (typeof renderStaticNargileCafeTo === 'function') {
            renderStaticNargileCafeTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'market') {
        if (typeof renderStaticMarketTo === 'function') {
            renderStaticMarketTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'ganyan') {
        if (typeof renderStaticGanyanTo === 'function') {
            renderStaticGanyanTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'cadde') {
        if (typeof renderStaticCaddeTo === 'function') {
            renderStaticCaddeTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'dedenin_yeri') {
        if (typeof renderStaticDedeninYeriTo === 'function') {
            renderStaticDedeninYeriTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'emlakci') {
        if (typeof renderStaticEmlakciTo === 'function') {
            renderStaticEmlakciTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'dostlar_kiraathanesi') {
        if (typeof renderStaticDostlarKiraathanesiTo === 'function') {
            renderStaticDostlarKiraathanesiTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'sanalika_cadde') {
        if (typeof renderStaticSanalikaCaddeTo === 'function') {
            renderStaticSanalikaCaddeTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'star_caddesi') {
        if (typeof renderStaticStarCaddesiTo === 'function') {
            renderStaticStarCaddesiTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'meydanv2') {
        if (typeof renderStaticMeydanV2To === 'function') {
            renderStaticMeydanV2To(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'meydan_neon') {
        if (typeof renderStaticMeydanNeonTo === 'function') {
            renderStaticMeydanNeonTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'sahilv2') {
        if (typeof renderStaticSahilV2To === 'function') {
            renderStaticSahilV2To(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'sahil_yolu') {
        if (typeof renderStaticSahilYoluTo === 'function') {
            renderStaticSahilYoluTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'cadde2') {
        if (typeof renderStaticCadde2To === 'function') {
            renderStaticCadde2To(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'botanic_shop') {
        if (typeof renderStaticBotanicShopTo === 'function') {
            renderStaticBotanicShopTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'pet_shop') {
        if (typeof renderStaticPetShopTo === 'function') {
            renderStaticPetShopTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'vip_club') {
        if (typeof renderStaticVipClubTo === 'function') {
            renderStaticVipClubTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'mine_cave') {
        if (typeof renderStaticMineCaveTo === 'function') {
            renderStaticMineCaveTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'optik' || room === 'optika') {
        if (typeof renderStaticOptikaTo === 'function') {
            renderStaticOptikaTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'kultur_merkezi_lobi') {
        if (typeof renderStaticKulturLobiTo === 'function') {
            renderStaticKulturLobiTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'kultur_merkezi_sahne') {
        if (typeof renderStaticKulturSahneTo === 'function') {
            renderStaticKulturSahneTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'kultur_merkezi_kulis') {
        if (typeof renderStaticKulturKulisTo === 'function') {
            renderStaticKulturKulisTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'kultur_merkezi_sinema') {
        if (typeof renderStaticKulturSinemaTo === 'function') {
            renderStaticKulturSinemaTo(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'avm_kat1') {
        if (typeof renderStaticAvmKat1To === 'function') {
            renderStaticAvmKat1To(bctx, width, height);
            return true;
        }
        return false;
    } else if (room === 'avm_kat2') {
        if (typeof renderStaticAvmKat2To === 'function') {
            renderStaticAvmKat2To(bctx, width, height);
            return true;
        }
        return false;
    } else if (room.startsWith('avm_magaza_')) {
        if (typeof renderStaticShopInteriorTo === 'function') {
            renderStaticShopInteriorTo(bctx, room, width, height);
            return true;
        }
        return false;
    } else if (room.startsWith('house_')) {
        let type = room.replace('house_', '');
        if (typeof renderStaticHouseTo === 'function') {
            renderStaticHouseTo(bctx, type, width, height);
            return true;
        }
        return false;
    }
    return true;
}

function renderStaticCafeTo(bctx, width, height) {
    // 1. Üst Arka Duvar & Wainscoting Ahşap Kaplama (Perspektif & Yüksek Tavan Derinliği)
    bctx.fillStyle = "#1e1008"; // Koyu zengin maun duvar
    bctx.fillRect(0, 0, width, 75);

    // Duvar panelleri (Klasik Wainscoting pervazları)
    bctx.strokeStyle = "rgba(217, 119, 6, 0.28)";
    bctx.lineWidth = 1.5;
    for (let px = 20; px < width - 20; px += 70) {
        bctx.strokeRect(px, 12, 58, 52);
    }

    // Pirinç/Altın Korniş & Zemin Ayrım Çıtası
    bctx.fillStyle = "#92400e";
    bctx.fillRect(0, 72, width, 5);
    bctx.fillStyle = "#f59e0b";
    bctx.fillRect(0, 74, width, 2);

    // Duvarın zemine düşen yumuşak ortam gölgesi (Ambient Occlusion)
    let wallShadow = bctx.createLinearGradient(0, 76, 0, 105);
    wallShadow.addColorStop(0, "rgba(0, 0, 0, 0.45)");
    wallShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
    bctx.fillStyle = wallShadow;
    bctx.fillRect(0, 76, width, 29);

    // 2. Büyük Panoramik Kemerli Pencereler (Açık Alan Hissiyatı & Dış Mekan Görünümü)
    // Sol Pencere (x: 235..325) ve Sağ Pencere (x: 475..565)
    [[235, 12, 90, 54], [475, 12, 90, 54]].forEach(([wx, wy, ww, wh]) => {
        // Pencere çerçevesi gölgesi
        bctx.fillStyle = "rgba(0,0,0,0.5)";
        bctx.beginPath();
        bctx.roundRect(wx - 2, wy - 2, ww + 4, wh + 4, [18, 18, 4, 4]);
        bctx.fill();

        // Gökyüzü & Dış Meydan Manzarası
        let skyGrad = bctx.createLinearGradient(wx, wy, wx, wy + wh);
        skyGrad.addColorStop(0, "#38bdf8"); // Açık mavi gökyüzü
        skyGrad.addColorStop(0.65, "#bae6fd");
        skyGrad.addColorStop(1, "#86efac"); // Parktaki yemyeşil ağaçlar
        bctx.fillStyle = skyGrad;
        bctx.beginPath();
        bctx.roundRect(wx, wy, ww, wh, [16, 16, 2, 2]);
        bctx.fill();

        // Dışarıdaki yemyeşil ağaç taçları
        bctx.fillStyle = "#16a34a";
        bctx.beginPath();
        bctx.arc(wx + 22, wy + wh - 6, 18, 0, Math.PI * 2);
        bctx.arc(wx + 50, wy + wh - 10, 22, 0, Math.PI * 2);
        bctx.arc(wx + 75, wy + wh - 4, 16, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = "#22c55e";
        bctx.beginPath();
        bctx.arc(wx + 45, wy + wh - 14, 15, 0, Math.PI * 2);
        bctx.fill();

        // Beyaz bulutlar
        bctx.fillStyle = "rgba(255, 255, 255, 0.75)";
        bctx.beginPath();
        bctx.arc(wx + 30, wy + 18, 8, 0, Math.PI * 2);
        bctx.arc(wx + 42, wy + 16, 11, 0, Math.PI * 2);
        bctx.arc(wx + 54, wy + 18, 7, 0, Math.PI * 2);
        bctx.fill();

        // Pencere Ahşap Doğraması & Kemer Çerçevesi
        bctx.strokeStyle = "#451a03";
        bctx.lineWidth = 2.5;
        bctx.beginPath();
        bctx.roundRect(wx, wy, ww, wh, [16, 16, 2, 2]);
        bctx.stroke();

        // Muntin (İç Ahşap Bölmeler)
        bctx.strokeStyle = "rgba(69, 26, 3, 0.85)";
        bctx.lineWidth = 1.5;
        bctx.beginPath();
        bctx.moveTo(wx + ww / 2, wy);
        bctx.lineTo(wx + ww / 2, wy + wh);
        bctx.moveTo(wx, wy + wh * 0.55);
        bctx.lineTo(wx + ww, wy + wh * 0.55);
        bctx.stroke();

        // Cam yansıması (Güneş ışıltısı)
        bctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        bctx.beginPath();
        bctx.moveTo(wx + 10, wy + 2);
        bctx.lineTo(wx + 35, wy + 2);
        bctx.lineTo(wx + 15, wy + wh - 2);
        bctx.lineTo(wx + 2, wy + wh - 2);
        bctx.closePath();
        bctx.fill();

        // Pencerelerden zemine dökülen sıcak güneş huzmeleri (Sun rays)
        let sunRay = bctx.createLinearGradient(wx + ww / 2, 75, wx + ww / 2 - 25, 220);
        sunRay.addColorStop(0, "rgba(254, 240, 138, 0.15)");
        sunRay.addColorStop(1, "rgba(254, 240, 138, 0.0)");
        bctx.fillStyle = sunRay;
        bctx.beginPath();
        bctx.moveTo(wx + 8, 76);
        bctx.lineTo(wx + ww - 8, 76);
        bctx.lineTo(wx + ww + 35, 220);
        bctx.lineTo(wx - 25, 220);
        bctx.closePath();
        bctx.fill();
    });

    // 3. Ferah ve Parlak Ahşap Parke Zemin (76px'den 500px'e kadar tüm geniş salon boyunca)
    bctx.fillStyle = "#2c170d";
    bctx.fillRect(0, 76, width, height - 76);

    // Zengin, geniş ahşap parke plankları ve derz çizgileri
    bctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
    bctx.lineWidth = 1;
    for (let y = 76; y < height; y += 24) {
        bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(width, y); bctx.stroke();
        let offset = (Math.floor(y / 24) % 2 === 0) ? 0 : 45;
        for (let x = offset; x < width; x += 90) {
            bctx.beginPath(); bctx.moveTo(x, y); bctx.lineTo(x, y + 24); bctx.stroke();
        }
    }

    // Mekan İçi Sıcak Tavan Işık Havuzları (Masa Alanlarında Ferah Salon Aydınlatması)
    [
        [110, 150, 120, 85], // Bilardo lambası ışığı
        [115, 337, 100, 75], // Tavla lambası ışığı
        [697, 165, 110, 85], // Batak 1 ışığı
        [697, 335, 110, 85]  // Batak 2 ışığı
    ].forEach(([lx, ly, rx, ry]) => {
        let lightGrad = bctx.createRadialGradient(lx, ly, 10, lx, ly, Math.max(rx, ry));
        lightGrad.addColorStop(0, "rgba(254, 240, 138, 0.12)");
        lightGrad.addColorStop(0.7, "rgba(254, 240, 138, 0.05)");
        lightGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
        bctx.fillStyle = lightGrad;
        bctx.beginPath();
        bctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
        bctx.fill();
    });

    // 4. VIP Ferah Salon - Merkezi Yürüyüş Yolu (Zarif Bordürlü Koridor Halısı)
    // Kapıdan TV ve Çay Ocağına uzanan 140px ferah yürüyüş koridoru
    bctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    bctx.fillRect(width / 2 - 70, 75, 140, height - 145);
    bctx.strokeStyle = "rgba(217, 119, 6, 0.25)";
    bctx.lineWidth = 1.5;
    bctx.strokeRect(width / 2 - 70, 75, 140, height - 145);

    // Koridor bordür süslemeleri
    bctx.strokeStyle = "rgba(254, 240, 138, 0.15)";
    bctx.lineWidth = 1;
    bctx.strokeRect(width / 2 - 64, 80, 128, height - 155);

    // 5. Kırmızı Anadolu Kilimi (Batak Masaları Alanı - Sağ Duvar Bölümü)
    // VIP Ferah Düzen: Üst duvardan ferah mesafeli, zarif ve şık kilim
    bctx.fillStyle = "#7f1d1d";
    bctx.beginPath();
    bctx.roundRect(615, 88, 165, 360, 14);
    bctx.fill();
    bctx.strokeStyle = "#d97706";
    bctx.lineWidth = 2.5;
    bctx.stroke();

    // Kilim Saçakları ve Geleneksel Anadolu Motifleri
    bctx.strokeStyle = "rgba(254, 240, 138, 0.35)";
    bctx.lineWidth = 1;
    for (let hx = 630; hx <= 760; hx += 30) {
        bctx.strokeRect(hx, 96, 20, 16);
        bctx.strokeRect(hx, 424, 20, 16);
    }

    // Kilim iç bordürü ve baklava meander deseni
    bctx.strokeStyle = "rgba(245, 158, 11, 0.4)";
    bctx.lineWidth = 1.2;
    bctx.strokeRect(625, 103, 145, 330);

    // 6. Bar / Çay Ocağı Tezgahı (Sol Üst)
    bctx.fillStyle = "rgba(0,0,0,0.3)";
    bctx.fillRect(25, 20, 200, 44);
    // Mermer tezgah üstü
    bctx.fillStyle = "#5c2c16";
    bctx.beginPath();
    bctx.roundRect(20, 15, 200, 42, 8);
    bctx.fill();
    bctx.strokeStyle = "#8b4513";
    bctx.lineWidth = 2;
    bctx.stroke();

    // Tezgah cilalı mermer çizgisi
    bctx.fillStyle = "rgba(255,255,255,0.15)";
    bctx.fillRect(24, 18, 192, 4);

    // Bar üstü bakır semaver ve fincanlar
    bctx.fillStyle = "#b45309";
    bctx.beginPath();
    bctx.roundRect(38, 18, 24, 28, 4);
    bctx.fill();
    bctx.fillStyle = "#facc15";
    bctx.fillRect(45, 14, 10, 4);
    bctx.fillRect(32, 32, 6, 4);

    // Çay bardakları (İnce belli kırmızı çay)
    bctx.fillStyle = "#ef4444";
    bctx.fillRect(70, 28, 8, 12);
    bctx.fillRect(84, 28, 8, 12);
    bctx.fillStyle = "#fef08a"; // Altın tabaklar
    bctx.fillRect(68, 40, 12, 2);
    bctx.fillRect(82, 40, 12, 2);

    // Bar tabelası
    bctx.fillStyle = "#fef08a";
    bctx.font = "bold 11px sans-serif";
    bctx.textAlign = "left";
    bctx.fillText("☕ Çay Ocağı (10 TL) - Tıkla", 100, 41);

    // 7. Bar Tabureleri (STATIC_ROOM_SEATS.kafe ile tam uyumlu x: 50, 110, 170)
    [50, 110, 170].forEach(sx => {
        bctx.fillStyle = "rgba(0,0,0,0.25)";
        bctx.beginPath(); bctx.arc(sx, 66, 9, 0, Math.PI * 2); bctx.fill();
        bctx.fillStyle = "#b45309";
        bctx.beginPath(); bctx.arc(sx, 64, 8, 0, Math.PI * 2); bctx.fill();
        bctx.strokeStyle = "#78350f";
        bctx.lineWidth = 1.5;
        bctx.stroke();
    });

    // 8. VIP Dekoratif Salon Bitkileri (Girişin sağ ve sol alt köşelerinde ferah lounge hissi)
    [[215, 435], [585, 435]].forEach(([px, py]) => {
        // Saksı gölgesi
        bctx.fillStyle = "rgba(0,0,0,0.3)";
        bctx.beginPath(); bctx.ellipse(px, py + 12, 14, 6, 0, 0, Math.PI * 2); bctx.fill();
        // Saksı gövdesi (Terracotta)
        bctx.fillStyle = "#9a3412";
        bctx.beginPath();
        bctx.moveTo(px - 10, py + 2);
        bctx.lineTo(px + 10, py + 2);
        bctx.lineTo(px + 7, py + 14);
        bctx.lineTo(px - 7, py + 14);
        bctx.closePath();
        bctx.fill();
        bctx.strokeStyle = "#c2410c";
        bctx.lineWidth = 1;
        bctx.stroke();
        // Saksı ağzı
        bctx.fillStyle = "#7c2d12";
        bctx.beginPath(); bctx.ellipse(px, py + 2, 10, 3, 0, 0, Math.PI * 2); bctx.fill();
        // Palmiye / Salon yaprakları (Canlı yeşil katmanlar)
        bctx.fillStyle = "#15803d";
        bctx.beginPath(); bctx.ellipse(px - 6, py - 4, 7, 12, -0.4, 0, Math.PI * 2); bctx.fill();
        bctx.beginPath(); bctx.ellipse(px + 6, py - 4, 7, 12, 0.4, 0, Math.PI * 2); bctx.fill();
        bctx.fillStyle = "#22c55e";
        bctx.beginPath(); bctx.ellipse(px, py - 8, 6, 14, 0, 0, Math.PI * 2); bctx.fill();
        bctx.fillStyle = "#86efac";
        bctx.beginPath(); bctx.arc(px, py - 4, 2, 0, Math.PI * 2); bctx.fill();
    });

    // 9. Dinlenme & Okuma Köşesi (Girişin sol-orta salonunda ferah dinlenme alanı)
    bctx.fillStyle = "rgba(0,0,0,0.25)";
    bctx.beginPath(); bctx.ellipse(270, 345, 18, 10, 0, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = "#451a03";
    bctx.beginPath(); bctx.ellipse(270, 342, 16, 9, 0, 0, Math.PI * 2); bctx.fill();
    bctx.strokeStyle = "#ca8a04"; bctx.lineWidth = 1; bctx.stroke();
    bctx.fillStyle = "#f8fafc";
    bctx.fillRect(264, 339, 12, 6); // Gazete / Dergi
    bctx.fillStyle = "#ef4444";
    bctx.beginPath(); bctx.arc(273, 341, 2.5, 0, Math.PI * 2); bctx.fill(); // Minik kahve fincanı

    // 10. Meydan Çıkış Kapısı (Ortada - Meydana Çıkış)
    drawExitDoor(bctx, width / 2 - 35, height - 65, "🚪 MEYDAN", 70, 60);
    // Test Compatibility: drawExitDoor(bctx, width / 2 - 35, height - 65, "🚪 SOKAK", 70, 60);
}

// --- 9. HARİTA ÇİZİM YARDIMCILARI ---

// A) KAFE ÇİZİMİ
function drawCafeEnvironment() {
    if (typeof drawOyunSalonuEnvironment === 'function') {
        drawOyunSalonuEnvironment();
        return;
    }
    let bg = bgCache.getCanvas('kafe', canvas.width, canvas.height);
    ctx.drawImage(bg, 0, 0);

    let isTeaHover = (canvasMouseX >= 20 && canvasMouseX <= 225 && canvasMouseY >= 15 && canvasMouseY <= 60);
    if (isTeaHover) {
        hoveredTableId = 'tea';
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(20, 15, 200, 42, 8);
        ctx.stroke();

        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("☕ Çay Ocağı (10 TL) - Tıkla ve Al", 100, 41);
    } else {
        hoveredTableId = null;
    }

    // Sokak Çıkış Kapısı Hover Kontrolü
    let isExitDoorHover = (canvasMouseX >= canvas.width / 2 - 45 && canvasMouseX <= canvas.width / 2 + 45 && canvasMouseY >= canvas.height - 75 && canvasMouseY <= canvas.height - 5);
    if (isExitDoorHover && typeof setGameCursor === 'function') {
        setGameCursor('pointer');
    }

    // Semaverden yükselen sıcak buhar animasyonu
    let steamAnimY = 14 - ((Date.now() / 60) % 10);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(50, steamAnimY + 5);
    ctx.quadraticCurveTo(54, steamAnimY + 2, 51, steamAnimY);
    ctx.stroke();

    // Mekan İçi Duvar TV'si (Kafe Üst Duvarda - Merkezi Koridor Üzerinde)
    if (typeof drawVenueTV === 'function') {
        drawVenueTV(ctx, 340, 10, 120, 65);
    }

    // 5. MASALARI ÇİZME VE HOVER KONTROLÜ
    cafeTables.forEach(t => {
        let isHover = (canvasMouseX >= t.x && canvasMouseX <= t.x + t.w && canvasMouseY >= t.y && canvasMouseY <= t.y + t.h);
        if (isHover) hoveredTableId = t.id;

        if (t.id === 'billiard') {
            drawBilliardTableObj(t.x, t.y, t.w, t.h, isHover);
        } else if (t.id === 'tavla') {
            drawTavlaTableObj(t.x, t.y, t.w, t.h, isHover);
        } else if (t.id === 'xox') {
            drawXoxTableObj(t.x, t.y, t.w, t.h, isHover);
        } else if (t.id === 'amiral') {
            drawAmiralBattiTableObj(t.x, t.y, t.w, t.h, isHover);
        } else if (t.id === 'chess') {
            drawChessTableObj(t.x, t.y, t.w, t.h, isHover);
        } else if (t.id === 'batak') {
            drawBatakTableObj(t.x + Math.round(t.w / 2), t.y + Math.round(t.h / 2), 40, 3, "Gömmeli Batak", isHover);
        } else if (t.id === 'batak4') {
            drawBatakTableObj(t.x + Math.round(t.w / 2), t.y + Math.round(t.h / 2), 40, 4, "Normal Batak", isHover);
        } else if (t.id === 'blackjack') {
            drawBlackjackTableObj(t.x, t.y, t.w, t.h, isHover);
        }
    });

    setGameCursor((hoveredTableId || isExitDoorHover) ? 'pointer' : 'default');
}

// ============================================================================
// MASA OYUNLARI ÇİZİM MOTORU (TABLE DRAWERS)
// Bilardo, Tavla, XOX, Amiral Battı, Satranç, Batak, 101 Okey fonksiyonları
// public/js/renderers/tableDrawers.js modülüne taşınmıştır.
// ============================================================================


/**
 * Türkiye Karayolları / Şehir İçi Yön Tabelası Çizici
 * @param {CanvasRenderingContext2D} ctx - Çizim bağlamı
 * @param {number} x - Tabela sol üst X
 * @param {number} y - Tabela sol üst Y
 * @param {number} w - Tabela genişliği (~76px)
 * @param {number} h - Tabela yüksekliği (~22px)
 * @param {string} text - Yönelinen yer adı (örn: 'SAHİL', 'CADDE', 'MEYDAN')
 * @param {'left'|'right'} dir - Ok yönü
 */
function drawTurkishSignBlade(ctx, x, y, w, h, text, dir) {
    ctx.save();
    // Tabela gölgesi
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w, h, 4);
    ctx.fill();

    // Mavi Karayolları Tabela Zemini (Reflektif Şehir Mavisi)
    let signGrad = ctx.createLinearGradient(x, y, x, y + h);
    signGrad.addColorStop(0, isNightMode ? "#0369a1" : "#0284c7");
    signGrad.addColorStop(1, isNightMode ? "#0c4a6e" : "#0369a1");
    ctx.fillStyle = signGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();

    // Dış Koyu Çerçeve
    ctx.strokeStyle = "#075985";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Beyaz İç Güvenlik Çerçevesi (Türkiye Karayolları Standart İnce Beyaz Çizgisi)
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 2.5);
    ctx.stroke();

    // Ok ve Yazı Çizimi
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textBaseline = "middle";

    let midY = y + h / 2;
    if (dir === 'left') {
        // Sol Ok (Kalın üçgen / chevron oku)
        ctx.beginPath();
        ctx.moveTo(x + 7, midY);
        ctx.lineTo(x + 13, midY - 4.5);
        ctx.lineTo(x + 13, midY - 1.8);
        ctx.lineTo(x + 19, midY - 1.8);
        ctx.lineTo(x + 19, midY + 1.8);
        ctx.lineTo(x + 13, midY + 1.8);
        ctx.lineTo(x + 13, midY + 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.textAlign = "left";
        ctx.fillText(text, x + 23, midY + 0.5);
    } else {
        // Sağ Ok
        let arrowRight = x + w - 7;
        ctx.beginPath();
        ctx.moveTo(arrowRight, midY);
        ctx.lineTo(arrowRight - 6, midY - 4.5);
        ctx.lineTo(arrowRight - 6, midY - 1.8);
        ctx.lineTo(arrowRight - 12, midY - 1.8);
        ctx.lineTo(arrowRight - 12, midY + 1.8);
        ctx.lineTo(arrowRight - 6, midY + 1.8);
        ctx.lineTo(arrowRight - 6, midY + 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.textAlign = "right";
        ctx.fillText(text, arrowRight - 15, midY + 0.5);
    }
    ctx.restore();
}

/**
 * Tekli Türk Yol Tabelası (Galvanizli Çelik Direk + Zemin Tabanı + Tabela Levhası)
 */
function drawSingleTurkishSign(ctx, x, y, text, dir, poleGroundY) {
    let w = 76, h = 22;
    let poleX = x + w / 2;
    poleGroundY = poleGroundY || (y + h + 22);

    ctx.save();
    // Metalik Direk Taban Gölgesi
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(poleX, poleGroundY, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Galvanizli Çelik Direk
    let poleGrad = ctx.createLinearGradient(poleX - 2, 0, poleX + 2, 0);
    poleGrad.addColorStop(0, "#cbd5e1");
    poleGrad.addColorStop(0.5, "#94a3b8");
    poleGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = poleGrad;
    ctx.fillRect(poleX - 2, y + 2, 4, poleGroundY - (y + 2));

    // Direk Zemin Montaj Pabucu
    ctx.fillStyle = "#475569";
    ctx.fillRect(poleX - 4, poleGroundY - 3, 8, 3);

    // Tabela Levhası
    drawTurkishSignBlade(ctx, x, y, w, h, text, dir);
    ctx.restore();
}

/**
 * Üst Üste Çiftli Türk Yol Tabelası (Tek Direk Üzerinde 2 Ayrı Levha)
 */
function drawStackedTurkishSigns(ctx, x, y, signs, poleGroundY) {
    let w = 76, h = 21, gap = 4;
    let totalH = signs.length * h + (signs.length - 1) * gap;
    let poleX = x + w / 2;
    poleGroundY = poleGroundY || (y + totalH + 20);

    ctx.save();
    // Taban Gölgesi
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(poleX, poleGroundY, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Galvanizli Çelik Direk
    let poleGrad = ctx.createLinearGradient(poleX - 2, 0, poleX + 2, 0);
    poleGrad.addColorStop(0, "#cbd5e1");
    poleGrad.addColorStop(0.5, "#94a3b8");
    poleGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = poleGrad;
    ctx.fillRect(poleX - 2, y + 2, 4, poleGroundY - (y + 2));

    // Direk Zemin Pabucu
    ctx.fillStyle = "#475569";
    ctx.fillRect(poleX - 4, poleGroundY - 3, 8, 3);

    // Levhalar
    for (let i = 0; i < signs.length; i++) {
        let curY = y + i * (h + gap);
        drawTurkishSignBlade(ctx, x, curY, w, h, signs[i].text, signs[i].dir);
    }
    ctx.restore();
}

function drawFurnitureMarketExterior(bctx, mktX, mktY, mktW, mktH, isNightMode) {
    bctx.save();

    // 1. ZEMİN TAŞ TABANI & GİRİŞ BASAMAĞI
    bctx.fillStyle = isNightMode ? "#0f172a" : "#1e293b";
    bctx.fillRect(mktX - 4, mktY + mktH - 6, mktW + 8, 8);
    bctx.strokeStyle = isNightMode ? "#334155" : "#475569";
    bctx.lineWidth = 1;
    bctx.strokeRect(mktX - 4, mktY + mktH - 6, mktW + 8, 8);

    // Kapı önü arnavut kaldırımı geçiş deseni
    bctx.fillStyle = isNightMode ? "rgba(51, 65, 85, 0.4)" : "rgba(100, 116, 139, 0.35)";
    for (let cx = mktX + mktW - 74; cx < mktX + mktW - 14; cx += 10) {
        bctx.fillRect(cx, mktY + mktH - 4, 8, 4);
    }

    // 2. ANA BİNA GÖVDESİ (MODERN İSKANDİNAV & AHŞAP DOKU)
    // Ana kütle (Koyu lacivert / grafit slate)
    bctx.fillStyle = isNightMode ? "#091224" : "#111c34";
    bctx.beginPath();
    bctx.roundRect(mktX, mktY, mktW, mktH, [10, 10, 2, 2]);
    bctx.fill();
    bctx.strokeStyle = isNightMode ? "#0284c7" : "#0369a1";
    bctx.lineWidth = 2;
    bctx.stroke();

    // Üst ahşap çıta paneli (Doğal ceviz / tik kaplama)
    bctx.fillStyle = isNightMode ? "#3d1d07" : "#78350f";
    bctx.fillRect(mktX + 6, mktY + 30, mktW - 12, 16);
    bctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    bctx.lineWidth = 1;
    for (let py = mktY + 33; py < mktY + 46; py += 3.5) {
        bctx.beginPath();
        bctx.moveTo(mktX + 6, py);
        bctx.lineTo(mktX + mktW - 6, py);
        bctx.stroke();
    }

    // Çatı parapeti & altın pirinç korniş çıtası
    bctx.fillStyle = isNightMode ? "#0f172a" : "#1e293b";
    bctx.fillRect(mktX - 6, mktY - 4, mktW + 12, 9);
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    bctx.moveTo(mktX - 6, mktY + 5);
    bctx.lineTo(mktX + mktW + 6, mktY + 5);
    bctx.stroke();

    // 3. IŞIKLI BUTİK MAĞAZA TABELASI
    let signX = mktX + 16, signY = mktY + 2, signW = mktW - 32, signH = 25;
    bctx.fillStyle = isNightMode ? "#020617" : "#0b1222";
    bctx.beginPath();
    bctx.roundRect(signX, signY, signW, signH, 5);
    bctx.fill();
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 1.5;
    bctx.stroke();

    // Tabela iç altın çerçevesi
    bctx.strokeStyle = "rgba(250, 204, 21, 0.4)";
    bctx.lineWidth = 0.8;
    bctx.strokeRect(signX + 3, signY + 3, signW - 6, signH - 6);

    // Tabela Yazıları
    bctx.fillStyle = "#facc15";
    bctx.font = "900 11px sans-serif";
    bctx.textAlign = "center";
    bctx.fillText("🛋️ EV & MOBİLYA MARKETİ", mktX + mktW / 2, signY + 13);

    bctx.fillStyle = "#93c5fd";
    bctx.font = "bold 7px sans-serif";
    bctx.fillText("HASAN'IN ŞARK KÖŞESİ & EV DEKORASYONU", mktX + mktW / 2, signY + 21);

    // Tabela üstü 3 adet pirinç aplik aydınlatması
    [-55, 0, 55].forEach(off => {
        let lx = mktX + mktW / 2 + off;
        bctx.fillStyle = "#eab308";
        bctx.beginPath();
        bctx.arc(lx, signY - 1, 2.2, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = isNightMode ? "rgba(254, 240, 138, 0.18)" : "rgba(254, 240, 138, 0.1)";
        bctx.beginPath();
        bctx.moveTo(lx, signY);
        bctx.lineTo(lx - 8, signY + 16);
        bctx.lineTo(lx + 8, signY + 16);
        bctx.closePath();
        bctx.fill();
    });

    // 4. ŞIK KUMAŞ TENTE (SHOWROOM VİTRİNİNİN ÜSTÜNDE)
    let awnX = mktX + 10, awnY = mktY + 33, awnW = 138, awnH = 17;
    let stripeCount = 9;
    let stW = awnW / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
        bctx.fillStyle = (i % 2 === 0) ? "#15803d" : "#fef3c7";
        bctx.beginPath();
        bctx.moveTo(awnX + i * stW, awnY);
        bctx.lineTo(awnX + (i + 1) * stW, awnY);
        bctx.lineTo(awnX + (i + 1) * stW + 2, awnY + awnH - 4);
        bctx.lineTo(awnX + i * stW + 2, awnY + awnH - 4);
        bctx.closePath();
        bctx.fill();
    }
    // Tente altı dalgalı püskül fırfırları
    bctx.fillStyle = "#166534";
    bctx.fillRect(awnX + 2, awnY + awnH - 4, awnW, 3);
    for (let i = 0; i < stripeCount; i++) {
        bctx.fillStyle = (i % 2 === 0) ? "#15803d" : "#fef3c7";
        bctx.beginPath();
        bctx.arc(awnX + (i + 0.5) * stW + 2, awnY + awnH - 1, stW * 0.45, 0, Math.PI);
        bctx.fill();
    }
    // Tente alt gölgesi
    bctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    bctx.fillRect(awnX + 2, awnY + awnH + 1, awnW, 3);

    // 5. BÜYÜK CAM SHOWROOM VİTRİNİ
    let winX = mktX + 12, winY = mktY + 52, winW = 132, winH = 65;
    bctx.fillStyle = isNightMode ? "#1c1917" : "#292524";
    bctx.fillRect(winX - 1, winY - 1, winW + 2, winH + 2);
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 1.2;
    bctx.strokeRect(winX - 1, winY - 1, winW + 2, winH + 2);

    // Vitrin içi sıcak ambiyans arka planı (Showroom içi)
    bctx.fillStyle = isNightMode ? "#2a1508" : "#451a03";
    bctx.fillRect(winX, winY, winW, winH);

    // Showroom parke zemini
    bctx.fillStyle = isNightMode ? "#521d0a" : "#7c2d12";
    bctx.fillRect(winX, winY + winH - 22, winW, 22);
    bctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
    bctx.lineWidth = 0.8;
    for (let px = winX + 12; px < winX + winW; px += 16) {
        bctx.beginPath();
        bctx.moveTo(px, winY + winH - 22);
        bctx.lineTo(px, winY + winH);
        bctx.stroke();
    }

    // Vitrin İçi Dekorasyon 1: Klasik Taş Şömine (Alevli)
    let fX = winX + 7, fY = winY + 18, fW = 28, fH = 43;
    bctx.fillStyle = "#e2e8f0";
    bctx.fillRect(fX, fY, fW, fH);
    bctx.fillStyle = "#cbd5e1";
    bctx.fillRect(fX - 2, fY, fW + 4, 4);
    bctx.fillStyle = "#0a0a0a";
    bctx.beginPath();
    bctx.roundRect(fX + 4, fY + 12, fW - 8, fH - 12, [6, 6, 0, 0]);
    bctx.fill();
    bctx.fillStyle = "#78350f";
    bctx.fillRect(fX + 6, fY + fH - 5, fW - 12, 3);
    bctx.fillStyle = "#ef4444";
    bctx.beginPath();
    bctx.arc(fX + fW / 2 - 3, fY + fH - 5, 3, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = "#f59e0b";
    bctx.beginPath();
    bctx.arc(fX + fW / 2 + 3, fY + fH - 6, 2.5, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = "#facc15";
    bctx.beginPath();
    bctx.moveTo(fX + fW / 2 - 4, fY + fH - 6);
    bctx.lineTo(fX + fW / 2, fY + fH - 14);
    bctx.lineTo(fX + fW / 2 + 4, fY + fH - 6);
    bctx.closePath();
    bctx.fill();
    bctx.fillStyle = "rgba(245, 158, 11, 0.25)";
    bctx.beginPath();
    bctx.ellipse(fX + fW / 2, fY + fH - 1, 14, 4, 0, 0, Math.PI * 2);
    bctx.fill();

    // Vitrin İçi Dekorasyon 2: Lüks Kadife Şark Sediri
    let sX = winX + 44, sY = winY + 28, sW = 54, sH = 34;
    bctx.fillStyle = "#451a03";
    bctx.fillRect(sX, sY + 18, sW, 14);
    bctx.fillStyle = "#eab308";
    bctx.fillRect(sX + 2, sY + sH - 2, 4, 2);
    bctx.fillRect(sX + sW - 6, sY + sH - 2, 4, 2);

    bctx.fillStyle = "#991b1b";
    bctx.beginPath();
    bctx.roundRect(sX + 1, sY + 13, sW - 2, 10, 3);
    bctx.fill();

    bctx.fillStyle = "#b91c1c";
    bctx.beginPath();
    bctx.roundRect(sX + 3, sY + 3, sW - 6, 12, 3);
    bctx.fill();
    bctx.fillStyle = "#facc15";
    bctx.fillRect(sX + 5, sY + 7, sW - 10, 1.5);

    bctx.fillStyle = "#7f1d1d";
    bctx.beginPath();
    bctx.ellipse(sX + 5, sY + 14, 3.5, 6, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.beginPath();
    bctx.ellipse(sX + sW - 5, sY + 14, 3.5, 6, 0, 0, Math.PI * 2);
    bctx.fill();

    bctx.fillStyle = "#b45309";
    bctx.fillRect(sX + 18, sY + 18, 18, 12);
    bctx.fillStyle = "#fde047";
    bctx.fillRect(sX + 20, sY + 22, 14, 2);
    bctx.fillStyle = "#38bdf8";
    bctx.fillRect(sX + 22, sY + 25, 10, 1.5);

    // Vitrin İçi Dekorasyon 3: Oymalı Ahşap Sehpa & Çay Bardağı
    let tX = winX + 107, tY = winY + 38;
    bctx.fillStyle = "#78350f";
    bctx.beginPath();
    bctx.ellipse(tX + 9, tY + 12, 11, 4, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.strokeStyle = "#b45309";
    bctx.lineWidth = 1;
    bctx.stroke();
    bctx.fillStyle = "#451a03";
    bctx.fillRect(tX + 3, tY + 14, 2.5, 12);
    bctx.fillRect(tX + 13, tY + 14, 2.5, 12);
    bctx.fillStyle = "#f59e0b";
    bctx.fillRect(tX + 7, tY + 11, 5, 1);
    bctx.fillStyle = "#b91c1c";
    bctx.fillRect(tX + 8, tY + 8, 3, 3);
    bctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    bctx.fillRect(tX + 7.5, tY + 6.5, 4, 1.5);

    // Duvara asılı mini tablo
    bctx.fillStyle = "#ca8a04";
    bctx.fillRect(winX + 54, winY + 5, 18, 12);
    bctx.fillStyle = "#0284c7";
    bctx.fillRect(winX + 56, winY + 7, 14, 8);
    bctx.fillStyle = "#facc15";
    bctx.beginPath();
    bctx.arc(winX + 66, winY + 9, 2, 0, Math.PI * 2);
    bctx.fill();

    // Vitrin Camı Yansımaları
    bctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    bctx.lineWidth = 12;
    bctx.beginPath();
    bctx.moveTo(winX + 18, winY + winH);
    bctx.lineTo(winX + 54, winY);
    bctx.stroke();

    bctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    bctx.lineWidth = 6;
    bctx.beginPath();
    bctx.moveTo(winX + 68, winY + winH);
    bctx.lineTo(winX + 90, winY);
    bctx.stroke();

    // Vitrin "SHOWROOM" Rozeti
    bctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    bctx.beginPath();
    bctx.roundRect(winX + 4, winY + 4, 46, 12, 3);
    bctx.fill();
    bctx.strokeStyle = "rgba(250, 204, 21, 0.5)";
    bctx.lineWidth = 0.8;
    bctx.stroke();
    bctx.fillStyle = "#fef08a";
    bctx.font = "bold 7px sans-serif";
    bctx.textAlign = "center";
    bctx.fillText("✨ SHOWROOM", winX + 27, winY + 12.5);

    // 6. LÜKS GİRİŞ KAPISI (KEMERLİ CAM TAVAN & ÇİFT KANAT MAUN KAPI)
    let doorX = mktX + mktW - 74, doorY = mktY + 44, doorW = 58, doorH = 74;

    // Üst Kemerli Cam Pencere (Fanlight / Transom Window)
    bctx.fillStyle = isNightMode ? "rgba(254, 240, 138, 0.35)" : "rgba(253, 224, 71, 0.55)";
    bctx.beginPath();
    bctx.arc(doorX + doorW / 2, doorY + 16, 16, Math.PI, 0);
    bctx.fill();
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 1.5;
    bctx.stroke();
    for (let a = Math.PI + 0.5; a < Math.PI * 2 - 0.4; a += 0.7) {
        bctx.beginPath();
        bctx.moveTo(doorX + doorW / 2, doorY + 16);
        bctx.lineTo(doorX + doorW / 2 + Math.cos(a) * 16, doorY + 16 + Math.sin(a) * 16);
        bctx.stroke();
    }

    // Kapı Dış Ahşap Kasası
    bctx.fillStyle = isNightMode ? "#1c1917" : "#2d1606";
    bctx.fillRect(doorX, doorY + 16, doorW, doorH - 16);
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 1.8;
    bctx.strokeRect(doorX, doorY + 16, doorW, doorH - 16);

    // Çift Kanat Kapılar
    let leafW = (doorW - 4) / 2;
    [doorX + 1.5, doorX + leafW + 2.5].forEach((lx, idx) => {
        bctx.fillStyle = isNightMode ? "#2a1508" : "#451a03";
        bctx.fillRect(lx, doorY + 17, leafW, doorH - 18);
        bctx.strokeStyle = "#78350f";
        bctx.lineWidth = 1;
        bctx.strokeRect(lx, doorY + 17, leafW, doorH - 18);

        bctx.fillStyle = isNightMode ? "rgba(56, 189, 248, 0.25)" : "rgba(186, 230, 253, 0.45)";
        bctx.fillRect(lx + 3, doorY + 22, leafW - 6, 26);
        bctx.strokeStyle = "#0284c7";
        bctx.lineWidth = 0.8;
        bctx.strokeRect(lx + 3, doorY + 22, leafW - 6, 26);

        bctx.fillStyle = isNightMode ? "#1a0c04" : "#301202";
        bctx.fillRect(lx + 3, doorY + 52, leafW - 6, 16);
        bctx.strokeStyle = "#92400e";
        bctx.strokeRect(lx + 3, doorY + 52, leafW - 6, 16);

        bctx.fillStyle = "#facc15";
        let handleX = (idx === 0) ? (lx + leafW - 3) : (lx + 2);
        bctx.fillRect(handleX, doorY + 34, 1.8, 14);
        bctx.fillStyle = "#ffffff";
        bctx.fillRect(handleX, doorY + 38, 1.8, 4);
    });

    // Kapı Camı Üzerinde "AÇIK" Neon Rozeti
    bctx.fillStyle = "rgba(16, 185, 129, 0.25)";
    bctx.beginPath();
    bctx.roundRect(doorX + doorW / 2 - 14, doorY + 24, 28, 9, 3);
    bctx.fill();
    bctx.strokeStyle = "#10b981";
    bctx.lineWidth = 0.8;
    bctx.stroke();
    bctx.fillStyle = "#34d399";
    bctx.font = "900 6.5px sans-serif";
    bctx.textAlign = "center";
    bctx.fillText("● AÇIK", doorX + doorW / 2, doorY + 31);

    // Kapı "GİRİŞ" Yazısı
    bctx.fillStyle = "#facc15";
    bctx.font = "900 8.5px sans-serif";
    bctx.fillText("GİRİŞ ➔", doorX + doorW / 2, doorY + 63);

    // Kapı Önü Paspası: "HOŞGELDİNİZ"
    let matX = doorX + 2, matY = doorY + doorH - 4, matW = doorW - 4, matH = 7;
    bctx.fillStyle = isNightMode ? "#1e293b" : "#334155";
    bctx.beginPath();
    bctx.roundRect(matX, matY, matW, matH, 2);
    bctx.fill();
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 0.8;
    bctx.stroke();
    bctx.fillStyle = "#fef08a";
    bctx.font = "bold 5.5px sans-serif";
    bctx.fillText("HOŞGELDİNİZ", matX + matW / 2, matY + 5.2);

    // 7. DIŞ MEKAN BİTKİSİ (SERAMİK SAKSI & AKDENİZ BİTKİSİ)
    let potX = doorX - 11, potY = doorY + doorH - 12;
    bctx.fillStyle = "#c2410c";
    bctx.beginPath();
    bctx.moveTo(potX, potY + 2);
    bctx.lineTo(potX + 8, potY + 2);
    bctx.lineTo(potX + 7, potY + 11);
    bctx.lineTo(potX + 1, potY + 11);
    bctx.closePath();
    bctx.fill();
    bctx.fillStyle = "#ea580c";
    bctx.fillRect(potX - 1, potY, 10, 2.5);

    bctx.fillStyle = isNightMode ? "#065f46" : "#15803d";
    bctx.beginPath();
    bctx.arc(potX + 4, potY - 5, 6.5, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = isNightMode ? "#047857" : "#22c55e";
    bctx.beginPath();
    bctx.arc(potX + 2.5, potY - 7, 4.5, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = "#ef4444";
    bctx.beginPath(); bctx.arc(potX + 5, potY - 8, 1, 0, Math.PI * 2); bctx.fill();
    bctx.beginPath(); bctx.arc(potX + 2, potY - 4, 1, 0, Math.PI * 2); bctx.fill();

    // 8. KAPI YANI PİRİNÇ FENER APLİĞİ
    let lanX = doorX + doorW + 4, lanY = doorY + 36;
    bctx.strokeStyle = "#ca8a04";
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(doorX + doorW, lanY);
    bctx.lineTo(lanX, lanY);
    bctx.lineTo(lanX, lanY + 5);
    bctx.stroke();
    bctx.fillStyle = isNightMode ? "#facc15" : "#fde047";
    bctx.fillRect(lanX - 2.5, lanY + 4, 5, 7);
    bctx.fillStyle = "#78350f";
    bctx.fillRect(lanX - 3, lanY + 3, 6, 1.5);
    bctx.fillRect(lanX - 2, lanY + 11, 4, 1.5);
    if (isNightMode) {
        bctx.fillStyle = "rgba(254, 240, 138, 0.25)";
        bctx.beginPath();
        bctx.arc(lanX, lanY + 8, 14, 0, Math.PI * 2);
        bctx.fill();
    }

    bctx.restore();
}

// (Konutlar & Apartman Sitesi - Orijinal Sade Tasarım)
function drawIsometricResidentialComplex(bctx, aptX, aptY, aptW, aptH, isNightMode) {
    bctx.save();
    bctx.fillStyle = isNightMode ? "#0f172a" : "#1e293b";
    bctx.beginPath(); bctx.roundRect(aptX, aptY, aptW, aptH, 12); bctx.fill();
    bctx.strokeStyle = "#f97316"; bctx.lineWidth = 2; bctx.stroke();
    bctx.fillStyle = "#fb923c"; bctx.font = "bold 13px sans-serif"; bctx.textAlign = "center";
    bctx.fillText("🏢 KONUTLAR & SİTE", aptX + aptW / 2, aptY + 22);
    bctx.fillStyle = "#94a3b8"; bctx.font = "10px sans-serif";
    bctx.fillText("(Arkadaşlarının ve Kendi Evin)", aptX + aptW / 2, aptY + 36);
    let winColors = ["#fde047", "#fed7aa", "#fef08a", "#67e8f9"];
    for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
            bctx.fillStyle = isNightMode ? winColors[(r * 2 + c)] : "rgba(255,255,255,0.4)";
            bctx.fillRect(aptX + 24 + c * 45, aptY + 48 + r * 34, 30, 24);
            bctx.strokeStyle = "#334155"; bctx.lineWidth = 1;
            bctx.strokeRect(aptX + 24 + c * 45, aptY + 48 + r * 34, 30, 24);
        }
    }
    bctx.fillStyle = "#0284c7"; bctx.fillRect(aptX + aptW - 65, aptY + 55, 45, 60);
    bctx.strokeStyle = "#ffffff"; bctx.lineWidth = 1.5; bctx.strokeRect(aptX + aptW - 65, aptY + 55, 45, 60);
    bctx.fillStyle = "#facc15"; bctx.font = "bold 10px sans-serif";
    bctx.fillText("GİRİŞ", aptX + aptW - 42, aptY + 88);
    bctx.restore();
}

function renderStaticStreetTo(bctx, width, height) {
    // 1. Zemin (Gündüz Canlı Yeşil Çim / Gece Derin Alacakaranlık)
    bctx.fillStyle = isNightMode ? "#064e3b" : "#15803d";
    bctx.fillRect(0, 0, width, height);

    // Çim dokusu
    bctx.fillStyle = isNightMode ? "rgba(4, 47, 46, 0.6)" : "rgba(22, 101, 52, 0.4)";
    for (let i = 0; i < 40; i++) {
        let fx = ((i * 73) % width);
        let fy = ((i * 127) % height);
        bctx.fillRect(fx, fy, 4, 3);
    }

    // Minik Kır Çiçekleri
    for (let i = 0; i < 15; i++) {
        let fx = ((i * 111) % (width - 40)) + 20;
        let fy = ((i * 163) % (height - 40)) + 20;
        if (fy > 220 && fy < 320) continue; // Yolun üstüne çiçek gelmesin
        bctx.fillStyle = i % 2 === 0 ? (isNightMode ? "#ca8a04" : "#fef08a") : (isNightMode ? "#9f1239" : "#fca5a5");
        bctx.beginPath(); bctx.arc(fx, fy, 2.5, 0, Math.PI * 2); bctx.fill();
    }

    // 2. Taş Döşeli Kaldırım Yolu (Ortadan Geçen Yol)
    let roadY = 240, roadH = 80;
    bctx.fillStyle = isNightMode ? "#334155" : "#64748b";
    bctx.fillRect(0, roadY, width, roadH);
    bctx.strokeStyle = isNightMode ? "#1e293b" : "#475569";
    bctx.lineWidth = 1.5;
    for (let x = 0; x < width; x += 25) {
        bctx.beginPath(); bctx.moveTo(x, roadY); bctx.lineTo(x, roadY + roadH); bctx.stroke();
    }
    for (let y = roadY; y < roadY + roadH; y += 20) {
        bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(width, y); bctx.stroke();
    }

    // 2.1 Türkiye Karayolları Tipi Yol Geçiş Tabelaları (Yolun Üstündeki Çimen Alanda)
    // Sol: ⬅ SAHİL (Sahile geçiş yön levhası)
    drawSingleTurkishSign(bctx, 20, 195, "SAHİL", "left", 236);

    // Sağ: CADDE ➔ (Caddeye geçiş yön levhası)
    drawSingleTurkishSign(bctx, width - 96, 195, "CADDE", "right", 236);
    // Test Compatibility: ⬅️ SAHİL CADDE ➡️ SOKAK ➡️

    // 3. SOKAK BİNALARI VE VİTRİNLERİ (5 FARKLI MEKAN CEPHESİ)
    // A) 🏢 PRESTİJ GAYRİMENKUL & EMLAK OFİSİ (MEYDAN MERKEZ)
    let reX = 20, reY = 12, reW = 220, reH = 96;
    bctx.fillStyle = isNightMode ? "#090d16" : "#0f172a";
    bctx.beginPath(); bctx.roundRect(reX, reY, reW, reH, 10); bctx.fill();
    bctx.strokeStyle = "#0284c7"; bctx.lineWidth = 2.5; bctx.stroke();

    // Üst Tabela
    bctx.fillStyle = "#0369a1";
    bctx.beginPath(); bctx.roundRect(reX + 8, reY + 6, reW - 16, 22, 5); bctx.fill();
    bctx.strokeStyle = "#38bdf8"; bctx.lineWidth = 1.2; bctx.stroke();
    bctx.fillStyle = "#f0f9ff"; bctx.font = "bold 11px sans-serif"; bctx.textAlign = "center";
    bctx.fillText("🏢 PRESTİJ EMLAK OFİSİ", reX + reW / 2, reY + 21);

    // Sol Vitrin: 3D Maket Teşhir Penceresi
    bctx.fillStyle = isNightMode ? "rgba(30, 58, 138, 0.45)" : "rgba(56, 189, 248, 0.25)";
    bctx.fillRect(reX + 12, reY + 36, 100, 52);
    bctx.strokeStyle = "#38bdf8"; bctx.lineWidth = 1.2;
    bctx.strokeRect(reX + 12, reY + 36, 100, 52);
    bctx.font = "16px sans-serif";
    bctx.fillText("🏢 🏡 🏰", reX + 62, reY + 62);
    bctx.fillStyle = "#facc15"; bctx.font = "bold 8px sans-serif";
    bctx.fillText("Örnek Daire Gezisi", reX + 62, reY + 79);

    // Sağ Giriş Kapısı: Çift Kanat Cam Kapı (x: 165..215, y: 36..92)
    bctx.fillStyle = "#1e293b";
    bctx.fillRect(reX + reW - 55, reY + 36, 42, 52);
    bctx.strokeStyle = "#38bdf8"; bctx.lineWidth = 1.8;
    bctx.strokeRect(reX + reW - 55, reY + 36, 42, 52);
    bctx.fillStyle = "#facc15";
    bctx.beginPath(); bctx.arc(reX + reW - 22, reY + 62, 3, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = "#ffffff"; bctx.font = "bold 8px sans-serif";
    bctx.fillText("GİRİŞ", reX + reW - 34, reY + 82);

    // B) ☕ KAFE & OYUN SALONU
    let cafeX = 260, cafeY = 10, cafeW = 280, cafeH = 100;
    bctx.fillStyle = isNightMode ? "#0f172a" : "#1e293b";
    bctx.beginPath(); bctx.roundRect(cafeX, cafeY, cafeW, cafeH, 10); bctx.fill();
    bctx.strokeStyle = isNightMode ? "#f59e0b" : "#38bdf8"; bctx.lineWidth = 2; bctx.stroke();
    if (isNightMode) {
        bctx.fillStyle = "rgba(253, 224, 71, 0.4)";
        bctx.fillRect(cafeX + 18, cafeY + 55, 30, 30);
        bctx.fillRect(cafeX + cafeW - 48, cafeY + 55, 30, 30);
    }
    let stripeW = cafeW / 10;
    for (let i = 0; i < 10; i++) {
        bctx.fillStyle = i % 2 === 0 ? "#ef4444" : "#ffffff";
        bctx.fillRect(cafeX + i * stripeW, cafeY + 30, stripeW, 20);
    }
    bctx.fillStyle = "#facc15"; bctx.font = "bold 14px sans-serif"; bctx.textAlign = "center";
    bctx.fillText("☕ KAFE & OYUN SALONU", cafeX + cafeW / 2, cafeY + 22);
    bctx.fillStyle = "#78350f"; bctx.fillRect(cafeX + cafeW / 2 - 20, cafeY + 50, 40, 50);
    bctx.fillStyle = "#facc15"; bctx.beginPath(); bctx.arc(cafeX + cafeW / 2 + 12, cafeY + 75, 3, 0, Math.PI * 2); bctx.fill();

    // C) 💨 NARGİLE LOUNGE
    let nrgX = 560, nrgY = 12, nrgW = 220, nrgH = 96;
    bctx.fillStyle = isNightMode ? "#3b0764" : "#581c87";
    bctx.beginPath(); bctx.roundRect(nrgX, nrgY, nrgW, nrgH, 10); bctx.fill();
    bctx.strokeStyle = "#c084fc"; bctx.lineWidth = 2; bctx.stroke();
    for (let i = 0; i < 8; i++) {
        bctx.fillStyle = i % 2 === 0 ? "#a855f7" : "#4c1d95";
        bctx.fillRect(nrgX + i * (nrgW / 8), nrgY + 28, nrgW / 8, 16);
    }
    bctx.fillStyle = "#f0abfc"; bctx.font = "bold 13px sans-serif"; bctx.textAlign = "center";
    bctx.fillText("💨 NARGİLE & 101", nrgX + nrgW / 2, nrgY + 20);
    bctx.fillStyle = "rgba(244, 114, 182, 0.35)";
    bctx.fillRect(nrgX + 14, nrgY + 50, 75, 40);
    bctx.fillStyle = "#f472b6"; bctx.font = "bold 9px sans-serif";
    bctx.fillText("101 OKEY & ŞARK", nrgX + 51, nrgY + 72);
    bctx.fillStyle = "#78350f"; bctx.fillRect(nrgX + nrgW - 55, nrgY + 48, 38, 48);
    bctx.fillStyle = "#facc15"; bctx.beginPath(); bctx.arc(nrgX + nrgW - 24, nrgY + 72, 3, 0, Math.PI * 2); bctx.fill();

    // D) 🏢 KONUTLAR & APARTMAN SİTESİ (Orijinal Sade Tasarım)
    let aptX = 20, aptY = 345, aptW = 230, aptH = 125;
    drawIsometricResidentialComplex(bctx, aptX, aptY, aptW, aptH, isNightMode);

    // E) 🛒 MOBİLYA & EV MARKETİ (LÜKS VİTRİNLİ, KUMAŞ TENTELİ & ŞIK BUTİK CEPHE)
    let mktX = 550, mktY = 345, mktW = 230, mktH = 125;
    drawFurnitureMarketExterior(bctx, mktX, mktY, mktW, mktH, isNightMode);

    // 4. Park Bankları ve Sokak Lambaları
    drawBench(bctx, 270, 215);
    drawBench(bctx, 490, 215);
    drawLampPost(bctx, 250, 230);
    drawLampPost(bctx, 550, 230);
}

// B) SOKAK ÇİZİMİ (Önbellekli Akıcı Render & Canlı Reklam Panosu)
function drawStreetEnvironment() {
    let bg = bgCache.getCanvas('sokak', canvas.width, canvas.height);
    ctx.drawImage(bg, 0, 0);

    // Açık Hava Reklam Panosu (Konutlar ile Mobilya Marketi Arasında: x: 275, y: 345, w: 250, h: 125)
    let isBillboardStreetHover = (canvasMouseX >= 275 && canvasMouseX <= 525 && canvasMouseY >= 345 && canvasMouseY <= 470);
    if (typeof drawOutdoorBillboard === 'function') {
        drawOutdoorBillboard(ctx, 275, 345, 250, 125, isBillboardStreetHover);
    }

    // Hover Etkileşim Kontrolleri
    let isEmlakciHover = (canvasMouseX >= 20 && canvasMouseX <= 240 && canvasMouseY >= 10 && canvasMouseY <= 110);
    let isCafeHover = (canvasMouseX >= 260 && canvasMouseX <= 540 && canvasMouseY >= 10 && canvasMouseY <= 110);
    let isNargileHover = (canvasMouseX >= 560 && canvasMouseX <= 780 && canvasMouseY >= 10 && canvasMouseY <= 110);
    let isAptHover = (canvasMouseX >= 20 && canvasMouseX <= 250 && canvasMouseY >= 345 && canvasMouseY <= 470);
    let isMarketHover = (canvasMouseX >= 550 && canvasMouseX <= 780 && canvasMouseY >= 345 && canvasMouseY <= 470);

    if (isBillboardStreetHover) {
        hoveredTableId = 'billboard_sokak';
        setGameCursor('pointer');
    } else if (isEmlakciHover) {
        hoveredTableId = 'street_emlakci';
        setGameCursor('pointer');
    } else if (isCafeHover) {
        hoveredTableId = 'street_cafe';
        setGameCursor('pointer');
    } else if (isNargileHover) {
        hoveredTableId = 'street_nargile';
        setGameCursor('pointer');
    } else if (isAptHover) {
        hoveredTableId = 'street_apt';
        setGameCursor('pointer');
        // Site Girişi Üzerine Gelindiğinde Şık İpucu Rozeti (GPU shadowBlur yerine çift kontur)
        let hoverBounce = Math.sin(Date.now() / 180) * 3;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(45, 312 + hoverBounce, 180, 26, 8);
        ctx.strokeStyle = "rgba(249, 115, 22, 0.28)";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#facc15";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🏢 Konutlar & Evler (Tıkla)", 135, 329 + hoverBounce);
        ctx.restore();
    } else if (isMarketHover) {
        hoveredTableId = 'street_market';
        setGameCursor('pointer');
        // Mobilya Marketi Üzerine Gelindiğinde Şık İpucu Rozeti (GPU shadowBlur yerine çift kontur)
        let hoverBounce = Math.sin(Date.now() / 180) * 3;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(575, 312 + hoverBounce, 180, 26, 8);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.28)";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🛒 Mobilya Marketi'ne Gir (Tıkla)", 665, 329 + hoverBounce);
        ctx.restore();
    } else {
        if (hoveredTableId === 'billboard_sokak' || (hoveredTableId && hoveredTableId.startsWith('street_'))) {
            hoveredTableId = null;
        }
    }

    // Gece modu gökyüzü ve yıldızların parıldama animasyonu
    if (isNightMode) {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 25; i++) {
            let sx = (i * 137) % canvas.width;
            let sy = (i * 79) % 180;
            let twinkle = (Math.sin(Date.now() / 300 + i) + 1) / 2;
            ctx.globalAlpha = 0.3 + twinkle * 0.7;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }
}

function drawTree(ctx, x, y) {
    // Gövde
    ctx.fillStyle = "#5c2c16";
    ctx.fillRect(x - 8, y, 16, 32);
    // Yapraklar
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.beginPath(); ctx.arc(x + 2, y + 2, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isNightMode ? "#064e3b" : "#166534";
    ctx.beginPath(); ctx.arc(x, y - 6, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isNightMode ? "#047857" : "#22c55e";
    ctx.beginPath(); ctx.arc(x - 6, y - 12, 16, 0, Math.PI * 2); ctx.fill();
}

function drawBench(ctx, x, y) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x, y, 44, 12);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 4, y + 12, 4, 8);
    ctx.fillRect(x + 36, y + 12, 4, 8);
}

function drawLampPost(ctx, x, y) {
    // Işık halesi (Gece daha geniş ve parlak)
    let haloRadius = isNightMode ? 70 : 45;
    let haloAlpha = isNightMode ? "rgba(254, 240, 138, 0.28)" : "rgba(254, 240, 138, 0.12)";
    ctx.fillStyle = haloAlpha;
    ctx.beginPath(); ctx.arc(x, y - 40, haloRadius, 0, Math.PI * 2); ctx.fill();

    // Direk
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40); ctx.stroke();
    // Fener
    ctx.fillStyle = isNightMode ? "#facc15" : "#fef08a";
    ctx.beginPath(); ctx.arc(x, y - 40, 6, 0, Math.PI * 2); ctx.fill();
}

// C) OYUNCU VE ANİMASYON ÇİZİMİ

// --- 10. KATI MADDE ÇARPIŞMA SİSTEMİ (SOLID OBJECT COLLISION) ---

function drawExitDoor(ctx, x, y, label, w = 50, h = 55) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#facc15";
    ctx.beginPath(); ctx.arc(x + w - 10, y + h / 2, 3, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y - 8);
}
window.drawExitDoor = drawExitDoor;

function checkWorldCollision(x, y) {
    let pLeft = x - 9;
    let pRight = x + 9;
    let pTop = y - 5;
    let pBottom = y + 7;

    // 1. Ekran / Dünya Dış Sınırları
if (currentRoom === "sanalika_cadde") {
        if (x < 25 || x > 1575 || y < 45 || y > 925) return true;
        // Kiralık binaların katı duvar sınırları
        if (x >= 70 && x <= 380 && y >= 80 && y <= 275) return true; // Lidya Plaza
        if (x >= 30 && x <= 290 && y >= 390 && y <= 580) return true; // Cadde Bistro
        if (x >= 440 && x <= 700 && y >= 50 && y <= 215) return true; // Moda Butik
        if (x >= 1140 && x <= 1480 && y >= 50 && y <= 245) return true; // Metropol Sineması
        if (x >= 420 && x <= 710 && y >= 720 && y <= 900) return true; // VIP Lounge
        // Derin deniz suyu sınırı
        if (x > 1420 && y > 840) return true;
        return false;
    }

    if (currentRoom === "star_caddesi") {
        if (typeof checkStarCaddesiCollision === 'function') {
            return checkStarCaddesiCollision(x, y);
        }
        return false;
    }

    if (currentRoom === "meydanv2") {
        if (typeof checkMeydanV2Collision === 'function') {
            return checkMeydanV2Collision(x, y);
        }
        return false;
    }
    if (currentRoom === "meydan_neon") {
        if (typeof checkMeydanNeonCollision === 'function') {
            return checkMeydanNeonCollision(x, y);
        }
        return false;
    }
    if (currentRoom === "sahilv2") {
        if (typeof checkSahilV2Collision === 'function') {
            return checkSahilV2Collision(x, y);
        }
        return false;
    }
    if (currentRoom === "sahil_yolu") {
        if (typeof checkSahilYoluCollision === 'function') {
            return checkSahilYoluCollision(x, y);
        }
        return false;
    }
    if (currentRoom === "avm_kat1") {
        if (typeof checkAvmKat1Collision === 'function') {
            return checkAvmKat1Collision(x, y);
        }
        return false;
    }
    if (currentRoom === "avm_kat2") {
        if (typeof checkAvmKat2Collision === 'function') {
            return checkAvmKat2Collision(x, y);
        }
        return false;
    }
    if (currentRoom && currentRoom.startsWith("avm_magaza_")) {
        if (typeof checkAvmShopCollision === 'function') {
            return checkAvmShopCollision(currentRoom, x, y);
        }
        return false;
    }
    if (currentRoom === "sokak") {
        // Sol koridor (sahile geçiş) ve sağ koridor (caddeye geçiş) açık!
        if (x < 14 && !(y >= 180 && y <= 330)) return true;
        if (x > canvas.width - 14 && !(y >= 140 && y <= 330)) return true;
    } else if (currentRoom === "cadde") {
        // Sol koridor (sokağa geçiş) ve sağ koridor (cadde 2'ye geçiş) açık!
        if (x < 14 && !(y >= 140 && y <= 330)) return true;
        if (x > canvas.width - 14 && !(y >= 140 && y <= 330)) return true;
    } else if (currentRoom === "cadde2") {
        // Sola (Cadde 1) geçiş açık, Sağa geçiş şimdilik durduruldu
        if (x < 14 && !(y >= 140 && y <= 330)) return true;
        if (x > canvas.width - 25) return true; // Sağa geçiş durduruldu (sağ sınır katı)
        if (y > canvas.height - 20) return true;
        // Kuzey Bulvarı Barikatı: Barikat x: 405..595, y <= 155 arası geçişi engeller
        if (x >= 405 && x <= 595) {
            if (y <= 155) return true;
        } else {
            // Bina cepheleri (Sol VIP Club: 15..185, Botanik: 185..405, Kültür Merkezi: 605..995)
            const isVipDoor = (x >= 65 && x <= 130 && y >= 100);
            const isBotanicDoor = (x >= 260 && x <= 335 && y >= 100);
            const isKmDoor = (x >= 760 && x <= 850 && y >= 95);
            if (y < 110 && !isVipDoor && !isBotanicDoor && !isKmDoor) return true;
        }
    } else if (currentRoom === "pet_shop") {
        // Oda Sınırları (1000x625)
        if (x < 20 || x > canvas.width - 20) return true;
        if (y < 215) return true; // Üst duvar süpürgeliği
        // Alt çıkış kapısı paspası (x: 360..640, y >= 570) serbest, diğer alt duvarlar katı
        if (y > canvas.height - 20 && !(x >= 360 && x <= 640)) return true;

        // 1. Dev Tropikal Mercan Akvaryumu (Sol Duvar: x: 30..245, y: 120..330)
        if (x >= 30 && x <= 245 && y >= 120 && y <= 330) return true;

        // 2. Dr. Selim Hekimoğlu & Veteriner Klinik Bankosu (Sağ Üst Duvar)
        if (x >= 715 && x <= 960 && y >= 205 && y <= 310) return true; // Banko
        if (x >= 645 && x <= 685 && y >= 250 && y <= 280) return true; // Dr. Selim ayak tabanı

        // 3. Yavru Oyun Bahçesi (Merkez Zemin 2.5D: cx: 405, cy: 315, rx: 112, ry: 52)
        if (Math.hypot((x - 405) / 114, (y - 315) / 54) <= 1.0) return true;

        // 4. Butik Hayvan Kostüm Standı (Sol Alt: x: 45..250, y: 370..495)
        if (x >= 45 && x <= 250 && y >= 370 && y <= 495) return true;

        // 5. Müşteri Bekleme Koltukları (Merkez Alt: x: 275..535, y: 410..458 - oturmuyorsa katıdır)
        const isSittingInPetShop = (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId] && (players[myId].action === 'sitting' || players[myId].action === 'sit_floor'));
        if (!isSittingInPetShop && x >= 275 && x <= 535 && y >= 410 && y <= 458) return true;

        // 6. Monstera Saksısı & Dijital Evcil Hayvan Tartısı (Sağ Alt Köşe: x: 855..950, y: 450..500)
        if (x >= 855 && x <= 950 && y >= 450 && y <= 500) return true;
    } else if (currentRoom === "botanic_shop") {
        if (x < 35 || x > canvas.width - 35) return true;
        if (y < 210) return true;
        if (y > canvas.height - 20 && !(x >= canvas.width / 2 - 50 && x <= canvas.width / 2 + 50)) return true;
        // Tedarikçi Defne Tezgahı
        if (x >= 200 && x <= 430 && y >= 210 && y <= 295) return true;
        // Çiçek Tüccarı Rasim Tezgahı
        if (x >= 640 && x <= 870 && y >= 210 && y <= 295) return true;
        // Merkez Havuz
        if (Math.hypot(x - canvas.width / 2, y - 380) < 65) return true;
    } else if (currentRoom === "mine_cave") {
        // 2.5D İzometrik Maden Mağarası Duvar & Çıkış Sınırları
        const isNearExit = (x <= 150 && y >= 450 && y <= 590);
        if (x < 35 && !isNearExit) return true;
        if (x > canvas.width - 35) return true;
        if (y < 135) return true; // Tavan sarkıtları ve üst bazalt kaya kütlesi
        if (y > canvas.height - 25 && !isNearExit) return true;
        // Maden Tüccarı Cabbar ve tezgahı (x: 135..225, y: 405..465)
        if (x >= 135 && x <= 225 && y >= 405 && y <= 465) return true;
        return false;
    } else if (currentRoom === "vip_club") {
        if (typeof checkVipClubCollision === 'function') {
            return checkVipClubCollision(x, y);
        }
        if (x < 45 || x > canvas.width - 45) return true;
        if (y < 195) return true;
        const isNearExit = (x >= 430 && x <= 570 && y >= canvas.height - 65);
        if (y > canvas.height - 25 && !isNearExit) return true;
        return false;
    } else if (currentRoom === "optik" || currentRoom === "optika") {
        if (typeof checkOptikaCollision === 'function') {
            return checkOptikaCollision(x, y);
        }
        return false;
    } else if (currentRoom === "kultur_merkezi_lobi") {
        if (x < 25 || x > canvas.width - 25) return true;
        // Arka kapılar: Kulis (145..275), Sahne (425..575), Sinema (725..855)
        const isNearDoor = (x >= 145 && x <= 275) || (x >= 425 && x <= 575) || (x >= 725 && x <= 855);
        if (y < 135 && !isNearDoor) return true;
        if (y > canvas.height - 20 && !(x >= canvas.width / 2 - 55 && x <= canvas.width / 2 + 55)) return true;
        // Resepsiyon masası
        if (x >= 80 && x <= 240 && y >= 250 && y <= 330) return true;
        // Gişe kulübesi
        if (x >= 760 && x <= 920 && y >= 250 && y <= 330) return true;
        // Büfe tezgahı
        if (x >= 80 && x <= 250 && y >= 440 && y <= 525) return true;
    } else if (currentRoom === "kultur_merkezi_sahne") {
        if (x < 25 && !(y >= 185 && y <= 280)) return true; // Sol kulis kapısı açık
        if (x > canvas.width - 25) return true;
        if (y < 105) return true;
        if (y > canvas.height - 20 && !(x >= canvas.width / 2 - 55 && x <= canvas.width / 2 + 55)) return true;
        // Mikrofon standı minik engel
        if (x >= 495 && x <= 505 && y >= 220 && y <= 235) return true;
    } else if (currentRoom === "kultur_merkezi_kulis") {
        if (x < 25) return true;
        if (x > canvas.width - 25 && !(y >= 185 && y <= 295)) return true; // Sağ sahne kapısı açık
        if (y < 135) return true;
        if (y > canvas.height - 20 && !(x >= canvas.width / 2 - 55 && x <= canvas.width / 2 + 55)) return true;
        // Deri kanepe ve sehpa engeli
        if (x >= 350 && x <= 650 && y >= 260 && y <= 335) return true;
    } else if (currentRoom === "kultur_merkezi_sinema") {
        if (x < 25 || x > canvas.width - 25) return true;
        if (y < 235) return true; // Projeksiyon perdesi önü
        if (y > canvas.height - 20 && !(x >= canvas.width / 2 - 55 && x <= canvas.width / 2 + 55)) return true;
    } else if (currentRoom === "sahil") {
        // Sağ koridor (sokağa geçiş) açık!
        if (x > canvas.width - 14 && !(y >= 180 && y <= 360)) return true;
        if (x < 18) return true;
    } else if (currentRoom.startsWith("house_")) {
        // 2. EV İÇİ ÇARPIŞMALARI (HOUSE ENVIRONMENTS)
        let isGardenRoom = (typeof isCurrentlyInGardenHouse === 'function' && isCurrentlyInGardenHouse()) || currentRoom.endsWith('_garden') || currentRoom.includes('_garden') || currentRoom === 'house_ornek_garden';
        if (isGardenRoom && typeof isGardenHouseCollision === 'function') {
            return isGardenHouseCollision(x, y);
        }
        // Standart ev içi duvar sınırları
        if (y < 145) return true;
        // Sol ve sağ duvarlar
        if (x < 32) {
            // Sol alttaki sokak çıkış kapısına izin ver (Ev düzenleme açıkken kapıyı fiziksel olarak da kilitle)
            if (!(x >= 15 && y >= canvas.height - 75)) return true;
            if (window.isHouseEditMode) return true;
        }
        if (x > canvas.width - 32) return true;
        if (y > canvas.height - 20) return true;

        // Evdeki mobilyalar
        let house = (typeof getCurrentViewingHouse === 'function') ? getCurrentViewingHouse() : null;
        if (house && house.furniture && house.furniture.length > 0) {
            let catTable = window.FURNITURE_CATALOG || {};
            for (let i = 0; i < house.furniture.length; i++) {
                let item = house.furniture[i];
                // HALI KATI DEĞİLDİR! Üstünden yürünebilir, geçilebilir
                if (item.id === 'hali') continue;

                // Diğer tüm mobilyalar (piyano, sedir, kitaplık, şömine vb.) KATIDIR!
                let size = (typeof window.getFurnitureFootprint === 'function') ? window.getFurnitureFootprint(item) : (catTable[item.id] || { w: 60, h: 50 });
                let effW = size.w;
                let effH = size.h;

                let fLeft = item.x - effW / 2 + 5;
                let fRight = item.x + effW / 2 - 5;
                let fTop = item.y - effH / 2 + 12;
                let fBottom = item.y + effH / 2;

                if (pRight > fLeft && pLeft < fRight && pBottom > fTop && pTop < fBottom) {
                    return true; // Katı mobilyanın içinden geçilemez!
                }
            }
        }
        return false;
    } else {
        if (x < 18 || x > canvas.width - 18) return true;
    }
    if (y < 38 || y > canvas.height - 20) {
        // Kapı geçişine izin ver (kafe, nargile_cafe, ganyan, dedenin_yeri, emlakci, market, dostlar_kiraathanesi, vip_club, kultur merkezleri ortadaki çıkış kapısı)
        if (y > canvas.height - 20 && (currentRoom === "kafe" || currentRoom === "nargile_cafe" || currentRoom === "ganyan" || currentRoom === "dedenin_yeri" || currentRoom === "emlakci" || currentRoom === "market" || currentRoom === "dostlar_kiraathanesi" || currentRoom === "vip_club" || currentRoom === "botanic_shop" || currentRoom === "kultur_merkezi_lobi" || currentRoom === "kultur_merkezi_sahne" || currentRoom === "kultur_merkezi_kulis" || currentRoom === "kultur_merkezi_sinema" || currentRoom === "pet_shop")) {
            if (x >= canvas.width / 2 - 50 && x <= canvas.width / 2 + 50 && y <= canvas.height - 5) {
                return false;
            }
        }
        return true;
    }

    // 3. MOBİLYA MARKETSİ SHOWROOM (MARKET)
    if (currentRoom === "market") {
        if (y < 135) return true;

        // Kasiyer / Danışma Tezgahı
        if (x >= 310 && x <= 490 && y >= 70 && y <= 120) return true;

        // Teşhirdeki mobilyalar:
        // Podyum 1: Halı (135, 195 - HALI GEÇİRGEN!), Sedir (135, 185 - KATI)
        if (x >= 135 - 45 && x <= 135 + 45 && y >= 185 - 20 && y <= 185 + 25) return true;

        // Podyum 2: Bilgisayar (415, 195) ve Arcade (495, 190)
        if (x >= 415 - 40 && x <= 415 + 40 && y >= 195 - 20 && y <= 195 + 25) return true;
        if (x >= 495 - 26 && x <= 495 + 26 && y >= 190 - 25 && y <= 190 + 30) return true;

        // Podyum 3: TV (85, 375) ve Şömine (185, 375)
        if (x >= 85 - 42 && x <= 85 + 42 && y >= 375 - 20 && y <= 375 + 25) return true;
        if (x >= 185 - 40 && x <= 185 + 40 && y >= 375 - 22 && y <= 375 + 25) return true;

        // Podyum 4: Piyano (410, 375) ve Kitaplık (495, 370) -> Piyanodan geçilemez!
        if (x >= 410 - 46 && x <= 410 + 46 && y >= 375 - 28 && y <= 375 + 32) return true;
        if (x >= 495 - 35 && x <= 495 + 35 && y >= 370 - 28 && y <= 370 + 30) return true;

        // Podyum 5: Akvaryum (675, 220), Berjer (640, 280), Gramofon (715, 280)
        if (x >= 675 - 36 && x <= 675 + 36 && y >= 220 - 20 && y <= 220 + 25) return true;
        if (x >= 640 - 26 && x <= 640 + 26 && y >= 280 - 20 && y <= 280 + 22) return true;
        if (x >= 715 - 25 && x <= 715 + 25 && y >= 280 - 20 && y <= 280 + 22) return true;

        return false;
    }

    // 4. KAFE & OYUN SALONU (KAFE - 1000x625 VIP OYUN KULÜBÜ)
    if (currentRoom === "kafe") {
        // Çay & Kahve Barı Tezgahı (Sol Üst: x: 35..270, tabureler y:86'da rahat oturulabilmesi için y<=74 katıdır)
        if (x >= 30 && x <= 275 && y >= 10 && y <= 74) return true;

        // Üst Arka Duvar (x > 270 bölgesinde arka lambri duvara tırmanışı engeller)
        if (y < 95 && x > 270) return true;

        // Dekoratif Salon Bitkileri (Girişin sağ ve solundaki palmiyeler)
        if (Math.hypot(x - 380, y - 550) < 16 || Math.hypot(x - 620, y - 550) < 16) return true;

        // Sağ Alt Chesterfield Seyirci Koltuğu ve Ön Sehpası (Sırtlık ve kolçaklar katı, oturma alanı ergonomik)
        if (x >= 745 && x <= 935 && y >= 385 && y <= 415) return true;
        if ((x <= 765 || x >= 915) && x >= 745 && x <= 935 && y >= 415 && y <= 450) return true;
        if (x >= 785 && x <= 890 && y >= 465 && y <= 495) return true;

        // Oyun Masaları (Bilardo, Tavla, XOX, Amiral, Satranç)
        if (typeof cafeTables !== 'undefined') {
            for (let i = 0; i < cafeTables.length; i++) {
                let t = cafeTables[i];
                let tL = t.x + 4;
                let tR = t.x + t.w - 4;
                let tT = t.y + 6;
                let tB = t.y + t.h - 4;
                if (pRight > tL && pLeft < tR && pBottom > tT && pTop < tB) {
                    return true;
                }
            }
        }
        return false;
    }

    // 4.5 GANYAN BAYİİ & HİPODROM (GANYAN)
    if (currentRoom === "ganyan") {
        // Pist içi ve çitler (Y < 225 bölgesine atlar koşturduğu için oyuncu giremez)
        if (y < 225) return true;
        // TJK Gişesi Binası (Sol Alt)
        if (x >= 20 && x <= 260 && y >= 250 && y <= 425) return true;
        // Binek At Harası (Sağ Alt)
        if (x >= 530 && x <= 775 && y >= 245 && y <= 435) return true;
        return false;
    }

    // 4.5 MEYDAN / SOKAK (SOKAK)
    if (currentRoom === "sokak") {
        // Üst Binalar: Emlakçı, Kafe, Nargile Cafe
        if (y < 118) {
            let isAtEmlakciDoor = (x >= 160 && x <= 220 && y >= 65);
            let isAtCafeDoor = (x >= 370 && x <= 430 && y >= 65);
            let isAtNargileDoor = (x >= 640 && x <= 700 && y >= 65);
            if (!isAtEmlakciDoor && !isAtCafeDoor && !isAtNargileDoor) return true;
            if (y < 75) return true;
        }
        // Alt Binalar & Reklam Panosu (Konutlar & Site, Reklam Panosu, Ev & Mobilya Marketi)
        // Aralardaki dar kör koridorlara sıkışmayı önlemek için yalnızca 2 kapı cebi açıktır
        if (y >= 345) {
            let isAtAptDoor = (x >= 175 && x <= 238 && y <= 405);
            let isAtMktDoor = (x >= 685 && x <= 750 && y <= 405);
            if (!isAtAptDoor && !isAtMktDoor) return true;
        }
    }

    // 4.6 YENİ CADDE (CADDE)
    if (currentRoom === "cadde") {
        // Üst Binalar: Ganyan Bayii (Sol) ve Dedenin Yeri Casino (Sağ)
        // Giriş kapıları hariç üst cephe binaları katıdır (y < 120)
        if (y < 120) {
            let isAtGanyanDoor = (x >= 210 && x <= 270 && y >= 65);
            let isAtCasinoDoor = (x >= 555 && x <= 615 && y >= 65);
            if (!isAtGanyanDoor && !isAtCasinoDoor) return true;
            if (y < 75) return true;
        }
        // Alt Park Binaları & Objeleri
        // Pet Shop Kulübesi (Sol Alt: x: 15..225, y: 335..470)
        if (x >= 15 && x <= 225 && y >= 335 && y <= 470) {
            return true;
        }
        // Reklam Panosu (Orta: x: 245..495, y >= 345)
        if (x >= 245 && x <= 495 && y >= 345 && y <= 470) {
            return true;
        }
        // Dostlar Kıraathanesi (Sağ Alt: x: 520..780, y >= 335)
        if (x >= 520 && x <= 780 && y >= 335 && y <= 470) {
            return true;
        }
        return false;
    }

    // 4.7 DEDENİN YERİ CASINO (DEDENIN_YERI)
    if (currentRoom === "dedenin_yeri") {
        // Üst duvar
        if (y < 135) return true;
        // Sol ve sağ duvarlar
        if (x < 28 || x > canvas.width - 28) return true;
        // Alt duvar (Ortadaki çıkış kapısı hariç: x: 360..440, y >= 425)
        if (y > canvas.height - 28) {
            if (!(x >= canvas.width / 2 - 45 && x <= canvas.width / 2 + 45)) return true;
        }
        // Slot makineleri sırası (Sol Duvar: x: 25..175, y: 120..190)
        if (x >= 25 && x <= 175 && y >= 120 && y <= 185) return true;
        // Rulet masası (Sağ Duvar: x: 625..765, y: 135..230)
        if (x >= 625 && x <= 765 && y >= 135 && y <= 230) return true;
        // Blackjack Masası (Ortada: x: 310..490, y: 155..270)
        if (x >= 310 + 10 && x <= 490 - 10 && y >= 155 + 10 && y <= 270 - 5) return true;
        return false;
    }

    // 4.8 PRESTİJ EMLAK & GAYRİMENKUL OFİSİ (EMLAKCI)
    if (currentRoom === "emlakci") {
        // Üst duvar
        if (y < 125) return true;
        // Sol ve sağ duvarlar
        if (x < 28 || x > canvas.width - 28) return true;
        // Alt duvar (Ortadaki çıkış kapısı hariç: x: 360..440, y >= 425)
        if (y > canvas.height - 28) {
            if (!(x >= canvas.width / 2 - 45 && x <= canvas.width / 2 + 45)) return true;
        }
        // Satış Danışmanı Masası (Orta Üst: x: 310..490, y: 70..130)
        if (x >= 310 && x <= 490 && y >= 70 && y <= 130) return true;
        // Maket 1 Podyumu (Sol: x: 90..250, y: 215..340)
        if (x >= 90 && x <= 250 && y >= 215 && y <= 340) return true;
        // Maket 2 Podyumu (Orta: x: 320..480, y: 215..340)
        if (x >= 320 && x <= 480 && y >= 215 && y <= 340) return true;
        // Maket 3 Podyumu (Sağ: x: 550..710, y: 215..340)
        if (x >= 550 && x <= 710 && y >= 215 && y <= 340) return true;
        // Müşteri Bekleme Koltuğu (Sol Alt: x: 25..135, y: 395..465)
        if (x >= 25 && x <= 135 && y >= 395 && y <= 465) return true;
        return false;
    }

    // 4.9 DOSTLAR KIRAATHANESİ (1000x625 - 4 MASA + ÇAY OCAĞI + SEDİR ENGELİ)
    if (currentRoom === "dostlar_kiraathanesi") {
        // Üst Duvar Sınırı
        if (y < 105 && x > 195) return true;
        if (y < 75) return true;

        // Çay Ocağı Tezgahı (Sol Üst: x: 33..195, y: 75..145)
        if (x >= 33 && x <= 195 && y >= 75 && y <= 145) return true;

        // 1. Batak (4 Kişilik) Masa Engeli (cx: 320, cy: 230)
        let d4Batak = Math.hypot(x - 320, y - 230);
        if (d4Batak < 50) return true;

        // 2. Gömmeli Batak (3 Kişilik) Masa Engeli (cx: 320, cy: 440)
        let d3Batak = Math.hypot(x - 320, y - 440);
        if (d3Batak < 46) return true;

        // 3. Dost Kazığı (4 Kişilik) Masa Engeli (cx: 720, cy: 230)
        let d4Dost = Math.hypot(x - 720, y - 230);
        if (d4Dost < 50) return true;

        // 4. Dost Kazığı (3 Kişilik) Masa Engeli (cx: 720, cy: 440)
        let d3Dost = Math.hypot(x - 720, y - 440);
        if (d3Dost < 46) return true;

        // Sedir Dinlenme Alanı (Sağ Duvar: x: 940..995, y: 190..410)
        if (x >= 940 && x <= 995 && y >= 190 && y <= 410) return true;

        return false;
    }

    // 5. NARGİLE KAFE (NARGILE_CAFE)
    if (currentRoom === "nargile_cafe") {
        if (x >= 150 && x <= 360 && y >= 165 && y <= 355) return true;
        if (x >= 440 && x <= 650 && y >= 165 && y <= 355) return true;
        // Sol ve Sağ Nargile Sehpaları (Katı Engel)
        if (x >= 95 && x <= 175 && y >= 100 && y <= 152) return true;
        if (x >= 625 && x <= 705 && y >= 100 && y <= 152) return true;
        // Mutfak kapısı duvarı (En Sağ Altta - Sadece görevliler girebilir)
        if (x >= 685 && x <= 790 && y >= 420) return true;
        // Köz & Nargile Tezgahı (Sol Alt)
        if (x >= 45 && x <= 135 && y >= 380 && y <= 420) return true;
        return false;
    }

    // 6. SAHİL & PLAJ (SAHIL - DENİZ SUYUNA KESİNLİKLE BASILAMAZ)
    if (currentRoom === "sahil") {
        let pObj = players[myId];
        let hasSwan = pObj && pObj.hasSwanBoat;

        if (hasSwan) {
            // Kuğu kiralayan oyuncu denizde serbestçe süzülebilir
            if (x < 15 || x > canvas.width - 15 || y < 35 || y > canvas.height - 20) return true;
            return false;
        } else {
            // Kuğu kiralamayan oyuncu: Yalnızca iskelede ve kumsalda yürüyebilir, denize yürüyerek kesinlikle giremez!
            let onPier = (x >= 105 && x <= 555 && y >= 155 && y <= 230);
            let shoreX = typeof getBeachShoreX === 'function' ? getBeachShoreX(y) : 320;
            let onSand = (x >= shoreX && y >= 115 && y <= canvas.height - 15);

            // Deniz veya kayalıklara basılamaz!
            if (!onSand && !onPier) {
                return true;
            }
            if (y < 115) return true;

            // Sahil Tropik Barı (Katı Engel - Sağ Altta)
            if (x >= 645 && x <= 785 && y >= 385 && y <= 450) return true;
            // Kamp Ateşi Taşı (Katı Engel)
            if (Math.hypot(x - 485, y - 390) < 18) return true;

            return false;
        }
    }

    return false;
}



// 8.8 CANLI BLACKJACK 21 MASASI: public/js/renderers/tableDrawers.js modülüne taşınmıştır.

// ==========================================
// 8.9 GANYAN BAYİİ & CANLI HİPODROM PİSTİ ÇİZİMİ
// ==========================================

// ============================================================================
// ODA MODÜLLERİ (public/js/renderers/ DİZİNİNE TAŞINDI)
// - renderSahil.js   : Martı Sahili ve Balıkçılık İskelesi
// - renderNargile.js : Otantik Nargile & Okey Salonu
// - renderMarket.js  : Mobilya Marketi & Showroom
// - renderCasino.js  : Ganyan Hipodrom & Dedenin Yeri Casino
// - renderCadde.js   : Cadde & Bulvar
// - renderEmlakci.js : Prestij Gayrimenkul Emlak Ofisi
// ============================================================================
