// public/js/chatBubbles.js - Konuşma Baloncukları, Hızlı Emoji ve Yan Panel Sohbeti

let activeChatBubbles = {};
if (typeof window !== 'undefined') window.activeChatBubbles = activeChatBubbles;
let chatMessagesLog = [];
const MAX_CHAT_LOG = 60;
let activePlayerEmojis = {};
let isChatMinimized = false;
let unreadChatCount = 0;

// Kanal Yönetimi: 'all_view' (Tümü), 'room_only' (Oda), 'global_only' (Genel Evren)
let currentChatTab = 'all_view';
// Mesaj Gönderme Kanalı: 'room' veya 'all'
let activeSendChannel = 'room';

function getChatRoomLabel(roomKey) {
    if (!roomKey) return '';
    if (window.RoomManifest && typeof window.RoomManifest.getShortRoomLabel === 'function') {
        return window.RoomManifest.getShortRoomLabel(roomKey);
    }
    if (roomKey.startsWith('house_')) return 'Ev';
    return roomKey;
}

// Listeye satır ekler. Oyuncu yukarıda eski mesajları okuyorsa okuduğu yer kaymaz;
// zaten en alttaysa ya da mesajı kendi yazdıysa en son mesaja iner.
function addChatHistoryLine(historyDiv, line, isOwn) {
    const atBottom = historyDiv.scrollHeight - historyDiv.scrollTop - historyDiv.clientHeight <= 40;
    const lastLine = historyDiv.lastElementChild;
    const lastLineTop = lastLine ? lastLine.getBoundingClientRect().top : 0;

    historyDiv.appendChild(line);
    while (historyDiv.children.length > MAX_CHAT_LOG) {
        historyDiv.removeChild(historyDiv.firstChild);
    }

    if (atBottom || isOwn || !lastLine) {
        historyDiv.scrollTop = historyDiv.scrollHeight;
    } else {
        // En üstten eski satır silindiyse liste yukarı kayar; o kadar geri al
        historyDiv.scrollTop += lastLine.getBoundingClientRect().top - lastLineTop;
    }
}

