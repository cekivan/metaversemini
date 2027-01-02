// Yardımcı: Oyuncu Konuşma Baloncuğu Çizici (Görünmez oyuncular dahil tam uyumlu)
function drawPlayerChatBubblesHelper(ctx, id, pX, bubbleY) {
    const bubblesMap = (typeof window !== 'undefined' && window.activeChatBubbles) || (typeof activeChatBubbles !== 'undefined' ? activeChatBubbles : null);
    if (!bubblesMap || !bubblesMap[id] || bubblesMap[id].length === 0) return;
    let bubbles = bubblesMap[id];

    for (let i = bubbles.length - 1; i >= 0; i--) {
        let bObj = bubbles[i];
        let text = bObj.text;

        if (bObj._textWidth === undefined) {
            ctx.font = "12px sans-serif";
            bObj._textWidth = ctx.measureText(text).width;
        }
        let textWidth = bObj._textWidth;
        let boxWidth = Math.max(textWidth + 18, 44);
        let boxHeight = 26;

        let isAllChat = (bObj.channel === 'all');
        let isAnon = !!bObj.isAnon;
        if (!isAnon && typeof players !== 'undefined' && players[id] && players[id].anonMaskExpiresAt > Date.now()) {
            isAnon = true;
        }

        ctx.save();
        if (isAnon) {
            // Maskeli oyuncu dumanlı koyu aura konuşma balonu
            ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 2;

            // Koyu antrasit-obsidyen degrade
            let darkGrad = ctx.createLinearGradient(pX - boxWidth / 2, bubbleY - boxHeight, pX + boxWidth / 2, bubbleY);
            darkGrad.addColorStop(0, '#18181b');
            darkGrad.addColorStop(1, '#09090b');
            ctx.fillStyle = darkGrad;

            ctx.beginPath();
            ctx.roundRect(pX - boxWidth / 2, bubbleY - boxHeight, boxWidth, boxHeight, 8);
            ctx.fill();

            // Dumanlı çerçeve
            ctx.strokeStyle = '#52525b';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Hafif duman/aura ışıltısı
            ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
            ctx.beginPath();
            ctx.arc(pX - boxWidth / 2 + 5, bubbleY - boxHeight + 4, 2.5, 0, Math.PI * 2);
            ctx.arc(pX + boxWidth / 2 - 6, bubbleY - boxHeight + 5, 2.2, 0, Math.PI * 2);
            ctx.fill();

            if (i === bubbles.length - 1) {
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.moveTo(pX - 4, bubbleY);
                ctx.lineTo(pX, bubbleY + 5);
                ctx.lineTo(pX + 4, bubbleY);
                ctx.fill();
            }

            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = "center";
            ctx.font = "bold 12px sans-serif";
            ctx.fillText(text, pX, bubbleY - 8);
        } else {
            ctx.fillStyle = isAllChat ? "#fffbeb" : "#ffffff";
            ctx.beginPath();
            ctx.roundRect(pX - boxWidth / 2, bubbleY - boxHeight, boxWidth, boxHeight, 8);
            ctx.fill();
            ctx.strokeStyle = isAllChat ? "#f59e0b" : "#334155";
            ctx.lineWidth = isAllChat ? 1.8 : 1.5;
            ctx.stroke();

            if (i === bubbles.length - 1) {
                ctx.fillStyle = isAllChat ? "#fffbeb" : "#ffffff";
                ctx.beginPath();
                ctx.moveTo(pX - 4, bubbleY);
                ctx.lineTo(pX, bubbleY + 5);
                ctx.lineTo(pX + 4, bubbleY);
                ctx.fill();
            }

            ctx.fillStyle = "#0f172a";
            ctx.textAlign = "center";
            ctx.font = (bObj.channel === 'whisper_indicator') ? "italic 12px sans-serif" : "12px sans-serif";
            ctx.fillText(text, pX, bubbleY - 8);
        }
        ctx.restore();

        bubbleY -= (boxHeight + 6);
    }
}

// public/js/avatarRenderer.js - Karakter, Kıyafet, Saç, Oturma Pozu ve Aksesuar Çizim Motoru (8 Açılı İzometrik & Gerçekçi Anatomi)

// --- 8 AÇILI İZOMETRİK YÖN YARDIMCISI VE NORMALİZASYON ---
function normalize8WayFacing(facing) {
    if (!facing) return 'down';
    let f = String(facing).toLowerCase().replace('_', '-').trim();
    if (f === 's' || f === 'south' || f === 'down' || f === 'front' || f === 'on') return 'down';
    if (f === 'n' || f === 'north' || f === 'up' || f === 'back' || f === 'arka') return 'up';
    if (f === 'e' || f === 'east' || f === 'right' || f === 'sag') return 'right';
    if (f === 'w' || f === 'west' || f === 'left' || f === 'sol') return 'left';
    if (f === 'se' || f === 'southeast' || f === 'down-right' || f === 'right-down' || f === 'sag-ileri') return 'down-right';
    if (f === 'sw' || f === 'southwest' || f === 'down-left' || f === 'left-down' || f === 'sol-ileri') return 'down-left';
    if (f === 'ne' || f === 'northeast' || f === 'up-right' || f === 'right-up' || f === 'sag-geri') return 'up-right';
    if (f === 'nw' || f === 'northwest' || f === 'up-left' || f === 'left-up' || f === 'sol-geri') return 'up-left';
    return f;
}
if (typeof window !== 'undefined') {
    window.normalize8WayFacing = normalize8WayFacing;
}

