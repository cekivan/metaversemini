// public/js/lazyLoader.js - Açılış Hızlandırması (Oda & Mini Oyun Tembel Yükleyicisi)
(function () {
    const _loadedScripts = new Map();

    function loadScript(src) {
        if (!src) return Promise.resolve();
        if (_loadedScripts.has(src)) return _loadedScripts.get(src);

        const promise = new Promise((resolve) => {
            const script = document.createElement('script');
            // Sunucu içerik özetini verdiyse onu kullan (tarayıcı önbelleği dosya değişene dek geçerli kalır)
            const file = src.split('?')[0];
            const version = window.__ASSET_V && window.__ASSET_V[file];
            script.src = version ? `${file}?v=${version}` : src;
            script.async = true;
            script.onload = () => {
                // Yalnızca aktif odanın kendi renderer scripti yüklendiyse zemin önbelleğini tazele (açılışta ~25 gereksiz wipe'ı önler)
                const activeRoom = window.currentRoom;
                const roomList = activeRoom ? (
                    activeRoom.startsWith('house_') ? ROOM_SCRIPTS.house_
                    : activeRoom.startsWith('avm_magaza_') ? ['js/renderers/renderAvmMall.js?v=20261228_carsi1', 'js/renderers/renderAvmShops.js?v=20261228_carsi1']
                    : (ROOM_SCRIPTS[activeRoom] || [])
                ) : [];
                if (roomList.includes(src) && typeof window.invalidateBgCache === 'function') {
                    window.invalidateBgCache();
                }
                resolve(true);
            };
            script.onerror = () => {
                console.warn('[LazyLoader] Script yüklenemedi:', src);
                _loadedScripts.delete(src);
                resolve(false);
            };
            document.body.appendChild(script);
        });
        _loadedScripts.set(src, promise);
        return promise;
    }

    async function loadSequential(list) {
        for (const src of list) {
            await loadScript(src);
        }
    }

    function loadParallel(list) {
        return Promise.all(list.map(loadScript));
    }

    const ROOM_SCRIPTS = {
        sahil: ['js/renderers/renderSahil.js?v=1'],
        cadde: ['js/renderers/renderCadde.js?v=1'],
        dedenin_yeri: [
            'js/renderers/renderCasino.js?v=1',
            'js/blackjack.js?v=20261222_fix1',
            'js/roulette.js?v=2',
            'js/slotMachine.js?v=2'
        ],
        nargile_cafe: [
            'js/renderers/renderNargile.js?v=1',
            'js/nargileLounge.js?v=20261222_fix1'
        ],
        market: [
            'js/renderers/renderMarket.js?v=1',
            'js/furnitureDrawers.js?v=2'
        ],
        emlakci: ['js/renderers/renderEmlakci.js?v=2'],
        sanalika_cadde: ['js/renderers/renderSanalikaCadde.js?v=2'],
        star_caddesi: ['js/renderers/renderStarCaddesi.js?v=2'],
        meydanv2: ['js/renderers/renderMeydanV2.js?v=1'],
        meydan_neon: ['js/renderers/renderMeydanNeon.js?v=20261204_kati2'],
        dostlar_kiraathanesi: [
            'js/renderers/renderDostlarKiraathanesi.js?v=1',
            'js/okey101.js?v=20261222_1',
            'js/okey101_3d.js?v=20261220_4',
            'js/batak.js?v=2',
            'js/tavla.js?v=202611012020',
            'js/billiard.js?v=202611011825',
            'js/xoxGame.js?v=202611011825',
            'js/amiralBatti.js?v=202611012235',
            'js/dostKazigi.js?v=3',
            'js/chessGameUI.js?v=202611011825'
        ],
        kafe: [
            'js/renderers/renderOyunSalonu.js?v=1793377838515',
            'js/okey101.js?v=20261222_1',
            'js/okey101_3d.js?v=20261220_4',
            'js/batak.js?v=2',
            'js/tavla.js?v=202611012020',
            'js/billiard.js?v=202611011825',
            'js/xoxGame.js?v=202611011825',
            'js/amiralBatti.js?v=202611012235',
            'js/dostKazigi.js?v=3',
            'js/chessGameUI.js?v=202611011825'
        ],
        sahilv2: ['js/renderers/renderSahilV2.js?v=4'],
        sahil_yolu: ['js/renderers/renderSahilYolu.js?v=1'],
        cadde2: [
            'js/renderers/renderCadde2.js?v=1',
            'js/kulturMerkeziClient.js?v=1'
        ],
        vip_club: [
            'js/renderers/renderVipClub.js?v=20261108_1340'
        ],
        optika: ['js/renderers/renderOptika.js?v=20261108_bal'],
        optik: ['js/renderers/renderOptika.js?v=20261108_bal'],
        kultur_merkezi_lobi: [
            'js/renderers/renderKulturLobi.js?v=1',
            'js/kulturMerkeziClient.js?v=1'
        ],
        kultur_merkezi_sahne: [
            'js/renderers/renderKulturSahne.js?v=1',
            'js/kulturMerkeziClient.js?v=1'
        ],
        kultur_merkezi_kulis: [
            'js/renderers/renderKulturKulis.js?v=1',
            'js/kulturMerkeziClient.js?v=1'
        ],
        kultur_merkezi_sinema: [
            'js/renderers/renderKulturSinema.js?v=1',
            'js/kulturMerkeziClient.js?v=1'
        ],
        mine_cave: ['js/renderers/renderMineCave.js?v=1'],
        botanic_shop: ['js/renderers/renderBotanicShop.js?v=1'],
        pet_shop: [
            'js/renderers/renderPetShop.js?v=20261228_carsi1'
        ],
        ganyan: [
            'js/renderers/renderCasino.js?v=1'
        ],
        avm_kat1: ['js/renderers/renderAvmMall.js?v=20261228_carsi1'],
        avm_kat2: ['js/renderers/renderAvmMall.js?v=20261228_carsi1'],
        house_: [
            'js/furnitureDrawers.js?v=2',
            'js/renderers/renderIsometricGardenHouse.js?v=20261108_botanic',
            'js/slotMachine.js?v=2', // evdeki slot makinesi ve rulet masası
            'js/roulette.js?v=2'
        ]
    };

    const ALL_LAZY_SCRIPTS = Array.from(new Set([
        ...Object.values(ROOM_SCRIPTS).flat(),
        'js/renderers/renderAvmShops.js?v=20261228_carsi1'
    ]));

    let _idlePreloadStarted = false;

    const LazyLoader = {
        loadScript,
        loadForRoom(room) {
            if (!room || typeof room !== 'string') return Promise.resolve();
            if (room.startsWith('house_')) {
                return loadSequential(ROOM_SCRIPTS.house_);
            }
            if (room.startsWith('avm_magaza_')) {
                return loadParallel([
                    'js/renderers/renderAvmMall.js?v=20261228_carsi1',
                    'js/renderers/renderAvmShops.js?v=20261228_carsi1'
                ]);
            }
            const list = ROOM_SCRIPTS[room];
            if (!list || list.length === 0) return Promise.resolve();
            return loadParallel(list);
        },
        startIdlePreload() {
            if (_idlePreloadStarted) return;
            _idlePreloadStarted = true;
            const queue = ALL_LAZY_SCRIPTS.filter(s => !_loadedScripts.has(s));
            let idx = 0;

            const scheduleNext = () => {
                if (idx >= queue.length) return;
                const run = () => {
                    if (idx >= queue.length) return;
                    const batch = queue.slice(idx, idx + 2);
                    idx += 2;
                    loadParallel(batch).then(() => {
                        setTimeout(scheduleNext, 250);
                    });
                };
                if (typeof window.requestIdleCallback === 'function') {
                    window.requestIdleCallback(run, { timeout: 2000 });
                } else {
                    setTimeout(run, 300);
                }
            };

            setTimeout(scheduleNext, 1500);
        }
    };

    window.LazyLoader = LazyLoader;
})();