function appendChatMessageToHistory(itemOrName, msg, channel, room) {
    const historyDiv = document.getElementById('chatHistory');
    if (!historyDiv) return;

    let item;
    if (typeof itemOrName === 'object' && itemOrName !== null) {
        item = itemOrName;
    } else {
        item = {
            name: itemOrName,
            msg: msg,
            channel: channel || 'room',
            room: room || ''
        };
    }

    // Sistem / Jammer Bildirimi Kontrolü
    if (item.isSystem) {
        // Sekme değişince liste kayıttan yeniden çizilir; bildirim kaybolmasın
        if (!chatMessagesLog.includes(item)) {
            chatMessagesLog.push(item);
            if (chatMessagesLog.length > MAX_CHAT_LOG) chatMessagesLog.shift();
        }
        const escFn = (typeof window.escapeHtml === 'function') ? window.escapeHtml : (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        let line = document.createElement('div');
        line.className = 'chat-msg-row chat-msg-system';
        line.style.cssText = "background: rgba(245, 158, 11, 0.15); border-left: 3px solid #f59e0b; padding: 4px 8px; border-radius: 5px; margin: 3px 0; font-size: 11.5px;";
        line.innerHTML = `<span style="font-weight: 800; color: #fde047; margin-right: 6px;">📡 BİLDİRİM</span><span style="color: #fef08a; font-weight: 600;">${escFn(item.msg)}</span>`;
        addChatHistoryLine(historyDiv, line, false);
        return;
    }

    // Aktif sekme filtresi
    if (currentChatTab === 'room_only' && item.channel !== 'room') return;
    if (currentChatTab === 'global_only' && item.channel !== 'all') return;

    let line = document.createElement('div');
    line.className = 'chat-msg-row ' + (item.channel === 'all' ? 'chat-msg-all' : 'chat-msg-room');

    // Kanal Rozeti (🌍 GENEL / 🏠 ODA)
    let badge = document.createElement('span');
    badge.style.fontSize = '9.5px';
    badge.style.fontWeight = '800';
    badge.style.padding = '1px 5px';
    badge.style.borderRadius = '4px';
    badge.style.marginRight = '5px';
    badge.style.letterSpacing = '0.3px';
    badge.style.display = 'inline-block';

    if (item.channel === 'all') {
        badge.textContent = '🌍 GENEL';
        badge.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        badge.style.color = '#18181b';
    } else {
        badge.textContent = '🏠 ODA';
        badge.style.background = 'linear-gradient(135deg, #0d9488, #059669)';
        badge.style.color = '#ffffff';
    }
    line.appendChild(badge);

    // Genel sohbette gönderenin bulunduğu oda rozeti
    let roomLabel = getChatRoomLabel(item.room);
    if (item.channel === 'all' && roomLabel) {
        let roomBadge = document.createElement('span');
        roomBadge.style.fontSize = '9px';
        roomBadge.style.background = 'rgba(255, 255, 255, 0.15)';
        roomBadge.style.color = '#fde68a';
        roomBadge.style.padding = '1px 4px';
        roomBadge.style.borderRadius = '3px';
        roomBadge.style.marginRight = '5px';
        roomBadge.textContent = roomLabel;
        line.appendChild(roomBadge);
    }

    if (item.channel === 'whisper') {
        line.style.background = 'rgba(236, 72, 153, 0.16)';
        line.style.borderLeft = '3px solid #ec4899';
        line.style.padding = '3px 8px';
        line.style.borderRadius = '5px';
    }

    // Gönderici Adı (Gizli Kimlik Maskesi Kontrolü)
    let isSenderAnon = !!(item.isAnon || item.name === '???');
    let displayName = isSenderAnon ? '???' : (item.name || 'Biri');
    let b = document.createElement('b');
    b.textContent = displayName + ': ';
    if (item.isNeonRed) {
        b.style.color = '#ff1744';
        b.style.textShadow = '0 0 8px rgba(255, 23, 68, 0.75)';
        b.style.fontWeight = '900';
    } else {
        b.style.color = item.channel === 'whisper' ? '#f472b6' : (item.channel === 'all' ? '#fde047' : '#5eead4');
    }
    line.appendChild(b);

    // Mesaj Metni
    let span = document.createElement('span');
    span.textContent = item.msg;
    span.style.color = '#ffffff';
    line.appendChild(span);

    const ownId = (typeof myId !== 'undefined' ? myId : window.myId);
    const isOwn = !!item.id && item.id === ownId;
    addChatHistoryLine(historyDiv, line, isOwn);
}

function renderChatHistory() {
    const historyDiv = document.getElementById('chatHistory');
    if (!historyDiv) return;
    historyDiv.innerHTML = "";
    chatMessagesLog.forEach(item => {
        appendChatMessageToHistory(item);
    });
}

function switchChatTab(tab) {
    currentChatTab = tab;
    document.querySelectorAll('.chat-tab-btn').forEach(btn => btn.classList.remove('active'));

    if (tab === 'all_view') {
        document.getElementById('chatTabAll')?.classList.add('active');
    } else if (tab === 'global_only') {
        document.getElementById('chatTabGlobal')?.classList.add('active');
        setActiveSendChannel('all');
        const dot = document.getElementById('tabBadgeGlobal');
        if (dot) dot.style.display = 'none';
    } else if (tab === 'room_only') {
        document.getElementById('chatTabRoom')?.classList.add('active');
        setActiveSendChannel('room');
        const dot = document.getElementById('tabBadgeRoom');
        if (dot) dot.style.display = 'none';
    }
    renderChatHistory();
}

function setActiveSendChannel(channel) {
    activeSendChannel = channel === 'all' ? 'all' : 'room';
    const btn = document.getElementById('chatChannelToggleBtn');
    const icon = document.getElementById('chatChannelIcon');
    const label = document.getElementById('chatChannelLabel');
    const input = document.getElementById('sideChatInput');

    const bInput = document.getElementById('bottomChatInput');
    const bBtn = document.getElementById('bottomChannelToggleBtn');
    const bIcon = document.getElementById('bottomChannelIcon');
    const bLabel = document.getElementById('bottomChannelLabel');

    if (activeSendChannel === 'all') {
        if (btn) {
            btn.style.borderColor = 'rgba(245, 158, 11, 0.5)';
            btn.style.background = 'linear-gradient(135deg, rgba(245, 158, 11, 0.3), rgba(217, 119, 6, 0.3))';
            btn.style.color = '#fde68a';
        }
        if (icon) icon.innerText = '🌍';
        if (label) label.innerText = 'Genel';
        if (input) {
            input.placeholder = '🌍 Genel evren sohbetine yaz (maks 50)...';
            input.style.borderColor = 'rgba(245, 158, 11, 0.45)';
        }
        if (bInput) bInput.placeholder = 'Herkese yaz';
        if (bBtn) {
            bBtn.classList.add('is-all');
            bBtn.title = 'Gönderme kanalı: Genel (Oda sohbetine geçmek için tıkla)';
            bBtn.setAttribute('aria-label', 'Sohbet kanalı: Genel');
        }
        if (bIcon) bIcon.textContent = '🌍';
        if (bLabel) bLabel.textContent = 'Genel';
    } else {
        if (btn) {
            btn.style.borderColor = 'rgba(45, 212, 191, 0.4)';
            btn.style.background = 'linear-gradient(135deg, rgba(13, 148, 136, 0.3), rgba(16, 185, 129, 0.25))';
            btn.style.color = '#5eead4';
        }
        if (icon) icon.innerText = '🏠';
        if (label) label.innerText = 'Oda';
        if (input) {
            input.placeholder = '🏠 Oda sohbetine yaz (maks 50)...';
            input.style.borderColor = 'rgba(45, 212, 191, 0.35)';
        }
        if (bInput) bInput.placeholder = 'Odaya yaz';
        if (bBtn) {
            bBtn.classList.remove('is-all');
            bBtn.title = 'Gönderme kanalı: Oda (Genel sohbete geçmek için tıkla)';
            bBtn.setAttribute('aria-label', 'Sohbet kanalı: Oda');
        }
        if (bIcon) bIcon.textContent = '🏠';
        if (bLabel) bLabel.textContent = 'Oda';
    }
}

function pushMiniChatFeedItem(item) {
    const feed = document.getElementById('mmMiniChatFeed');
    const panel = document.getElementById('sideChatContainer');
    if (!feed || !item) return;
    const isPanelOpen = panel && panel.style.display !== 'none' && getComputedStyle(panel).display !== 'none' && !panel.classList.contains('chat-minimized');
    if (isPanelOpen) return;

    const row = document.createElement('div');
    row.className = 'mm-mini-chat-line ' + (item.channel === 'all' ? 'is-global' : (item.channel === 'whisper' ? 'is-whisper' : 'is-room'));

    const chSpan = document.createElement('span');
    chSpan.className = 'mm-mini-chat-tag';
    chSpan.textContent = item.channel === 'all' ? '🌍' : (item.channel === 'whisper' ? '🔒' : '🏠');
    row.appendChild(chSpan);

    const nameB = document.createElement('b');
    nameB.textContent = (item.isAnon ? '???' : (item.name || 'Biri')) + ': ';
    row.appendChild(nameB);

    const msgSpan = document.createElement('span');
    msgSpan.textContent = item.msg || '';
    row.appendChild(msgSpan);

    feed.appendChild(row);
    while (feed.children.length > 3) {
        feed.removeChild(feed.firstChild);
    }

    setTimeout(() => { row.classList.add('fading'); }, 5800);
    setTimeout(() => { if (row.parentNode) row.parentNode.removeChild(row); }, 6500);
}

function toggleActiveSendChannel() {
    setActiveSendChannel(activeSendChannel === 'all' ? 'room' : 'all');
}

function sendSideChat() {
    const input = document.getElementById('sideChatInput');
    if (!input) return;
    let rawMsg = input.value.trim();
    if (!rawMsg) return;

    if (typeof isLocalPlayerJammed === 'function' && isLocalPlayerJammed()) {
        if (typeof showGameNotificationText === 'function') {
            showGameNotificationText("📡❌ Sinyaliniz kesildi! Jammer etkisi altındasınız, konuşamazsınız.");
        }
        return;
    }

    if (handleSpecialChatCommands(rawMsg)) {
        input.value = "";
        updateChatCharCounter();
        return;
    }

    if (!rawMsg) return;

    if (rawMsg.length > 50) {
        rawMsg = rawMsg.substring(0, 50);
    }
    if (window.socket) {
        const channelToSend = (typeof activeSendChannel !== 'undefined' && activeSendChannel) ? activeSendChannel : 'room';
        window.socket.emit('chatMessage', {
            msg: rawMsg,
            channel: channelToSend
        });

        // Karakter 2 ve avatarlar için anında ağız konuşma tetikleyicisi (ardışık mesajlarda erken kesme engeli)
        const localChatDuration = Math.min(4200, Math.max(1800, rawMsg.length * 75));
        const chatStamp = Date.now();
        if (typeof myAvatar !== 'undefined') {
            myAvatar.lastChatTime = chatStamp;
            myAvatar.lastChatDuration = localChatDuration;
            myAvatar.isChatTalking = true;
            setTimeout(() => {
                if (typeof myAvatar !== 'undefined' && myAvatar.lastChatTime === chatStamp) myAvatar.isChatTalking = false;
            }, localChatDuration);
        }
        if (typeof myId !== 'undefined' && typeof players !== 'undefined' && players[myId]) {
            players[myId].lastChatTime = chatStamp;
            players[myId].lastChatDuration = localChatDuration;
            players[myId].isChatTalking = true;
            setTimeout(() => {
                if (typeof players !== 'undefined' && players[myId] && players[myId].lastChatTime === chatStamp) players[myId].isChatTalking = false;
            }, localChatDuration);
        }

        input.value = "";
        updateChatCharCounter();
    }
}

function updateChatCharCounter(el) {
    const input = (el && el.value !== undefined) ? el : document.getElementById('sideChatInput');
    const counter = document.getElementById('chatCharCounter');
    if (input && counter) {
        const len = input.value ? input.value.length : 0;
        counter.textContent = `${len}/50`;
    }
}

function sendQuickEmoji(emoji) {
    if (!window.socket || !emoji) return;
    window.socket.emit('playerEmoji', emoji);
    if (typeof myId !== 'undefined' && myId) {
        activePlayerEmojis[myId] = { emoji: emoji, start: Date.now() };
    }
}

// Karakter Hareket Kontrolleri (WASD & Tıklayarak Yürüme) Ayarları
window.movementSettings = {
    wasdEnabled: (typeof localStorage !== 'undefined' ? localStorage.getItem('mm_move_wasd') : null) !== 'false', // Varsayılan: Açık
    clickEnabled: (typeof localStorage !== 'undefined' ? localStorage.getItem('mm_move_click') : null) !== 'false' // Varsayılan: Açık
};

function setWasdMovementEnabled(enabled) {
    window.movementSettings.wasdEnabled = !!enabled;
    if (typeof localStorage !== 'undefined') localStorage.setItem('mm_move_wasd', window.movementSettings.wasdEnabled ? 'true' : 'false');
    const chk = document.getElementById('settingWasdMovement');
    if (chk) chk.checked = window.movementSettings.wasdEnabled;
    if (!window.movementSettings.wasdEnabled && typeof keys !== 'undefined') {
        keys.w = false; keys.a = false; keys.s = false; keys.d = false;
    }
}

function setClickMovementEnabled(enabled) {
    window.movementSettings.clickEnabled = !!enabled;
    if (typeof localStorage !== 'undefined') localStorage.setItem('mm_move_click', window.movementSettings.clickEnabled ? 'true' : 'false');
    const chk = document.getElementById('settingClickMovement');
    if (chk) chk.checked = window.movementSettings.clickEnabled;
    if (!window.movementSettings.clickEnabled && typeof targetWalkPos !== 'undefined') {
        targetWalkPos = null;
    }
}
window.setWasdMovementEnabled = setWasdMovementEnabled;
window.setClickMovementEnabled = setClickMovementEnabled;

// Ayarlar Sekme Değiştirici (Ses, Ekran, Kontrol, Kumanda, Hesap)
function switchSettingsTab(tabName) {
    const tabs = ['audio', 'display', 'controls', 'joystick', 'account'];
    tabs.forEach(t => {
        const btn = document.getElementById('tabBtn_' + t);
        const pane = document.getElementById('settingsPane_' + t);
        if (t === tabName) {
            if (btn) btn.classList.add('active');
            if (pane) pane.style.display = 'flex';
        } else {
            if (btn) btn.classList.remove('active');
            if (pane) pane.style.display = 'none';
        }
    });
    if (tabName === 'display') {
        if (typeof window.syncZoomUI === 'function') window.syncZoomUI();
        if (typeof window.syncNightModeSettingUI === 'function') window.syncNightModeSettingUI();
    }
    if (tabName === 'joystick' && typeof syncSettingsModalJoystickUI === 'function') {
        syncSettingsModalJoystickUI();
    }
}
window.switchSettingsTab = switchSettingsTab;

// Ayarlar Penceresi (SFX, Müzik, Sesli Sohbet, Hareket Ayarları)
function openSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    modal.style.display = 'flex';
    switchSettingsTab('audio');
    if (typeof getAudioSettings === 'function') {
        const audioSettings = getAudioSettings();
        const sfxSlider = document.getElementById('sfxVolumeSlider');
        const sfxVal = document.getElementById('sfxVolumeVal');
        const musSlider = document.getElementById('musicVolumeSlider');
        const musVal = document.getElementById('musicVolumeVal');
        if (sfxSlider) {
            sfxSlider.value = Math.round(audioSettings.sfx * 100);
            if (sfxVal) sfxVal.innerText = `${sfxSlider.value}%`;
        }
        if (musSlider) {
            musSlider.value = Math.round(audioSettings.music * 100);
            if (musVal) musVal.innerText = `${musSlider.value}%`;
        }
    }

    // Hareket Kontrol Ayarlarını Yükle
    const wasdChk = document.getElementById('settingWasdMovement');
    if (wasdChk) wasdChk.checked = window.movementSettings.wasdEnabled;
    const clickChk = document.getElementById('settingClickMovement');
    if (clickChk) clickChk.checked = window.movementSettings.clickEnabled;

    // Ekran (Zoom & Gece Modu) Ayarlarını Senkronize Et
    if (typeof window.syncZoomUI === 'function') window.syncZoomUI();
    if (typeof window.syncNightModeSettingUI === 'function') window.syncNightModeSettingUI();

    // Sanal Kumanda (Joystick) Ayarlarını Senkronize Et
    if (typeof syncSettingsModalJoystickUI === 'function') {
        syncSettingsModalJoystickUI();
    }
}

