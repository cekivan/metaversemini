
// --- ÖZEL YETENEK / SİLAH EŞYALARI SAHİPLİK KONTROLÜ ---
function checkProfileSpecialActionsOwnership() {
    const propInv = (typeof window !== 'undefined' && window.myPropInventory) || {};
    const inv = (typeof window !== 'undefined' && (window.myInventory || (typeof myInventory !== 'undefined' ? myInventory : []))) || [];
    const av = (typeof window !== 'undefined' && (window.myAvatar || (typeof myAvatar !== 'undefined' ? myAvatar : {}))) || {};
    const myLvl = (typeof LevelClient !== 'undefined' && LevelClient.currentLevel) ? LevelClient.currentLevel : ((typeof window !== 'undefined' && (window.myLevel || window.myPlayerLevel)) || 1);

    let zeusCount = 0;
    if (propInv['props_zeus_yildirimi'] !== undefined) {
        zeusCount = Number(propInv['props_zeus_yildirimi']) || 0;
    } else if (typeof window !== 'undefined' && window.myZeusCount !== undefined) {
        zeusCount = Number(window.myZeusCount) || 0;
    } else if (propInv['zeus_yildirimi'] !== undefined) {
        zeusCount = Number(propInv['zeus_yildirimi']) || 0;
    } else if (Array.isArray(inv) && (inv.includes('props_zeus_yildirimi') || inv.includes('zeus_yildirimi'))) {
        zeusCount = 1;
    } else if (av.heldItem === 'zeus_yildirimi' || av.heldItem === 'zeus_spear' || av.heldItem === 'zeus_simsegi') {
        zeusCount = 1;
    }

    let jammerCount = 0;
    if (propInv['props_jammer'] !== undefined) {
        jammerCount = Number(propInv['props_jammer']) || 0;
    } else if (typeof window !== 'undefined' && window.myJammerCount !== undefined) {
        jammerCount = Number(window.myJammerCount) || 0;
    } else if (propInv['jammer'] !== undefined) {
        jammerCount = Number(propInv['jammer']) || 0;
    } else if (Array.isArray(inv) && (inv.includes('props_jammer') || inv.includes('jammer'))) {
        jammerCount = 1;
    }

    let mugKnifeCount = 0;
    if (propInv['props_mug_knife'] !== undefined) {
        mugKnifeCount = Number(propInv['props_mug_knife']) || 0;
    } else if (typeof window !== 'undefined' && window.myMugKnifeCount !== undefined) {
        mugKnifeCount = Number(window.myMugKnifeCount) || 0;
    } else if (typeof window !== 'undefined' && window.myHasMugKnife) {
        mugKnifeCount = 1;
    } else if (propInv['props_gasp_bicagi'] !== undefined) {
        mugKnifeCount = Number(propInv['props_gasp_bicagi']) || 0;
    } else if (Array.isArray(inv) && (inv.includes('props_mug_knife') || inv.includes('mug_knife') || inv.includes('props_gasp_bicagi') || inv.includes('gasp_bicagi'))) {
        mugKnifeCount = 1;
    }

    const hasZeus = (myLvl >= 2) && (zeusCount > 0 || (typeof window !== 'undefined' && !!window.hasZeusLightning));
    const hasJammer = (myLvl >= 2) && (jammerCount > 0);
    const mugKnifeAvailable = (myLvl >= 2) && (mugKnifeCount > 0);

    return { hasZeus, hasJammer, hasMugKnife: mugKnifeAvailable, zeusCount, jammerCount, mugKnifeCount, myLvl };
}
window.checkProfileSpecialActionsOwnership = checkProfileSpecialActionsOwnership;


function openMyPlayerProfile() {
    let selfP = null;
    if (typeof myId !== 'undefined' && myId && typeof players !== 'undefined' && players && players[myId]) {
        selfP = players[myId];
    }
    const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
    if (!selfP && uname && typeof players !== 'undefined' && players) {
        for (let sid in players) {
            if (players[sid].name && players[sid].name.toLowerCase() === uname.toLowerCase()) {
                selfP = players[sid];
                break;
            }
        }
    }
    if (!selfP && uname) {
        selfP = {
            id: myId || 'my_self_id',
            name: uname,
            room: (typeof currentRoom !== 'undefined' ? currentRoom : 'sokak'),
            avatar: (typeof myAvatar !== 'undefined' ? myAvatar : {}),
            likes: 0,
            dislikes: 0
        };
    }
    if (selfP) {
        openPlayerInteractionModal(selfP.id || myId, selfP);
    }
}
window.openMyPlayerProfile = openMyPlayerProfile;

// public/js/social.js - Sosyal Etkileşim & Arkadaşlık Sistemi
// Modüler Mimari: Oyuncular arası çay ısmarlama, para transferi, eşya hediyesi ve arkadaşlık yönetimi

var socket = window.socket || (typeof socket !== 'undefined' ? socket : null);
window.socket = socket;

let currentInteractingPlayer = null; // { id, name, player }
window.myFriendsList = window.myFriendsList || [];
window.myFriendRequests = window.myFriendRequests || [];

function getFriendUsername(f) {
    if (!f) return '';
    return typeof f === 'string' ? f : (f.username || '');
}

function isUserFriend(targetUsername) {
    if (!targetUsername) return false;
    let list = window.myFriendsList || [];
    let target = targetUsername.toLowerCase().trim();
    return list.some(f => getFriendUsername(f).toLowerCase() === target);
}

// --- 1. OYUNCU ETKİLEŞİM MODALI (Karaktere Tıklandığında Açılır - Sanalika Stili) ---
let interactionFacingIdx = 0;
const INTERACTION_FACINGS = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'];
const INTERACTION_FACING_LABELS = {
    'down': 'Ön',
    'down-right': 'Sağ Ön',
    'right': 'Sağ Profil',
    'up-right': 'Sağ Arka',
    'up': 'Arka',
    'up-left': 'Sol Arka',
    'left': 'Sol Profil',
    'down-left': 'Sol Ön'
};

function rotateInteractionAvatar(delta) {
    interactionFacingIdx = (interactionFacingIdx + delta + INTERACTION_FACINGS.length) % INTERACTION_FACINGS.length;
    const badge = document.getElementById('interactionFacingBadge');
    const facingKey = INTERACTION_FACINGS[interactionFacingIdx];
    if (badge) badge.innerText = INTERACTION_FACING_LABELS[facingKey] || 'Ön';

    if (typeof currentInteractingPlayer !== 'undefined' && currentInteractingPlayer && currentInteractingPlayer.player) {
        drawInteractingAvatar(currentInteractingPlayer.player, facingKey);
    }
}
window.rotateInteractionAvatar = rotateInteractionAvatar;

// Kendi profilinde rütbenin yanındaki küçük ayar: profil panelini seçtirir
function profilePanelButtonHtml() {
    return '<button type="button" class="bz-ppay" onclick="openProfilePanelModal()" title="Profil panelini seç" aria-label="Profil panelini seç">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>' + '</button>';
}

function isMyProfileOpen() {
    const modal = document.getElementById('playerInteractionModal');
    return !!(currentInteractingPlayer && currentInteractingPlayer.isSelf && modal && modal.style.display === 'flex');
}
window.isMyProfileOpen = isMyProfileOpen;

