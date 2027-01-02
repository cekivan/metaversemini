// public/js/renderers/housingRenderer.js - Standart/Havuzlu Ev Çizimi ve İzometrik Mobilya Render Motoru
// (housing.js dosyasından ayrıştırılmıştır)

// --- 6. SANALİKA TARZI ESTETİK EV İÇİ VE MOBİLYA ÇİZİMİ (ÖNBELLEKLİ & AKICI) ---
function renderStaticHouseTo(bctx, type, width, height) {
    if (type === 'pool') {
        // --- BAHÇELİ & HAVUZLU LÜKS VİLLA ---
        let skyGrad = bctx.createLinearGradient(0, 0, 0, 130);
        skyGrad.addColorStop(0, '#0284c7');
        skyGrad.addColorStop(0.6, '#38bdf8');
        skyGrad.addColorStop(1, '#bae6fd');
        bctx.fillStyle = skyGrad;
        bctx.fillRect(0, 0, width, 130);

        // Kristal Turkuaz Yüzme Havuzu (Işıltılı & Canlı)
        let poolGrad = bctx.createLinearGradient(140, 20, 660, 120);
        poolGrad.addColorStop(0, '#0284c7');
        poolGrad.addColorStop(0.5, '#06b6d4');
        poolGrad.addColorStop(1, '#22d3ee');
        bctx.fillStyle = poolGrad;
        bctx.beginPath();
        bctx.roundRect(140, 20, 520, 95, 12);
        bctx.fill();

        bctx.strokeStyle = "#e0f2fe";
        bctx.lineWidth = 3.5;
        bctx.stroke();

        // Havuz Şezlongları & Palmiye Süsleri
        drawPoolLounger(bctx, 45, 50);
        drawPoolLounger(bctx, 85, 75);
        drawSunUmbrella(bctx, 705, 55);

        // Cam Teras Korkuluğu
        bctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        bctx.fillRect(0, 122, width, 12);
        bctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
        bctx.lineWidth = 1.5;
        bctx.strokeRect(0, 122, width, 12);

        // İç Zemin: İtalyan Carrara Parlak Mermeri
        let floorGrad = bctx.createLinearGradient(0, 134, 0, height);
        floorGrad.addColorStop(0, '#f8fafc');
        floorGrad.addColorStop(0.4, '#f1f5f9');
        floorGrad.addColorStop(1, '#e2e8f0');
        bctx.fillStyle = floorGrad;
        bctx.fillRect(0, 134, width, height - 134);

        bctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
        bctx.lineWidth = 1;
        for (let x = 0; x < width; x += 55) {
            bctx.beginPath(); bctx.moveTo(x, 134); bctx.lineTo(x, height); bctx.stroke();
        }
        for (let y = 134; y < height; y += 55) {
            bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(width, y); bctx.stroke();
        }

        // Duvar Boyu Gizli LED Işık Şeridi
        let ledGlow = bctx.createLinearGradient(0, 134, 0, 180);
        ledGlow.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
        ledGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
        bctx.fillStyle = ledGlow;
        bctx.fillRect(0, 134, width, 46);

    } else if (type === 'garden') {
        // --- SIFIRDAN 2.5D İZOMETRİK VERANDALI BAHÇELİ EV ---
        if (typeof renderStaticGardenHouse === 'function') {
            renderStaticGardenHouse(bctx, width, height);
        }
    } else {
        // --- STANDART ŞEHİR DAİRESİ ---
        let wallGrad = bctx.createLinearGradient(0, 0, 0, 136);
        wallGrad.addColorStop(0, '#0f172a');
        wallGrad.addColorStop(0.6, '#1e293b');
        wallGrad.addColorStop(1, '#0f172a');
        bctx.fillStyle = wallGrad;
        bctx.fillRect(0, 0, width, 136);

        // Üst Tavan Gizli LED Işık Şeridi (Warm Amber LED Cove)
        bctx.fillStyle = "rgba(254, 240, 138, 0.4)";
        bctx.fillRect(0, 0, width, 4);
        let coveGlow = bctx.createLinearGradient(0, 0, 0, 24);
        coveGlow.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
        coveGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        bctx.fillStyle = coveGlow;
        bctx.fillRect(0, 0, width, 24);

        // Orta Duvar Akustik Ahşap Çıta Panel Vurgusu (Modern TV / Koltuk Arkası Dekoratif Duvar)
        let slatWallX = 310, slatWallW = 180;
        bctx.fillStyle = "#3a1906";
        bctx.fillRect(slatWallX, 4, slatWallW, 124);
        bctx.strokeStyle = "#78350f";
        bctx.lineWidth = 1;
        bctx.strokeRect(slatWallX, 4, slatWallW, 124);
        bctx.fillStyle = "#92400e";
        for (let sx = slatWallX + 5; sx < slatWallX + slatWallW - 4; sx += 6) {
            bctx.fillRect(sx, 6, 3, 120);
        }

        drawCityWindow(bctx, 140, 18, 140, 95);
        drawCityWindow(bctx, 520, 18, 140, 95);

        [80, 400, 720].forEach(sX => {
            let cone = bctx.createRadialGradient(sX, 45, 2, sX, 60, 45);
            cone.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
            cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
            bctx.fillStyle = cone;
            bctx.beginPath();
            bctx.moveTo(sX - 10, 45);
            bctx.lineTo(sX + 10, 45);
            bctx.lineTo(sX + 35, 115);
            bctx.lineTo(sX - 35, 115);
            bctx.closePath();
            bctx.fill();

            bctx.fillStyle = "#d97706";
            bctx.fillRect(sX - 4, 40, 8, 14);
            bctx.fillStyle = "#fef08a";
            bctx.beginPath(); bctx.arc(sX, 42, 5, 0, Math.PI * 2); bctx.fill();
        });

        // Süpürgelik
        bctx.fillStyle = "#0f172a";
        bctx.fillRect(0, 128, width, 10);
        bctx.fillStyle = "#facc15";
        bctx.fillRect(0, 128, width, 1.5);

        // Zemin: Sıcak Lüks Meşe Parke (Balıksırtı / Klasik Parke Efekti)
        let floorGrad = bctx.createLinearGradient(0, 138, 0, height);
        floorGrad.addColorStop(0, '#d97706');
        floorGrad.addColorStop(0.5, '#b45309');
        floorGrad.addColorStop(1, '#78350f');
        bctx.fillStyle = floorGrad;
        bctx.fillRect(0, 138, width, height - 138);

        bctx.strokeStyle = "rgba(40, 15, 5, 0.28)";
        bctx.lineWidth = 1;
        for (let y = 138; y < height; y += 26) {
            bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(width, y); bctx.stroke();
        }
        for (let x = 40; x < width; x += 80) {
            bctx.beginPath(); bctx.moveTo(x, 138); bctx.lineTo(x, height); bctx.stroke();
        }
    }
}
window.renderStaticHouseTo = renderStaticHouseTo;