function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    modal.style.display = 'none';
}

function handleSfxVolumeChange(val) {
    const label = document.getElementById('sfxVolumeVal');
    if (label) label.innerText = `${val}%`;
    if (typeof setSfxVolume === 'function') {
        setSfxVolume(val / 100);
    }
}

function handleMusicVolumeChange(val) {
    const label = document.getElementById('musicVolumeVal');
    if (label) label.innerText = `${val}%`;
    if (typeof setMusicVolume === 'function') {
        setMusicVolume(val / 100);
    }
}

function handleVoiceVolumeChange(val) {
    const label = document.getElementById('voiceVolumeVal');
    if (label) label.innerText = `${val}%`;
    if (window.voiceManager && typeof window.voiceManager.setVolume === 'function') {
        window.voiceManager.setVolume(val / 100);
    }
}

function updateChatUIBadges() {
    const headerBadge = document.getElementById('chatHeaderBadge');
    const topBadge = document.getElementById('topChatUnreadBadge');
    const txt = unreadChatCount > 99 ? '99+' : String(unreadChatCount);

    if (unreadChatCount > 0) {
        if (headerBadge) {
            headerBadge.innerText = txt;
            headerBadge.style.display = 'inline-block';
        }
        if (topBadge) {
            topBadge.innerText = txt;
            topBadge.style.display = 'flex';
        }
    } else {
        if (headerBadge) headerBadge.style.display = 'none';
        if (topBadge) topBadge.style.display = 'none';
    }
}