// Kadın Anatomisi Tespiti (Bel inceltme, zarif bacaklar ve göğüs hatları için)
function isFemaleAvatar(p, shirtColor, hatType, shoeType) {
    if (p && (p.gender === 'female' || p.isFemale === true)) return true;
    if (p && (p.gender === 'male' || p.isFemale === false)) return false;

    // Kendi karakterimiz ve gardırop/soyunma odası önizlemesi tespiti
    const isSelfAvatar = !p || 
        (typeof window !== 'undefined' && (p === window.previewAvatar || (typeof previewAvatar !== 'undefined' && p === previewAvatar) || (typeof myAvatar !== 'undefined' && p === myAvatar) || (typeof dressingAvatar !== 'undefined' && p === dressingAvatar))) ||
        (typeof window !== 'undefined' && window.myId && p.id === window.myId);

    if (isSelfAvatar) {
        const selfGender = (typeof getPlayerGender === 'function') ? getPlayerGender() : (typeof window !== 'undefined' ? (window.myGender || window.selectedGender) : null);
        if (selfGender === 'male') return false;
        if (selfGender === 'female') return true;
    }

    if (typeof window !== 'undefined') {
        if (window.myGender === 'female' || window.selectedGender === 'female') {
            if (!p || p.id === window.myId) return true;
        }
        if (window.myGender === 'male' || window.selectedGender === 'male') {
            if (!p || p.id === window.myId) return false;
        }
    }
    if (typeof getPlayerGender === 'function') {
        let g = getPlayerGender();
        if (g === 'female' && (!p || p.id === (typeof window !== 'undefined' ? window.myId : null))) return true;
        if (g === 'male' && (!p || p.id === (typeof window !== 'undefined' ? window.myId : null))) return false;
    }
    let col = shirtColor || (p && (p.shirt || p.color || p.outfit)) || '';
    const femaleOutfits = [
        'outfit_c2_femme_chic', 'outfit_goth', 'outfit_business',
        'outfit_boho', 'outfit_sporty', 'outfit_turtleneck_skirt',
        'dress_k2_cyber_street', 'dress_k2_goth_grunge'
    ];
    if (col.startsWith('dress_') || col.startsWith('skirt_') || femaleOutfits.includes(col)) return true;
    let hat = hatType || (p && p.hair) || (p && p.hat) || '';
    const femaleHats = [
        'hair_long', 'hair_wavy', 'hair_ponytail', 'hair_braids', 'hair_bob', 'hair_hijab', 
        'beret_pink', 'crown', 'hair_blonde_curls', 'hair_bun_chopsticks', 'hair_redhead_wavy', 
        'hair_pigtails_ribbon', 'hair_k2_ponytail', 'hair_k2_messy_bun', 
        'hair_k2_curtain_bangs', 'hair_k2_french_bob', 'hair_k2_layered_blowout', 'hair_k2_half_up_braid',
        'hair_k2_twin_tails', 'hair_k2_wavy_shoulder', 'hair_k2_hime_cut'
    ];
    if (femaleHats.includes(hat) || (p && p.hair && femaleHats.includes(p.hair))) return true;
    let shoe = shoeType || (p && p.shoes) || '';
    if (['heels', 'flats', 'heels_gold', 'boots_thigh_high', 'sandals_gladiator'].includes(shoe)) return true;
    return false;
}
if (typeof window !== 'undefined') {
    window.isFemaleAvatar = isFemaleAvatar;
}

// Renk tonlama yardımcısı (Kumaş ışık ve gölge derinliği için sıfır-tahsisli önbellek)
const _colorBrightnessCache = new Map();
function adjustColorBrightness(col, percent) {
    if (!col || !col.startsWith('#')) return col;
    let key = col + percent;
    let cached = _colorBrightnessCache.get(key);
    if (cached !== undefined) return cached;
    let num = parseInt(col.slice(1), 16);
    let r = (num >> 16) + Math.round(255 * (percent / 100));
    let g = ((num >> 8) & 0x00FF) + Math.round(255 * (percent / 100));
    let b = (num & 0x0000FF) + Math.round(255 * (percent / 100));
    r = Math.min(255, Math.max(0, r));
    g = Math.min(255, Math.max(0, g));
    b = Math.min(255, Math.max(0, b));
    let res = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    if (_colorBrightnessCache.size > 500) _colorBrightnessCache.clear();
    _colorBrightnessCache.set(key, res);
    return res;
}

// --- 1..6 KARAKTER 1 (classic_2) ÇİZİM MOTORU: public/js/renderers/classic1Renderer.js ---

// --- 7. GARDIROP ÖNİZLEME DÖNGÜSÜ ---
function stopAvatarPreviewLoop() {
    if (window._avatarPreviewRafId) {
        cancelAnimationFrame(window._avatarPreviewRafId);
        window._avatarPreviewRafId = null;
    }
}
window.stopAvatarPreviewLoop = stopAvatarPreviewLoop;

function avatarPreviewLoop() {
    window._avatarPreviewRafId = null;
    const isOpen = (typeof isWardrobeOpen !== 'undefined' && isWardrobeOpen) || (typeof window !== 'undefined' && window.isWardrobeOpen);
    if (!isOpen) return;
    try {
        drawAvatarPreview();
    } catch (err) {
        console.error('[Wardrobe] avatarPreviewLoop error:', err);
    }
    window._avatarPreviewRafId = requestAnimationFrame(avatarPreviewLoop);
}
window.avatarPreviewLoop = avatarPreviewLoop;
window.drawAvatarPreview = drawAvatarPreview;

let _cachedPreviewCanvas = null;
let _cachedPreviewCtx = null;

