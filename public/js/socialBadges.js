// public/js/socialBadges.js - Profil Rozet Sistemi, Concept A Seviye Rozeti, Motto/Mood ve Rozet Seviye Atlama
// (social.js dosyasından ayrıştırılmıştır)

// --- ROZET SEVİYE SİSTEMİ (12 YUVALI KARE IZGARA & 1 - 10 SEVİYE SİSTEMİ) ---

// 1. Masa ve Mini Oyunlar 10 Seviye Eşikleri (Batak, Okey, Tavla, Bilardo, Satranç, Amiral Battı, XOX, Balık, Standup, Ganyan, Madencilik)
// 1. Oyuncu Rozeti & Mini Oyunlar Seviye Cetveli
// Lv.1: 1-10 El, Lv.2: 11-25 El, Lv.3: 26-50 El, Lv.4: 51-100 El, Lv.5: 101-250 El,
// Lv.6: 251-500 El (Bronz), Lv.7: 501-1000 El (Gümüş), Lv.8: 1001-1500 El (Altın),
// Lv.9: 1000-1499 El (Elmas), Lv.10: 1500+ El (Siyah Parlar / Max Tier)
const UNIVERSAL_GAME_THRESHOLDS = [
    { level: 1, min: 1, max: 9, title: "Acemi", glowClass: "", unit: "El" },
    { level: 2, min: 10, max: 24, title: "Masa yancısı", glowClass: "", unit: "El" },
    { level: 3, min: 25, max: 49, title: "Kıdemli", glowClass: "", unit: "El" },
    { level: 4, min: 50, max: 99, title: "Uzman", glowClass: "", unit: "El" },
    { level: 5, min: 100, max: 199, title: "Usta", glowClass: "", unit: "El" },
    { level: 6, min: 200, max: 349, title: "Büyük Usta", glowClass: "badge-glow-bronze", auraName: "🥉 Bronz Parlar (Metalik)", unit: "El" },
    { level: 7, min: 350, max: 599, title: "Racon Kesici", glowClass: "badge-glow-silver", auraName: "🥈 Gümüş Parlar (Parlak Gümüş)", unit: "El" },
    { level: 8, min: 600, max: 999, title: "Şampiyon", glowClass: "badge-glow-gold", auraName: "🥇 Altın Parlar (Gold)", unit: "El" },
    { level: 9, min: 1000, max: 1499, title: "Hükümdar", glowClass: "badge-glow-diamond", auraName: "💎 Elmas Parlar (Pırlanta)", unit: "El" },
    { level: 10, min: 1500, max: 999999, title: "Oyunbaz", glowClass: "badge-glow-black", auraName: "🖤 Siyah Parlar (Max Tier / Obsidyen)", unit: "El" }
];

// 2. Metaverse Sakini (Kıdem / Gün Sayısı) Eşikleri
const SENIORITY_THRESHOLDS = [
    { level: 1, min: 1, max: 3, title: "Yeni Sakin", glowClass: "", unit: "Gün" },
    { level: 2, min: 4, max: 7, title: "1 Haftalık", glowClass: "", unit: "Gün" },
    { level: 3, min: 8, max: 14, title: "2 Haftalık", glowClass: "", unit: "Gün" },
    { level: 4, min: 15, max: 30, title: "1 Aylık", glowClass: "", unit: "Gün" },
    { level: 5, min: 31, max: 60, title: "2 Aylık", glowClass: "", unit: "Gün" },
    { level: 6, min: 61, max: 90, title: "3 Aylık", glowClass: "badge-glow-bronze", auraName: "🥉 Bronz Parlar", unit: "Gün" },
    { level: 7, min: 91, max: 180, title: "Kıdemli Sakin", glowClass: "badge-glow-silver", auraName: "🥈 Gümüş Parlar", unit: "Gün" },
    { level: 8, min: 181, max: 270, title: "Vatandaş", glowClass: "badge-glow-gold", auraName: "🥇 Altın Parlar", unit: "Gün" },
    { level: 9, min: 271, max: 365, title: "Onursal Sakin", glowClass: "badge-glow-diamond", auraName: "💎 Elmas Parlar", unit: "Gün" },
    { level: 10, min: 366, max: 999999, title: "Metaverse Kurucusu", glowClass: "badge-glow-black", auraName: "🖤 Siyah Parlar (Max Tier)", unit: "Gün" }
];

// 10 Kademeli Rozet Sistemi Konfigürasyonu
const PROFILE_BADGES_CONFIG = [
    { id: 'gamer', name: 'Oyunbaz', shortName: 'Oyunbaz', icon: '🎮', unit: 'El', statKey: 'gamerGamesCount' },
    { id: 'botanic', name: 'Botanik Rozeti', shortName: 'Botanik', icon: '🌿', unit: 'Hasat', statKey: 'botanicHarvestCount' },
    { id: 'fishing', name: 'Balıkçılık', shortName: 'Balıkçılık', icon: '🎣', unit: 'Balık', statKey: 'fishCaughtCount' },
    { id: 'mining', name: 'Madencilik', shortName: 'Madencilik', icon: '⛏️', unit: 'Kaya', statKey: 'minedRocksCount' },
    { id: 'resident', name: 'Metaverse Sakini', shortName: 'Sakin', icon: '⭐', unit: 'XP', type: 'level', statKey: 'currentProgress' }
];

function getProfileBadgeTier(count, type, customUnit = null) {
    if (typeof window !== 'undefined' && typeof window.calculateUniversalBadgeTier === 'function' && window.calculateUniversalBadgeTier !== getProfileBadgeTier && window.BADGE_TIERS) {
        return window.calculateUniversalBadgeTier(count, type, customUnit, false);
    }
    count = Number(count) || 0;
    let tiers = UNIVERSAL_GAME_THRESHOLDS;
    let unit = customUnit || (type === 'seniority' ? "Gün" : "El");
    if (type === 'seniority') {
        tiers = SENIORITY_THRESHOLDS;
    }

    if (count <= 0) {
        return {
            level: 0,
            levelTag: "🔒",
            title: "Henüz Kazanılmadı",
            tierDesc: "Kilitli",
            countText: "0 / " + tiers[0].max,
            currentCount: 0,
            targetCount: tiers[0].min,
            progressPct: 0,
            glowClass: "",
            icon: "",
            auraName: "",
            isLocked: true,
            nextGoalText: "Seviye 1 için 1 " + unit + " gerekli"
        };
    }

    // Seviye 1 - 9
    for (let i = 0; i < tiers.length - 1; i++) {
        const t = tiers[i];
        if (count <= t.max) {
            const range = t.max - (t.min - 1);
            const currentInTier = count - (t.min - 1);
            const pct = Math.min(100, Math.max(0, Math.round((currentInTier / range) * 100)));
            const nextTier = tiers[i + 1];
            const neededForNext = (t.max - count + 1);
            return {
                level: t.level,
                levelTag: "Lv. " + t.level,
                title: t.title,
                tierDesc: t.title + " (Lv. " + t.level + ")",
                countText: count + " / " + t.max,
                currentCount: count,
                targetCount: t.max,
                progressPct: pct,
                glowClass: t.glowClass || "",
                auraName: t.auraName || "",
                isLocked: false,
                nextGoalText: "Seviye " + nextTier.level + " (" + nextTier.title + ") için " + neededForNext + " " + unit + " kaldı"
            };
        }
    }

    // Seviye 10 (Maksimum Seviye - Siyah Parlar / Max Tier)
    const maxTier = tiers[tiers.length - 1];
    return {
        level: maxTier.level,
        levelTag: "Lv. 10",
        title: maxTier.title,
        tierDesc: maxTier.title + " (Lv. 10)",
        countText: "Maksimum Seviye",
        currentCount: count,
        targetCount: maxTier.min,
        progressPct: 100,
        glowClass: maxTier.glowClass || "badge-glow-black",
        auraName: maxTier.auraName || "🖤 Siyah Parlar (Max Tier)",
        isLocked: false,
        nextGoalText: "👑 Maksimum Seviyeye Ulaşıldı!"
    };
}