function toggleChatMinimize(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    const panel = document.getElementById('sideChatContainer');
    const minBtn = document.getElementById('chatMinimizeBtn');
    if (!panel) return;

    isChatMinimized = !isChatMinimized;
    if (isChatMinimized) {
        panel.classList.add('chat-minimized');
        if (minBtn) {
            minBtn.innerText = '□';
            minBtn.title = 'Sohbeti Genişlet';
        }
    } else {
        panel.classList.remove('chat-minimized');
        unreadChatCount = 0;
        updateChatUIBadges();
        if (minBtn) {
            minBtn.innerText = '─';
            minBtn.title = 'Simge Durumuna Küçült';
        }
        const historyDiv = document.getElementById('chatHistory');
        if (historyDiv) historyDiv.scrollTop = historyDiv.scrollHeight;
    }
}

function toggleChatPanel(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    const panel = document.getElementById('sideChatContainer');
    if (!panel) return;

    const isHidden = (panel.style.display === 'none' || getComputedStyle(panel).display === 'none');

    if (isHidden) {
        // Mobilde ana ekrandaki düğmeden açılınca sohbet kutusunun üstüne yerleşir (.bz-docked);
        // Masaüstünde (bz-desk) ve oyun masalarından açılınca yazılabilir + sürüklenebilir serbest pencere kalır.
        const isDeskMode = document.body.classList.contains('bz-desk');
        const fromHud = !!(e && e.currentTarget && e.currentTarget.id === 'chatToggleBtn');
        const useDocked = fromHud && !isDeskMode;
        panel.classList.toggle('bz-docked', useDocked);
        if (fromHud && isChatMinimized) toggleChatMinimize();
        panel.style.display = 'flex';
        if (isDeskMode) {
            const rect = panel.getBoundingClientRect();
            const outOfBounds = (rect.right > window.innerWidth + 4 || rect.left < 0 || rect.top < 4 || rect.bottom > window.innerHeight + 4);
            if (!panel.dataset.deskPositioned || outOfBounds) {
                const desk = (window.BazaarLayout && typeof window.BazaarLayout.getDeskRect === 'function')
                    ? window.BazaarLayout.getDeskRect()
                    : null;
                const pH = panel.offsetHeight || 340;
                const pW = panel.offsetWidth || 320;
                const initLeft = desk ? Math.max(12, desk.mx + 12) : 20;
                const initTop = desk
                    ? Math.max(12, Math.min(window.innerHeight - pH - 12, desk.my + desk.mh - pH - 12))
                    : Math.max(12, window.innerHeight - pH - 96);
                panel.style.left = Math.min(initLeft, Math.max(12, window.innerWidth - pW - 12)) + 'px';
                panel.style.top = initTop + 'px';
                panel.style.right = 'auto';
                panel.style.bottom = 'auto';
                panel.dataset.deskPositioned = 'true';
            }
        } else if (!useDocked && window.innerWidth <= 768) {
            const rect = panel.getBoundingClientRect();
            const isOutOfBounds = (rect.right > window.innerWidth + 4 || rect.left < 0 || rect.top < 4 || rect.top > window.innerHeight - 44);
            if (!panel.dataset.mobilePositioned || isOutOfBounds) {
                panel.style.right = '8px';
                panel.style.left = 'auto';
                panel.style.top = Math.min(54, Math.max(8, window.innerHeight - 240)) + 'px';
                panel.style.bottom = 'auto';
                panel.dataset.mobilePositioned = 'true';
            }
        }
        if (isChatMinimized) {
            panel.classList.add('chat-minimized');
        } else {
            panel.classList.remove('chat-minimized');
        }
        unreadChatCount = 0;
        updateChatUIBadges();
        updateAllChatButtons(true);
        const feed = document.getElementById('mmMiniChatFeed');
        if (feed) feed.innerHTML = '';
        const historyDiv = document.getElementById('chatHistory');
        if (historyDiv) historyDiv.scrollTop = historyDiv.scrollHeight;
    } else {
        panel.style.display = 'none';
        updateAllChatButtons(false);
    }
}