function openPlayerInteractionModal(targetId, targetPlayer) {
    if (!targetPlayer && targetId && typeof targetId === 'object') {
        targetPlayer = targetId;
        targetId = targetPlayer.id || 'target_sid';
    }
    if (!targetPlayer) return;
    currentInteractingPlayer = { id: targetId, name: targetPlayer.name, player: targetPlayer };

    const modal = document.getElementById('playerInteractionModal');
    if (!modal) return;

    interactionFacingIdx = 0;
    const badge = document.getElementById('interactionFacingBadge');
    if (badge) badge.innerText = 'Ön';

    const targetName = (targetPlayer.name || '').toLowerCase();
    const isTargetAdmin = targetPlayer.role === 'admin';
    const isTargetMod = targetPlayer.role === 'mod';

    
    const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
    const isSelf = (targetId === (typeof myId !== 'undefined' ? myId : null) || (uname && targetPlayer.name && uname.toLowerCase() === targetPlayer.name.toLowerCase()));

    // GÖRÜNMEZ OYUNCU PROFİLİ AÇILAMAZ VE TIKLANAMAZ KONTROLÜ
    const isTargetWearingInvis = !!(targetPlayer.outfit === 'costume_invisibility' || targetPlayer.outfit === 'outfit_invisibility' || targetPlayer.costume === 'costume_invisibility');
    const isTargetInvis = !!isTargetWearingInvis;
    if (!isSelf && isTargetInvis) {
        return; // Görünmez oyuncunun profili açılamaz!
    }

    currentInteractingPlayer.isSelf = !!isSelf;
    const wasOpen = modal.style.display === 'flex';

    const isTargetAnon = !isSelf && !!(targetPlayer.isAnon || (targetPlayer.anonMaskExpiresAt && targetPlayer.anonMaskExpiresAt > Date.now()));

    const headerEl = document.getElementById('playerInteractionHeader');
    const titleEl = document.getElementById('playerInteractionModalTitle');
    const modalBox = document.getElementById('playerInteractionModalBox');

    if (headerEl) {
        if (isTargetAnon) {
            headerEl.style.background = 'linear-gradient(180deg, #18181b 0%, #09090b 100%)';
            if (modalBox) modalBox.style.boxShadow = '0 24px 60px rgba(0, 0, 0, 0.75), 0 0 0 2px #3f3f46';
        } else if (isTargetAdmin) {
            headerEl.style.background = 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)';
            if (modalBox) modalBox.style.boxShadow = '0 24px 60px rgba(239,68,68,0.35), 0 0 0 2px #ef4444';
        } else if (isTargetMod) {
            headerEl.style.background = 'linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%)';
            if (modalBox) modalBox.style.boxShadow = '0 24px 60px rgba(14,165,233,0.35), 0 0 0 2px #0ea5e9';
        } else {
            headerEl.style.background = 'linear-gradient(180deg, #6366f1 0%, #4f46e5 100%)';
            if (modalBox) modalBox.style.boxShadow = '0 24px 60px rgba(99,102,241,0.35), 0 0 0 2px #6366f1';
        }
    }

    if (titleEl) {
        if (isTargetAnon) {
            titleEl.innerHTML = '🎭 Kimliği Belirsiz (Hayalet Profil)';
        } else if (isTargetAdmin) {
            titleEl.innerHTML = '👑 Yönetici Profili';
        } else if (isTargetMod) {
            titleEl.innerHTML = '🛡️ Moderatör Profili';
        } else {
            titleEl.innerHTML = isSelf ? '👤 Profilim' : '👤 Oyuncu Profili';
        }
    }

    // Oyuncu Adı, Seviye & Rol Rozetleri (Tek Satır)
    const nameEl = document.getElementById('interactionPlayerName');
    if (nameEl) {
        if (isTargetAnon) {
            nameEl.innerHTML = '<span style="color:#f8fafc; font-weight:800; font-size:15px;">???</span> <span style="font-size:10.5px; background:linear-gradient(135deg, #3f3f46, #18181b); color:#e2e8f0; font-weight:800; padding:2px 8px; border-radius:12px; border:1px solid #52525b; display:inline-flex; align-items:center; gap:3px;">🔒 Gizli Kimlik</span>';
        } else {
            const playerLvl = (targetPlayer.level !== undefined && targetPlayer.level !== null) 
                ? Math.max(1, Number(targetPlayer.level)) 
                : ((isSelf && (window.myLevel || (window.LevelClient && window.LevelClient.currentLevel))) || 1);
            
            const isFemale = (targetPlayer.gender === 'female' || (targetPlayer.avatar && targetPlayer.avatar.gender === 'female'));
            const genderEmoji = isFemale ? '♀️' : '♂️';

            let badgeHtml = '';
            if (isTargetAdmin) {
                badgeHtml = '<span style="font-size:11px; background:linear-gradient(135deg, #ef4444, #dc2626); color:white; font-weight:800; padding:2px 7px; border-radius:6px; box-shadow: 0 1px 4px rgba(239,68,68,0.3); display:inline-flex; align-items:center; gap:2px; flex-shrink:0;">👑 Admin</span>';
            } else if (isTargetMod) {
                badgeHtml = '<span style="font-size:11px; background:linear-gradient(135deg, #0ea5e9, #0284c7); color:white; font-weight:800; padding:2px 7px; border-radius:6px; box-shadow: 0 1px 4px rgba(14,165,233,0.3); display:inline-flex; align-items:center; gap:2px; flex-shrink:0;">🛡️ Mod</span>';
            } else {
                const title = (window.LevelClient && typeof window.LevelClient.getLevelTitle === 'function') 
                    ? window.LevelClient.getLevelTitle(playerLvl) 
                    : (typeof getLevelTitleHelper === 'function' ? getLevelTitleHelper(playerLvl) : 'Çaylak');
                badgeHtml = '<span style="font-size:11px; background:linear-gradient(135deg, #a855f7, #7e22ce); color:white; font-weight:800; padding:2px 7px; border-radius:6px; box-shadow: 0 1px 4px rgba(168,85,247,0.3); display:inline-flex; align-items:center; gap:2px; flex-shrink:0;">✨ ' + title + '</span>';
            }

            const levelBadgeHtml = '<span style="font-size:10.5px; background:linear-gradient(135deg, #f59e0b, #d97706); color:#fff; font-weight:900; padding:2px 7px; border-radius:12px; box-shadow: 0 1px 4px rgba(245,158,11,0.4); border: 1px solid #fef3c7; display:inline-flex; align-items:center; gap:3px; flex-shrink:0;"><span>' + genderEmoji + '</span><span>LV ' + playerLvl + '</span></span>';

            const safeTargetName = String(targetPlayer.name || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
            nameEl.innerHTML = '<span style="color:#0f172a; max-width:130px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + safeTargetName + '</span> ' + levelBadgeHtml + ' ' + badgeHtml + (isSelf ? profilePanelButtonHtml() : '');
        }
    }

    // CANLI XP İLERLEME ÇUBUĞU (YALNIZCA KİŞİ KENDİ PROFİLİNİ AÇTIĞINDA GÖRÜNÜR)
    const xpContainer = document.getElementById('profileLiveXpContainer');
    if (xpContainer) {
        if (!isSelf) {
            xpContainer.style.display = 'none';
        } else {
            xpContainer.style.display = 'block';
            const curLvl = (targetPlayer.level !== undefined && targetPlayer.level !== null) ? Math.max(1, Number(targetPlayer.level)) : ((window.LevelClient && window.LevelClient.currentLevel !== undefined) ? Math.max(1, Number(window.LevelClient.currentLevel)) : (window.myLevel !== undefined ? Math.max(1, Number(window.myLevel)) : 1));
            const curXP = (targetPlayer.currentProgress !== undefined) ? Number(targetPlayer.currentProgress) : ((window.LevelClient && window.LevelClient.currentProgress !== undefined) ? Number(window.LevelClient.currentProgress) : 0);
            const tgtXP = (targetPlayer.targetXP !== undefined && targetPlayer.targetXP > 0) ? Number(targetPlayer.targetXP) : ((window.LevelClient && window.LevelClient.targetXP !== undefined) ? Number(window.LevelClient.targetXP) : (curLvl === 1 ? 20 : Math.floor(20 * Math.pow(curLvl - 1, 1.42))));
            const pct = tgtXP > 0 ? Math.min(100, Math.max(0, Math.floor((curXP / tgtXP) * 100))) : 100;
            
            const titleEl = document.getElementById('profileLiveXpTitle');
            const textEl = document.getElementById('profileLiveXpText');
            const fillEl = document.getElementById('profileLiveXpFill');
            if (titleEl) titleEl.innerHTML = '<span>⚡</span> <em style="font-style:normal">Seviye ' + curLvl + '<span class="bz-pct"> İlerlemesi</span></em>';
            if (curLvl >= 100) {
                if (textEl) textEl.textContent = 'Maksimum Seviye (Yaşayan Efsane) %100';
                if (fillEl) fillEl.style.width = '100%';
            } else {
                if (textEl) textEl.innerHTML = curXP.toLocaleString('tr-TR') + ' / ' + tgtXP.toLocaleString('tr-TR') + ' XP<span class="bz-pct"> (%' + pct + ')</span>';
                if (fillEl) fillEl.style.width = pct + '%';
            }
        }
    }

    // Ruh Hali (Mood) Gösterimi (10 Farklı Mod = 5 Çift)
    const initialMood = isTargetAnon ? 'none' : (targetPlayer.mood || (targetPlayer.player && targetPlayer.player.mood) || 'none');
    updateProfileMoodUI(initialMood, isSelf);

    // Beğeni / Saygı Durumu
    // Pencere ortada açılır; masaüstünde başlığından taşınır
    BazaarDrag.attach('playerInteractionModalBox', 'playerInteractionHeader');
    BazaarProfile.layout();

    // İlk Rozet & Like UI Görüntüleme
    updateRatingButtonsUI(isTargetAnon ? 0 : (targetPlayer.likes || 0), isTargetAnon ? 0 : (targetPlayer.dislikes || 0), null);
    const likeBtn = document.getElementById('interactionLikeBtn');
    const dislikeBtn = document.getElementById('interactionDislikeBtn');
    if (likeBtn && dislikeBtn) {
        likeBtn.style.pointerEvents = (isSelf || isTargetAnon) ? 'none' : 'auto';
        likeBtn.style.opacity = (isSelf || isTargetAnon) ? '0.5' : '1';
        likeBtn.title = isSelf ? 'Aldığın toplam beğeni sayısı' : (isTargetAnon ? 'Gizli profil beğenilemez' : 'Bu oyuncuyu beğen');
        dislikeBtn.style.pointerEvents = (isSelf || isTargetAnon) ? 'none' : 'auto';
        dislikeBtn.style.opacity = (isSelf || isTargetAnon) ? '0.5' : '1';
        dislikeBtn.title = isSelf ? 'Aldığın toplam beğenmeme sayısı' : (isTargetAnon ? 'Gizli profil beğenilemez' : 'Bu oyuncuyu beğenme');
    }
    const sideTabs = document.querySelector('.profile-side-tabs');
    if (sideTabs) {
        if (isSelf) {
            sideTabs.innerHTML = `
                <button onclick="openDressingRoomModal()" class="profile-side-tab" style="background: linear-gradient(135deg, #8b5cf6, #7c3aed);" title="👔 Kıyafetlerim (Gardırop)">
                    <span class="tab-icon">👔</span>
                    <span class="tab-tooltip">👔 Kıyafetlerim</span>
                </button>
                <button onclick="openItemInventoryModal()" class="profile-side-tab" style="background: linear-gradient(135deg, #f59e0b, #d97706);" title="🎒 Eşya Çantam">
                    <span class="tab-icon">🎒</span>
                    <span class="tab-tooltip">🎒 Eşya Çantam</span>
                </button>
                <button onclick="openBadgeLevelSystemModal()" class="profile-side-tab" style="background: linear-gradient(135deg, #0284c7, #0369a1);" title="ℹ️ Seviye Sistemi">
                    <span class="tab-icon">ℹ️</span>
                    <span class="tab-tooltip">ℹ️ Seviye Sistemi</span>
                </button>
            `;
        } else {
            // Seviye 2 ve üzeri oyuncular için Saldırı & Sabotaj Teçhizatı (Jammer, Gasp, Zeus)
            const { hasZeus, hasJammer, hasMugKnife, zeusCount, jammerCount, mugKnifeCount, myLvl } = checkProfileSpecialActionsOwnership();

            let specialActionsHtml = '';
            if (myLvl >= 2) {
                // 1. Sinyal Kesici Jammer
                specialActionsHtml += `
                    <button onclick="useJammerOnInteractingPlayer()" class="profile-side-tab tab-jammer ${jammerCount > 0 ? 'animated-jammer' : 'dimmed-special'}" title="📡 Sinyal Kesici (Jammer) - ${jammerCount > 0 ? jammerCount + ' Adet' : 'Tekinsiz Tekin\'den Al'}">
                        <span class="tab-icon">📡</span>
                        <span class="tab-tooltip">📡 Sinyal Kesici ${jammerCount > 0 ? '(' + jammerCount + ' Adet)' : '(0 Adet - VIP Club)'}</span>
                    </button>
                `;

                // 2. Gasp Bıçağı
                specialActionsHtml += `
                    <button id="profileMugActionBtn" onclick="useMugKnifeOnInteractingPlayer()" class="profile-side-tab tab-mug ${mugKnifeCount > 0 ? 'animated-mug' : 'dimmed-special'}" title="🗡️ Gasp Bıçağı - ${mugKnifeCount > 0 ? 'Hazır' : 'Tekinsiz Tekin\'den Al'}">
                        <span class="tab-icon">🗡️</span>
                        <span class="tab-tooltip" id="profileMugTooltip">🗡️ Gasp Bıçağı ${mugKnifeCount > 0 ? '(Max 2.000 TL)' : '(0 Adet - VIP Club)'}</span>
                    </button>
                `;

                // 3. Zeus'un İlahi Yıldırımı
                specialActionsHtml += `
                    <button onclick="useZeusLightningOnInteractingPlayer()" class="profile-side-tab tab-zeus ${zeusCount > 0 ? 'animated-zeus' : 'dimmed-special'}" title="⚡ Zeus'un Yıldırımı - ${zeusCount > 0 ? zeusCount + ' Adet' : 'Tekinsiz Tekin\'den Al'}">
                        <span class="tab-icon">⚡</span>
                        <span class="tab-tooltip">⚡ Zeus'un Yıldırımı ${zeusCount > 0 ? '(' + zeusCount + ' Adet)' : '(0 Adet - VIP Club)'}</span>
                    </button>
                `;
            }

            if (isTargetAnon) {
                // Hayalet Profil: Gizli Fısıldama ve Saldırı Eşyaları (Gasp, Jammer, Zeus) açık, diğerleri kapalı
                sideTabs.innerHTML = `
                    <button onclick="whisperToInteractingPlayer()" class="profile-side-tab tab-whisper" title="💬 Özel Fısılda (Gizli Mesaj)">
                        <span class="tab-icon">💬</span>
                        <span class="tab-tooltip">💬 Özel Fısılda</span>
                    </button>
                    ${specialActionsHtml}
                `;
            } else {
                sideTabs.innerHTML = `
                    <button onclick="sendTeaToInteractingPlayer()" class="profile-side-tab tab-tea" title="☕ Çay Ismarla (10 TL)">
                        <span class="tab-icon">☕</span>
                        <span class="tab-tooltip">☕ Çay Ismarla (10 TL)</span>
                    </button>
                    <button onclick="openSendMoneyModal()" class="profile-side-tab tab-money" title="💸 Para Gönder (Bakiye Transferi)">
                        <span class="tab-icon">💸</span>
                        <span class="tab-tooltip">💸 Para Gönder</span>
                    </button>
                    <button onclick="openGiftItemModal()" class="profile-side-tab tab-gift" title="🎁 Eşya Hediye Et">
                        <span class="tab-icon">🎁</span>
                        <span class="tab-tooltip">🎁 Eşya Hediye Et</span>
                    </button>
                    <button onclick="whisperToInteractingPlayer()" class="profile-side-tab tab-whisper" title="💬 Özel Fısılda (Gizli Mesaj)">
                        <span class="tab-icon">💬</span>
                        <span class="tab-tooltip">💬 Özel Fısılda</span>
                    </button>
                    <button id="interactionFriendBtn" onclick="toggleFriendshipWithInteractingPlayer()" class="profile-side-tab tab-friend" title="👥 Arkadaş Ekle">
                        <span id="interactionFriendIcon" class="tab-icon">👥</span>
                        <span id="interactionFriendTitle" class="tab-tooltip">👥 Arkadaş Ekle</span>
                    </button>
                    <button id="interactionMuteBtn" onclick="toggleMuteInteractingPlayer()" class="profile-side-tab" style="background: rgba(100,116,139,0.22); border-color: rgba(148,163,184,0.4);" title="🔇 Sadece Bende Sustur">
                        <span id="interactionMuteIcon" class="tab-icon">${isPlayerPersonalMuted(targetPlayer.name) ? '🔊' : '🔇'}</span>
                        <span id="interactionMuteTooltip" class="tab-tooltip">${isPlayerPersonalMuted(targetPlayer.name) ? '🔊 Susturmayı Kaldır' : '🔇 Sadece Bende Sustur'}</span>
                    </button>
                    <button onclick="reportInteractingPlayer()" class="profile-side-tab" style="background: rgba(239,68,68,0.18); border-color: rgba(248,113,113,0.45);" title="🚩 Oyuncuyu Şikayet Et">
                        <span class="tab-icon">🚩</span>
                        <span class="tab-tooltip">🚩 Şikayet Et</span>
                    </button>
                    ${specialActionsHtml}
                `;
            }
        }
    }
    // Biyografi / Durum Sözü İlk Doldurma
    updateProfileMottoUI(isTargetAnon ? '🎭 Kimliği gizlenmiş gizemli yabancı...' : (targetPlayer.motto || targetPlayer.statusMessage || ''), isSelf);

    renderProfileSquareBadges(isTargetAnon ? { isAnon: true } : (targetPlayer.gameStats || targetPlayer), isSelf);

    // Canlı Sunucu Detaylarını İste
    if (typeof socket !== 'undefined' && socket.connected) {
        socket.emit('getProfileDetails', { targetName: targetPlayer.name, targetId: targetId });
    }

    // Canlı 8 Yönlü Avatar Önizleme Çizimi
    drawInteractingAvatar(targetPlayer, 'down');

    // Arkadaşlık Butonunu Güncelle
    updateFriendshipButtonState(targetPlayer.name);

    modal.style.display = 'flex';
    if (!wasOpen) BazaarDrag.center('playerInteractionModalBox');
    BazaarProfile.show(isTargetAnon ? 'beyaz' : (isSelf ? BazaarProfile.mine() : targetPlayer.profilePanel));
}
window.openPlayerInteractionModal = openPlayerInteractionModal;