let cachedCurrentBadgeDataList = [];
let activeSelectedBadgeIndex = 0;

function updateProfileMottoUI(mottoText, isSelf) {
    const mottoEl = document.getElementById('interactionPlayerMottoText');
    const editBtn = document.getElementById('editMottoBtn');
    const container = document.getElementById('interactionMottoContainer');

    if (mottoEl) {
        if (mottoText && mottoText.trim()) {
            mottoEl.innerText = '“' + mottoText.trim() + '”';
            mottoEl.style.color = '#1e293b';
        } else {
            mottoEl.innerText = isSelf ? 'Durum sözü eklemek için tıkla...' : 'Henüz bir durum sözü yazılmadı.';
            mottoEl.style.color = '#94a3b8';
        }
    }
    if (editBtn) {
        editBtn.style.display = isSelf ? 'inline-flex' : 'none';
    }
    if (container) {
        if (isSelf) {
            container.style.cursor = 'pointer';
            container.onclick = (e) => {
                if (e.target.id !== 'editMottoBtn') openEditMottoModal();
            };
        } else {
            container.style.cursor = 'default';
            container.onclick = null;
        }
    }
}
window.updateProfileMottoUI = updateProfileMottoUI;

// 10 Farklı Ruh Hali (5 Çift) Konfigürasyonu - Emojisiz & Sade
const PLAYER_MOODS_CONFIG = {
    happy: { id: 'happy', label: 'Mutlu' },
    chill: { id: 'chill', label: 'Keyifli' },
    excited: { id: 'excited', label: 'Heyecanlı' },
    party: { id: 'party', label: 'Parti Modunda' },
    love: { id: 'love', label: 'Aşık' },
    tense: { id: 'tense', label: 'Gergin' },
    sad: { id: 'sad', label: 'Üzgün' },
    sleepy: { id: 'sleepy', label: 'Uykulu' },
    tired: { id: 'tired', label: 'Yorgun' },
    none: { id: 'none', label: '' }
};
window.PLAYER_MOODS_CONFIG = PLAYER_MOODS_CONFIG;

function updateProfileMoodUI(moodId, isSelf) {
    const config = PLAYER_MOODS_CONFIG[moodId] || PLAYER_MOODS_CONFIG.none;
    const labelEl = document.getElementById('interactionMoodLabel');
    const changeBtn = document.getElementById('changeMoodBtn');
    const container = document.getElementById('interactionMoodContainer');

    const isNone = (!moodId || moodId === 'none' || !config.label);

    if (labelEl) {
        labelEl.innerText = isNone ? '' : config.label;
        labelEl.style.color = '#1e293b';
        labelEl.style.fontWeight = '800';
    }

    if (changeBtn) {
        changeBtn.style.display = isSelf ? 'inline-flex' : 'none';
    }

    if (container) {
        if (isSelf) {
            container.style.cursor = 'pointer';
            container.title = isNone ? 'Ruh halinizi belirlemek için tıklayın' : 'Ruh halinizi değiştirmek için tıklayın';
            container.style.display = 'flex';
        } else {
            container.style.cursor = 'default';
            container.title = isNone ? '' : ('Oyuncunun Ruh Hali: ' + config.label);
            container.style.display = 'flex';
        }
    }
}
window.updateProfileMoodUI = updateProfileMoodUI;