function updateAllChatButtons(isOpen) {
    const btnIds = ['chatToggleBtn', 'tableChatToggleBtn', 'bjChatToggleBtn', 'rouletteChatToggleBtn', 'slotChatToggleBtn', 'ganyanChatToggleBtn', 'xoxChatToggleBtn', 'amiralChatToggleBtn', 'chessChatToggleBtn'];
    btnIds.forEach(id => {
        const btn = document.getElementById(id);
        if (!btn) return;
        if (id === 'chatToggleBtn') {
            btn.classList.toggle('is-chat-open', !!isOpen);
            btn.title = isOpen ? 'Sohbet Geçmişini Kapat' : 'Sohbet Geçmişini Aç';
        } else if (id === 'tableChatToggleBtn') {
            const txt = document.getElementById('tableChatText');
            if (txt) txt.innerText = isOpen ? 'Sohbet Kapat' : 'Sohbet';
        } else {
            const spanText = btn.querySelector('span:last-child');
            if (spanText) spanText.innerText = isOpen ? 'Sohbet Kapat' : 'Sohbet';
        }
    });
}

// Paket A: Başlangıçta yüzen sohbet geçmişi paneli tüm ekranlarda kapalı başlar (harita nefes alsın; 💬 veya fısıltı ile açılır)
function initMobileChatPanelDefaultState() {
    if (typeof window === 'undefined') return;
    const panel = document.getElementById('sideChatContainer');
    if (panel) panel.style.display = 'none';
    updateAllChatButtons(false);
}
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMobileChatPanelDefaultState);
    } else {
        initMobileChatPanelDefaultState();
    }
}

// Alt Bar Hızlı Sohbet Gönderme (Ekrandan konuşma)
function sendBottomChat() {
    const input = document.getElementById('bottomChatInput');
    if (!input) return;
    let rawMsg = input.value.trim();
    if (!rawMsg) return;

    if (typeof isLocalPlayerJammed === 'function' && isLocalPlayerJammed()) {
        if (typeof showGameNotificationText === 'function') {
            showGameNotificationText("📡❌ Sinyaliniz kesildi! Jammer etkisi altındasınız, konuşamazsınız.");
        }
        return;
    }

    if (handleSpecialChatCommands(rawMsg)) {
        input.value = "";
        return;
    }

    if (rawMsg.length > 50) {
        rawMsg = rawMsg.substring(0, 50);
    }
    if (window.socket) {
        const channelToSend = (typeof activeSendChannel !== 'undefined' && activeSendChannel) ? activeSendChannel : 'room';
        window.socket.emit('chatMessage', {
            msg: rawMsg,
            channel: channelToSend
        });

        // Karakter 2 ve avatarlar için anında ağız konuşma tetikleyicisi (ardışık mesajlarda erken kesme engeli)
        const localChatDuration = Math.min(4200, Math.max(1800, rawMsg.length * 75));
        const chatStamp = Date.now();
        if (typeof myAvatar !== 'undefined') {
            myAvatar.lastChatTime = chatStamp;
            myAvatar.lastChatDuration = localChatDuration;
            myAvatar.isChatTalking = true;
            setTimeout(() => {
                if (typeof myAvatar !== 'undefined' && myAvatar.lastChatTime === chatStamp) myAvatar.isChatTalking = false;
            }, localChatDuration);
        }
        if (typeof myId !== 'undefined' && typeof players !== 'undefined' && players[myId]) {
            players[myId].lastChatTime = chatStamp;
            players[myId].lastChatDuration = localChatDuration;
            players[myId].isChatTalking = true;
            setTimeout(() => {
                if (typeof players !== 'undefined' && players[myId] && players[myId].lastChatTime === chatStamp) players[myId].isChatTalking = false;
            }, localChatDuration);
        }

        input.value = "";
        setTimeout(() => {
            if (input) input.focus();
        }, 10);
    }
}