function drawHouseEnvironment() {
    setupFurnitureCanvasInteractions();

    let house = getCurrentViewingHouse();
    let cRoom = (typeof currentRoom !== 'undefined' ? currentRoom : (window.currentRoom || '')).toLowerCase();
    let type = house ? house.type : (cRoom.endsWith('_garden') || cRoom.includes('_garden') ? 'garden' : (cRoom.endsWith('_pool') || cRoom.includes('_pool') ? 'pool' : 'standart'));
    let owner = house ? house.owner : (cRoom.startsWith('house_ornek_') ? 'Örnek Daire' : 'Bilinmeyen');
    let isOwner = isCurrentlyInMyHouse();
    let now = Date.now();

    // 2.5D İzometrik Bahçe ve Veranda Çok Katmanlı Renderı
    if (type === 'garden' && typeof drawIsometricGardenHouseEnvironment === 'function') {
        drawIsometricGardenHouseEnvironment(ctx);
        // Üst Başlık ve Bilgilendirme Bandı
        let titleText = `🏡 ${owner}'in Kış Bahçeli Loft Villası`;
        let bannerH = isOwner ? 46 : 34;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.beginPath();
        ctx.roundRect(canvas.width / 2 - 220, 8, 440, bannerH, 10);
        ctx.fill();
        ctx.strokeStyle = isOwner ? "#10b981" : "#38bdf8";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = "#facc15";
        ctx.font = "bold 14px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(titleText, canvas.width / 2, 28);

        if (isOwner) {
            ctx.fillStyle = window.isHouseEditMode ? "#34d399" : "#94a3b8";
            ctx.font = "bold 11px 'Plus Jakarta Sans', sans-serif";
            let subMsg = window.isHouseEditMode
                ? "🛠️ Düzenleme Modu • Eşyaları Verandaya veya Bahçeye yerleştirebilirsiniz"
                : "🌱 3x3 Botanik Tarlası • Verandada dinlenin • Eşya dizmek için Düzenle";
            ctx.fillText(subMsg, canvas.width / 2, 45);
        }
        return;
    }

    // 1. Önbellekli Statik Ev Tabanı ve Zemin Renderı
    let bg = (typeof bgCache !== 'undefined') ? bgCache.getCanvas('house_' + type, canvas.width, canvas.height) : null;
    if (bg) {
        ctx.drawImage(bg, 0, 0);
    } else {
        renderStaticHouseTo(ctx, type, canvas.width, canvas.height);
    }

    // Yalnızca Havuzlu Villada Canlı Su Dalgalanma Animasyonu (Caustics)
    if (type === 'pool') {
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 4; i++) {
            let wy = 38 + i * 20 + Math.sin(now / 700 + i * 1.5) * 4;
            ctx.beginPath();
            ctx.moveTo(170, wy);
            ctx.bezierCurveTo(280, wy - 6, 420, wy + 6, 620, wy);
            ctx.stroke();
        }
    }

    // 2. EV SAHİBİ VE BAŞLIK BİLGİSİ
    let titleText = `🏠 ${owner}'in Evi (${HOUSE_INFO[type]?.name || 'Ev'})`;
    let bannerH = isOwner ? 46 : 34;
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.beginPath();
    ctx.roundRect(canvas.width / 2 - 220, 8, 440, bannerH, 10);
    ctx.fill();
    ctx.strokeStyle = isOwner ? "#10b981" : "#38bdf8";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.font = "bold 14px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(titleText, canvas.width / 2, 28);

    if (isOwner) {
        ctx.fillStyle = window.isHouseEditMode ? "#34d399" : "#94a3b8";
        ctx.font = "bold 11px 'Plus Jakarta Sans', sans-serif";
        let subMsg = window.isHouseEditMode
            ? "🛠️ Düzenleme Modu (20px Izgara) • Eşyaya tıklayıp seçin, alttaki butonla çevirin • Alttan 'Kaydet'e basın"
            : "🔒 Eşyalar Kilitli • Evi dekore etmek için '🛋️ Evi Düzenle' butonuna basın";
        ctx.fillText(subMsg, canvas.width / 2, 45);
    }

    // GÖRÜNMEZ 20px IZGARA (DÜZENLEME MODUNDA GÖRSEL NOKTALAR)
    if (window.isHouseEditMode) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        for (let gx = 60; gx <= canvas.width - 60; gx += 20) {
            for (let gy = 160; gy <= canvas.height - 35; gy += 20) {
                ctx.beginPath();
                ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // 3. ODADAKİ MOBİLYALARI ÇİZ
    if (house && house.furniture && house.furniture.length > 0) {
        house.furniture.forEach((item, idx) => {
            let isHovered = isOwner && window.isHouseEditMode && (idx === window.hoveredFurnitureIndex);
            let isDragged = isOwner && window.isHouseEditMode && (idx === window.draggedFurnitureIndex);
            let isSelected = isOwner && window.isHouseEditMode && (idx === window.selectedFurnitureIndex);
            drawCustomIsometricFurniture(ctx, item, isHovered, isDragged, isSelected);
        });

        // Çalan Gramofondan Yükselen Müzik Notaları
        if (window.isGramophonePlaying) {
            let gram = house.furniture.find(f => f.id === 'gramofon');
            if (gram) {
                let notes = ['🎵', '🎶', '♩', '♪'];
                for (let i = 0; i < 3; i++) {
                    let noteTime = (now / 600 + i * 1.5);
                    let noteY = (gram.y - 32) - ((now / 20 + i * 28) % 46);
                    let noteX = gram.x + Math.sin(noteTime) * 16;
                    let alpha = Math.max(0, 1 - ((gram.y - 32 - noteY) / 46));
                    ctx.save();
                    ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
                    ctx.font = "bold 16px sans-serif";
                    ctx.fillText(notes[i % notes.length], noteX, noteY);
                    ctx.restore();
                }
            }
        }

        // Etkileşimli Eşya Hover İpuçları (Slot Makinesi ve Limonata Standı)
        if (!window.isHouseEditMode && typeof canvasMouseX !== 'undefined' && typeof canvasMouseY !== 'undefined') {
            let slotM = house.furniture.find(f => f.id === 'slot_machine');
            if (slotM) {
                let mDist = Math.hypot(canvasMouseX - slotM.x, canvasMouseY - slotM.y);
                if (mDist < 46) {
                    let hoverBounce = Math.sin(now / 180) * 3;
                    ctx.save();
                    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.roundRect(slotM.x - 85, slotM.y - 48 + hoverBounce, 170, 24, 6);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = "#fde047";
                    ctx.font = "bold 10px sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillText("🎰 Slot Oyna (%5 Komisyon)", slotM.x, slotM.y - 32 + hoverBounce);
                    ctx.restore();
                    if (typeof canvas !== 'undefined' && canvas.style) canvas.style.cursor = 'pointer';
                }
            }
            let rouletteM = house.furniture.find(f => f.id === 'roulette_table');
            if (rouletteM) {
                let mDist = Math.hypot(canvasMouseX - rouletteM.x, canvasMouseY - rouletteM.y);
                if (mDist < 52) {
                    let hoverBounce = Math.sin(now / 180) * 3;
                    ctx.save();
                    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.roundRect(rouletteM.x - 80, rouletteM.y - 48 + hoverBounce, 160, 24, 6);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = "#fde047";
                    ctx.font = "bold 10px sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillText("🎡 Rulet Masası (Tıkla)", rouletteM.x, rouletteM.y - 32 + hoverBounce);
                    ctx.restore();
                    if (typeof canvas !== 'undefined' && canvas.style) canvas.style.cursor = 'pointer';
                }
            }
            let lemonM = house.furniture.find(f => f.id === 'meyve_arabasi');
            if (lemonM) {
                let mDist = Math.hypot(canvasMouseX - lemonM.x, canvasMouseY - lemonM.y);
                if (mDist < 48) {
                    let hoverBounce = Math.sin(now / 180) * 3;
                    ctx.save();
                    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
                    ctx.strokeStyle = "#4ade80";
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.roundRect(lemonM.x - 75, lemonM.y - 52 + hoverBounce, 150, 24, 6);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = "#86efac";
                    ctx.font = "bold 10px sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillText("🍋 Limonata Al (Tıkla)", lemonM.x, lemonM.y - 36 + hoverBounce);
                    ctx.restore();
                    if (typeof canvas !== 'undefined' && canvas.style) canvas.style.cursor = 'pointer';
                }
            }
        }
    }

    // 4. ÇIKIŞ KAPISI (Sol Altta "Sokağa Çıkış")
    ctx.fillStyle = "#78350f";
    ctx.fillRect(20, canvas.height - 65, 45, 55);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, canvas.height - 65, 45, 55);
    ctx.fillStyle = "#facc15";
    ctx.beginPath(); ctx.arc(55, canvas.height - 38, 3, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚪 MEYDAN", 42, canvas.height - 72);
}
window.drawHouseEnvironment = drawHouseEnvironment;

// --- 7. ÖZGÜN ZENGİN MOBİLYA ÇİZİM MOTORU (4 YÖNLÜ İZOMETRİK) ---
function drawCustomIsometricFurniture(ctx, item, isHovered, isDragged, isSelected) {
    let x = item.x;
    let y = item.y;
    let id = item.id;
    let rot = (((item.rotation !== undefined ? item.rotation : item.rot) || 0) % 4 + 4) % 4;
    let now = Date.now();
    let cat = FURNITURE_CATALOG[id] || { w: 60, h: 45 };

    let isIso = (cat.isIsometric || id === 'sedir');
    let isTransposed = !isIso && (rot === 1 || rot === 3);
    let effW = isTransposed ? cat.h : cat.w;
    let effH = isTransposed ? cat.w : (isIso ? (cat.isoH || 64) : cat.h);

    ctx.save();

    // 1. Çift Katmanlı Yere Mıhlama Kontak Gölgesi (Halı düz zemin örtüsü olduğu için gölgesiz)
    if (id !== 'hali') {
        const sRx = Math.min(effW * 0.38, 34);
        const sRy = Math.max(7, Math.min(effH * 0.19, 14));
        const sY = y + (isIso ? 19 : (effH * 0.34));
        ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
        ctx.beginPath();
        ctx.ellipse(x, sY, sRx + 3, sRy + 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
        ctx.beginPath();
        ctx.ellipse(x, sY, Math.max(6, sRx - 4), Math.max(4, sRy - 2), 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // 2. 4 Yönlü Özgün İzometrik Çizim Motoru
    if (window.FURNITURE_DRAWERS && typeof window.FURNITURE_DRAWERS[id] === 'function') {
        window.FURNITURE_DRAWERS[id](ctx, x, y, rot, now);
    }

    // 3. Seçim / Sürükleme Vurgulamaları
    let rotAngle = rot * 90;
    if (isDragged) {
        let hw = effW / 2 + 6;
        let hh = effH / 2 + 6;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x - hw, y - hh, hw * 2, hh * 2);
        ctx.setLineDash([]);

        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(x - hw - 3, y - hh - 3, 6, 6);
        ctx.fillRect(x + hw - 3, y - hh - 3, 6, 6);
        ctx.fillRect(x - hw - 3, y + hh - 3, 6, 6);
        ctx.fillRect(x + hw - 3, y + hh - 3, 6, 6);

        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.beginPath();
        ctx.roundRect(x - 65, y - hh - 24, 130, 20, 6);
        ctx.fill();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#facc15";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`📍 (${x}, ${y}) • 🔄 ${rotAngle}°`, x, y - hh - 10);

    } else if (isSelected) {
        let hw = effW / 2 + 6;
        let hh = effH / 2 + 6;
        
        // Işıltılı Canlı Neon Çerçeve
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(x - hw, y - hh, hw * 2, hh * 2);
        ctx.setLineDash([]);

        // Köşe İşaretçileri (Corner handles)
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(x - hw - 3, y - hh - 3, 7, 7);
        ctx.fillRect(x + hw - 4, y - hh - 3, 7, 7);
        ctx.fillRect(x - hw - 3, y + hh - 4, 7, 7);
        ctx.fillRect(x + hw - 4, y + hh - 4, 7, 7);

        // Seçili Rozeti (Üstte şık etiket)
        let labelText = `✨ SEÇİLİ • ${cat.name || 'Eşya'} (${rotAngle}°)`;
        ctx.font = "bold 10px sans-serif";
        let textW = ctx.measureText(labelText).width;
        let badgeW = Math.max(120, textW + 20);

        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.beginPath();
        ctx.roundRect(x - badgeW / 2, y - hh - 25, badgeW, 20, 6);
        ctx.fill();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#38bdf8";
        ctx.textAlign = "center";
        ctx.fillText(labelText, x, y - hh - 11);

    } else if (isHovered) {
        let hw = effW / 2 + 4;
        let hh = effH / 2 + 4;
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x - hw, y - hh, hw * 2, hh * 2);
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.beginPath();
        ctx.roundRect(x - 70, y - hh - 24, 140, 20, 6);
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#facc15";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`👆 Seçmek için tıkla`, x, y - hh - 10);
    }

    ctx.restore();
}

function drawCityWindow(ctx, x, y, w, h) {
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
}

function drawPoolLounger(ctx, x, y) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, 40, 16);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(x + 4, y + 3, 10, 10);
}

function drawSunUmbrella(ctx, x, y) {
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(x, y, 22, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 28); ctx.stroke();
}

function drawMiniFruitTree(ctx, x, y) {
    ctx.fillStyle = "#5c2c16";
    ctx.fillRect(x - 4, y + 10, 8, 20);
    ctx.fillStyle = "#166534";
    ctx.beginPath(); ctx.arc(x, y + 6, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(x - 6, y + 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y + 8, 3, 0, Math.PI * 2); ctx.fill();
}


if (typeof window !== 'undefined') {
    window.renderStaticHouseTo = renderStaticHouseTo;
    window.drawHouseEnvironment = drawHouseEnvironment;
    window.drawCustomIsometricFurniture = drawCustomIsometricFurniture;
}