function drawAvatarPreview() {
    let previewCanvas = _cachedPreviewCanvas;
    if (!previewCanvas || !previewCanvas.isConnected || previewCanvas.width === 0) {
        previewCanvas = document.getElementById('avatarPreviewCanvas');
        _cachedPreviewCanvas = previewCanvas;
        _cachedPreviewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;
    }
    if (!previewCanvas || !_cachedPreviewCtx) return;
    const pCtx = _cachedPreviewCtx;
    pCtx.setTransform(1, 0, 0, 1, 0, 0);
    pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    // Çizim 150x175 birimliktir; tuval keskin dursun diye daha büyük açılır
    pCtx.scale(previewCanvas.width / 150, previewCanvas.width / 150);

    let cX = 75;
    let cY = 116;

    pCtx.fillStyle = "rgba(56, 189, 248, 0.12)";
    pCtx.beginPath();
    pCtx.ellipse(cX, cY + 20, 52, 16, 0, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.strokeStyle = "rgba(56, 189, 248, 0.4)";
    pCtx.lineWidth = 1.5;
    pCtx.stroke();

    pCtx.fillStyle = "rgba(56, 189, 248, 0.25)";
    pCtx.beginPath();
    pCtx.ellipse(cX, cY + 20, 34, 10, 0, 0, Math.PI * 2);
    pCtx.fill();

    let idleBob = Math.sin(Date.now() / 260) * 2.5;

    pCtx.save();
    pCtx.translate(cX, cY + idleBob);
    pCtx.scale(1.9, 1.9);

    pCtx.fillStyle = "rgba(0, 0, 0, 0.35)";
    pCtx.beginPath();
    pCtx.ellipse(0, 22, 12, 5, 0, 0, Math.PI * 2);
    pCtx.fill();

    const isOpen = (typeof isWardrobeOpen !== 'undefined' && isWardrobeOpen) || (typeof window !== 'undefined' && window.isWardrobeOpen);
    let activeAv = (isOpen && (typeof previewAvatar !== 'undefined' ? previewAvatar : window.previewAvatar)) ? (typeof previewAvatar !== 'undefined' ? previewAvatar : window.previewAvatar) : (typeof myAvatar !== 'undefined' ? myAvatar : (window.myAvatar || {}));
    if (!activeAv) activeAv = {};
    const userGen = (typeof getPlayerGender === 'function') ? getPlayerGender() : (window.myGender || (activeAv && activeAv.gender) || 'male');
    const isFem = (userGen === 'female');
    if (!activeAv.gender) activeAv.gender = userGen;
    activeAv.isFemale = isFem;
    if (!activeAv.id && typeof window !== 'undefined') activeAv.id = window.myId || 'preview_self';
    if (!activeAv.model) activeAv.model = 'karakter_2';
    if (!activeAv.skinColor) activeAv.skinColor = '#ffd1a4';

    if (activeAv.model === 'karakter_2') {
        if (!activeAv.shirt && !activeAv.outfit) {
            activeAv.shirt = isFem ? 'top_k2_pastel_hoodie' : 'k2_cyber_street';
            activeAv.shirtColor = activeAv.shirt;
            activeAv.color = activeAv.shirt;
        }
        if (!activeAv.pants && !activeAv.outfit) {
            activeAv.pants = isFem ? 'pants_k2_cargo_mini' : 'pants_k2_tactical_jogger';
        }
        if (!activeAv.shoes) activeAv.shoes = isFem ? 'shoes_k2_chunky_sneaker' : 'shoes_k2_skate_pro';
        if (!activeAv.hair || activeAv.hair === 'none') activeAv.hair = isFem ? 'hair_k2_hime_cut' : 'hair_k2_fade_pompadour';
    } else if (activeAv.model !== 'k4c') { // K4C'de boş alan "kendi parçasını giy" demektir
        if (!activeAv.shirt && !activeAv.outfit) {
            activeAv.shirt = activeAv.color || (isFem ? 'dress_pink' : '#3b82f6');
            activeAv.shirtColor = activeAv.shirt;
            activeAv.color = activeAv.shirt;
        }
        if (!activeAv.pants && !activeAv.outfit) activeAv.pants = isFem ? activeAv.skinColor : 'pants_classic_jeans';
        if (!activeAv.shoes) activeAv.shoes = isFem ? 'flats' : 'sneakers';
    }

    if ((!activeAv.face || activeAv.face === 'none') && typeof myAvatar !== 'undefined' && myAvatar && myAvatar.face && myAvatar.face !== 'none' && (!activeAv || activeAv._selectedFaceCategory !== true)) {
        activeAv.face = myAvatar.face;
        activeAv.faceColor = myAvatar.faceColor || 'original';
    }

    let facing = (typeof window !== 'undefined' && window.previewFacing) ? window.previewFacing : 'down';
    let previewCycle = Date.now() / 250;
    let isK2Preview = activeAv.model !== 'k4c' && (activeAv.model === 'karakter_2' || (typeof window !== 'undefined' && window.selectedModelId === 'karakter_2'));
    let costumeId = activeAv.costume || (activeAv.outfit && activeAv.outfit.startsWith('costume_') ? activeAv.outfit : null);
    let isZombieCostumeActive = (typeof ZombieCostumeRenderer !== 'undefined' && ZombieCostumeRenderer.isCostume(costumeId));
    let isCostumeActive = isZombieCostumeActive || (typeof AnimalCostumeRenderer !== 'undefined' && AnimalCostumeRenderer.isCostume(costumeId));

    try {
        if (isZombieCostumeActive) {
            ZombieCostumeRenderer.draw(pCtx, 0, 0, activeAv, facing, false, false, previewCycle, true);
        } else if (isCostumeActive) {
            AnimalCostumeRenderer.draw(pCtx, 0, 0, activeAv, facing, false, false, previewCycle, true);
        } else if (isK2Preview && typeof Karakter2Renderer !== 'undefined') {
            Karakter2Renderer.draw(pCtx, 0, 0, activeAv, facing, false, 0, previewCycle, false, true);
        } else {
            drawClassic2Avatar(pCtx, 0, 0, activeAv, facing, false, 0, previewCycle, false, true);
        }
    } catch (renderErr) {
        console.error('[AvatarPreview] Render error caught:', renderErr);
    }
    pCtx.restore();
    return;
}

function drawAvatarFarLegMounted(ctx, pX, pY, p, facing, legSwing) {
    let isFemale = isFemaleAvatar(p, p.color, p.hat, p.shoes);
    let skinColor = p.skinColor || "#ffd1a4";
    let isSkirt = false;
    let pantsColor = '#2563eb';
    let out = p.outfit;
    if (out === 'outfit_c2_gentleman') {
        pantsColor = '#1e293b';
    } else if (out === 'outfit_c2_street_cool') {
        pantsColor = '#1d4ed8';
    } else if (out === 'outfit_c2_casual_polo') {
        pantsColor = '#d4b996';
    } else if (out === 'outfit_c2_femme_chic') {
        pantsColor = '#db2777';
        isSkirt = true;
    } else if (out && out.startsWith('dress_')) {
        isSkirt = true;
        pantsColor = skinColor;
    } else if (p.pants) {
        if (p.pants === 'pants_classic_jeans') pantsColor = '#2563eb';
        else if (p.pants === 'pants_classic_black') pantsColor = '#1e293b';
        else if (p.pants === 'pants_classic_beige') pantsColor = '#d4b996';
        else if (p.pants === 'pants_classic_cargo_olive') pantsColor = '#4d5d3b';
        else if (p.pants === 'pants_classic_white_skirt') { pantsColor = '#ffffff'; isSkirt = true; }
    }

    drawAvatarLegsAndShoes(ctx, pX, pY, legSwing, skinColor, p.shoes, isSkirt, true, facing, isFemale, pantsColor, 'far');
}

// --- 8. ANİMASYONLU VE ÇOK OYUNCULU OYUNCU ÇİZİM MOTORU ---
function drawAnimatedPlayer(p, id) {
    let isMounted = !!p.hasHorse;
    let isRidingSwan = (typeof currentRoom !== 'undefined' && (currentRoom === 'sahil' || currentRoom === 'sahilv2') && p.hasSwanBoat);
    let isSitting = (p.action === 'sitting' || p.action === 'sit_floor' || isRidingSwan || isMounted);
    let isSelf = (typeof myId !== 'undefined' && id === myId);
    let playerWalkCycle = isSelf ? (typeof walkCycle !== 'undefined' ? walkCycle : (p.walkCycle || 0)) : (p.walkCycle || 0);
    let isMoving = isSelf ? (!!p.isMoving || (typeof keys !== 'undefined' && (keys.w || keys.a || keys.s || keys.d)) || Math.abs(p.vx || 0) > 0.05 || Math.abs(p.vy || 0) > 0.05) : !!p.isMoving;
    if (isSitting && !isRidingSwan && !isMounted) isMoving = false;
    let bob = (isMoving && !isSitting) ? Math.sin(playerWalkCycle) * 2.5 : 0;
    let legSwing = (isMoving && !isSitting) ? Math.sin(playerWalkCycle) * 5 : 0;

    let inWater = false;
    if (typeof currentRoom !== 'undefined') {
        if (currentRoom === 'sahilv2' && typeof isSahilV2Water === 'function') {
            inWater = isSahilV2Water(p.x, p.y);
        } else if (currentRoom === 'sahil') {
            let onPier = (p.x >= 70 && p.x <= 555 && p.y >= 150 && p.y <= 235);
            let shoreX = (typeof getBeachShoreX === 'function') ? getBeachShoreX(p.y) : 300;
            inWater = (p.x < shoreX && !onPier);
        }
    }
    let swanBob = (isRidingSwan && inWater) ? Math.sin(Date.now() / 320) * 2.2 : 0;
    let gallopBob = isMounted ? (isMoving ? Math.sin(playerWalkCycle * 2) * 2.8 : Math.sin(Date.now() / 400) * 0.8) : 0;

    let pX = p.x;
    let isGardenHouse = typeof isCurrentlyInGardenHouse === 'function' && isCurrentlyInGardenHouse();
    let elevOffset = isGardenHouse && typeof getGardenHouseElevationOffset === 'function'
        ? getGardenHouseElevationOffset(p.x, p.y)
        : 0;
    let pY = p.y + (isSitting && !isRidingSwan && !isMounted ? (p.action === 'sit_floor' ? 6.5 : 7) : (isRidingSwan ? -3 + swanBob : (isMounted ? -10 + gallopBob : bob))) - elevOffset;
    const isK4C = p.model === 'k4c';
    let isK2 = !isK4C && (p.model === 'karakter_2' || (isSelf && typeof myAvatar !== 'undefined' && myAvatar && myAvatar.model === 'karakter_2') || (p.outfit === 'outfit_k2_cat' || p.outfit === 'outfits_outfit_k2_cat'));
    let costumeId = p.costume || (p.outfit && p.outfit.startsWith('costume_') ? p.outfit : null);
    let isZombieCostumeActive = (typeof ZombieCostumeRenderer !== 'undefined' && ZombieCostumeRenderer.isCostume(costumeId));
    let isCostumeActive = isZombieCostumeActive || (typeof AnimalCostumeRenderer !== 'undefined' && AnimalCostumeRenderer.isCostume(costumeId));

    let isDancing = (p.action === 'dance');
    let isK2Pre = isK4C || (p.model === 'karakter_2' || (isSelf && typeof myAvatar !== 'undefined' && myAvatar && myAvatar.model === 'karakter_2'));
    let danceTilt = (isDancing && !isK2Pre) ? Math.sin(Date.now() / 140) * 0.15 : 0;

    ctx.save();

    // --- ZEUS'UN YILDIRIMI: ÇARPILMA (İSKELET) & KÜL OLMA (KÜL YIĞINI) ---
    const isShocked = !!(p.isElectrocuted);
    const isAshed = !!(p.isAshed || (p.ashedUntil && p.ashedUntil > Date.now()));
    if (isShocked && typeof ZeusLightningEngine !== 'undefined') {
        ZeusLightningEngine.drawElectrocutedSkeleton(ctx, pX, pY, p);
        ctx.restore();
        return;
    }
    if (isAshed && typeof ZeusLightningEngine !== 'undefined') {
        ZeusLightningEngine.drawAshPile(ctx, pX, pY, p);
        ctx.restore();
        return;
    }

    if (isDancing && !isK2Pre) {
        ctx.translate(pX, pY);
        ctx.rotate(danceTilt);
        ctx.translate(-pX, -pY);
    }

    let isWearingInvisCostume = !!(p.outfit === 'costume_invisibility' || p.outfit === 'outfit_invisibility' || p.costume === 'costume_invisibility');
    let isInvisible = !!isWearingInvisCostume;
    let pushedAlpha = false;

    if (isInvisible) {
        if (!isSelf) {
            // BAŞKA OYUNCULAR İÇİN: Karakter ve gölgesi %100 silinir (0% opaklık).
            // ANCAK: Görünmez olan kişi konuştuğunda konuşma baloncuğu tam yerinde görünür!
            if (typeof activeChatBubbles !== 'undefined' && activeChatBubbles[id] && activeChatBubbles[id].length > 0) {
                ctx.save();
                ctx.globalAlpha = 1.0;
                drawPlayerChatBubblesHelper(ctx, id, pX, pY - 60);
                ctx.restore();
            }
            ctx.restore();
            return;
        }
        // GÖRÜNMEZLİK KOSTÜMÜNÜ GİYEN KİŞİ KENDİSİNİ SİLÜET OLARAK GÖRÜR:
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.shadowColor = "rgba(56, 189, 248, 0.85)";
        ctx.shadowBlur = 10;
        pushedAlpha = true;
    }

    // K2 and animal costumes draw their own ground shadows alongside their models.
    if (!isInvisible && !isRidingSwan && !isMounted && !isK2 && !isK4C && !isCostumeActive) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.beginPath();
        ctx.ellipse(pX, pY + (isSitting ? 16 : 22), isSitting ? 14 : 12, isSitting ? 5.5 : 5, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Klasik Model (K1) Sokak Kaykayı Ulaşım Aracı
    if (!isInvisible && !isRidingSwan && !isMounted && !isK2 && !isK4C && !isSitting && p.heldItem === 'k2_skateboard' && typeof Karakter2Renderer !== 'undefined' && typeof Karakter2Renderer.drawSkateboard === 'function') {
        // 'facing' bu fonksiyonda daha aşağıda tanımlanıyor; burada kendi yönünü hesapla
        const boardFacing = normalize8WayFacing(isSelf && typeof myFacing !== 'undefined' ? myFacing : (p.facing || 'down'));
        ctx.save();
        ctx.translate(pX, pY + 3.0);
        Karakter2Renderer.drawSkateboard(ctx, boardFacing, isMoving, Date.now(), !!p.isSprinting, (boardFacing === 'left' || boardFacing === 'down-left' || boardFacing === 'up-left'));
        ctx.restore();
    }

    const model = 'classic_2';
    let rawFacing = isSelf ? (typeof myFacing !== 'undefined' ? myFacing : (p.facing || 'down')) : (p.facing || 'down');
    let facing = normalize8WayFacing(rawFacing);
    let isFemale = isFemaleAvatar(p, p.color, p.hat, p.shoes);

    // BİNEK ATI - Katman 1: Gövde, Arka Bacaklar, Kuyruk ve Eyer (Karakterin arkasında çizilir)
    if (isMounted && typeof HorseMountRenderer !== 'undefined') {
        drawAvatarFarLegMounted(ctx, pX, pY, p, facing, legSwing);

        ctx.save();
        ctx.translate(pX, p.y + 12);
        ctx.scale(1.15, 1.15);
        if (!isInvisible) {
            HorseMountRenderer.drawGroundShadow(ctx, isMoving, playerWalkCycle, facing);
        }
        HorseMountRenderer.drawHorseBase(ctx, facing, isMoving, playerWalkCycle);
        ctx.restore();
    }

    // Kuğu Deniz Bisikleti - Katman 1: Tekne Tabanı, Su Dalgaları ve Koltuklar
    if (isRidingSwan && typeof SwanBoatRenderer !== 'undefined') {
        ctx.save();
        ctx.translate(pX, p.y + 6 + swanBob);
        ctx.scale(1.15, 1.15);
        if (inWater) {
            SwanBoatRenderer.drawWaterEffects(ctx, isMoving, Date.now());
        } else if (!isInvisible) {
            SwanBoatRenderer.drawGroundShadow(ctx);
        }
        SwanBoatRenderer.drawBoatBase(ctx, facing, isMoving, Date.now());
        ctx.restore();
    }

    if (isZombieCostumeActive) {
        ZombieCostumeRenderer.draw(ctx, pX, pY, p, facing, isSitting, isMoving, playerWalkCycle, false);
    } else if (isCostumeActive) {
        AnimalCostumeRenderer.draw(ctx, pX, pY, p, facing, isSitting, isMoving, playerWalkCycle, false);
    } else if (isK2 && typeof Karakter2Renderer !== 'undefined') {
        if (!p.id && id) p.id = id;
        Karakter2Renderer.draw(ctx, pX, pY, p, facing, isSitting, legSwing, playerWalkCycle, isMoving, false, isMounted ? 'near' : 'all');
    } else {
        drawClassic2Avatar(ctx, pX, pY, p, facing, isSitting, legSwing, playerWalkCycle, isMoving, false, isMounted ? 'near' : 'all');
    }

    // Anonim Maske (Gizli Kimlik Maskesi Çizimi - 8 Açılı 2.5D İzometrik)
    let isAnon = (p.anonMaskExpiresAt && p.anonMaskExpiresAt > Date.now());
    if (isAnon && !isCostumeActive && typeof drawIsometricAnonMask === 'function') {
        drawIsometricAnonMask(ctx, pX, pY, facing, isK2, p);
    }

    if (pushedAlpha) {
        ctx.restore();
    }

    // 7. Elde Taşınan Eşyalar & Balık Tutma
    if (p.isFishing) {
        ctx.save();
        let rodDirX = (facing === 'left' || facing === 'down-left' || facing === 'up-left') ? -1 : 1;
        let fishHandX = pX + rodDirX * 10;
        let fishHandY = pY + 2;
        let rodBend = Math.sin(Date.now() / 240) * 2;
        let tipX = fishHandX + rodDirX * 26;
        let tipY = fishHandY - 18 + rodBend;

        ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fishHandX, fishHandY);
        ctx.quadraticCurveTo(fishHandX + rodDirX * 13, fishHandY - 14, tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(fishHandX + rodDirX * 4, fishHandY, 3, 0, Math.PI * 2); ctx.fill();

        let floatTargetX = tipX + rodDirX * 16;
        let floatTargetY = tipY + 40;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(floatTargetX, floatTargetY); ctx.stroke();

        let bobberAnim = Math.sin(Date.now() / 180) * 2;
        ctx.fillStyle = "#ef4444";
        ctx.beginPath(); ctx.arc(floatTargetX, floatTargetY + bobberAnim, 3.5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(floatTargetX, floatTargetY + bobberAnim, 3.5, 0, Math.PI); ctx.fill();

        let rippleR = ((Date.now() / 35) % 14) + 2;
        let rippleAlpha = 1 - (rippleR / 16);
        ctx.strokeStyle = `rgba(255, 255, 255, ${rippleAlpha * 0.7})`; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(floatTargetX, floatTargetY + 3, rippleR, rippleR * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    } else {
        if (!isK2 && !isK4C && p && p.model && p.model !== 'classic_2') {
            let activeHeld = p.heldItem || (p.hasTea ? 'cay' : 'none');
            _safeDrawHeldItem(ctx, pX, pY, activeHeld, false, facing, false, 'classic', p);
        }
    }

    // Karakter 1 (Klasik) için eski overlay emotelar (Karakter 2 kendi eklemli kollarıyla yapar!)
    if (!isK2 && !isK4C) {
        // 8. El Sallama Animasyonu
        if (p.action === 'wave') {
            let waveArmAngle = Math.sin(Date.now() / 90) * 0.4 - 0.7;
            ctx.save();
            ctx.translate(pX + 10, pY - 5);
            ctx.rotate(waveArmAngle);
            ctx.fillStyle = p.color;
            ctx.fillRect(0, -12, 4, 12);
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(2, -14, 3, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // 9. Alkış Animasyonu
        if (p.action === 'clap') {
            let clapOffset = Math.abs(Math.sin(Date.now() / 80)) * 4;
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(pX - 4 + clapOffset, pY + 2, 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(pX + 4 - clapOffset, pY + 2, 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.font = "10px sans-serif";
            ctx.fillText("✨", pX + 8, pY);
        }

        // 10. Dans Eden Nota Simgeleri
        if (isDancing) {
            let noteY = pY - 44 - ((Date.now() / 50) % 12);
            ctx.fillStyle = "#ec4899";
            ctx.font = "bold 12px sans-serif";
            ctx.fillText("♪ ♫", pX + 10, noteY);
        }

        // 10.5 AFK / Uyuklama Süzülen Zzz Efekti 💤
        if (p.action === 'afk') {
            if (typeof Karakter2Renderer !== 'undefined' && typeof Karakter2Renderer.drawAfkSleepBubbles === 'function') {
                Karakter2Renderer.drawAfkSleepBubbles(ctx, pX, pY);
            }
        }
    }

    ctx.restore();

    // 10.0 BİNEK ATI - Katman 2: Baş, Boyun, Kulaklar, Yele, Dizginler ve Üzengi (Karakterin önünde çizilir)
    if (p.hasHorse && typeof HorseMountRenderer !== 'undefined') {
        ctx.save();
        ctx.translate(pX, p.y + 12);
        ctx.scale(1.15, 1.15);
        HorseMountRenderer.drawHorseFront(ctx, facing, isMoving, playerWalkCycle);
        ctx.restore();
    }

    // 10.1 KUĞU DENİZ BİSİKLETİ (ÖN KATMAN: Kuğu Boynu, Gaga, Direksiyon ve Ön Pruva)
    if (isRidingSwan && typeof SwanBoatRenderer !== 'undefined') {
        ctx.save();
        ctx.translate(pX, p.y + 6 + swanBob);
        ctx.scale(1.15, 1.15);
        SwanBoatRenderer.drawBoatFront(ctx, facing, isMoving, Date.now());
        ctx.restore();
    }

    // 10.2 NARGİLE DUMAN EFEKTİ
    if (p.heldItem === 'nargile' || (typeof currentRoom !== 'undefined' && currentRoom === 'nargile_cafe')) {
        let smokeTime = Date.now();
        for (let i = 0; i < 3; i++) {
            let offsetTime = (smokeTime / 450 + i * 2) % 6;
            let smokeAlpha = Math.max(0, 1 - (offsetTime / 6));
            let smokeY = pY - 28 - (offsetTime * 8);
            let smokeX = pX + Math.sin(offsetTime * 1.5 + i) * 6;
            let smokeR = 3 + offsetTime * 2.2;

            ctx.fillStyle = `rgba(240, 240, 255, ${smokeAlpha * 0.45})`;
            ctx.beginPath(); ctx.arc(smokeX, smokeY, smokeR, 0, Math.PI * 2); ctx.fill();
        }
    }

    // 11. OYUNCU İSMİ ROZETİ (Offscreen Sprite Önbellekli - Her Karede measureText/shadowBlur Maliyetini Sıfırlar)
    const isAnonNick = !!(p.anonMaskExpiresAt && p.anonMaskExpiresAt > Date.now());
    const isNeonRed = !!(p.neonRedNickExpiresAt && p.neonRedNickExpiresAt > Date.now());
    const isJammed = !!(p.jammerExpiresAt && p.jammerExpiresAt > Date.now());

    let effDisplayName = isAnonNick ? "???" : (p.name || '');
    let finalDisplayName = (isInvisible && isSelf) ? (effDisplayName + " (Görünmez)") : effDisplayName;
    const sharpScale = (window.SharpCanvas && typeof window.SharpCanvas.scale === 'function') ? window.SharpCanvas.scale() : 1;
    let npKey = `${finalDisplayName}|${isNeonRed ? 1 : 0}|${isSelf ? 1 : 0}|${sharpScale}`;

    if (!p._nameplateCache || p._nameplateCache.key !== npKey) {
        const rawNp = (p._nameplateCache && p._nameplateCache.canvas) || document.createElement('canvas');
        const npCanvas = (rawNp._sharp || !window.SharpCanvas || typeof window.SharpCanvas.wrap !== 'function')
            ? rawNp
            : window.SharpCanvas.wrap(rawNp);
        const npCtx = npCanvas.getContext('2d');
        npCtx.font = "bold 11px sans-serif";
        const measuredW = Math.ceil(npCtx.measureText(finalDisplayName).width);
        const padX = 12;
        const padY = 6;
        const boxW = measuredW + 12;
        const boxH = 16;
        npCanvas.width = boxW + padX * 2;
        npCanvas.height = boxH + padY * 2;

        npCtx.font = "bold 11px sans-serif";
        npCtx.fillStyle = "rgba(15, 23, 42, 0.75)";
        npCtx.beginPath();
        npCtx.roundRect(padX, padY, boxW, boxH, 6);
        npCtx.fill();

        if (isNeonRed) {
            npCtx.strokeStyle = "#ff1744";
            npCtx.lineWidth = 1.5;
            npCtx.stroke();
            npCtx.fillStyle = "#ff1744";
            npCtx.shadowColor = "#ff1744";
            npCtx.shadowBlur = 9;
        } else {
            npCtx.fillStyle = isSelf ? "#38bdf8" : "#ffffff";
        }
        npCtx.textAlign = "center";
        npCtx.fillText(finalDisplayName, padX + boxW / 2, padY + 12);

        p._nameplateCache = {
            key: npKey,
            canvas: npCanvas,
            nameWidth: measuredW,
            padX,
            padY
        };
    }

    let nameWidth = p._nameplateCache.nameWidth;
    let costumeOffset = 0;
    if (isZombieCostumeActive && typeof ZombieCostumeRenderer !== 'undefined') {
        costumeOffset = ZombieCostumeRenderer.getNameTagOffset(costumeId);
    } else if (isCostumeActive && typeof AnimalCostumeRenderer !== 'undefined') {
        costumeOffset = AnimalCostumeRenderer.getNameTagOffset(costumeId, p, isMoving);
    }
    let nameBoxY;
    if (isK4C && !isCostumeActive && p && p._lastAnchors && p._lastAnchors.nameTag) {
        nameBoxY = Math.round(p._lastAnchors.nameTag.y - 16) + costumeOffset;
    } else {
        nameBoxY = (isK2 ? (pY - 55) : (pY - 50)) + costumeOffset;
    }
    let nameTextY = nameBoxY + 12;

    ctx.drawImage(
        p._nameplateCache.canvas,
        Math.round(pX - p._nameplateCache.canvas.width / 2),
        Math.round(nameBoxY - p._nameplateCache.padY)
    );

    // Sinyal Yok (Jammer) Rozeti
    if (isJammed) {
        let jammerPulse = Math.sin(Date.now() / 180) * 1.5;
        let jTagY = nameBoxY - 18 + jammerPulse;
        let jText = "📡❌ Sinyal Yok";
        ctx.save();
        ctx.font = "bold 9.5px sans-serif";
        if (!window._jammerBadgeWidth) {
            window._jammerBadgeWidth = ctx.measureText(jText).width + 10;
        }
        let jW = window._jammerBadgeWidth;
        ctx.fillStyle = "rgba(185, 28, 28, 0.92)";
        ctx.beginPath();
        ctx.roundRect(pX - jW / 2, jTagY, jW, 15, 5);
        ctx.fill();
        ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
        ctx.fillText(jText, pX, jTagY + 11);
        ctx.restore();
    }

    // 11.1 Oturma İpucu (Kullanıcı talebiyle kaldırıldı - [E] tuşu veya tıklama çalışmaya devam eder)

    // 11.2 Canlı Sesli Konuşma Göstergesi
    if (p.isSpeaking) {
        ctx.save();
        ctx.strokeStyle = "#10b981"; ctx.lineWidth = 2.5;
        ctx.beginPath();
        let pulseRadius = 24 + Math.sin(Date.now() / 150) * 3;
        ctx.arc(pX, pY - 14, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = "12px sans-serif";
        ctx.fillText("🎙️", pX + nameWidth / 2 + 12, nameTextY);
        ctx.restore();
    }

    // 12. Konuşma Baloncukları
    drawPlayerChatBubblesHelper(ctx, id, pX, nameBoxY - 10);

    // 13. Hızlı Emoji Tepkileri
    if (typeof activePlayerEmojis !== 'undefined' && activePlayerEmojis[id]) {
        let emojiData = activePlayerEmojis[id];
        let elapsed = Date.now() - emojiData.start;
        if (elapsed < 3000) {
            let progress = elapsed / 3000;
            let alpha = progress > 0.7 ? 1 - ((progress - 0.7) / 0.3) : 1;
            let floatY = (nameBoxY - 12) - (progress * 28);
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
            ctx.beginPath();
            ctx.arc(pX, floatY, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1.5; ctx.stroke();
            ctx.font = "18px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(emojiData.emoji, pX, floatY + 1);
            ctx.restore();
        } else {
            delete activePlayerEmojis[id];
        }
    }
}

// --- 14. 8 AÇILI 2.5D İZOMETRİK GİZLİ KİMLİK MASKESİ ÇİZİM MOTORU ---
function drawIsometricAnonMask(ctx, pX, pY, facing, isK2, p) {
    if (!ctx) return;
    facing = (typeof normalize8WayFacing === 'function') ? normalize8WayFacing(facing || 'down') : (facing || 'down');
    
    // Kafa merkez koordinatları (Evrensel Soket Çapası → K2 → K1 dikey anatomisi)
    let headCenterY, headCenterX;
    if (p && p.model === 'k4c' && p._lastAnchors && p._lastAnchors.headCenter) {
        headCenterX = p._lastAnchors.headCenter.x;
        headCenterY = p._lastAnchors.headCenter.y;
    } else {
        headCenterY = isK2 ? (pY - 24) : (pY - 20);
        headCenterX = pX;
        // Oturma veya yürüme kafa salınımı telafisi
        if (p && p.isSitting) {
            headCenterY += isK2 ? 5 : 4;
        } else if (p && p.isMoving && typeof playerWalkCycle !== 'undefined') {
            headCenterY += Math.sin(playerWalkCycle) * 1.2;
        }
    }

    ctx.save();
    
    // Malzeme ve Renk Paleti
    const maskObsidian = "#09090b";
    const maskBorder = "#3f3f46";
    const strapLeather = "#18181b";
    const strapBorder = "#27272a";
    const buckleSilver = "#cbd5e1";
    const buckleShadow = "#64748b";
    const eyeCutoutBg = "#020617";
    const specularWhite = "rgba(255, 255, 255, 0.92)";

    const mX = headCenterX;
    const mY = headCenterY;

    if (facing === 'down') {
        // --- 1. ÖN (DOWN) - Klasik Venedik / Kara Domino Maske ---
        // Şakaklardan arkaya doğru uzanan deri bağ uçları
        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX - 9.5, mY - 3, 2, 2.5);
        ctx.fillRect(mX + 7.5, mY - 3, 2, 2.5);

        // Ana Maske Gövdesi (Kavisli obsidian gövde)
        ctx.fillStyle = maskObsidian;
        ctx.strokeStyle = maskBorder;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(mX - 8.5, mY - 4.5);
        ctx.quadraticCurveTo(mX - 4, mY - 5.5, mX, mY - 2.5);
        ctx.quadraticCurveTo(mX + 4, mY - 5.5, mX + 8.5, mY - 4.5);
        ctx.quadraticCurveTo(mX + 8.5, mY + 2.5, mX + 5, mY + 3.5);
        ctx.quadraticCurveTo(mX + 1.5, mY + 0.8, mX, mY + 1.8);
        ctx.quadraticCurveTo(mX - 1.5, mY + 0.8, mX - 5, mY + 3.5);
        ctx.quadraticCurveTo(mX - 8.5, mY + 2.5, mX - 8.5, mY - 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Üst kaş hattı parıltısı
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(mX - 7.5, mY - 3.8);
        ctx.lineTo(mX - 2, mY - 3);
        ctx.moveTo(mX + 2, mY - 3);
        ctx.lineTo(mX + 7.5, mY - 3.8);
        ctx.stroke();

        // Sol Göz Boşluğu ve Işıltı
        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX - 4.2, mY - 1.2, 2.2, 1.4, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX - 4.8, mY - 1.8, 1.2, 1);

        // Sağ Göz Boşluğu ve Işıltı
        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX + 4.2, mY - 1.2, 2.2, 1.4, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX + 3.8, mY - 1.8, 1.2, 1);

    } else if (facing === 'down-right') {
        // --- 2. ÇAPRAZ ÖN SAĞ (DOWN-RIGHT) - 3/4 İzometrik Perspektif ---
        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX - 7.5, mY - 3, 1.8, 2);

        ctx.fillStyle = maskObsidian;
        ctx.strokeStyle = maskBorder;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(mX - 6.5, mY - 4);
        ctx.quadraticCurveTo(mX - 2, mY - 4.8, mX + 1, mY - 2.5);
        ctx.quadraticCurveTo(mX + 5, mY - 5.5, mX + 9, mY - 3.8);
        ctx.quadraticCurveTo(mX + 9, mY + 2.5, mX + 5.5, mY + 3.5);
        ctx.quadraticCurveTo(mX + 2, mY + 1.2, mX + 0.5, mY + 2);
        ctx.quadraticCurveTo(mX - 3, mY + 1, mX - 5.5, mY + 2.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX + 8, mY - 2.8, 2.5, 2.2);

        // Sol Göz (Perspektif daralması)
        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX - 2.8, mY - 1.2, 1.6, 1.3, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX - 3.2, mY - 1.8, 1, 1);

        // Sağ Göz (Geniş ve net)
        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX + 4.5, mY - 1.2, 2.3, 1.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX + 4.2, mY - 1.8, 1.3, 1);

    } else if (facing === 'down-left') {
        // --- 3. ÇAPRAZ ÖN SOL (DOWN-LEFT) - 3/4 Aynalanmış ---
        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX + 5.7, mY - 3, 1.8, 2);

        ctx.fillStyle = maskObsidian;
        ctx.strokeStyle = maskBorder;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(mX + 6.5, mY - 4);
        ctx.quadraticCurveTo(mX + 2, mY - 4.8, mX - 1, mY - 2.5);
        ctx.quadraticCurveTo(mX - 5, mY - 5.5, mX - 9, mY - 3.8);
        ctx.quadraticCurveTo(mX - 9, mY + 2.5, mX - 5.5, mY + 3.5);
        ctx.quadraticCurveTo(mX - 2, mY + 1.2, mX - 0.5, mY + 2);
        ctx.quadraticCurveTo(mX + 3, mY + 1, mX + 5.5, mY + 2.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX - 10.5, mY - 2.8, 2.5, 2.2);

        // Sağ Göz
        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX + 2.8, mY - 1.2, 1.6, 1.3, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX + 2.2, mY - 1.8, 1, 1);

        // Sol Göz
        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX - 4.5, mY - 1.2, 2.3, 1.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX - 5.5, mY - 1.8, 1.3, 1);

    } else if (facing === 'right') {
        // --- 4. SAĞ PROFİL (RIGHT) ---
        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX - 7, mY - 2.5, 10, 2.4);
        ctx.strokeStyle = strapBorder;
        ctx.strokeRect(mX - 7, mY - 2.5, 10, 2.4);

        // Küçük gümüş toka / perçin
        ctx.fillStyle = buckleSilver;
        ctx.fillRect(mX - 3, mY - 3, 2, 3.4);

        ctx.fillStyle = maskObsidian;
        ctx.strokeStyle = maskBorder;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(mX + 3, mY - 4.5);
        ctx.lineTo(mX + 7.5, mY - 2.5);
        ctx.quadraticCurveTo(mX + 8, mY + 0.5, mX + 6.5, mY + 2.5);
        ctx.lineTo(mX + 3, mY + 3);
        ctx.quadraticCurveTo(mX + 1.5, mY - 0.5, mX + 3, mY - 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX + 4.8, mY - 1, 1.8, 1.2, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX + 4.5, mY - 1.6, 1.1, 0.9);

    } else if (facing === 'left') {
        // --- 5. SOL PROFİL (LEFT) ---
        ctx.fillStyle = strapLeather;
        ctx.fillRect(mX - 3, mY - 2.5, 10, 2.4);
        ctx.strokeStyle = strapBorder;
        ctx.strokeRect(mX - 3, mY - 2.5, 10, 2.4);

        ctx.fillStyle = buckleSilver;
        ctx.fillRect(mX + 1, mY - 3, 2, 3.4);

        ctx.fillStyle = maskObsidian;
        ctx.strokeStyle = maskBorder;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(mX - 3, mY - 4.5);
        ctx.lineTo(mX - 7.5, mY - 2.5);
        ctx.quadraticCurveTo(mX - 8, mY + 0.5, mX - 6.5, mY + 2.5);
        ctx.lineTo(mX - 3, mY + 3);
        ctx.quadraticCurveTo(mX - 1.5, mY - 0.5, mX - 3, mY - 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = eyeCutoutBg;
        ctx.beginPath();
        ctx.ellipse(mX - 4.8, mY - 1, 1.8, 1.2, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = specularWhite;
        ctx.fillRect(mX - 5.6, mY - 1.6, 1.1, 0.9);

    } else if (facing === 'up-right') {
        // --- 6. ÇAPRAZ ARKA SAĞ (UP-RIGHT) ---
        ctx.fillStyle = maskObsidian;
        ctx.beginPath();
        ctx.moveTo(mX + 6.5, mY - 2.5);
        ctx.lineTo(mX + 7.8, mY - 1);
        ctx.lineTo(mX + 6.8, mY + 1.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = strapLeather;
        ctx.strokeStyle = strapBorder;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(mX - 6, mY - 1.5);
        ctx.lineTo(mX + 6.8, mY - 2.8);
        ctx.lineTo(mX + 6.8, mY - 0.4);
        ctx.lineTo(mX - 6, mY + 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Gümüş Toka
        ctx.fillStyle = buckleSilver;
        ctx.fillRect(mX - 1, mY - 2.8, 3, 3.8);
        ctx.fillStyle = buckleShadow;
        ctx.fillRect(mX, mY - 1.8, 1, 1.8);

    } else if (facing === 'up-left') {
        // --- 7. ÇAPRAZ ARKA SOL (UP-LEFT) ---
        ctx.fillStyle = maskObsidian;
        ctx.beginPath();
        ctx.moveTo(mX - 6.5, mY - 2.5);
        ctx.lineTo(mX - 7.8, mY - 1);
        ctx.lineTo(mX - 6.8, mY + 1.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = strapLeather;
        ctx.strokeStyle = strapBorder;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(mX + 6, mY - 1.5);
        ctx.lineTo(mX - 6.8, mY - 2.8);
        ctx.lineTo(mX - 6.8, mY - 0.4);
        ctx.lineTo(mX + 6, mY + 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Gümüş Toka
        ctx.fillStyle = buckleSilver;
        ctx.fillRect(mX - 2, mY - 2.8, 3, 3.8);
        ctx.fillStyle = buckleShadow;
        ctx.fillRect(mX - 1, mY - 1.8, 1, 1.8);

    } else if (facing === 'up') {
        // --- 8. TAM ARKA (UP) - Sırttan Görünüm ---
        ctx.fillStyle = strapLeather;
        ctx.strokeStyle = strapBorder;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(mX - 8, mY - 2.2, 16, 2.6, 1);
        ctx.fill();
        ctx.stroke();

        // Dikiş çizgisi detayı
        ctx.fillStyle = "#3f3f46";
        ctx.fillRect(mX - 6, mY - 2.6, 2, 0.5);
        ctx.fillRect(mX + 4, mY - 2.6, 2, 0.5);

        // Ortada Çelik / Gümüş Ayar Tokası
        ctx.fillStyle = buckleSilver;
        ctx.fillRect(mX - 2.2, mY - 3.4, 4.4, 5);
        ctx.fillStyle = buckleShadow;
        ctx.fillRect(mX - 1, mY - 2.2, 2, 2.6);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(mX - 0.4, mY - 2.2, 0.8, 2.6);
    }

    ctx.restore();
}
window.drawIsometricAnonMask = drawIsometricAnonMask;
window.drawAnimatedPlayer = drawAnimatedPlayer;