// Alt Bar Hızlı Chat Tuş Yönetimi (Enter ile gönder / Boş Enter veya Escape ile oyuna dön)
function handleBottomChatKeydown(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

        const input = document.getElementById('bottomChatInput');
        if (!input) return;
        const val = (input.value || '').trim();
        if (val.length > 0) {
            sendBottomChat();
            setTimeout(() => {
                if (input) input.focus();
            }, 10);
        } else {
            // Boşken Enter'a basıldı: Chat'ten çık, imleci kaldır ve oyuna (WASD) dön
            window.lastChatExitTime = Date.now();
            input.value = "";
            input.blur();
            const canvas = document.getElementById('gameCanvas');
            if (canvas) canvas.focus();
            window.focus();
        }
    } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        window.lastChatExitTime = Date.now();
        const input = document.getElementById('bottomChatInput');
        if (input) {
            input.value = "";
            input.blur();
        }
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.focus();
        window.focus();
    }
}

// Yan Panel Chat Tuş Yönetimi
function handleSideChatKeydown(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

        const input = document.getElementById('sideChatInput');
        if (!input) return;
        const val = (input.value || '').trim();
        if (val.length > 0) {
            sendSideChat();
            setTimeout(() => {
                if (input) input.focus();
            }, 10);
        } else {
            window.lastChatExitTime = Date.now();
            input.blur();
            const canvas = document.getElementById('gameCanvas');
            if (canvas) canvas.focus();
            window.focus();
        }
    } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        window.lastChatExitTime = Date.now();
        const input = document.getElementById('sideChatInput');
        if (input) input.blur();
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.focus();
        window.focus();
    }
}

// Alt Bar Emote Menüsü Yönetimi (El Salla, Dans Et, Alkışla)
function toggleEmoteMenu(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    const menu = document.getElementById('emoteDropdownMenu');
    if (!menu) return;
    const isHidden = (menu.style.display === 'none' || !menu.style.display);
    if (isHidden) {
        if (window.BazaarHud) window.BazaarHud.closeOthers('move');
        const hasZombie = typeof isWearingZombieCostume === 'function' && isWearingZombieCostume();
        const attackButton = document.getElementById('zombieAttackAction');
        if (attackButton) attackButton.style.display = hasZombie ? 'flex' : 'none';
        menu.style.display = 'flex';
    } else {
        menu.style.display = 'none';
    }
}

function triggerEmoteAction(action) {
    if (action === 'sit_floor' && typeof players !== 'undefined' && players[myId] && players[myId].action === 'sit_floor') {
        if (typeof standUpIfSitting === 'function') standUpIfSitting();
        else if (window.socket) window.socket.emit('playerAction', { action: 'stand' });
        const menu = document.getElementById('emoteDropdownMenu');
        if (menu) menu.style.display = 'none';
        return;
    }
    if (action === 'zombie_attack' && typeof triggerZombieAttack === 'function') {
        triggerZombieAttack();
    } else if (typeof triggerPlayerAction === 'function') {
        triggerPlayerAction(action);
    } else if (window.socket) {
        window.socket.emit('playerAction', { action: action });
    }
    const menu = document.getElementById('emoteDropdownMenu');
    if (menu) menu.style.display = 'none';
}

function triggerCigaretteSmoke() {
    if (typeof myAvatar !== 'undefined') {
        myAvatar.heldItem = 'sigara';
        if (typeof players !== 'undefined' && players[myId]) {
            players[myId].heldItem = 'sigara';
        }
        if (typeof window.triggerSmokeAnimation === 'function') {
            window.triggerSmokeAnimation(myAvatar);
            if (typeof players !== 'undefined' && players[myId]) {
                window.triggerSmokeAnimation(players[myId]);
            }
        }
    }
    const menu = document.getElementById('emoteDropdownMenu');
    if (menu) menu.style.display = 'none';
}

function toggleAvatarModelQuick() {
    let cur = (typeof myAvatar !== 'undefined' && myAvatar.model) ? myAvatar.model : 'classic_2';
    let next = (cur === 'classic_2') ? 'karakter_2' : 'classic_2';
    if (typeof selectAvatarBodyModel === 'function') {
        selectAvatarBodyModel(next);
    }
    const menu = document.getElementById('emoteDropdownMenu');
    if (menu) menu.style.display = 'none';
}

