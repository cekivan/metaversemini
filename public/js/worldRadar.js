// public/js/worldRadar.js — Paket B: Canlı Dünya Radarı (Sosyal Çekim & Keşif)
(function () {
    'use strict';

    const RADAR_PLACES = [
        { id: 'dostlar_kiraathanesi', icon: '☕', name: 'Dostlar Kıraathanesi', sub: '101 Okey · Batak · Tavla · Bilardo', cat: 'game', accent: '#f59e0b' },
        { id: 'kafe',                 icon: '🎮', name: 'VIP Oyun Salonu',      sub: '101 · Satranç · XOX · Amiral',       cat: 'game', accent: '#38bdf8' },
        { id: 'sokak',                icon: '🌳', name: 'Ana Meydan',           sub: 'Buluşma · Market · Emlak Ofisi',     cat: 'explore', accent: '#10b981' },
        { id: 'meydan_neon',          icon: '🌃', name: 'Yeni Meydan 1',        sub: 'İzometrik Mahalle & Sohbet',         cat: 'explore', accent: '#22d3ee' },
        { id: 'sahilv2',              icon: '🏖️', name: 'Sahil V2',             sub: 'Balık Tutma · Kuğu Tekne',           cat: 'game', accent: '#06b6d4' },
        { id: 'sahil_yolu',           icon: '🌴', name: 'Sahil Yolu Kordonu',   sub: 'Kıyı Gezintisi & Gün Batımı',        cat: 'explore', accent: '#0ea5e9' },
        { id: 'avm_kat1',             icon: '🛍️', name: 'Grand Sahil AVM',      sub: '2 Katlı Trend Butikler',             cat: 'explore', accent: '#ec4899' },
        { id: 'star_caddesi',         icon: '🌟', name: 'Star Caddesi',         sub: 'Moda · Vitrin · Buluşma',            cat: 'explore', accent: '#facc15' },
        { id: 'dedenin_yeri',         icon: '🎰', name: 'Dedenin Yeri',         sub: 'Blackjack 21 · Rulet · Slot',        cat: 'game', accent: '#a855f7' },
        { id: 'kultur_merkezi_lobi',  icon: '🎭', name: 'Kültür Merkezi',       sub: 'Konser Sahnesi · Sinema',            cat: 'explore', accent: '#f43f5e' },
        { id: 'housing_portal',       icon: '🏡', name: 'Konutlar & Evler',     sub: 'Kendi Evin & Arkadaş Ziyareti',      cat: 'explore', accent: '#8b5cf6' },
        { id: 'cadde2',               icon: '⛏️', name: '2. Cadde & Maden',     sub: 'Kaya Madeni · Botanik · VIP',        cat: 'game', accent: '#fb923c' }
    ];

    const ROOM_NAME_MAP = {};
    RADAR_PLACES.forEach(p => { ROOM_NAME_MAP[p.id] = p.name; });
    ROOM_NAME_MAP.cadde = '1. Cadde';
    ROOM_NAME_MAP.sahil = 'Sahil';
    ROOM_NAME_MAP.mine_cave = 'Maden Ocağı';
    ROOM_NAME_MAP.botanic_shop = 'Botanik Sera';
    ROOM_NAME_MAP.vip_club = 'VIP Kulüp';
    ROOM_NAME_MAP.pet_shop = 'Pet Shop';
    ROOM_NAME_MAP.market = 'Market';
    ROOM_NAME_MAP.emlakci = 'Emlak Ofisi';
    ROOM_NAME_MAP.nargile_cafe = 'Nargile & 101';
    ROOM_NAME_MAP.ganyan = 'Hipodrom';
    ROOM_NAME_MAP.avm_kat2 = 'AVM Kat 2';

    const GAME_EMOJI = {
        okey101: '🀄',
        batak: '🃏',
        tavla: '🎲',
        billiard: '🎱',
        chess: '♟️',
        xox: '⭕',
        amiral: '🚢',
        dost_kazigi: '🔥'
    };

    let radarState = {
        totalOnline: 1,
        roomCounts: {},
        fishingCount: 0,
        openTables: [],
        onlineFriends: [],
        hottestRoom: 'dostlar_kiraathanesi',
        hottestCount: 0,
        ts: 0
    };
    let activeFilter = 'all'; // 'all' | 'game' | 'explore'
    let pollTimer = null;

    function esc(s) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(s);
        return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function escJs(s) {
        return String(s || '')
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function getCurrentRoomId() {
        if (typeof currentRoom !== 'undefined' && currentRoom) return currentRoom;
        return window.currentRoom || 'sokak';
    }

    function getRoomTitle(roomId) {
        if (!roomId) return 'Meydan';
        if (ROOM_NAME_MAP[roomId]) return ROOM_NAME_MAP[roomId];
        if (String(roomId).startsWith('house_')) return 'Özel Ev';
        if (String(roomId).startsWith('avm_magaza_')) return 'AVM Mağazası';
        return String(roomId).replace(/_/g, ' ');
    }

    function notify(msg) {
        if (typeof window.showFloatingToast === 'function') {
            window.showFloatingToast(msg);
            return;
        }
        const t = document.getElementById('reactionToast');
        if (t) {
            t.textContent = msg;
            t.style.display = 'block';
            setTimeout(() => { t.style.display = 'none'; }, 2400);
        }
    }

    function updateHotDot() {
        const dot = document.getElementById('mmRadarHotDot');
        if (!dot) return;
        const hasWaiting = Array.isArray(radarState.openTables) && radarState.openTables.length > 0;
        dot.style.display = hasWaiting ? 'inline-block' : 'none';
        if (hasWaiting) {
            const top = radarState.openTables[0];
            dot.title = `${top.name}: ${top.isActive ? 'Canlı oyun (boş bot koltuğu)' : top.waitingFor + ' kişi aranıyor!'}`;
        }
    }

    function requestRadar() {
        if (window.socket && window.socket.connected) {
            window.socket.emit('getWorldRadar');
        }
    }

    function syncRoomCounts(counts) {
        if (!counts || typeof counts !== 'object') return;
        radarState.roomCounts = { ...counts };
        const menu = document.getElementById('placesDropdownMenu');
        if (menu && (menu.style.display === 'flex' || menu.classList.contains('active'))) {
            render();
        }
    }

    function setFilter(cat, ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        activeFilter = cat || 'all';
        render();
    }

    function closeRadarMenu() {
        const menu = document.getElementById('placesDropdownMenu');
        if (menu) {
            menu.style.display = 'none';
            menu.classList.remove('active');
        }
        const arrow = document.getElementById('placesArrow');
        if (arrow) arrow.style.transform = 'rotate(0deg)';
    }

    function jumpToPlace(placeId) {
        closeRadarMenu();
        if (typeof window.selectPlace === 'function') {
            window.selectPlace(placeId);
        } else if (typeof window.changeRoom === 'function') {
            window.changeRoom(placeId);
        }
    }

    function jumpToTable(targetRoom, baseType, tableName) {
        closeRadarMenu();
        const cur = getCurrentRoomId();
        const openLobby = () => {
            if (baseType && window.socket && window.socket.connected) {
                window.socket.emit('requestTableOptions', baseType);
            }
        };
        if (cur !== targetRoom) {
            if (typeof window.changeRoom === 'function') window.changeRoom(targetRoom);
            notify(`🎯 ${tableName || 'Oyun masasına'} gidiliyor...`);
            setTimeout(openLobby, 550);
        } else {
            openLobby();
        }
    }

    function jumpToPlayerRoom(roomId, username) {
        if (!roomId || roomId === 'hidden') return;
        closeRadarMenu();
        if (typeof window.closeOnlinePlayersModal === 'function') window.closeOnlinePlayersModal();
        const cur = getCurrentRoomId();
        if (cur === roomId) {
            notify(`📍 Zaten ${username ? username + ' ile' : ''} aynı mekandasın!`);
            return;
        }
        if (typeof window.changeRoom === 'function') {
            window.changeRoom(roomId);
            if (username) notify(`🚀 ${username} oyuncusunun yanına (${getRoomTitle(roomId)}) ışınlandın!`);
        }
    }

    function jumpToFun() {
        const cur = getCurrentRoomId();
        // 1) Oyuncu bekleyen açık masa varsa direkt oraya!
        if (radarState.openTables && radarState.openTables.length > 0) {
            const t = radarState.openTables[0];
            jumpToTable(t.targetRoom, t.baseType, t.name);
            return;
        }
        // 2) Çevrimiçi başka odada bir arkadaş varsa yanına!
        if (radarState.onlineFriends && radarState.onlineFriends.length > 0) {
            const f = radarState.onlineFriends.find(x => !x.isInSameRoom && x.room && !x.room.startsWith('house_'));
            if (f) {
                jumpToPlayerRoom(f.room, f.username);
                return;
            }
        }
        // 3) En kalabalık / sıcak mekana ışınlan!
        const target = radarState.hottestRoom || (cur === 'dostlar_kiraathanesi' ? 'sahilv2' : 'dostlar_kiraathanesi');
        jumpToPlace(target);
        notify(`🔥 En hareketli mekana geçildi: ${getRoomTitle(target)}`);
    }

    function render() {
        const root = document.getElementById('mmRadarRoot');
        if (!root) return;

        const curRoom = getCurrentRoomId();
        const counts = Object.assign({}, window.roomPlayerCounts || {}, radarState.roomCounts || {});
        const totalOnline = Math.max(1, Number(radarState.totalOnline) || Object.values(counts).reduce((a, b) => a + (Number(b) || 0), 0) || 1);

        // 1) Açık / Bekleyen Oyun Masaları bölümü (yalnızca canlı masa varsa görünür)
        let tablesHtml = '';
        if (radarState.openTables && radarState.openTables.length > 0) {
            const rows = radarState.openTables.slice(0, 3).map(t => {
                const em = GAME_EMOJI[t.category] || '🎲';
                const statusBadge = t.isActive
                    ? `<span class="mm-radar-pill live">Canlı · ${t.waitingFor} Bot Koltuğu</span>`
                    : `<span class="mm-radar-pill hot">${t.seated}/${t.min} · ${t.waitingFor} Kişi Aranıyor!</span>`;
                const betTag = t.bet > 0 ? ` · ${t.bet} TL` : ' · Ücretsiz';
                return `
                    <button type="button" class="mm-radar-table-card" onclick="window.WorldRadar.jumpToTable('${escJs(t.targetRoom)}','${escJs(t.baseType)}','${escJs(t.name)}')">
                        <span class="mm-radar-table-ic">${em}</span>
                        <div class="mm-radar-table-meta">
                            <div class="mm-radar-table-name">${esc(t.name)}<span class="mm-radar-table-bet">${betTag}</span></div>
                            <div class="mm-radar-table-sub">${statusBadge}</div>
                        </div>
                        <span class="mm-radar-go">Katıl →</span>
                    </button>
                `;
            }).join('');
            tablesHtml = `
                <div class="mm-radar-sec">
                    <div class="mm-radar-sec-title"><span>🔥 Açık Oyun Masaları</span></div>
                    <div class="mm-radar-table-list">${rows}</div>
                </div>
            `;
        }

        // 2) Çevrimiçi Arkadaşlar bölümü (yalnızca çevrimiçi arkadaş varsa görünür)
        let friendsHtml = '';
        if (radarState.onlineFriends && radarState.onlineFriends.length > 0) {
            const chips = radarState.onlineFriends.slice(0, 6).map(f => {
                const loc = getRoomTitle(f.room);
                const actionLabel = f.isInSameRoom ? 'Yanında' : 'Git →';
                return `
                    <button type="button" class="mm-radar-friend-chip ${f.isInSameRoom ? 'same' : ''}" onclick="window.WorldRadar.jumpToPlayerRoom('${escJs(f.room)}','${escJs(f.username)}')" title="${esc(f.username)} · ${esc(loc)}">
                        <span class="mm-radar-live-dot"></span>
                        <span class="mm-radar-friend-name">${esc(f.username)}</span>
                        <span class="mm-radar-friend-loc">${esc(loc)}</span>
                        <span class="mm-radar-friend-go">${actionLabel}</span>
                    </button>
                `;
            }).join('');
            friendsHtml = `
                <div class="mm-radar-sec">
                    <div class="mm-radar-sec-title"><span>👥 Çevrimiçi Arkadaşlar</span></div>
                    <div class="mm-radar-friends-wrap">${chips}</div>
                </div>
            `;
        }

        // 3) Canlı Mekan Kartları (Kategori filtresi + canlı kalabalık sırası)
        const list = RADAR_PLACES
            .filter(p => activeFilter === 'all' || p.cat === activeFilter)
            .map((p, idx) => {
                let cnt = Number(counts[p.id]) || 0;
                if (p.id === 'avm_kat1') cnt += (Number(counts.avm_kat2) || 0);
                if (p.id === 'sahilv2') cnt += (Number(counts.sahil) || 0);
                if (p.id === 'cadde2') cnt += (Number(counts.mine_cave) || 0) + (Number(counts.botanic_shop) || 0);
                if (p.id === 'kultur_merkezi_lobi') cnt += (Number(counts.kultur_merkezi_sahne) || 0) + (Number(counts.kultur_merkezi_sinema) || 0);
                const isHere = (curRoom === p.id) || (p.id === 'housing_portal' && String(curRoom).startsWith('house_'));
                return { ...p, cnt, isHere, origIdx: idx };
            })
            .sort((a, b) => {
                if (b.cnt !== a.cnt) return b.cnt - a.cnt;
                return a.origIdx - b.origIdx;
            });

        const cardsHtml = list.map(p => {
            let subText = p.sub;
            if (p.id === 'sahilv2' && radarState.fishingCount > 0) {
                subText = `🎣 ${radarState.fishingCount} kişi şu an balıkta!`;
            }
            const badgeHtml = p.isHere
                ? `<span class="mm-radar-cnt here">BURADASIN${p.cnt > 0 ? ' · ' + p.cnt : ''}</span>`
                : (p.cnt > 0
                    ? `<span class="mm-radar-cnt active">🔥 ${p.cnt}</span>`
                    : `<span class="mm-radar-cnt">0</span>`);
            return `
                <button type="button" class="mm-radar-card ${p.isHere ? 'is-here' : ''} ${p.cnt > 0 ? 'has-players' : ''}" style="--radar-accent:${p.accent};" onclick="window.WorldRadar.jumpToPlace('${p.id}')">
                    <span class="mm-radar-card-ic">${p.icon}</span>
                    <div class="mm-radar-card-body">
                        <div class="mm-radar-card-top">
                            <span class="mm-radar-card-name">${p.name}</span>
                            ${badgeHtml}
                        </div>
                        <div class="mm-radar-card-sub">${subText}</div>
                    </div>
                </button>
            `;
        }).join('');

        root.innerHTML = `
            <div class="mm-radar-head">
                <div class="mm-radar-head-left">
                    <span class="mm-radar-title">🌍 Dünya Radarı</span>
                    <span class="mm-radar-online-pill"><span class="mm-radar-live-dot"></span>${totalOnline} Çevrimiçi</span>
                </div>
                <button type="button" class="mm-radar-fun-btn" onclick="window.WorldRadar.jumpToFun()" title="En hareketli mekana veya açık oyun masasına tek tıkla git">
                    🔥 Eğlenceye Git
                </button>
            </div>
            ${tablesHtml}
            ${friendsHtml}
            <div class="mm-radar-tabs" role="tablist">
                <button type="button" class="mm-radar-tab ${activeFilter === 'all' ? 'active' : ''}" onclick="window.WorldRadar.setFilter('all', event)">✨ Tümü</button>
                <button type="button" class="mm-radar-tab ${activeFilter === 'game' ? 'active' : ''}" onclick="window.WorldRadar.setFilter('game', event)">🎲 Oyun & Aktivite</button>
                <button type="button" class="mm-radar-tab ${activeFilter === 'explore' ? 'active' : ''}" onclick="window.WorldRadar.setFilter('explore', event)">🌴 Gezi & Alışveriş</button>
            </div>
            <div class="mm-radar-list">${cardsHtml}</div>
        `;
    }

    function onMenuOpen() {
        render();
        requestRadar();
    }

    function bindSocket() {
        if (!window.socket) return;
        window.socket.on('worldRadarUpdate', (payload) => {
            if (!payload || typeof payload !== 'object') return;
            radarState = {
                ...radarState,
                ...payload,
                roomCounts: payload.roomCounts || radarState.roomCounts || {}
            };
            updateHotDot();
            const menu = document.getElementById('placesDropdownMenu');
            if (menu && (menu.style.display === 'flex' || menu.classList.contains('active'))) {
                render();
            }
        });

        // Arka planda hafif 25 sn'lik radar nabzı (üst sol konumdaki canlı nokta güncel kalsın)
        if (!pollTimer) {
            pollTimer = setInterval(() => {
                const login = document.getElementById('loginScreen');
                const isLoggedIn = !login || login.style.display === 'none';
                if (isLoggedIn && window.socket && window.socket.connected) {
                    window.socket.emit('getWorldRadar');
                }
            }, 25000);
        }
        setTimeout(() => {
            const login = document.getElementById('loginScreen');
            if (!login || login.style.display === 'none') requestRadar();
        }, 2200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { render(); bindSocket(); });
    } else {
        render();
        bindSocket();
    }

    window.WorldRadar = {
        refresh: requestRadar,
        render,
        onMenuOpen,
        setFilter,
        syncRoomCounts,
        jumpToPlace,
        jumpToTable,
        jumpToPlayerRoom,
        jumpToFun
    };
})();