function openMoodPickerModal() {
    const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
    const isSelf = (currentInteractingPlayer && currentInteractingPlayer.name && uname && currentInteractingPlayer.name.toLowerCase() === uname.toLowerCase());
    if (!isSelf) return; // Başkasının profilindeyken seçim açılmaz

    const modal = document.getElementById('moodPickerModal');
    if (!modal) return;

    const currentMood = window.myMood || (currentInteractingPlayer && currentInteractingPlayer.player ? currentInteractingPlayer.player.mood : 'none') || 'none';

    document.querySelectorAll('.mood-select-btn').forEach(btn => {
        if (btn.dataset.mood === currentMood) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    modal.style.display = 'flex';
}
window.openMoodPickerModal = openMoodPickerModal;

function closeMoodPickerModal() {
    const modal = document.getElementById('moodPickerModal');
    if (modal) modal.style.display = 'none';
}
window.closeMoodPickerModal = closeMoodPickerModal;

function selectPlayerMood(moodId) {
    if (!PLAYER_MOODS_CONFIG[moodId]) return;

    window.myMood = moodId;
    if (typeof socket !== 'undefined' && socket.connected) {
        socket.emit('updatePlayerMood', { mood: moodId });
    }

    if (currentInteractingPlayer && currentInteractingPlayer.player) {
        currentInteractingPlayer.player.mood = moodId;
    }

    updateProfileMoodUI(moodId, true);
    closeMoodPickerModal();

    const m = PLAYER_MOODS_CONFIG[moodId];
    if (typeof showInGameAlert === 'function') {
        const msg = (moodId === 'none') ? 'Ruh haliniz temizlendi.' : ('Ruh haliniz güncellendi: ' + m.label);
        showInGameAlert(msg, 'Ruh Hali', '✨');
    }
}
window.selectPlayerMood = selectPlayerMood;

function getLevelTitleHelper(level) {
    level = Number(level) || 1;
    if (level >= 100) return 'Yaşayan Efsane';
    if (level >= 86) return 'Duayen';
    if (level >= 61) return 'Şehir Hakimi';
    if (level >= 36) return 'Kıdemli Müdavim';
    if (level >= 16) return 'Esnaf & Zanaatkar';
    return 'Çaylak';
}
window.getLevelTitleHelper = getLevelTitleHelper;

function getConceptALevelBadgeSVG(level, size = 46) {
    level = Math.max(1, Number(level) || 1);
    let tier = 1;
    if (level >= 100) tier = 6;
    else if (level >= 86) tier = 5;
    else if (level >= 61) tier = 4;
    else if (level >= 36) tier = 3;
    else if (level >= 16) tier = 2;
    else tier = 1;

    const strLevel = String(level);
    let fontSize = 21;
    let letterSpacing = "0";
    if (strLevel.length >= 3) {
        fontSize = 15.5;
        letterSpacing = "-0.8";
    } else if (strLevel.length === 2) {
        fontSize = 19;
        letterSpacing = "-0.5";
    }

    const uid = 'c_a_' + tier + '_' + size;
    const laurelLeaves = 
        '<g opacity="0.95">' +
            '<path d="M 8 28 C 4 23, 6 17, 12 15 C 10 19, 11 24, 14 27 Z"/>' +
            '<path d="M 6 36 C 3 31, 6 25, 12 24 C 10 28, 12 33, 15 35 Z"/>' +
            '<path d="M 10 44 C 7 39, 10 34, 16 33 C 14 37, 17 41, 20 43 Z"/>' +
            '<path d="M 46 28 C 50 23, 48 17, 42 15 C 44 19, 43 24, 40 27 Z"/>' +
            '<path d="M 48 36 C 51 31, 48 25, 42 24 C 44 28, 42 33, 39 35 Z"/>' +
            '<path d="M 44 44 C 47 39, 44 34, 38 33 C 40 37, 37 41, 34 43 Z"/>' +
            '<path d="M 22 47 C 25 49, 29 49, 32 47 C 30 44.5, 24 44.5, 22 47 Z"/>' +
        '</g>';

    if (tier === 6) {
        return '<svg viewBox="0 0 54 54" width="' + size + '" height="' + size + '" style="flex-shrink:0; display:block;" class="concept-a-badge-svg tier-6">' +
            '<defs>' +
                '<linearGradient id="rim_' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                    '<stop offset="0%" stop-color="#e9d5ff"/><stop offset="35%" stop-color="#a855f7"/><stop offset="80%" stop-color="#3b0764"/><stop offset="100%" stop-color="#581c87"/>' +
                '</linearGradient>' +
                '<radialGradient id="core_' + uid + '" cx="40%" cy="35%" r="65%">' +
                    '<stop offset="0%" stop-color="#2e1065"/><stop offset="45%" stop-color="#0f051d"/><stop offset="100%" stop-color="#000000"/>' +
                '</radialGradient>' +
            '</defs>' +
            '<g fill="#c084fc">' + laurelLeaves + '</g>' +
            '<path d="M 22 8 L 24 5 L 27 7 L 30 5 L 32 8 Z" fill="#fbbf24" stroke="#78350f" stroke-width="0.5"/>' +
            '<circle cx="27" cy="25" r="18.5" fill="url(#rim_' + uid + ')" stroke="#c084fc" stroke-width="0.9"/>' +
            '<circle cx="27" cy="25" r="16" fill="none" stroke="#f3e8ff" stroke-width="0.7" stroke-dasharray="1.5, 1.2"/>' +
            '<circle cx="27" cy="25" r="14" fill="url(#core_' + uid + ')" stroke="#7e22ce" stroke-width="0.6"/>' +
            '<path d="M 14 23 A 13.5 13.5 0 0 1 39 21 A 14.5 12 0 0 0 14 23 Z" fill="#ffffff" opacity="0.45"/>' +
            '<text x="27" y="32" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#000000" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
            '<text x="27" y="31" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#facc15" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
        '</svg>';
    } else if (tier === 5) {
        return '<svg viewBox="0 0 54 54" width="' + size + '" height="' + size + '" style="flex-shrink:0; display:block;" class="concept-a-badge-svg tier-5">' +
            '<defs>' +
                '<linearGradient id="rim_' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                    '<stop offset="0%" stop-color="#ffffff"/><stop offset="30%" stop-color="#7dd3fc"/><stop offset="70%" stop-color="#0284c7"/><stop offset="100%" stop-color="#e0f2fe"/>' +
                '</linearGradient>' +
                '<radialGradient id="core_' + uid + '" cx="40%" cy="35%" r="65%">' +
                    '<stop offset="0%" stop-color="#f0f9ff"/><stop offset="35%" stop-color="#38bdf8"/><stop offset="85%" stop-color="#0c4a6e"/><stop offset="100%" stop-color="#082f49"/>' +
                '</radialGradient>' +
            '</defs>' +
            '<g fill="#38bdf8">' + laurelLeaves + '</g>' +
            '<polygon points="27,5 28,7 30,8 28,9 27,11 26,9 24,8 26,7" fill="#ffffff"/>' +
            '<circle cx="27" cy="25" r="18.5" fill="url(#rim_' + uid + ')" stroke="#0369a1" stroke-width="0.8"/>' +
            '<circle cx="27" cy="25" r="16" fill="none" stroke="#bae6fd" stroke-width="0.7" stroke-dasharray="1.5, 1.2"/>' +
            '<circle cx="27" cy="25" r="14" fill="url(#core_' + uid + ')" stroke="#0284c7" stroke-width="0.6"/>' +
            '<path d="M 14 23 A 13.5 13.5 0 0 1 39 21 A 14.5 12 0 0 0 14 23 Z" fill="#ffffff" opacity="0.6"/>' +
            '<text x="27" y="32" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#082f49" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
            '<text x="27" y="31" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#e0f2fe" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
        '</svg>';
    } else if (tier === 4) {
        return '<svg viewBox="0 0 54 54" width="' + size + '" height="' + size + '" style="flex-shrink:0; display:block;" class="concept-a-badge-svg tier-4">' +
            '<defs>' +
                '<linearGradient id="rim_' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                    '<stop offset="0%" stop-color="#ffffff"/><stop offset="30%" stop-color="#e2e8f0"/><stop offset="85%" stop-color="#64748b"/><stop offset="100%" stop-color="#f1f5f9"/>' +
                '</linearGradient>' +
                '<radialGradient id="core_' + uid + '" cx="40%" cy="35%" r="65%">' +
                    '<stop offset="0%" stop-color="#ecfdf5"/><stop offset="35%" stop-color="#10b981"/><stop offset="85%" stop-color="#064e3b"/><stop offset="100%" stop-color="#022c22"/>' +
                '</radialGradient>' +
            '</defs>' +
            '<g fill="#10b981">' + laurelLeaves + '</g>' +
            '<circle cx="27" cy="25" r="18.5" fill="url(#rim_' + uid + ')" stroke="#047857" stroke-width="0.8"/>' +
            '<circle cx="27" cy="25" r="16" fill="none" stroke="#a7f3d0" stroke-width="0.7" stroke-dasharray="1.5, 1.2"/>' +
            '<circle cx="27" cy="25" r="14" fill="url(#core_' + uid + ')" stroke="#065f46" stroke-width="0.6"/>' +
            '<path d="M 14 23 A 13.5 13.5 0 0 1 39 21 A 14.5 12 0 0 0 14 23 Z" fill="#ffffff" opacity="0.5"/>' +
            '<text x="27" y="32" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#022c22" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
            '<text x="27" y="31" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#a7f3d0" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
        '</svg>';
    } else if (tier === 3) {
        return '<svg viewBox="0 0 54 54" width="' + size + '" height="' + size + '" style="flex-shrink:0; display:block;" class="concept-a-badge-svg tier-3">' +
            '<defs>' +
                '<linearGradient id="rim_' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                    '<stop offset="0%" stop-color="#fffbeb"/><stop offset="35%" stop-color="#fbbf24"/><stop offset="85%" stop-color="#b45309"/><stop offset="100%" stop-color="#fef08a"/>' +
                '</linearGradient>' +
                '<radialGradient id="core_' + uid + '" cx="40%" cy="35%" r="65%">' +
                    '<stop offset="0%" stop-color="#ffe4e6"/><stop offset="35%" stop-color="#f43f5e"/><stop offset="85%" stop-color="#881337"/><stop offset="100%" stop-color="#4c0519"/>' +
                '</radialGradient>' +
            '</defs>' +
            '<g fill="#eab308">' + laurelLeaves + '</g>' +
            '<circle cx="11" cy="20" r="1.1" fill="#e11d48"/><circle cx="43" cy="20" r="1.1" fill="#e11d48"/>' +
            '<circle cx="27" cy="25" r="18.5" fill="url(#rim_' + uid + ')" stroke="#78350f" stroke-width="0.8"/>' +
            '<circle cx="27" cy="25" r="16" fill="none" stroke="#fef08a" stroke-width="0.7" stroke-dasharray="1.5, 1.2"/>' +
            '<circle cx="27" cy="25" r="14" fill="url(#core_' + uid + ')" stroke="#9f1239" stroke-width="0.6"/>' +
            '<path d="M 14 23 A 13.5 13.5 0 0 1 39 21 A 14.5 12 0 0 0 14 23 Z" fill="#ffffff" opacity="0.45"/>' +
            '<text x="27" y="32" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#4c0519" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
            '<text x="27" y="31" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#fef08a" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
        '</svg>';
    } else if (tier === 2) {
        return '<svg viewBox="0 0 54 54" width="' + size + '" height="' + size + '" style="flex-shrink:0; display:block;" class="concept-a-badge-svg tier-2">' +
            '<defs>' +
                '<linearGradient id="rim_' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                    '<stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#cbd5e1"/><stop offset="85%" stop-color="#64748b"/><stop offset="100%" stop-color="#f8fafc"/>' +
                '</linearGradient>' +
                '<radialGradient id="core_' + uid + '" cx="40%" cy="35%" r="65%">' +
                    '<stop offset="0%" stop-color="#eff6ff"/><stop offset="35%" stop-color="#93c5fd"/><stop offset="85%" stop-color="#1e40af"/><stop offset="100%" stop-color="#0f172a"/>' +
                '</radialGradient>' +
            '</defs>' +
            '<g fill="#94a3b8">' + laurelLeaves + '</g>' +
            '<circle cx="27" cy="25" r="18.5" fill="url(#rim_' + uid + ')" stroke="#334155" stroke-width="0.8"/>' +
            '<circle cx="27" cy="25" r="16" fill="none" stroke="#f1f5f9" stroke-width="0.7" stroke-dasharray="1.5, 1.2"/>' +
            '<circle cx="27" cy="25" r="14" fill="url(#core_' + uid + ')" stroke="#1e3a8a" stroke-width="0.6"/>' +
            '<path d="M 14 23 A 13.5 13.5 0 0 1 39 21 A 14.5 12 0 0 0 14 23 Z" fill="#ffffff" opacity="0.45"/>' +
            '<text x="27" y="32" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#0f172a" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
            '<text x="27" y="31" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#ffffff" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
        '</svg>';
    } else {
        return '<svg viewBox="0 0 54 54" width="' + size + '" height="' + size + '" style="flex-shrink:0; display:block;" class="concept-a-badge-svg tier-1">' +
            '<defs>' +
                '<linearGradient id="rim_' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                    '<stop offset="0%" stop-color="#fef08a"/><stop offset="35%" stop-color="#f59e0b"/><stop offset="85%" stop-color="#b45309"/><stop offset="100%" stop-color="#fef3c7"/>' +
                '</linearGradient>' +
                '<radialGradient id="core_' + uid + '" cx="40%" cy="35%" r="65%">' +
                    '<stop offset="0%" stop-color="#fffbeb"/><stop offset="45%" stop-color="#fef08a"/><stop offset="85%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/>' +
                '</radialGradient>' +
            '</defs>' +
            '<g fill="#d97706">' + laurelLeaves + '</g>' +
            '<circle cx="27" cy="25" r="18.5" fill="url(#rim_' + uid + ')" stroke="#78350f" stroke-width="0.8"/>' +
            '<circle cx="27" cy="25" r="16" fill="none" stroke="#fef3c7" stroke-width="0.7" stroke-dasharray="1.5, 1.2"/>' +
            '<circle cx="27" cy="25" r="14" fill="url(#core_' + uid + ')" stroke="#b45309" stroke-width="0.6"/>' +
            '<path d="M 14 23 A 13.5 13.5 0 0 1 39 21 A 14.5 12 0 0 0 14 23 Z" fill="#ffffff" opacity="0.45"/>' +
            '<text x="27" y="32" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#78350f" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
            '<text x="27" y="31" font-family="\'Inter\', sans-serif" font-size="' + fontSize + '" font-weight="950" fill="#92400e" text-anchor="middle" letter-spacing="' + letterSpacing + '">' + level + '</text>' +
        '</svg>';
    }
}
window.getConceptALevelBadgeSVG = getConceptALevelBadgeSVG;

function getLevelGlowHelper(level) {
    level = Number(level) || 1;
    if (level >= 100) return { glowClass: 'badge-glow-black', auraName: '🖤 Siyah Parlar (Max Seviye)' };
    if (level >= 80) return { glowClass: 'badge-glow-diamond', auraName: '💎 Elmas Parlar' };
    if (level >= 60) return { glowClass: 'badge-glow-gold', auraName: '🥇 Altın Parlar' };
    if (level >= 40) return { glowClass: 'badge-glow-silver', auraName: '🥈 Gümüş Parlar' };
    if (level >= 20) return { glowClass: 'badge-glow-bronze', auraName: '🥉 Bronz Parlar' };
    return { glowClass: '', auraName: '' };
}
window.getLevelGlowHelper = getLevelGlowHelper;

function createBadgeTierFromLevel(level, typeOrBadgeId, customUnit = null) {
    level = Number(level) || 0;
    if (typeOrBadgeId === 'resident' || typeOrBadgeId === 'level') {
        const lvl = Math.max(1, level || 1);
        const title = (window.LevelClient && typeof window.LevelClient.getLevelTitle === 'function') 
            ? window.LevelClient.getLevelTitle(lvl) 
            : getLevelTitleHelper(lvl);
        const glow = getLevelGlowHelper(lvl);
        return {
            level: lvl,
            levelTag: "Lv. " + lvl,
            title: title,
            tierDesc: title + " (Lv. " + lvl + ")",
            countText: "Seviye " + lvl,
            progressPct: 100,
            glowClass: glow.glowClass,
            auraName: glow.auraName,
            isLocked: false,
            nextGoalText: ""
        };
    }
    const badgeKey = (typeOrBadgeId === 'fish' ? 'fishing' : (typeOrBadgeId || 'gamer'));
    const tiers = (window.BADGE_TIERS && window.BADGE_TIERS[badgeKey]) || (typeOrBadgeId === 'seniority' ? SENIORITY_THRESHOLDS : UNIVERSAL_GAME_THRESHOLDS);
    let unit = customUnit || ((typeOrBadgeId === 'seniority') ? "Gün" : (tiers[0] && tiers[0].unit) || "El");

    if (level <= 0) {
        return {
            level: 0,
            levelTag: "🔒",
            title: "Henüz Kazanılmadı",
            tierDesc: "Kilitli",
            countText: "-",
            progressPct: 0,
            glowClass: "",
            icon: "",
            auraName: "",
            isLocked: true,
            nextGoalText: ""
        };
    }

    const t = tiers.find(item => item.level === level) || tiers[Math.min(level - 1, tiers.length - 1)];
    return {
        level: t.level,
        levelTag: "Lv. " + t.level,
        title: t.title,
        tierDesc: t.title + " (Lv. " + t.level + ")",
        countText: (level >= 10) ? "Maksimum Seviye" : ("Seviye " + t.level),
        progressPct: 100,
        glowClass: t.glowClass || "",
        auraName: t.auraName || "",
        isLocked: false,
        nextGoalText: ""
    };
}
window.createBadgeTierFromLevel = createBadgeTierFromLevel;

function openEditMottoModal() {
    const modal = document.getElementById('editMottoModal');
    const input = document.getElementById('editMottoInput');
    const counter = document.getElementById('editMottoCharCount');
    if (!modal || !input) return;

    const currentText = (window.myMotto !== undefined) 
        ? window.myMotto 
        : (typeof currentInteractingPlayer !== 'undefined' && currentInteractingPlayer && currentInteractingPlayer.player ? (currentInteractingPlayer.player.motto || currentInteractingPlayer.player.statusMessage || '') : '');
    
    input.value = currentText;
    if (counter) counter.innerText = input.value.length + '/120';

    input.oninput = function() {
        if (counter) counter.innerText = input.value.length + '/120';
    };

    modal.style.display = 'flex';
    setTimeout(() => {
        input.focus();
        input.select();
    }, 50);
}
window.openEditMottoModal = openEditMottoModal;

function closeEditMottoModal() {
    const modal = document.getElementById('editMottoModal');
    if (modal) modal.style.display = 'none';
}
window.closeEditMottoModal = closeEditMottoModal;

function savePlayerMotto() {
    const input = document.getElementById('editMottoInput');
    if (!input) return;
    const motto = (input.value || '').trim().slice(0, 120);

    if (typeof socket !== 'undefined' && socket.connected) {
        socket.emit('updatePlayerMotto', { motto: motto });
    }

    window.myMotto = motto;
    if (currentInteractingPlayer && currentInteractingPlayer.player) {
        currentInteractingPlayer.player.motto = motto;
        currentInteractingPlayer.player.statusMessage = motto;
    }

    updateProfileMottoUI(motto, true);
    closeEditMottoModal();

    if (typeof showInGameAlert === 'function') {
        showInGameAlert('Durum sözünüz başarıyla güncellendi! 💬', 'Profil Güncellendi', '✨');
    }
}
window.savePlayerMotto = savePlayerMotto;

function renderProfileSquareBadges(stats, isSelf = true) {
    const grid = document.getElementById('profileBadgesGrid');
    if (!grid) return;
    stats = stats || {};

    if (stats.isAnon) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; padding: 24px 14px; text-align: center; background: rgba(15, 23, 42, 0.6); border: 1px dashed rgba(255, 255, 255, 0.15); border-radius: 12px; margin-top: 4px;">
                <div style="font-size: 28px; margin-bottom: 6px;">🔒</div>
                <div style="font-weight: 800; font-size: 13.5px; color: #f1f5f9;">Gizli Kimlik Koruması</div>
                <div style="font-size: 11px; color: #94a3b8; margin-top: 4px;">Bu oyuncu maske taktığı için seviye ve rozetleri gizlenmiştir.</div>
            </div>
        `;
        return;
    }

    cachedCurrentBadgeDataList = [];

    // 1. Tüm rozetlerin seviyelerini ve bilgilerini hesapla
    const allComputedBadges = [];
    PROFILE_BADGES_CONFIG.forEach((cfg) => {
        let data;
        if (cfg.id === 'resident' || cfg.type === 'seniority' || cfg.type === 'level') {
            // SEVİYE & METAVERSE SAKİNİ: Sol üstteki 1-100 Level sistemine ve canlı XP'ye bağlıdır!
            if (isSelf) {
                const playerLevel = (stats.level !== undefined && stats.level !== null) ? Number(stats.level) : ((window.LevelClient && window.LevelClient.currentLevel !== undefined) ? Number(window.LevelClient.currentLevel) : (window.myLevel !== undefined ? Number(window.myLevel) : 0));
                const curXP = (stats.currentProgress !== undefined) 
                    ? Number(stats.currentProgress) 
                    : ((window.LevelClient && window.LevelClient.currentProgress !== undefined) ? Number(window.LevelClient.currentProgress) : 0);
                const tgtXP = (stats.targetXP !== undefined && stats.targetXP > 0) 
                    ? Number(stats.targetXP) 
                    : ((window.LevelClient && window.LevelClient.targetXP !== undefined) ? Number(window.LevelClient.targetXP) : (playerLevel === 0 ? 1 : (playerLevel === 1 ? 19 : Math.floor(20 * Math.pow(playerLevel - 1, 1.42)))));
                const totXP = (stats.totalXP !== undefined) ? Number(stats.totalXP) : (window.myTotalXP || 0);
                const progressPct = tgtXP > 0 ? Math.min(100, Math.floor((curXP / tgtXP) * 100)) : 100;
                const title = (window.LevelClient && typeof window.LevelClient.getLevelTitle === 'function') 
                    ? window.LevelClient.getLevelTitle(playerLevel) 
                    : getLevelTitleHelper(playerLevel);
                const glow = getLevelGlowHelper(playerLevel);
                const nextGoalText = playerLevel < 100 
                    ? ('Seviye ' + (playerLevel + 1) + ' için ' + Math.max(0, tgtXP - curXP) + ' XP kaldı') 
                    : 'Maksimum Seviyeye Ulaşıldı';

                data = {
                    level: playerLevel,
                    levelTag: "Lv. " + playerLevel,
                    title: title,
                    tierDesc: title + " (Lv. " + playerLevel + ")",
                    count: curXP,
                    currentCount: curXP,
                    targetCount: tgtXP,
                    totalXP: totXP,
                    progressPct: progressPct,
                    unit: 'XP',
                    glowClass: glow.glowClass,
                    auraName: glow.auraName,
                    isLocked: false,
                    isPrivate: false,
                    nextGoalText: nextGoalText
                };
            } else {
                const otherLevel = (stats.level !== undefined && stats.level !== null) ? Number(stats.level) : Number((stats.badgeLevels && (stats.badgeLevels.resident || stats.badgeLevels.level)) || 0);
                const title = (window.LevelClient && typeof window.LevelClient.getLevelTitle === 'function') 
                    ? window.LevelClient.getLevelTitle(otherLevel) 
                    : getLevelTitleHelper(otherLevel);
                const glow = getLevelGlowHelper(otherLevel);
                data = {
                    level: otherLevel,
                    levelTag: "Lv. " + otherLevel,
                    title: title,
                    tierDesc: title + " (Lv. " + otherLevel + ")",
                    count: 0,
                    currentCount: 0,
                    targetCount: 0,
                    progressPct: 100,
                    unit: 'XP',
                    glowClass: glow.glowClass,
                    auraName: glow.auraName,
                    isLocked: false,
                    isPrivate: true,
                    nextGoalText: ""
                };
            }
            data.badgeId = cfg.id;
            data.badgeName = cfg.name;
            data.shortName = cfg.shortName;
            data.badgeIcon = cfg.icon;
            data.unit = 'XP';
            allComputedBadges.push(data);
            return;
        } else if (isSelf) {
            // Kendi Profilimiz: Gerçek ham sayılar ve doluluk barı hesaplanır
            let count = 0;
            if (cfg.id === 'gamer') {
                count = Number(stats.gamerGamesCount || (
                    (Number(stats.batakGamesCount) || 0) +
                    (Number(stats.okeyGamesCount) || 0) +
                    (Number(stats.tavlaGamesCount) || 0) +
                    (Number(stats.billiardGamesCount) || 0) +
                    (Number(stats.chessGamesCount) || 0) +
                    (Number(stats.amiralBattiGamesCount) || 0) +
                    (Number(stats.xoxGamesCount) || 0) +
                    (Number(stats.dostKazigiGamesCount) || 0)
                ));
            } else if (cfg.id === 'botanic') {
                count = Number(stats.botanicHarvestCount !== undefined ? stats.botanicHarvestCount : (stats.botanicHarvestPoints || 0));
            } else if (cfg.id === 'mining') {
                count = Number(stats.minedRocksCount !== undefined ? stats.minedRocksCount : (stats.minedCount || 0));
            } else if (cfg.id === 'fishing' || cfg.id === 'fish') {
                count = Number(stats.fishCaughtCount || 0);
            } else if (stats[cfg.statKey] !== undefined) {
                count = Number(stats[cfg.statKey]);
            } else {
                count = Number(stats[cfg.statKey + 'GamesCount'] || stats[cfg.id] || 0);
            }

            data = (typeof window.calculateUniversalBadgeTier === 'function' && window.calculateUniversalBadgeTier !== getProfileBadgeTier)
                ? window.calculateUniversalBadgeTier(count, cfg.id, cfg.unit, false)
                : getProfileBadgeTier(count, cfg.id, cfg.unit);
            data.count = count;
            data.currentCount = count;
            data.isPrivate = false;
        } else {
            // Başka Oyuncunun Profili: Ham sayılar ve barlar GİZLİDİR, sadece Seviye & Unvan
            const level = (stats.badgeLevels && typeof stats.badgeLevels[cfg.id] === 'number')
                ? stats.badgeLevels[cfg.id]
                : (stats.badgeLevels && typeof stats.badgeLevels[cfg.id === 'fishing' ? 'fish' : cfg.id] === 'number'
                    ? stats.badgeLevels[cfg.id === 'fishing' ? 'fish' : cfg.id]
                    : 0);
            data = createBadgeTierFromLevel(level, cfg.id, cfg.unit);
            data.isPrivate = true;
        }

        data.badgeId = cfg.id;
        data.badgeName = cfg.name;
        data.shortName = cfg.shortName;
        data.badgeIcon = cfg.icon;
        data.unit = cfg.unit;
        allComputedBadges.push(data);
    });

    // 2. Seviye / Resident rozetini belirle (Daima 1. yuva / slot 0)
    let residentBadge = allComputedBadges.find(b => b.badgeId === 'resident');
    if (!residentBadge) {
        const lvl = Number(stats.level || (window.LevelClient && window.LevelClient.currentLevel) || window.myLevel || 1);
        const title = (window.LevelClient && typeof window.LevelClient.getLevelTitle === 'function') ? window.LevelClient.getLevelTitle(lvl) : getLevelTitleHelper(lvl);
        const glow = getLevelGlowHelper(lvl);
        residentBadge = {
            badgeId: 'resident',
            badgeName: 'Metaverse Sakini',
            shortName: 'Sakin',
            badgeIcon: '⭐',
            level: lvl,
            levelTag: 'Lv. ' + lvl,
            title: title,
            tierDesc: title + " (Lv. " + lvl + ")",
            glowClass: glow.glowClass,
            auraName: glow.auraName,
            isPrivate: !isSelf
        };
    } else if (stats.level && stats.level > residentBadge.level) {
        residentBadge.level = stats.level;
        residentBadge.levelTag = 'Lv. ' + stats.level;
    }

    // 3. Kazanılmış DİĞER rozetleri filtrele (resident hariç ve KESİNLİKLE level > 0)
    // Seviyesi 0 olan (kazanılmamış) rozetler ASLA yuvaya yerleştirilmez!
    const otherEarnedBadges = allComputedBadges.filter(b => b.badgeId !== 'resident' && b.level > 0);

    // 4. Kazanılma sırasına (badgeUnlockOrder) göre sırala
    let rawUnlockOrder = Array.isArray(stats.badgeUnlockOrder) 
        ? stats.badgeUnlockOrder 
        : (currentInteractingPlayer && currentInteractingPlayer.player && Array.isArray(currentInteractingPlayer.player.badgeUnlockOrder) 
            ? currentInteractingPlayer.player.badgeUnlockOrder 
            : []);

    // Normalizasyon: 'fish' -> 'fishing', masa oyunları -> 'gamer'
    const legacyKeys = ['batak', 'okey', 'okey101', 'tavla', 'billiard', 'chess', 'amiral', 'amiralbatti', 'xox', 'dostkazigi'];
    const normalizedUnlockOrder = [];
    rawUnlockOrder.forEach(k => {
        let normalizedKey = k;
        if (k === 'fish') normalizedKey = 'fishing';
        if (legacyKeys.includes(k)) normalizedKey = 'gamer';
        if (!normalizedUnlockOrder.includes(normalizedKey)) {
            normalizedUnlockOrder.push(normalizedKey);
        }
    });

    otherEarnedBadges.sort((a, b) => {
        let idxA = normalizedUnlockOrder.indexOf(a.badgeId);
        let idxB = normalizedUnlockOrder.indexOf(b.badgeId);
        if (idxA === -1) idxA = 999;
        if (idxB === -1) idxB = 999;
        return idxA - idxB;
    });

    // 5. Nihai rozet dizisi: [Seviye/Resident, ...Kazanılma sırasına göre diğer rozetler]
    const finalBadges = [residentBadge, ...otherEarnedBadges];

    cachedCurrentBadgeDataList = finalBadges;

    let html = '';
    const TOTAL_SLOTS = 12;

    // Kazanılan rozetleri sırayla ilk yuvalara koy
    for (let slotIdx = 0; slotIdx < TOTAL_SLOTS; slotIdx++) {
        if (slotIdx < finalBadges.length) {
            const data = finalBadges[slotIdx];
            const isLevelSlot = (data.badgeId === 'resident' || slotIdx === 0);
            const levelClass = isLevelSlot ? 'profile-level-badge-slot' : ('badge-level-' + (data.level <= 10 ? data.level : 10));
            const glowClass = data.glowClass ? data.glowClass : '';
            const isSelected = (slotIdx === activeSelectedBadgeIndex);
            const selectedClass = isSelected ? 'active-selected' : '';

            const squareTitle = data.isPrivate 
                ? (data.badgeName + ': ' + data.title + ' (Lv. ' + data.level + ')')
                : (data.badgeName + ': ' + data.title + ' (Lv. ' + data.level + ') | İlerleme: ' + (data.currentCount !== undefined ? data.currentCount : (data.count || 0)) + ' / ' + (data.targetCount !== undefined ? data.targetCount : data.count) + ' ' + (data.unit || '') + ' (%' + data.progressPct + ')');

            if (isLevelSlot) {
                // KONSEPT A (ALTIN PRESTİJ MADALYONU): Seviye basamaklarına göre dinamik evrimleşen madalyon
                const tierNum = (data.level >= 100) ? 6 : ((data.level >= 86) ? 5 : ((data.level >= 61) ? 4 : ((data.level >= 36) ? 3 : ((data.level >= 16) ? 2 : 1))));
                const tierClass = 'tier-' + tierNum;
                const badgeSvg = (typeof getConceptALevelBadgeSVG === 'function') 
                    ? getConceptALevelBadgeSVG(data.level, 46) 
                    : ('<span class="badge-huge-level-number">' + data.level + '</span>');
                html += '<div class="profile-badge-square profile-level-badge-slot ' + tierClass + ' ' + glowClass + ' ' + selectedClass + '" ' +
                        'id="profileBadgeSquare_' + slotIdx + '" ' +
                        'onclick="selectProfileBadgeSlot(' + slotIdx + ', event)" ' +
                        'onmouseenter="showProfileBadgeTooltip(' + slotIdx + ', this)" ' +
                        'onmouseleave="hideProfileBadgeTooltip()" ' +
                        'title="' + squareTitle + '">' +
                        badgeSvg +
                        '</div>';
            } else {
                html += '<div class="profile-badge-square ' + levelClass + ' ' + glowClass + ' ' + selectedClass + '" ' +
                        'id="profileBadgeSquare_' + slotIdx + '" ' +
                        'onclick="selectProfileBadgeSlot(' + slotIdx + ', event)" ' +
                        'onmouseenter="showProfileBadgeTooltip(' + slotIdx + ', this)" ' +
                        'onmouseleave="hideProfileBadgeTooltip()" ' +
                        'title="' + squareTitle + '">' +
                        '<span class="badge-icon">' + data.badgeIcon + '</span>' +
                        '<span class="badge-level-tag">' + data.levelTag + '</span>' +
                        '</div>';
            }
        } else {
            // Henüz kazanılmamış yuvalar TERTEMİZ KESİK ÇİZGİLİ BOŞ YUVA olarak kalır (gri ikon/kilit yok!)
            html += '<div class="profile-badge-square empty-slot" id="profileBadgeSquare_' + slotIdx + '"></div>';
        }
    }

    grid.innerHTML = html;
}
window.renderProfileSquareBadges = renderProfileSquareBadges;

function selectProfileBadgeSlot(idx, event) {
    if (idx >= cachedCurrentBadgeDataList.length) return;
    activeSelectedBadgeIndex = idx;
    document.querySelectorAll('.profile-badge-square').forEach((el, i) => {
        if (i === idx) el.classList.add('active-selected');
        else el.classList.remove('active-selected');
    });
    const targetEl = document.getElementById('profileBadgeSquare_' + idx);
    if (targetEl) {
        showProfileBadgeTooltip(idx, targetEl, true);
    }
}
window.selectProfileBadgeSlot = selectProfileBadgeSlot;

let badgeTooltipHideTimeout = null;

function showProfileBadgeTooltip(idx, element, isPinned = false) {
    if (badgeTooltipHideTimeout) {
        clearTimeout(badgeTooltipHideTimeout);
        badgeTooltipHideTimeout = null;
    }
    const data = cachedCurrentBadgeDataList[idx];
    if (!data) return;

    let tip = document.getElementById('profileBadgeFloatingTooltip');
    if (!tip) {
        tip = document.createElement('div');
        tip.id = 'profileBadgeFloatingTooltip';
        tip.className = 'profile-badge-floating-tooltip';
        document.body.appendChild(tip);
    }

    let auraHtml = '';
    if (data.auraName) {
        let auraColor = '#a855f7';
        if (data.glowClass === 'badge-glow-bronze') auraColor = '#f59e0b';
        else if (data.glowClass === 'badge-glow-silver') auraColor = '#cbd5e1';
        else if (data.glowClass === 'badge-glow-gold') auraColor = '#facc15';
        else if (data.glowClass === 'badge-glow-diamond') auraColor = '#38bdf8';
        else if (data.glowClass === 'badge-glow-black') auraColor = '#c084fc';
        auraHtml = '<div style="font-size: 9.5px; font-weight: 800; color: ' + auraColor + '; margin-top: 2px;">' + data.auraName + '</div>';
    }

    const iconHtml = (data.badgeId === 'resident')
        ? ((typeof getConceptALevelBadgeSVG === 'function')
            ? getConceptALevelBadgeSVG(data.level, 34)
            : '<div style="width: 32px; height: 32px; min-width: 32px; border-radius: 50%; background: linear-gradient(135deg, #f59e0b, #d97706); border: 2px solid #fef3c7; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 900; color: #ffffff; box-shadow: 0 2px 6px rgba(245,158,11,0.5); flex-shrink: 0;">' + data.level + '</div>')
        : '<div style="font-size: 26px; line-height: 1; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4)); flex-shrink: 0;">' + data.badgeIcon + '</div>';

    if (data.isPrivate) {
        // BAŞKA OYUNCUNUN PROFİLİ: Ham sayılar, bar ve sayaçlar GİZLİ ("✓ Rozet Kazanıldı" kesinlikle yer almaz)
        // Yalnızca ulaşılan seviye unvanı görünür: Örn: Usta Bahçıvan (Lv. 5)
        const displayLabel = data.title + ' (Lv. ' + data.level + ')';
        tip.innerHTML = 
            '<div style="display: flex; align-items: center; gap: 8px;">' +
                iconHtml +
                '<div style="flex: 1; min-width: 0;">' +
                    '<div style="display: flex; justify-content: space-between; align-items: center;">' +
                        '<span style="font-size: 11px; font-weight: 900; color: #ffffff;">' + data.badgeName + '</span>' +
                        '<span style="font-size: 9.5px; font-weight: 900; padding: 1.5px 6px; border-radius: 4px; background: rgba(255,255,255,0.15); color: #f8fafc;">' + data.levelTag + '</span>' +
                    '</div>' +
                    '<div style="font-size: 11px; color: #38bdf8; font-weight: 800; margin-top: 3px;">' + displayLabel + '</div>' +
                    auraHtml +
                '</div>' +
            '</div>';
    } else {
        // KENDİ PROFİLİMİZ: İlerleme: X / Target (%Y) ilerleme barı
        let barColor = '#6366f1';
        if (data.badgeId === 'resident') {
            barColor = 'linear-gradient(90deg, #f59e0b, #eab308, #22c55e)';
        } else if (data.glowClass === 'badge-glow-black') barColor = 'linear-gradient(90deg, #18181b, #a855f7, #c084fc)';
        else if (data.glowClass === 'badge-glow-diamond') barColor = 'linear-gradient(90deg, #0284c7, #ec4899, #38bdf8)';
        else if (data.glowClass === 'badge-glow-gold') barColor = 'linear-gradient(90deg, #ca8a04, #facc15)';
        else if (data.glowClass === 'badge-glow-silver') barColor = 'linear-gradient(90deg, #475569, #cbd5e1, #f1f5f9)';
        else if (data.glowClass === 'badge-glow-bronze') barColor = 'linear-gradient(90deg, #78350f, #f59e0b)';
        else if (data.level >= 1 && data.level <= 5) {
            const colors = ['', '#10b981', '#0ea5e9', '#6366f1', '#8b5cf6', '#f43f5e'];
            barColor = colors[data.level] || '#6366f1';
        }

        const curVal = data.currentCount !== undefined ? data.currentCount : (data.count || 0);
        const tgtVal = data.targetCount !== undefined ? data.targetCount : (data.countText && data.countText.includes('/') ? data.countText.split('/')[1]?.trim() : curVal);
        const unitStr = data.unit ? (' ' + data.unit) : '';
        const progressFormatted = ((data.level >= 10 && data.badgeId !== 'resident') || (data.badgeId === 'resident' && data.level >= 100))
            ? ('İlerleme: ' + curVal + ' / ' + tgtVal + unitStr + ' (%100)')
            : ('İlerleme: ' + curVal + ' / ' + tgtVal + unitStr + ' (%' + data.progressPct + ')');
        const statusLine = data.title + ' (Lv. ' + data.level + ') | ' + progressFormatted;

        tip.innerHTML = 
            '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">' +
                iconHtml +
                '<div style="flex: 1; min-width: 0;">' +
                    '<div style="display: flex; justify-content: space-between; align-items: center;">' +
                        '<span style="font-size: 11px; font-weight: 900; color: #ffffff;">' + data.badgeName + '</span>' +
                        '<span style="font-size: 9.5px; font-weight: 900; padding: 1.5px 6px; border-radius: 4px; background: rgba(255,255,255,0.15); color: #f8fafc;">' + data.levelTag + '</span>' +
                    '</div>' +
                    '<div style="font-size: 9.5px; color: #e2e8f0; font-weight: 800; margin-top: 1px;">' + statusLine + '</div>' +
                    auraHtml +
                '</div>' +
            '</div>' +
            '<div style="width: 100%; height: 6px; background: rgba(255,255,255,0.15); border-radius: 3px; overflow: hidden; margin: 4px 0;">' +
                '<div style="width: ' + data.progressPct + '%; height: 100%; background: ' + barColor + '; border-radius: 3px; transition: width 0.3s;"></div>' +
            '</div>' +
            '<div style="display: flex; justify-content: space-between; font-size: 9px; color: #94a3b8; font-weight: 700;">' +
                '<span style="color: #f1f5f9;">' + curVal + ' / ' + tgtVal + unitStr + '</span>' +
                '<span>%' + data.progressPct + '</span>' +
            '</div>' +
            (data.nextGoalText ? '<div style="font-size: 8.5px; color: #94a3b8; margin-top: 4px; font-style: italic; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 3px;">' + data.nextGoalText + '</div>' : '');
    }

    // Konumlandırma
    const rect = element.getBoundingClientRect();
    tip.style.display = 'block';
    const tipWidth = 220;
    let left = rect.left + (rect.width / 2) - (tipWidth / 2);
    let top = rect.top - tip.offsetHeight - 8;

    if (left < 10) left = 10;
    if (left + tipWidth > window.innerWidth - 10) left = window.innerWidth - tipWidth - 10;
    if (top < 10) {
        top = rect.bottom + 8; // Ekranın altına taşarsa aşağıda göster
    }

    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
}
window.showProfileBadgeTooltip = showProfileBadgeTooltip;

function hideProfileBadgeTooltip(delay = 120) {
    if (badgeTooltipHideTimeout) clearTimeout(badgeTooltipHideTimeout);
    badgeTooltipHideTimeout = setTimeout(() => {
        const tip = document.getElementById('profileBadgeFloatingTooltip');
        if (tip) tip.style.display = 'none';
    }, delay);
}
window.hideProfileBadgeTooltip = hideProfileBadgeTooltip;

// Modal Açma / Kapatma (Seviye Sistemi)
function openBadgeLevelSystemModal() {
    hideProfileBadgeTooltip(0);
    const modal = document.getElementById('badgeLevelSystemModal');
    if (modal) modal.style.display = 'flex';
}
function closeBadgeLevelSystemModal() {
    const modal = document.getElementById('badgeLevelSystemModal');
    if (modal) modal.style.display = 'none';
}
window.openBadgeLevelSystemModal = openBadgeLevelSystemModal;
window.closeBadgeLevelSystemModal = closeBadgeLevelSystemModal;

// --- 🎉 ROZET SEVİYE ATLAMA VE KATLAMALI ÖDÜL SİSTEMİ ---
const badgeLevelUpQueue = [];
let isBadgeLevelUpShowing = false;

function showBadgeLevelUpPopup(data) {
    if (!data) return;
    badgeLevelUpQueue.push(data);
    if (!isBadgeLevelUpShowing) {
        processNextBadgeLevelUp();
    }
}

function processNextBadgeLevelUp() {
    if (badgeLevelUpQueue.length === 0) {
        isBadgeLevelUpShowing = false;
        const modal = document.getElementById('badgeLevelUpModal');
        if (modal) modal.style.display = 'none';
        return;
    }

    isBadgeLevelUpShowing = true;
    const item = badgeLevelUpQueue.shift();

    const modal = document.getElementById('badgeLevelUpModal');
    const iconEl = document.getElementById('badgeLevelUpIcon');
    const numberEl = document.getElementById('badgeLevelUpNumber');
    const titleEl = document.getElementById('badgeLevelUpTitle');
    const rankEl = document.getElementById('badgeLevelUpRank');
    const moneyEl = document.getElementById('badgeLevelUpMoneyText');
    const diamondEl = document.getElementById('badgeLevelUpDiamondText');

    if (iconEl) iconEl.textContent = item.badgeIcon || '🏅';
    if (numberEl) numberEl.textContent = item.level;

    // Kullanıcı kuralı: "Tebrikler Botanik 1. Seviyeye ulaştınız."
    const badgeDisplayName = item.shortName || item.badgeName || 'Rozet';
    if (titleEl) {
        titleEl.textContent = `Tebrikler ${badgeDisplayName} ${item.level}. Seviyeye ulaştınız!`;
    }

    if (rankEl) {
        if (item.rankTitle) {
            rankEl.textContent = `"${item.rankTitle}" Ünvanı ve Rozet Aurası Açıldı`;
            rankEl.style.display = 'inline-block';
        } else {
            rankEl.style.display = 'none';
        }
    }

    if (moneyEl) {
        const m = Number(item.rewardMoney) || 0;
        moneyEl.textContent = `+${m.toLocaleString('tr-TR')} TL`;
    }

    if (diamondEl) {
        const d = Number(item.rewardDiamonds) || 0;
        diamondEl.textContent = `+${d} Elmas`;
    }

    if (modal) {
        modal.style.display = 'flex';
    }

    if (typeof playSound === 'function') {
        try {
            playSound('coins');
        } catch(_) {}
    }
}

function closeBadgeLevelUpModal() {
    const modal = document.getElementById('badgeLevelUpModal');
    if (modal) modal.style.display = 'none';
    setTimeout(() => {
        processNextBadgeLevelUp();
    }, 220);
}
window.closeBadgeLevelUpModal = closeBadgeLevelUpModal;
window.showBadgeLevelUpPopup = showBadgeLevelUpPopup;

if (typeof socket !== 'undefined' && socket) {
    socket.on('badgeLevelUp', (data) => {
        if (data.newMoney !== undefined && typeof updateMoneyDisplay === 'function') {
            updateMoneyDisplay(data.newMoney);
        }
        if (data.newDiamonds !== undefined && typeof updateDiamondDisplay === 'function') {
            updateDiamondDisplay(data.newDiamonds);
        }
        showBadgeLevelUpPopup(data);
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
        const m = document.getElementById('badgeLevelUpModal');
        if (m && m.style.display === 'flex') {
            e.preventDefault();
            closeBadgeLevelUpModal();
        }
    }
});

// Geriye Dönük Uyumluluk (Legacy Aliases)
window.renderFishBadge = function(count) {
    renderProfileSquareBadges({ fishCaughtCount: count });
};
window.getFishBadgeTier = function(count) {
    return getProfileBadgeTier(count, 'fish');
};