function closePlayerInteractionModal() {
    hideProfileBadgeTooltip(0);
    if (window._profileMugCooldownInterval) {
        clearInterval(window._profileMugCooldownInterval);
        window._profileMugCooldownInterval = null;
    }
    const modal = document.getElementById('playerInteractionModal');
    if (modal) modal.style.display = 'none';
    closeProfilePanelModal();
    BazaarProfile.repaint();
    currentInteractingPlayer = null;
}
window.closePlayerInteractionModal = closePlayerInteractionModal;

function updateProfileMugCooldownUI() {
    const mugBtn = document.getElementById('profileMugActionBtn');
    const mugTooltip = document.getElementById('profileMugTooltip');
    if (!mugBtn) return;

    if (!currentInteractingPlayer || !currentInteractingPlayer.mugCooldownRemMs) {
        mugBtn.style.opacity = '1';
        mugBtn.style.filter = 'none';
        mugBtn.style.cursor = 'pointer';
        if (mugTooltip) mugTooltip.innerHTML = '🗡️ Gasp Bıçağı (Max 2.000 TL)';
        return;
    }

    const elapsed = Date.now() - (currentInteractingPlayer.mugCooldownReceivedAt || Date.now());
    const remMs = Math.max(0, currentInteractingPlayer.mugCooldownRemMs - elapsed);

    if (remMs > 0) {
        const hours = Math.floor(remMs / (3600 * 1000));
        const mins = Math.floor((remMs % (3600 * 1000)) / (60 * 1000));
        const secs = Math.floor((remMs % (60 * 1000)) / 1000);
        const timeStr = hours > 0 ? `${hours} sa ${mins} dk` : `${mins} dk ${secs} sn`;

        mugBtn.style.opacity = '0.62';
        mugBtn.style.filter = 'grayscale(0.75)';
        mugBtn.style.cursor = 'not-allowed';
        if (mugTooltip) {
            mugTooltip.innerHTML = `⏳ 24s Koruma: <b style="color:#fde047;">${timeStr}</b> sonra tekrar gasp edilebilir`;
        }
    } else {
        mugBtn.style.opacity = '1';
        mugBtn.style.filter = 'none';
        mugBtn.style.cursor = 'pointer';
        if (mugTooltip) mugTooltip.innerHTML = '🗡️ Gasp Bıçağı (Max 2.000 TL)';
        if (window._profileMugCooldownInterval) {
            clearInterval(window._profileMugCooldownInterval);
            window._profileMugCooldownInterval = null;
        }
    }
}
window.updateProfileMugCooldownUI = updateProfileMugCooldownUI;