function handleSpecialChatCommands(rawMsg) {
    if (!rawMsg) return false;
    let lowMsg = rawMsg.toLowerCase().trim().replace(/\s+/g, '');
    if (lowMsg === '/perf' || lowMsg === '/fps') {
        if (window.PerfMonitor && typeof window.PerfMonitor.toggle === 'function') {
            const on = window.PerfMonitor.toggle();
            if (typeof showFloatingToast === 'function') {
                showFloatingToast(on ? '📊 Performans ölçer açıldı (kapatmak için /perf veya Alt+P)' : '📊 Performans ölçer kapatıldı');
            }
        }
        return true;
    }
    if (lowMsg === '/kafe' || lowMsg === '/cafe' || lowMsg === '/oyunsalonu' || lowMsg === '/seceneka' || lowMsg === '/mapa' || lowMsg === '/salon') {
        if (typeof changeRoom === 'function') changeRoom('kafe');
        if (typeof showFloatingToast === 'function') showFloatingToast('☕ VIP Oyun Kulübü (Seçenek A: 2.5D Hacimli Mimari)');
        return true;
    }
    if (lowMsg === '/cadde' || lowMsg === '/sanalika' || lowMsg === '/1cadde') {
        if (typeof selectPlace === 'function') selectPlace('sanalika_cadde');
        else if (typeof changeRoom === 'function') changeRoom('sanalika_cadde');
        return true;
    }
    if (lowMsg === '/sahilyolu' || lowMsg === '/kordon' || lowMsg === '/sahilyol') {
        if (typeof changeRoom === 'function') changeRoom('sahil_yolu');
        if (typeof showFloatingToast === 'function') showFloatingToast('🌴 Sahil Yolu Kıyı Kordonuna Hoş Geldiniz!');
        return true;
    }
    if (lowMsg === '/avm' || lowMsg === '/avmkat1' || lowMsg === '/kat1' || lowMsg === '/alisveris') {
        if (typeof changeRoom === 'function') changeRoom('avm_kat1');
        if (typeof showFloatingToast === 'function') showFloatingToast('🛍️ Grand Sahil AVM - Zemin Kat (Trend Butikler)');
        return true;
    }
    if (lowMsg === '/avmkat2' || lowMsg === '/kat2') {
        if (typeof changeRoom === 'function') changeRoom('avm_kat2');
        if (typeof showFloatingToast === 'function') showFloatingToast('🛍️ Grand Sahil AVM - 1. Kat (VIP Lüks Butikler)');
        return true;
    }
    if (lowMsg === '/optik' || lowMsg === '/optika' || lowMsg === '/gozlukcu' || lowMsg === '/kenan') {
        if (typeof changeRoom === 'function') changeRoom('optik');
        if (typeof showFloatingToast === 'function') showFloatingToast('🕶️ Optik Gözlük Butiği (2:1 İzometrik 3D Diorama Odası)');
        return true;
    }
    if (lowMsg === '/karakter1' || lowMsg === '/model1' || lowMsg === '/k1') {
        if (typeof selectAvatarBodyModel === 'function') selectAvatarBodyModel('classic_2');
        return true;
    }
    if (lowMsg === '/karakter2' || lowMsg === '/model2' || lowMsg === '/k2') {
        if (typeof selectAvatarBodyModel === 'function') selectAvatarBodyModel('karakter_2');
        return true;
    }
    if (lowMsg === '/sigara' || lowMsg === '/smoke') {
        triggerCigaretteSmoke();
        return true;
    }
    if (lowMsg === '/dans' || lowMsg === '/dance') {
        triggerEmoteAction('dance');
        return true;
    }
    if (lowMsg === '/elsalla' || lowMsg === '/el' || lowMsg === '/wave') {
        triggerEmoteAction('wave');
        return true;
    }
    if (lowMsg === '/alkis' || lowMsg === '/alkış' || lowMsg === '/clap') {
        triggerEmoteAction('clap');
        return true;
    }
    if (lowMsg === '/otur' || lowMsg === '/sit' || lowMsg === '/bagdas' || lowMsg === '/bağdaş') {
        triggerEmoteAction('sit_floor');
        return true;
    }
    return false;
}

// Menü dışına tıklanırsa kapat
document.addEventListener('click', (e) => {
    const menu = document.getElementById('emoteDropdownMenu');
    const toggleBtn = document.getElementById('btnEmoteMenuToggle');
    if (menu && menu.style.display === 'flex') {
        if (!menu.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
            menu.style.display = 'none';
        }
    }
});

// Global olarak erişilebilir yap
window.toggleChatPanel = toggleChatPanel;
window.toggleChatMinimize = toggleChatMinimize;
window.sendSideChat = sendSideChat;
window.sendBottomChat = sendBottomChat;
window.handleBottomChatKeydown = handleBottomChatKeydown;
window.handleSideChatKeydown = handleSideChatKeydown;
window.toggleEmoteMenu = toggleEmoteMenu;
window.triggerEmoteAction = triggerEmoteAction;
window.triggerCigaretteSmoke = triggerCigaretteSmoke;
window.toggleAvatarModelQuick = toggleAvatarModelQuick;
window.handleSpecialChatCommands = handleSpecialChatCommands;
window.updateChatCharCounter = updateChatCharCounter;
window.sendQuickEmoji = sendQuickEmoji;
window.switchChatTab = switchChatTab;
window.setActiveSendChannel = setActiveSendChannel;
window.toggleActiveSendChannel = toggleActiveSendChannel;

