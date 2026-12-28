// public/js/worldRadar.js — Paket B: Canlı Dünya Radarı (Sosyal Çekim & Keşif)
(function () {
    'use strict';

    // Sıra, img/ui/places.jpg içindeki küçük resimlerin sırasıdır (4 sütun x 3 satır); değişirse resim de değişmeli
    const RADAR_PLACES = [
        { id: 'dostlar_kiraathanesi', name: 'Dostlar Kıraathanesi', sub: 'Okey, batak, tavla' },
        { id: 'kafe',                 name: 'Oyun Salonu',          sub: 'Bilardo, satranç, XOX' },
        { id: 'meydan_neon',          name: 'Yeni Meydan',          sub: 'Buluşma ve sohbet' },
        { id: 'sokak',                name: 'Ana Meydan',           sub: 'Market, emlak ofisi' },
        { id: 'sahilv2',              name: 'Sahil',                sub: 'Balık, kuğu tekne' },
        { id: 'sahil_yolu',           name: 'Sahil Yolu',           sub: 'Kıyı gezintisi' },
        { id: 'avm_kat1',             name: 'AVM',                  sub: 'İki kat butik' },
        { id: 'star_caddesi',         name: 'Star Caddesi',         sub: 'Moda ve vitrin' },
        { id: 'dedenin_yeri',         name: 'Dedenin Yeri',         sub: 'Blackjack, rulet, slot' },
        { id: 'kultur_merkezi_lobi',  name: 'Kültür Merkezi',       sub: 'Konser ve sinema' },
        { id: 'housing_portal',       name: 'Konutlar',             sub: 'Evin ve arkadaşların' },
        { id: 'cadde2',               name: '2. Cadde ve Maden',    sub: 'Maden, botanik' }
    ];

    // Haritada ayrı kartı olmayan odalar hangi kartın içinde sayılır
    const PARENT_PLACE = {
        avm_kat2: 'avm_kat1',
        sahil: 'sahilv2',
        mine_cave: 'cadde2',
        botanic_shop: 'cadde2',
        kultur_merkezi_sahne: 'kultur_merkezi_lobi',
        kultur_merkezi_sinema: 'kultur_merkezi_lobi',
        kultur_merkezi_kulis: 'kultur_merkezi_lobi'
    };
    function placeOf(roomId) {
        const r = String(roomId || '');
        if (r.startsWith('house_')) return 'housing_portal';
        if (r.startsWith('avm_magaza_')) return 'avm_kat1';
        return PARENT_PLACE[r] || r;
    }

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
    let pollTimer = null;
    let lastHtml = '';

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

    function closeRadarMenu() {
        const menu = document.getElementById('placesDropdownMenu');
        if (menu) {
            menu.style.display = 'none';
            menu.classList.remove('active');
        }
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

        const table = (radarState.openTables || [])[0];
        const tableHtml = table ? `
            <button type="button" class="bz-hmm" onclick="window.WorldRadar.jumpToTable('${escJs(table.targetRoom)}','${escJs(table.baseType)}','${escJs(table.name)}')">
                <i>${GAME_EMOJI[table.category] || '🎲'}</i>
                <span><b>${esc(table.name)}</b><small>${table.isActive ? 'Oyun sürüyor' : table.seated + '/' + table.min} · ${table.isActive ? table.waitingFor + ' bot koltuğu boş' : table.waitingFor + ' kişi aranıyor'} · ${table.bet > 0 ? Number(table.bet).toLocaleString('tr-TR') + ' TL' : 'Ücretsiz'}</small></span>
                <em>Katıl</em>
            </button>` : '';

        const perPlace = {};
        Object.keys(counts).forEach((r) => {
            const p = placeOf(r);
            perPlace[p] = (perPlace[p] || 0) + (Number(counts[r]) || 0);
        });
        const friendAt = {};
        (radarState.onlineFriends || []).forEach((f) => {
            const p = placeOf(f.room);
            (friendAt[p] = friendAt[p] || []).push(f.username);
        });
        const busiest = Math.max(...RADAR_PLACES.map((p) => perPlace[p.id] || 0));
        const herePlace = placeOf(curRoom);

        const cardsHtml = RADAR_PLACES.map((p, i) => {
            const cnt = perPlace[p.id] || 0;
            const isHere = herePlace === p.id;
            const friends = friendAt[p.id] || [];
            const sub = (p.id === 'sahilv2' && radarState.fishingCount > 0) ? `${radarState.fishingCount} kişi balık tutuyor` : p.sub;
            const label = `${p.name}, ${cnt} kişi${friends.length ? ', ' + friends.join(', ') + ' orada' : ''}${isHere ? ', buradasın' : ''}`;
            const badge = isHere
                ? '<small class="bz-hmn">📍 Buradasın</small>'
                : (cnt ? `<small class="bz-hmn">${cnt === busiest ? '🔥' : '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="4.5" r="3.5"/><path d="M1 15a7 6 0 0 1 14 0z"/></svg>'}${cnt}</small>` : '');
            const friend = friends.length ? `<small class="bz-hmf"><u></u>${esc(friends[0])}${friends.length > 1 ? ' +' + (friends.length - 1) : ''}</small>` : '';
            return `<button type="button" class="bz-hmy${isHere ? ' is-here' : ''}" ${curRoom === p.id ? 'disabled' : ''} aria-label="${esc(label)}" onclick="window.WorldRadar.jumpToPlace('${p.id}')"><span class="bz-hmr"><i style="background-position:${(i % 4) / 3 * 100}% ${Math.floor(i / 4) * 50}%"></i>${badge}${friend}</span><b>${p.name}</b><p>${sub}</p></button>`;
        }).join('');

        const html = `
            <div class="bz-hmb"><i>🗺️</i><div><h2>Harita</h2><p><u></u>${totalOnline} kişi<span>oyunda</span></p></div>
                <button type="button" class="bz-hme" onclick="window.WorldRadar.jumpToFun()">🔥 Eğlenceye Git</button>
                <button type="button" class="bz-hmx" onclick="togglePlacesMenu(event)" aria-label="Kapat">✕</button></div>
            ${tableHtml}
            <div class="bz-hmg">${cardsHtml}</div>`;
        if (html === lastHtml) return; // 25 sn'de bir gelen yoklama odağı ve kaydırmayı bozmasın
        lastHtml = html;
        root.innerHTML = html;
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
        syncRoomCounts,
        jumpToPlace,
        jumpToTable,
        jumpToPlayerRoom,
        jumpToFun
    };
})();