function drawInteractingAvatar(player, facing = null) {
    const canvas = document.getElementById('interactionAvatarCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(canvas.width / 88, canvas.width / 88); // çizim 88x118 birimlik, tuval keskin dursun diye büyük

    if (!facing) {
        facing = INTERACTION_FACINGS[interactionFacingIdx] || 'down';
    }

    const cX = 44;
    const cY = 82;

    // Zemin Sanalika Mor/Lacivert Elips Gölgesi
    ctx.fillStyle = 'rgba(99, 102, 241, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cX, cY + 16, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cX, cY + 16, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cX, cY);
    ctx.scale(1.15, 1.15);

    // Avatar veri nesnesini normalize et
    const pAv = player.avatar || {};
    const model = player.model || pAv.model || 'classic_2';
    const k4c = model === 'k4c'; // K4C'de boş alan "kendi parçasını giy" demektir, klasik kıyafet yazılmaz
    const av = {
        model,
        k4c: player.k4c || pAv.k4c || undefined,
        color: player.color || pAv.color || '#3b82f6',
        shirt: player.shirt || pAv.shirt || (k4c ? null : (player.color || pAv.color || '#3b82f6')),
        pants: player.pants || pAv.pants || (k4c ? null : 'pants_classic_jeans'),
        outfit: player.outfit || pAv.outfit || null,
        skinColor: player.skinColor || pAv.skinColor || '#facc15',
        hat: player.hat || pAv.hat || (k4c ? 'none' : 'bere'),
        hair: player.hair || pAv.hair || undefined,
        hairColor: player.hairColor || pAv.hairColor || 'original',
        face: player.face || pAv.face || 'none',
        heldItem: player.heldItem || pAv.heldItem || 'none',
        shoes: player.shoes || pAv.shoes || (k4c ? 'none' : 'sneakers'),
        watch: player.watch || pAv.watch || 'none',
        gender: player.gender || pAv.gender || 'male',
        costume: player.costume || pAv.costume || null,
        hatColor: player.hatColor || pAv.hatColor,
        faceColor: player.faceColor || pAv.faceColor,
        outfitColor: player.outfitColor || pAv.outfitColor,
        shirtColor: player.shirtColor || pAv.shirtColor,
        pantsColor: player.pantsColor || pAv.pantsColor,
        shoesColor: player.shoesColor || pAv.shoesColor,
        anonMaskExpiresAt: player.anonMaskExpiresAt || (player.player && player.player.anonMaskExpiresAt) || (window.players && player.id && window.players[player.id] && window.players[player.id].anonMaskExpiresAt) || (player.isAnon ? (Date.now() + 60000) : 0)
    };

    const isK2 = (av.model === 'karakter_2');
    const costumeId = av.costume || (av.outfit && av.outfit.startsWith('costume_') ? av.outfit : null);
    if (typeof AnimalCostumeRenderer !== 'undefined' && AnimalCostumeRenderer.isCostume(costumeId)) {
        AnimalCostumeRenderer.draw(ctx, 0, 0, av, facing, false, false, 0, true);
    } else {
        if (isK2 && typeof Karakter2Renderer !== 'undefined') {
            Karakter2Renderer.draw(ctx, 0, 0, av, facing, false, 0, 0, false, true);
        } else if (typeof drawClassic2Avatar === 'function') {
            drawClassic2Avatar(ctx, 0, 0, av, facing, false, 0, 0, false, true);
        }
    }

    // Canlı 8 Açılı Gizli Kimlik Maskesi Çizimi
    if (av.anonMaskExpiresAt > Date.now() && !costumeId && typeof drawIsometricAnonMask === 'function') {
        drawIsometricAnonMask(ctx, 0, 0, facing, isK2, av);
    }

    ctx.restore();
}
window.drawInteractingAvatar = drawInteractingAvatar;

// --- ROZET SEVİYE SİSTEMİ, MOTTO/MOOD & LEVEL-UP: public/js/socialBadges.js ---

// --- LIKE / DISLIKE BUTON VE SOCKET ETKİLEŞİMİ ---
function updateRatingButtonsUI(likes, dislikes, userRating) {
    const likeNum = document.getElementById('interactionLikesNum');
    const dislikeNum = document.getElementById('interactionDislikesNum');
    const likeBtn = document.getElementById('interactionLikeBtn');
    const dislikeBtn = document.getElementById('interactionDislikeBtn');

    if (likeNum) likeNum.innerText = (likes !== undefined && likes !== null) ? likes : 0;
    if (dislikeNum) dislikeNum.innerText = (dislikes !== undefined && dislikes !== null) ? dislikes : 0;

    if (likeBtn) {
        if (userRating === 'like') {
            likeBtn.classList.add('active');
        } else {
            likeBtn.classList.remove('active');
        }
    }

    if (dislikeBtn) {
        if (userRating === 'dislike') {
            dislikeBtn.classList.add('active');
        } else {
            dislikeBtn.classList.remove('active');
        }
    }
}
window.updateRatingButtonsUI = updateRatingButtonsUI;

function rateInteractingPlayer(action) {
    if (!currentInteractingPlayer || !action) return;
    if (typeof socket !== 'undefined' && socket.connected) {
        socket.emit('ratePlayer', {
            targetName: currentInteractingPlayer.name,
            action: action
        });
    } else {
        // Çevrimdışı / Local test desteği
        const username = currentInteractingPlayer.name;
        const key = 'meta_player_rate_' + username.toLowerCase();
        let currentRate = localStorage.getItem(key);
        let likes = parseInt(document.getElementById('interactionLikesNum')?.innerText || '0', 10);
        let dislikes = parseInt(document.getElementById('interactionDislikesNum')?.innerText || '0', 10);

        if (currentRate === action) {
            if (action === 'like') likes = Math.max(0, likes - 1);
            if (action === 'dislike') dislikes = Math.max(0, dislikes - 1);
            localStorage.removeItem(key);
            currentRate = null;
        } else if (currentRate && currentRate !== action) {
            if (currentRate === 'like') likes = Math.max(0, likes - 1);
            if (currentRate === 'dislike') dislikes = Math.max(0, dislikes - 1);
            if (action === 'like') likes += 1;
            if (action === 'dislike') dislikes += 1;
            localStorage.setItem(key, action);
            currentRate = action;
        } else {
            if (action === 'like') likes += 1;
            if (action === 'dislike') dislikes += 1;
            localStorage.setItem(key, action);
            currentRate = action;
        }
        updateRatingButtonsUI(likes, dislikes, currentRate);
    }
}
window.rateInteractingPlayer = rateInteractingPlayer;
window.likeInteractingPlayer = function() { rateInteractingPlayer('like'); };


function updatePlayerLikeDisplay(username) {
    const numEl = document.getElementById('interactionLikesNum');
    if (!numEl) return;
    const likesKey = 'meta_player_likes_' + (username || '').toLowerCase();
    let likes = parseInt(localStorage.getItem(likesKey) || '14', 10);
    numEl.innerText = likes;
}
window.updatePlayerLikeDisplay = updatePlayerLikeDisplay;

function whisperToInteractingPlayer() {
    if (!currentInteractingPlayer) return;
    const isTargetAnon = !!(currentInteractingPlayer.isAnon || (currentInteractingPlayer.player && currentInteractingPlayer.player.anonMaskExpiresAt > Date.now()));
    const targetQuery = isTargetAnon ? ('@' + currentInteractingPlayer.id) : currentInteractingPlayer.name;
    closePlayerInteractionModal();
    if (typeof whisperToPlayer === 'function') {
        whisperToPlayer(targetQuery);
    }
}
window.whisperToInteractingPlayer = whisperToInteractingPlayer;

function visitInteractingPlayerHouse() {
    if (!currentInteractingPlayer) return;
    const username = currentInteractingPlayer.name;
    closePlayerInteractionModal();
    if (typeof enterHouse === 'function') {
        enterHouse(username);
    }
}
window.visitInteractingPlayerHouse = visitInteractingPlayerHouse;

function updateFriendshipButtonState(targetUsername) {
    const btn = document.getElementById('interactionFriendBtn');
    const titleEl = document.getElementById('interactionFriendTitle');
    const iconEl = document.getElementById('interactionFriendIcon');
    if (!btn) return;

    let isFriend = isUserFriend(targetUsername);
    if (isFriend) {
        if (titleEl) titleEl.innerText = "Arkadaştan Çıkar";
        if (iconEl) iconEl.innerText = "❌";
        btn.title = "Arkadaştan Çıkar";
        btn.style.background = "linear-gradient(135deg, #ef4444, #dc2626)";
    } else {
        if (titleEl) titleEl.innerText = "Arkadaş Ekle";
        if (iconEl) iconEl.innerText = "👥";
        btn.title = "Arkadaş Ekle";
        btn.style.background = "linear-gradient(135deg, #0ea5e9, #0284c7)";
    }
}
window.updateFriendshipButtonState = updateFriendshipButtonState;

// --- 2. ÇAY ISMARLA (5 TL) ---
function sendTeaToInteractingPlayer() {
    if (!currentInteractingPlayer) return;
    socket.emit('buyTeaForPlayer', { targetId: currentInteractingPlayer.id });
    closePlayerInteractionModal();
}

// --- 2.1 SİNYAL KESİCİ (JAMMER) KULLAN ---
function useJammerOnInteractingPlayer() {
    if (!currentInteractingPlayer) return;
    const myLvl = (typeof LevelClient !== 'undefined' && LevelClient.currentLevel) || window.myLevel || 1;
    if (myLvl < 2) {
        if (window.showGameError) window.showGameError('Sinyal Kesici (Jammer) kullanabilmek için en az Seviye 2 olmalısınız!');
        return;
    }
    const { jammerCount } = checkProfileSpecialActionsOwnership();
    if (jammerCount <= 0) {
        if (window.showGameError) window.showGameError("❌ Üzerinizde Sinyal Kesici (Jammer) kalmadı! VİP Club'da Tekinsiz Tekin'den satın alabilirsiniz (1.500 TL).");
        return;
    }
    const targetName = currentInteractingPlayer.name;
    const isTargetAnon = !!(currentInteractingPlayer.isAnon || (currentInteractingPlayer.player && currentInteractingPlayer.player.anonMaskExpiresAt > Date.now()));
    const displayTarget = isTargetAnon ? "kimliği belirsiz şahıs" : `"${targetName}"`;

    if (typeof myId !== 'undefined' && currentInteractingPlayer.id === myId) {
        if (window.showGameError) window.showGameError('Kendinizde Sinyal Kesici kullanamazsınız!');
        return;
    }
    if (confirm(`📡 ${displayTarget} adlı oyuncuya Sinyal Kesici (Jammer) kullanarak frekansını ve konuşmasını susturmak istiyor musunuz?\n(1 adet Jammer harcanır)`)) {
        socket.emit('useJammerOnPlayer', { targetUsername: targetName, targetSocketId: currentInteractingPlayer.id });
        closePlayerInteractionModal();
    }
}
window.useJammerOnInteractingPlayer = useJammerOnInteractingPlayer;

// --- 2.2 GASP BIÇAĞI KULLAN ---
function useMugKnifeOnInteractingPlayer() {
    if (!currentInteractingPlayer) return;
    const myLvl = (typeof LevelClient !== 'undefined' && LevelClient.currentLevel) || window.myLevel || 1;
    if (myLvl < 2) {
        if (window.showGameError) window.showGameError('Gasp Bıçağı kullanabilmek için en az Seviye 2 olmalısınız!');
        return;
    }
    const { mugKnifeCount } = checkProfileSpecialActionsOwnership();
    if (mugKnifeCount <= 0) {
        if (window.showGameError) window.showGameError("❌ Üzerinizde Gasp Bıçağı kalmadı! VİP Club'da Tekinsiz Tekin'den satın alabilirsiniz (2 💎).");
        return;
    }
    const targetName = currentInteractingPlayer.name;
    const isTargetAnon = !!(currentInteractingPlayer.isAnon || (currentInteractingPlayer.player && currentInteractingPlayer.player.anonMaskExpiresAt > Date.now()));
    const displayTarget = isTargetAnon ? "kimliği belirsiz şahıs" : `"${targetName}"`;

    if (typeof myId !== 'undefined' && currentInteractingPlayer.id === myId) {
        if (window.showGameError) window.showGameError('Kendinizi gasp edemezsiniz!');
        return;
    }

    // Canlı 24 Saat Soğuma Süresi Kontrolü
    if (currentInteractingPlayer.mugCooldownRemMs) {
        const elapsed = Date.now() - (currentInteractingPlayer.mugCooldownReceivedAt || Date.now());
        const remMs = Math.max(0, currentInteractingPlayer.mugCooldownRemMs - elapsed);
        if (remMs > 0) {
            const remHours = Math.floor(remMs / (3600 * 1000));
            const remMins = Math.ceil((remMs % (3600 * 1000)) / (60 * 1000));
            if (window.showGameError) {
                window.showGameError(`⏳ ${displayTarget} adlı oyuncuyu bugün zaten gasp ettiniz! 24 saat içinde yalnızca 1 kez hedef alabilirsiniz. (Kalan süre: ${remHours} saat ${remMins} dakika).`);
            }
            return;
        }
    }
    if (confirm(`🗡️ ${displayTarget} adlı oyuncuyu gasp etmek istiyor musunuz?\n• Hedef başına günde 1 kez uygulanabilir\n• En fazla 2.000 TL çalınır\n• 1 adet Gasp Bıçağı harcanır`)) {
        socket.emit('useMugKnifeOnPlayer', { targetUsername: targetName, targetSocketId: currentInteractingPlayer.id });
        closePlayerInteractionModal();
    }
}
window.useMugKnifeOnInteractingPlayer = useMugKnifeOnInteractingPlayer;

// --- 2.3 ZEUS'UN YILDIRIMI KULLAN (İLİAHİ GAZAP & KÜL ETME) ---
function useZeusLightningOnInteractingPlayer() {
    if (!currentInteractingPlayer) return;
    const myLvl = (typeof LevelClient !== 'undefined' && LevelClient.currentLevel) || window.myLevel || 1;
    if (myLvl < 2) {
        if (window.showGameError) window.showGameError("Zeus'un İlahi Yıldırımı'nı çağırabilmek için en az Seviye 2 olmalısınız!");
        return;
    }
    const { zeusCount } = checkProfileSpecialActionsOwnership();
    if (zeusCount <= 0) {
        if (window.showGameError) window.showGameError("❌ Üzerinizde Zeus'un İlahi Yıldırımı kalmadı! VİP Club'da Tekinsiz Tekin'den satın alabilirsiniz (2 💎).");
        return;
    }
    const targetName = currentInteractingPlayer.name;
    const isTargetAnon = !!(currentInteractingPlayer.isAnon || (currentInteractingPlayer.player && currentInteractingPlayer.player.anonMaskExpiresAt > Date.now()));
    const displayTarget = isTargetAnon ? "kimliği belirsiz şahıs" : `"${targetName}"`;

    if (typeof myId !== 'undefined' && currentInteractingPlayer.id === myId) {
        if (window.showGameError) window.showGameError("❌ Zeus bile kendi üstüne yıldırım çakmaz!");
        return;
    }
    if (confirm(`⚡ ${displayTarget} adlı oyuncunun üstüne Zeus'un İlahi Yıldırımı'nı çağırmak istiyor musunuz?\n\n• Gökyüzü kararacak ve kara fırtına kopacak\n• İlahi yıldırım çarpıp hedefi 30 saniye kül yığınına dönüştürecek\n• 1 adet Zeus Yıldırımı harcanır`)) {
        socket.emit('castZeusLightning', { targetUsername: targetName, targetSocketId: currentInteractingPlayer.id });
        closePlayerInteractionModal();
    }
}
window.useZeusLightningOnInteractingPlayer = useZeusLightningOnInteractingPlayer;

// --- 3. PARA GÖNDERME MODALI ---
function openSendMoneyModal() {
    if (!currentInteractingPlayer) return;
    const targetName = currentInteractingPlayer.name;
    closePlayerInteractionModal();

    const modal = document.getElementById('sendMoneyModal');
    const targetSpan = document.getElementById('sendMoneyTargetName');
    const input = document.getElementById('sendMoneyAmountInput');

    if (targetSpan) targetSpan.innerText = targetName;
    if (input) {
        input.value = "10";
        input.focus();
    }
    if (modal) modal.style.display = 'flex';
}

function closeSendMoneyModal() {
    const modal = document.getElementById('sendMoneyModal');
    if (modal) modal.style.display = 'none';
}

function confirmSendMoney() {
    const targetSpan = document.getElementById('sendMoneyTargetName');
    const input = document.getElementById('sendMoneyAmountInput');
    if (!targetSpan || !input) return;

    let targetUsername = targetSpan.innerText;
    let amount = parseInt(input.value);

    if (isNaN(amount) || amount <= 0) {
        alert("Lütfen geçerli bir tutar giriniz!");
        return;
    }

    socket.emit('sendMoney', {
        targetUsername: targetUsername,
        amount: amount
    });

    closeSendMoneyModal();
}

// --- 4. EŞYA HEDİYE ETME MODALI ---
function openGiftItemModal() {
    if (!currentInteractingPlayer) return;
    const targetName = currentInteractingPlayer.name;
    closePlayerInteractionModal();

    const modal = document.getElementById('giftItemModal');
    const targetSpan = document.getElementById('giftItemTargetName');
    const list = document.getElementById('giftableItemsList');

    if (targetSpan) targetSpan.innerText = targetName;
    if (list) {
        list.innerHTML = "";
        let propInv = window.myPropInventory || {};
        const NON_GIFTABLE = [
            'props_pet_izbandut', 'props_izbandut', 'izbandut',
            'props_pet_doberman', 'props_doberman', 'doberman',
            'props_jammer', 'jammer',
            'props_mug_knife', 'props_gasp_bicagi', 'mug_knife',
            'props_zeus_yildirimi', 'zeus_yildirimi'
        ];
        let ownedPropKeys = Object.keys(propInv).filter(k => k.startsWith('props_') && k !== 'props_none' && propInv[k] > 0 && !NON_GIFTABLE.includes(k) && !NON_GIFTABLE.includes(k.replace('props_', '')));

        if (ownedPropKeys.length === 0) {
            list.innerHTML = `<div style="text-align:center; color:#94a3b8; padding:20px;">Çantanızda hediye edilebilecek el eşyası bulunmuyor. Gardıroptan veya Eşyalarım çantasından yeni eşyalar alabilirsiniz!</div>`;
        } else {
            ownedPropKeys.forEach(itemKey => {
                let info = getPropInfo(itemKey);
                let count = propInv[itemKey] || 1;
                let card = document.createElement('div');
                card.className = 'gift-item-card';
                card.style.cssText = "display:flex; justify-content:space-between; align-items:center; background:rgba(30,41,59,0.8); padding:10px 14px; border-radius:10px; border:1px solid rgba(255,255,255,0.1); margin-bottom:8px;";
                card.innerHTML = `
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:24px;">${info.emoji}</span>
                        <div>
                            <div style="font-weight:700; color:#f8fafc; font-size:14px; display:flex; align-items:center; gap:6px;">
                                ${info.name}
                                <span style="background:linear-gradient(135deg, #f59e0b, #d97706); color:white; padding:2px 7px; border-radius:10px; font-size:10px; font-weight:800;">x${count} Adet</span>
                            </div>
                            <div style="font-size:11px; color:#94a3b8;">El Aksesuarı</div>
                        </div>
                    </div>
                    <button onclick="confirmGiftItem('${itemKey}')" style="padding:6px 14px; background:linear-gradient(135deg, #ec4899, #db2777); color:white; border:none; border-radius:6px; font-weight:bold; cursor:pointer; font-size:12px;">🎁 Hediye Et</button>
                `;
                list.appendChild(card);
            });
        }
    }

    if (modal) modal.style.display = 'flex';
}

function closeGiftItemModal() {
    const modal = document.getElementById('giftItemModal');
    if (modal) modal.style.display = 'none';
}

function confirmGiftItem(itemKey) {
    const targetSpan = document.getElementById('giftItemTargetName');
    if (!targetSpan) return;
    let targetUsername = targetSpan.innerText;

    if (!confirm(`${targetUsername} oyuncusuna bu eşyayı hediye etmek istediğinizden emin misiniz?`)) return;

    socket.emit('giftPropItem', {
        targetUsername: targetUsername,
        itemKey: itemKey
    });

    closeGiftItemModal();
}

// --- 5. ARKADAŞ EKLEME / ÇIKARMA ---
function toggleFriendshipWithInteractingPlayer() {
    if (!currentInteractingPlayer) return;
    let targetUsername = currentInteractingPlayer.name;
    let isFriend = isUserFriend(targetUsername);

    if (isFriend) {
        if (confirm(`${targetUsername} kullanıcısını arkadaş listenizden çıkarmak istediğinize emin misiniz?`)) {
            socket.emit('removeFriend', { username: targetUsername });
            closePlayerInteractionModal();
        }
    } else {
        socket.emit('sendFriendRequest', { targetUsername: targetUsername });
        closePlayerInteractionModal();
    }
}

// --- 6. ARKADAŞ LİSTESİ & İSTEKLER MODALI (2 SEKMELİ) ---
let currentFriendsTab = 'friends';

function switchFriendsTab(tab) {
    currentFriendsTab = tab;
    const btnFriends = document.getElementById('tabBtnFriends');
    const btnRequests = document.getElementById('tabBtnRequests');
    const contentFriends = document.getElementById('friendsTabContent');
    const contentRequests = document.getElementById('friendRequestsTabContent');

    if (tab === 'friends') {
        if (btnFriends) {
            btnFriends.style.background = '#10b981';
            btnFriends.style.color = 'white';
        }
        if (btnRequests) {
            btnRequests.style.background = 'rgba(30,41,59,0.8)';
            btnRequests.style.color = '#94a3b8';
        }
        if (contentFriends) contentFriends.style.display = 'block';
        if (contentRequests) contentRequests.style.display = 'none';
        renderFriendsListUI();
    } else {
        if (btnRequests) {
            btnRequests.style.background = '#ef4444';
            btnRequests.style.color = 'white';
        }
        if (btnFriends) {
            btnFriends.style.background = 'rgba(30,41,59,0.8)';
            btnFriends.style.color = '#94a3b8';
        }
        if (contentFriends) contentFriends.style.display = 'none';
        if (contentRequests) contentRequests.style.display = 'block';
        renderFriendRequestsUI();
    }
}

function openFriendsListModal() {
    socket.emit('getFriendsList');
    renderFriendsListUI();
    renderFriendRequestsUI();
    const modal = document.getElementById('friendsListModal');
    if (modal) modal.style.display = 'flex';
    switchFriendsTab('friends');
}

function closeFriendsListModal() {
    const modal = document.getElementById('friendsListModal');
    if (modal) modal.style.display = 'none';
}

function updateFriendshipBadges() {
    let fCount = (window.myFriendsList || []).length;
    let rCount = (window.myFriendRequests || []).length;

    const fNavBadge = document.getElementById('friendsCountBadge');
    if (fNavBadge) fNavBadge.innerText = fCount;

    const fTabBadge = document.getElementById('friendsCountTabBadge');
    if (fTabBadge) fTabBadge.innerText = fCount;

    const reqNavBadge = document.getElementById('friendRequestsBadge');
    if (reqNavBadge) {
        reqNavBadge.innerText = rCount;
        reqNavBadge.style.display = rCount > 0 ? 'inline-block' : 'none';
    }

    const reqTabBadge = document.getElementById('requestsCountTabBadge');
    if (reqTabBadge) reqTabBadge.innerText = rCount;
}

function renderFriendsListUI(friends) {
    if (friends !== undefined) {
        window.myFriendsList = friends || [];
    }
    updateFriendshipBadges();

    const container = document.getElementById('friendsListContainer');
    if (!container) return;
    container.innerHTML = "";

    let list = window.myFriendsList || [];
    if (list.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; color:#94a3b8; padding:30px 15px;">
                <div style="font-size:36px; margin-bottom:8px;">👥</div>
                <div style="font-weight:700; color:#e2e8f0; font-size:15px;">Henüz hiç arkadaşın yok!</div>
                <div style="font-size:12px; margin-top:4px;">Oyundaki diğer oyuncuların üstüne tıklayarak veya yukarıdaki kutudan kullanıcı adını yazarak arkadaş ekleyebilirsin.</div>
            </div>
        `;
        return;
    }

    let roomNames = { 'sokak': '🌳 Meydan', 'cadde': '🛣️ Cadde', 'dedenin_yeri': '⚡ Dedenin Yeri', 'emlakci': '🏢 Emlak Ofisi', 'kafe': '☕ Kafe', 'sahil': '🏖️ Sahil', 'nargile_cafe': '💨 Nargile Cafe', 'market': '🛒 Market', 'ganyan': '🏇 Ganyan Bayii', 'sanalika_cadde': '🏙️ 1. Cadde' };

    list.forEach(f => {
        let uName = getFriendUsername(f);
        let isOnline = typeof f === 'object' && f ? !!f.isOnline : false;
        let room = typeof f === 'object' && f ? f.room : null;
        let house = typeof f === 'object' && f ? f.house : null;

        let loc = isOnline ? (roomNames[room] || room || 'Oyunda') : 'Çevrimdışı';
        if (isOnline && room && room.startsWith('house_')) {
            loc = `🏠 ${room.replace('house_', '')}'in Evi`;
        }

        let houseBadge = house ? `🏠 ${house.type === 'pool' ? 'Havuzlu Villa' : house.type === 'garden' ? 'Bahçeli Ev' : 'Standart Daire'}` : 'Evsiz';

        let row = document.createElement('div');
        row.style.cssText = "display:flex; justify-content:space-between; align-items:center; background:rgba(30,41,59,0.7); padding:12px 16px; border-radius:12px; border:1px solid rgba(255,255,255,0.08);";
        row.innerHTML = `
            <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:12px; height:12px; border-radius:50%; background:${isOnline ? '#22c55e' : '#64748b'}; box-shadow:${isOnline ? '0 0 8px #22c55e' : 'none'};"></div>
                <div>
                    <div style="font-weight:800; color:#f8fafc; font-size:15px; display:flex; align-items:center; gap:8px;">
                        ${uName}
                        <span style="font-size:10px; font-weight:700; padding:2px 8px; border-radius:12px; background:rgba(255,255,255,0.1); color:#38bdf8;">${houseBadge}</span>
                    </div>
                    <div style="font-size:12px; color:${isOnline ? '#86efac' : '#94a3b8'}; margin-top:2px;">
                        ${isOnline ? `🟢 ${loc}` : '⚪ Çevrimdışı'}
                    </div>
                </div>
            </div>
            <div style="display:flex; gap:8px;">
                ${house ? `<button onclick="visitFriendHouse('${uName}', '${house.type || ''}')" style="padding:7px 12px; background:linear-gradient(135deg, #0ea5e9, #0284c7); color:white; border:none; border-radius:8px; font-weight:bold; cursor:pointer; font-size:12px; display:flex; align-items:center; gap:4px;">🏠 Evine Git</button>` : ''}
                <button onclick="removeFriendFromList('${uName}')" style="padding:7px 10px; background:rgba(239,68,68,0.2); color:#f87171; border:1px solid rgba(239,68,68,0.3); border-radius:8px; font-weight:bold; cursor:pointer; font-size:12px;" title="Arkadaşlıktan Çıkar">✕</button>
            </div>
        `;
        container.appendChild(row);
    });
}