// Socket Dinleyicileri
if (window.socket) {
    window.socket.on('chatUpdate', (data) => {
        if (!data || !data.msg || data.msg.trim() === "") return;

        // Kişisel Sessize Alma (Mute) Kontrolü — kendi mesajımız ve anonim maske ('???') hariç
        const selfId = (typeof myId !== 'undefined' ? myId : window.myId);
        let muteCheckName = ((typeof players !== 'undefined' && players[data.id]) ? players[data.id].name : '') || data.name || '';
        const whisperMatch = typeof data.name === 'string' ? data.name.match(/^🔒 \[(.+?) fısıldadı\]$/) : null;
        if (whisperMatch && whisperMatch[1]) muteCheckName = whisperMatch[1];
        if (data.id !== selfId && !data.isAnon && muteCheckName && muteCheckName !== '???' && typeof window.isPlayerPersonalMuted === 'function' && window.isPlayerPersonalMuted(muteCheckName)) {
            return;
        }

        if (window.playSound) window.playSound('chatPop');

        let channel = data.channel || 'room';
        let isSenderAnon = !!(data.isAnon || data.name === '???' || (typeof players !== 'undefined' && players[data.id] && players[data.id].anonMaskExpiresAt > Date.now()));
        let senderName = isSenderAnon ? "???" : (data.name || ((typeof players !== 'undefined' && players[data.id]) ? players[data.id].name : "Biri"));
        let senderRoom = data.room || (typeof currentRoom !== 'undefined' ? currentRoom : '');

        let item = {
            id: data.id,
            name: senderName,
            room: senderRoom,
            msg: data.msg,
            channel: channel,
            isNeonRed: !!data.isNeonRed,
            isAnon: !!data.isAnon,
            time: Date.now()
        };

        chatMessagesLog.push(item);
        if (chatMessagesLog.length > MAX_CHAT_LOG) chatMessagesLog.shift();
        appendChatMessageToHistory(item);

        // Arka plan sekmesinde yeni mesaj rozeti
        if (channel === 'all' && currentChatTab === 'room_only') {
            const dot = document.getElementById('tabBadgeGlobal');
            if (dot) dot.style.display = 'inline-block';
        } else if (channel === 'room' && currentChatTab === 'global_only') {
            const dot = document.getElementById('tabBadgeRoom');
            if (dot) dot.style.display = 'inline-block';
        }

        const panel = document.getElementById('sideChatContainer');
        const isHidden = (!panel || panel.style.display === 'none' || (panel && getComputedStyle(panel).display === 'none'));
        if (isHidden || isChatMinimized) {
            if (!selfId || data.id !== selfId) {
                unreadChatCount++;
                updateChatUIBadges();
            }
            pushMiniChatFeedItem(item);
        }

        // Konuşma Baloncuğu (Aynı odadaki oyuncular veya kendi mesajımız için)
        if (data.id) {
            if (!activeChatBubbles[data.id]) activeChatBubbles[data.id] = [];
            if (activeChatBubbles[data.id].length >= 4) {
                let oldBubble = activeChatBubbles[data.id].shift();
                clearTimeout(oldBubble.timer);
            }

            let bubbleText = (channel === 'all' ? '🌍 ' : '') + data.msg;
            let timer = setTimeout(() => {
                if (activeChatBubbles[data.id]) {
                    activeChatBubbles[data.id] = activeChatBubbles[data.id].filter(b => b.timer !== timer);
                    if (activeChatBubbles[data.id].length === 0) delete activeChatBubbles[data.id];
                }
            }, 5000);

            activeChatBubbles[data.id].push({
                text: bubbleText,
                name: senderName,
                channel: channel,
                isAnon: isSenderAnon,
                timer: timer,
                createdAt: Date.now()
            });

            // Karakter ağız animasyonu için oyuncu nesnesine anında konuşma süresi bağla (ardışık mesajda erken kesme engeli)
            const chatDuration = Math.min(4200, Math.max(1800, (data.msg ? data.msg.length * 75 : 2200)));
            const talkStamp = Date.now();
            if (typeof players !== 'undefined' && players[data.id]) {
                players[data.id].lastChatTime = talkStamp;
                players[data.id].lastChatDuration = chatDuration;
                players[data.id].isChatTalking = true;
                setTimeout(() => {
                    if (typeof players !== 'undefined' && players[data.id] && players[data.id].lastChatTime === talkStamp) players[data.id].isChatTalking = false;
                }, chatDuration);
            }
            if (typeof myId !== 'undefined' && data.id === myId) {
                if (typeof myAvatar !== 'undefined') {
                    myAvatar.lastChatTime = talkStamp;
                    myAvatar.lastChatDuration = chatDuration;
                    myAvatar.isChatTalking = true;
                    setTimeout(() => {
                        if (typeof myAvatar !== 'undefined' && myAvatar.lastChatTime === talkStamp) myAvatar.isChatTalking = false;
                    }, chatDuration);
                }
            }
        }
    });

    // Fısıltı Baş Üstü Göstergesi (Özel mesaj içeriği odaya sızmaz, baş üstünde kim kime fısıldıyor gösterilir)
    window.socket.on('chatWhisperIndicator', (data) => {
        if (!data || !data.id || !data.bubbleText) return;
        // Kullanıcı şartı: "sesi yapma" - ses çalınmaz!

        let isSenderAnon = !!(data.isAnon || (typeof players !== 'undefined' && players[data.id] && players[data.id].anonMaskExpiresAt > Date.now()));
        let senderName = isSenderAnon ? "???" : (data.senderName || "");

        if (!activeChatBubbles[data.id]) activeChatBubbles[data.id] = [];
        if (activeChatBubbles[data.id].length >= 4) {
            let oldBubble = activeChatBubbles[data.id].shift();
            clearTimeout(oldBubble.timer);
        }

        let timer = setTimeout(() => {
            if (activeChatBubbles[data.id]) {
                activeChatBubbles[data.id] = activeChatBubbles[data.id].filter(b => b.timer !== timer);
                if (activeChatBubbles[data.id].length === 0) delete activeChatBubbles[data.id];
            }
        }, 4500);

        activeChatBubbles[data.id].push({
            text: data.bubbleText,
            name: senderName,
            channel: 'whisper_indicator',
            isAnon: isSenderAnon,
            timer: timer,
            createdAt: Date.now()
        });

        // Fısıldama esnasında kısa ağız kıpırdama animasyonu (ardışık mesaj yarışı korumalı)
        const chatDuration = 2500;
        const talkStamp = Date.now();
        if (typeof players !== 'undefined' && players[data.id]) {
            players[data.id].lastChatTime = talkStamp;
            players[data.id].lastChatDuration = chatDuration;
            players[data.id].isChatTalking = true;
            setTimeout(() => { if (typeof players !== 'undefined' && players[data.id] && players[data.id].lastChatTime === talkStamp) players[data.id].isChatTalking = false; }, chatDuration);
        }
        if (typeof myId !== 'undefined' && data.id === myId) {
            if (typeof myAvatar !== 'undefined') {
                myAvatar.lastChatTime = talkStamp;
                myAvatar.lastChatDuration = chatDuration;
                myAvatar.isChatTalking = true;
                setTimeout(() => { if (typeof myAvatar !== 'undefined' && myAvatar.lastChatTime === talkStamp) myAvatar.isChatTalking = false; }, chatDuration);
            }
        }
    });
}