function renderFriendRequestsUI(requests) {
    if (requests !== undefined) {
        window.myFriendRequests = requests || [];
    }
    updateFriendshipBadges();

    const container = document.getElementById('friendRequestsListContainer');
    if (!container) return;
    container.innerHTML = "";

    let reqList = window.myFriendRequests || [];
    if (reqList.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; color:#94a3b8; padding:35px 15px;">
                <div style="font-size:36px; margin-bottom:8px;">📭</div>
                <div style="font-weight:700; color:#e2e8f0; font-size:15px;">Bekleyen İstek Yok!</div>
                <div style="font-size:12px; margin-top:4px;">Yeni bir arkadaşlık isteği aldığınızda burada listelenecektir.</div>
            </div>
        `;
        return;
    }

    reqList.forEach(reqUser => {
        let uName = typeof reqUser === 'string' ? reqUser : (reqUser.username || reqUser.from || 'Biri');
        let row = document.createElement('div');
        row.style.cssText = "display:flex; justify-content:space-between; align-items:center; background:rgba(30,41,59,0.7); padding:12px 16px; border-radius:12px; border:1px solid rgba(255,255,255,0.08);";
        row.innerHTML = `
            <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:38px; height:38px; border-radius:50%; background:linear-gradient(135deg, #3b82f6, #1d4ed8); display:flex; align-items:center; justify-content:center; font-size:18px;">👤</div>
                <div>
                    <div style="font-weight:800; color:#f8fafc; font-size:15px;">${uName}</div>
                    <div style="font-size:12px; color:#38bdf8; margin-top:2px;">Sana arkadaşlık isteği gönderdi</div>
                </div>
            </div>
            <div style="display:flex; gap:8px;">
                <button onclick="acceptIncomingFriendRequest('${uName}')" style="padding:8px 14px; background:linear-gradient(135deg, #10b981, #059669); color:white; border:none; border-radius:8px; font-weight:800; cursor:pointer; font-size:12px; box-shadow:0 2px 8px rgba(16,185,129,0.3);">✅ Kabul Et</button>
                <button onclick="declineIncomingFriendRequest('${uName}')" style="padding:8px 12px; background:rgba(239,68,68,0.2); color:#f87171; border:1px solid rgba(239,68,68,0.3); border-radius:8px; font-weight:bold; cursor:pointer; font-size:12px;">❌ Reddet</button>
            </div>
        `;
        container.appendChild(row);
    });
}

function acceptIncomingFriendRequest(fromUsername) {
    socket.emit('respondFriendRequest', { fromUsername: fromUsername, accept: true });
}

function declineIncomingFriendRequest(fromUsername) {
    socket.emit('respondFriendRequest', { fromUsername: fromUsername, accept: false });
}

function sendFriendRequestByInput() {
    const input = document.getElementById('addFriendUsernameInput');
    if (!input) return;
    let username = input.value.trim();
    if (!username) {
        alert("Lütfen bir kullanıcı adı girin!");
        return;
    }
    socket.emit('sendFriendRequest', { targetUsername: username });
    input.value = "";
}

function removeFriendFromList(username) {
    if (confirm(`${username} kullanıcısını arkadaş listenizden çıkarmak istediğinize emin misiniz?`)) {
        socket.emit('removeFriend', { username: username });
    }
}

function visitFriendHouse(ownerUsername, houseType) {
    closeFriendsListModal();
    if (typeof enterHouse === 'function') {
        enterHouse(ownerUsername, houseType);
    } else {
        let roomName = houseType ? `house_${ownerUsername}_${houseType}` : `house_${ownerUsername}`;
        changeRoom(roomName);
    }
}

// --- 7. EŞYA & AKSESUAR ÇANTASI: public/js/socialBag.js ---

// --- 8. BİLDİRİM TOASTLARI (ÇAY, PARA, ARKADAŞLIK TEKLİFİ) ---
let activeFriendRequestFrom = null;

function showFriendRequestToast(fromUsername) {
    activeFriendRequestFrom = fromUsername;
    const toast = document.getElementById('friendRequestToast');
    const nameEl = document.getElementById('friendRequestFromName');
    if (nameEl) nameEl.innerText = fromUsername;
    if (toast) toast.style.display = 'flex';
}

function acceptFriendRequest() {
    if (activeFriendRequestFrom) {
        socket.emit('respondFriendRequest', { fromUsername: activeFriendRequestFrom, accept: true });
        activeFriendRequestFrom = null;
    }
    const toast = document.getElementById('friendRequestToast');
    if (toast) toast.style.display = 'none';
}

function declineFriendRequest() {
    if (activeFriendRequestFrom) {
        socket.emit('respondFriendRequest', { fromUsername: activeFriendRequestFrom, accept: false });
        activeFriendRequestFrom = null;
    }
    const toast = document.getElementById('friendRequestToast');
    if (toast) toast.style.display = 'none';
}

function showSocialNotificationToast(icon, title, message) {
    const container = document.getElementById('socialNotificationToastContainer');
    if (!container) return;

    const escFn = (typeof window.escapeHtml === 'function') ? window.escapeHtml : (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let toast = document.createElement('div');
    toast.className = 'social-toast-popup';
    toast.style.cssText = "background: rgba(15, 23, 42, 0.95); border: 2px solid #38bdf8; border-radius: 12px; padding: 12px 18px; color: white; display: flex; align-items: center; gap: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.7); backdrop-filter: blur(8px); animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); margin-bottom: 10px; max-width: 320px;";
    toast.innerHTML = `
        <span style="font-size: 26px;">${escFn(icon)}</span>
        <div>
            <div style="font-weight: 800; font-size: 13px; color: #facc15;">${escFn(title)}</div>
            <div style="font-size: 12px; color: #cbd5e1; margin-top: 2px;">${escFn(message)}</div>
        </div>
    `;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.4s';
        setTimeout(() => toast.remove(), 400);
    }, 4500);
}
window.showSocialNotificationToast = showSocialNotificationToast;

function showFloatingToast(message) {
    if (typeof showSocialNotificationToast === 'function') {
        showSocialNotificationToast('💬', 'Bildirim', message);
    }
}
window.showFloatingToast = showFloatingToast;

// --- 9. SOCKET DİNLEYİCİLERİ (SOSYAL ETKİLEŞİM) ---
if (typeof socket !== 'undefined' && socket) {
    socket.on('toast', (data) => {
        let msg = typeof data === 'string' ? data : (data && data.text ? data.text : '');
        let icon = (data && data.type === 'error') ? '⚠️' : ((data && data.type === 'success') ? '✅' : '⛏️');
        showSocialNotificationToast(icon, 'Maden', msg);
    });

    socket.on('zeusStateUpdate', (data) => {
        window.zeusState = data;
        if (data && typeof data.hasItem === 'boolean') {
            window.hasZeusLightning = data.hasItem;
        }
        if (data && data.count !== undefined) {
            window.myZeusCount = Number(data.count) || 0;
        }
    });

    socket.on('friendRequestReceived', (data) => {
        showFriendRequestToast(data.fromUsername);
        if (!window.myFriendRequests) window.myFriendRequests = [];
        let from = data.fromUsername;
        if (!window.myFriendRequests.some(r => (typeof r === 'string' ? r : r.username).toLowerCase() === from.toLowerCase())) {
            window.myFriendRequests.push(from);
        }
        updateFriendshipBadges();
        if (currentFriendsTab === 'requests') renderFriendRequestsUI();
    });

    socket.on('friendRequestsUpdate', (requests) => {
        window.myFriendRequests = requests || [];
        updateFriendshipBadges();
        if (currentFriendsTab === 'requests') renderFriendRequestsUI();
    });

    socket.on('friendListUpdate', (friends) => {
        window.myFriendsList = friends || [];
        renderFriendsListUI(friends);
        if (currentInteractingPlayer) {
            updateFriendshipButtonState(currentInteractingPlayer.name);
        }
    });

    socket.on('propInventoryUpdate', (propInv) => {
        window.myPropInventory = propInv || {};
        if (propInv && propInv['props_jammer'] !== undefined) {
            window.myJammerCount = Number(propInv['props_jammer']) || 0;
        }
        if (propInv && propInv['props_zeus_yildirimi'] !== undefined) {
            window.myZeusCount = Number(propInv['props_zeus_yildirimi']) || 0;
        }
        if (propInv && propInv['props_mug_knife'] !== undefined) {
            window.myMugKnifeCount = Number(propInv['props_mug_knife']) || 0;
        }
        updatePropsCountBadge();
        if (isItemInventoryOpen) renderItemInventoryUI();
        if (typeof renderWardrobeUI === 'function') renderWardrobeUI();
    });

    socket.on('teaGiftReceived', (data) => {
        showSocialNotificationToast('☕', 'Çay İkramı!', `${data.from} sana tavşan kanı bir çay ısmarladı! (5 dakika elinde).`);
    });

    socket.on('teaTimerStarted', (data) => {
        showSocialNotificationToast('☕', 'Tavşan Kanı Çay!', 'Çayını aldın, 5 dakika boyunca elinde kalacak. Afiyet olsun!');
    });

    socket.on('teaExpired', () => {
        showSocialNotificationToast('☕', 'Çay Bitti!', '5 dakikalık süre doldu, çay bardağın alındı.');
    });

    socket.on('moneyGiftReceived', (data) => {
        showSocialNotificationToast('💸', 'Para Transferi!', `${data.from} hesabına ${data.amount} TL gönderdi!`);
    });

    socket.on('propGiftReceived', (data) => {
        showSocialNotificationToast('🎁', 'Eşya Hediyesi!', `${data.from} sana yeni bir el eşyası hediye etti! Çantana eklendi.`);
    });
}


// Socket Profil ve Beğeni Olay Dinleyicileri
if (typeof socket !== 'undefined') {
    socket.on('profileDetailsResult', (data) => {
        if (!currentInteractingPlayer || !data) return;
        const isTargetMatch = (data.targetName && currentInteractingPlayer.name && currentInteractingPlayer.name.toLowerCase() === data.targetName.toLowerCase()) || (data.targetId && currentInteractingPlayer.id === data.targetId) || (data.isAnon && (currentInteractingPlayer.name === '???' || currentInteractingPlayer.isAnon));
        if (isTargetMatch) {
            const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
            const isSelf = !!data.isSelf;

            BazaarProfile.show(data.isAnon ? 'beyaz' : data.profilePanel);

            if (data.isAnon && !isSelf) {
                updateRatingButtonsUI(0, 0, null);
                updateProfileMottoUI(data.motto || '🎭 Kimliği gizlenmiş gizemli yabancı...', false);
                updateProfileMoodUI('none', false);
                renderProfileSquareBadges({ isAnon: true }, false);
                const xpContainer = document.getElementById('profileLiveXpContainer');
                if (xpContainer) xpContainer.style.display = 'none';
                return;
            }

            updateRatingButtonsUI(data.likes, data.dislikes, data.userRating);
            
            // Motto güncelle
            if (data.motto !== undefined) {
                updateProfileMottoUI(data.motto, isSelf);
                if (isSelf) window.myMotto = data.motto;
            }

            // Ruh Hali (Mood) güncelle
            if (data.mood) {
                updateProfileMoodUI(data.mood, isSelf);
                if (isSelf) window.myMood = data.mood;
            }

            // Rozetleri render et (Level daima 1. yuva, sonrakiler kazanılma sırasıyla)
            const statsObj = Object.assign({}, data.gameStats || {}, {
                level: data.level,
                totalXP: data.totalXP,
                currentProgress: data.currentProgress !== undefined ? data.currentProgress : (data.gameStats && data.gameStats.currentProgress),
                targetXP: data.targetXP !== undefined ? data.targetXP : (data.gameStats && data.gameStats.targetXP),
                badgeUnlockOrder: data.badgeUnlockOrder || (data.gameStats && data.gameStats.badgeUnlockOrder),
                badgeLevels: data.badgeLevels
            });
            renderProfileSquareBadges(statsObj, isSelf);

            // Canlı XP Barını güncelle (YALNIZCA KİŞİ KENDİ PROFİLİNİ AÇTIĞINDA GÖRÜNÜR)
            const xpContainer = document.getElementById('profileLiveXpContainer');
            if (xpContainer) {
                if (!isSelf) {
                    xpContainer.style.display = 'none';
                } else {
                    xpContainer.style.display = 'block';
                    const lvl = (statsObj.level !== undefined && statsObj.level !== null) ? Math.max(1, Number(statsObj.level)) : 1;
                    const cur = (statsObj.currentProgress !== undefined) ? Number(statsObj.currentProgress) : 0;
                    const tgt = (statsObj.targetXP !== undefined && statsObj.targetXP > 0) ? Number(statsObj.targetXP) : (lvl === 1 ? 20 : Math.floor(20 * Math.pow(lvl - 1, 1.42)));
                    const pct = tgt > 0 ? Math.min(100, Math.max(0, Math.floor((cur / tgt) * 100))) : 100;
                    const tEl = document.getElementById('profileLiveXpTitle');
                    const txtEl = document.getElementById('profileLiveXpText');
                    const fEl = document.getElementById('profileLiveXpFill');
                    if (tEl) tEl.innerHTML = '<span>⚡</span> <em style="font-style:normal">Seviye ' + lvl + '<span class="bz-pct"> İlerlemesi</span></em>';
                    if (txtEl) txtEl.innerHTML = cur.toLocaleString('tr-TR') + ' / ' + tgt.toLocaleString('tr-TR') + ' XP<span class="bz-pct"> (%' + pct + ')</span>';
                    if (fEl) fEl.style.width = pct + '%';
                }
            }

            // Hedefe yönelik 24 saat gasp soğuma sayacı (Madde 3)
            if (data.mugCooldownRemMs !== undefined) {
                currentInteractingPlayer.mugCooldownRemMs = data.mugCooldownRemMs;
                currentInteractingPlayer.mugCooldownReceivedAt = Date.now();
                updateProfileMugCooldownUI();
                if (window._profileMugCooldownInterval) {
                    clearInterval(window._profileMugCooldownInterval);
                    window._profileMugCooldownInterval = null;
                }
                if (data.mugCooldownRemMs > 0) {
                    window._profileMugCooldownInterval = setInterval(updateProfileMugCooldownUI, 1000);
                }
            }
        }
    });

    function updateProfileBadgesLive(xpData) {
        if (!xpData) return;
        const modal = document.getElementById('playerInteractionModal');
        if (!modal || modal.style.display === 'none') return;
        if (!currentInteractingPlayer) return;
        const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
        const isSelf = (uname && currentInteractingPlayer.name && uname.toLowerCase() === currentInteractingPlayer.name.toLowerCase());
        if (!isSelf) return;

        if (cachedCurrentBadgeDataList && cachedCurrentBadgeDataList.length > 0) {
            const residentBadge = cachedCurrentBadgeDataList.find(b => b.badgeId === 'resident');
            if (residentBadge) {
                const lvl = xpData.currentLevel || xpData.level || residentBadge.level;
                residentBadge.level = lvl;
                residentBadge.levelTag = 'Lv. ' + lvl;
                if (xpData.currentProgress !== undefined) {
                    residentBadge.count = Number(xpData.currentProgress);
                    residentBadge.currentCount = Number(xpData.currentProgress);
                }
                if (xpData.targetXP !== undefined) {
                    residentBadge.targetCount = Number(xpData.targetXP);
                }
                residentBadge.progressPct = residentBadge.targetCount > 0 ? Math.min(100, Math.floor((residentBadge.currentCount / residentBadge.targetCount) * 100)) : 100;
                residentBadge.title = (window.LevelClient && typeof window.LevelClient.getLevelTitle === 'function') ? window.LevelClient.getLevelTitle(lvl) : (typeof getLevelTitleHelper === 'function' ? getLevelTitleHelper(lvl) : residentBadge.title);
                residentBadge.nextGoalText = lvl < 100 ? ('Seviye ' + (lvl + 1) + ' için ' + Math.max(0, residentBadge.targetCount - residentBadge.currentCount) + ' XP kaldı') : 'Maksimum Seviyeye Ulaşıldı';

                const slotEl = document.getElementById('profileBadgeSquare_0');
                if (slotEl) {
                    const numEl = slotEl.querySelector('.badge-huge-level-number');
                    if (numEl) {
                        numEl.textContent = lvl;
                        if (String(lvl).length >= 3) numEl.classList.add('digits-3');
                        else numEl.classList.remove('digits-3');
                    }
                }

                // Canlı XP Barını da anında güncelle
                const xpContainer = document.getElementById('profileLiveXpContainer');
                if (xpContainer && isSelf) {
                    const tEl = document.getElementById('profileLiveXpTitle');
                    const txtEl = document.getElementById('profileLiveXpText');
                    const fEl = document.getElementById('profileLiveXpFill');
                    if (tEl) tEl.innerHTML = '<span>⚡</span> <em style="font-style:normal">Seviye ' + lvl + '<span class="bz-pct"> İlerlemesi</span></em>';
                    if (txtEl) txtEl.textContent = residentBadge.currentCount.toLocaleString('tr-TR') + ' / ' + residentBadge.targetCount.toLocaleString('tr-TR') + ' XP (%' + residentBadge.progressPct + ')';
                    if (fEl) fEl.style.width = residentBadge.progressPct + '%';
                }
            }
        }
    }
    window.updateProfileBadgesLive = updateProfileBadgesLive;

    socket.on('playerMottoUpdated', (data) => {
        if (data && data.motto !== undefined) {
            window.myMotto = data.motto;
        }
    });

    socket.on('playerMottoChanged', (data) => {
        if (!data || !data.username) return;
        if (currentInteractingPlayer && currentInteractingPlayer.name.toLowerCase() === data.username.toLowerCase()) {
            const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
            const isSelf = (uname && currentInteractingPlayer.name && uname.toLowerCase() === currentInteractingPlayer.name.toLowerCase());
            updateProfileMottoUI(data.motto, isSelf);
        }
    });

    socket.on('playerMoodUpdated', (data) => {
        if (data && data.mood) {
            window.myMood = data.mood;
        }
    });

    socket.on('playerMoodChanged', (data) => {
        if (!data || !data.username) return;
        if (currentInteractingPlayer && currentInteractingPlayer.name.toLowerCase() === data.username.toLowerCase()) {
            const uname = (typeof window.myUsername !== 'undefined' && window.myUsername) ? window.myUsername : (typeof myUsername !== 'undefined' ? myUsername : '');
            const isSelf = (uname && currentInteractingPlayer.name && uname.toLowerCase() === currentInteractingPlayer.name.toLowerCase());
            updateProfileMoodUI(data.mood, isSelf);
        }
    });

    socket.on('playerRatingResult', (data) => {
        if (!currentInteractingPlayer || !data || !data.targetName) return;
        if (currentInteractingPlayer.name.toLowerCase() === data.targetName.toLowerCase()) {
            updateRatingButtonsUI(data.likes, data.dislikes, data.userRating);
        }
    });

    socket.on('playerRatingUpdated', (data) => {
        if (!currentInteractingPlayer || !data || !data.targetName) return;
        if (currentInteractingPlayer.name.toLowerCase() === data.targetName.toLowerCase()) {
            const likeNum = document.getElementById('interactionLikesNum');
            const dislikeNum = document.getElementById('interactionDislikesNum');
            if (likeNum && data.likes !== undefined) likeNum.innerText = data.likes;
            if (dislikeNum && data.dislikes !== undefined) dislikeNum.innerText = data.dislikes;
        }
    });
}

// --- KİŞİSEL SESSİZE ALMA (MUTE) & ŞİKAYET (RAPORLAMA) ---
const MUTED_STORAGE_KEY = 'metaverse_muted_players_v1';
const personalMutedSet = (() => {
    try {
        const raw = localStorage.getItem(MUTED_STORAGE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr.map(n => String(n).toLowerCase().trim()).filter(Boolean) : []);
    } catch (_) {
        return new Set();
    }
})();

function savePersonalMutedSet() {
    try {
        localStorage.setItem(MUTED_STORAGE_KEY, JSON.stringify(Array.from(personalMutedSet)));
    } catch (_) {}
}

function isPlayerPersonalMuted(username) {
    if (!username || typeof username !== 'string') return false;
    return personalMutedSet.has(username.toLowerCase().trim());
}
window.isPlayerPersonalMuted = isPlayerPersonalMuted;

function togglePersonalMute(username) {
    if (!username || typeof username !== 'string') return false;
    const key = username.toLowerCase().trim();
    if (!key) return false;
    let nowMuted = false;
    if (personalMutedSet.has(key)) {
        personalMutedSet.delete(key);
        nowMuted = false;
    } else {
        personalMutedSet.add(key);
        nowMuted = true;
    }
    savePersonalMutedSet();
    return nowMuted;
}
window.togglePersonalMute = togglePersonalMute;

function toggleMuteInteractingPlayer() {
    if (!currentInteractingPlayer || !currentInteractingPlayer.name) return;
    const targetName = currentInteractingPlayer.name;
    const muted = togglePersonalMute(targetName);
    const iconEl = document.getElementById('interactionMuteIcon');
    const tipEl = document.getElementById('interactionMuteTooltip');
    if (iconEl) iconEl.textContent = muted ? '🔊' : '🔇';
    if (tipEl) tipEl.textContent = muted ? '🔊 Susturmayı Kaldır' : '🔇 Sadece Bende Sustur';
    if (typeof showToast === 'function') {
        showToast(muted ? `🔇 ${targetName} sadece senin ekranında susturuldu.` : `🔊 ${targetName} susturulması kaldırıldı.`, 'info');
    }
}
window.toggleMuteInteractingPlayer = toggleMuteInteractingPlayer;

function reportInteractingPlayer() {
    if (!currentInteractingPlayer || !currentInteractingPlayer.name) return;
    const targetName = currentInteractingPlayer.name;
    const reason = prompt(`🚩 "${targetName}" oyuncusunu şikayet etme sebebinizi kısaca yazın:`, 'Hakaret / Spam / Kural İhlali');
    if (reason === null) return;
    const trimmed = reason.trim();
    if (!trimmed) return;
    if (typeof socket !== 'undefined' && socket.connected) {
        socket.emit('reportPlayer', {
            targetUsername: targetName,
            reason: trimmed.slice(0, 150),
            room: typeof currentRoom !== 'undefined' ? currentRoom : 'sokak'
        });
    }
}
window.reportInteractingPlayer = reportInteractingPlayer;
