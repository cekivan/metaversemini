// public/js/socialBag.js - Eşya & Aksesuar Çantası (Envanter Kataloğu, Filtre, Önizleme ve Kuşanma)
// (social.js dosyasından ayrıştırılmıştır)

// --- 7. EŞYA & AKSESUAR ÇANTASI (ENVANTER PAKETİ) ---
const ALL_PROPS_INFO = {
    'props_nargile': { id: 'nargile', name: 'Otantik Dumanlı Nargile', cost: 1400, emoji: '💨', desc: 'Duman halkaları çıkarır.' },
    'props_cay': { id: 'cay', name: 'Tavşan Kanı İnce Belli Çay', cost: 200, emoji: '☕', desc: '5 dakika boyunca elinizde kalır.' },
    'props_oralet': { id: 'oralet', name: 'Sıcak Kıraathane Oraleti', cost: 400, emoji: '🍵', desc: 'Buharı tüten sıcak oralet kupası.' },
    'props_kahve': { id: 'kahve', name: 'Közde Türk Kahvesi', cost: 220, emoji: '☕', desc: 'Bol köpüklü közde kahve.' },
    'props_balon': { id: 'balon', name: 'Uçan Kırmızı Balon', cost: 240, emoji: '🎈', desc: 'Hafifçe göğe doğru dalgalanır.' },
    'props_gazoz': { id: 'gazoz', name: 'Nostaljik Şişe Gazoz', cost: 280, emoji: '🍾', desc: 'Buz gibi serinletici lezzet.' },
    'props_tespih': { id: 'tespih', name: 'Oltu Taşı Tespih', cost: 800, emoji: '📿', desc: 'Gümüş püsküllü kehribar tespih.' },
    'props_tespih2': { id: 'tespih2', name: 'Çift Katmanlı Tespih', cost: 900, emoji: '📿', desc: 'İki katmanlı parıltılı tespih, daha hızlı salınım.' },
    'props_olta': { id: 'olta', name: 'Balıkçı Oltası', cost: 400, emoji: '🎣', desc: 'Balık tutarken prestij kazandırır.' },
    'props_baglama': { id: 'baglama', name: 'Oyma Dut Bağlama', cost: 440, emoji: '🪕', desc: 'Anadolu türkülerine eşlik eder.' },
    'props_gitar': { id: 'gitar', name: 'Akustik Gitar', cost: 700, emoji: '🎸', desc: 'Sırtında veya elinde taşınır.' },
    'props_sirtcantasi': { id: 'sirtcantasi', name: 'Gezgin Sırt Çantası', cost: 440, emoji: '🎒', desc: 'Her an yanında.' },
    'props_asagold': { id: 'asagold', name: 'Altın Başlıklı Asa', cost: 520, emoji: '🪄', desc: 'Gösterişli ve asil bir duruş sağlar.' },
    'props_kupa': { id: 'kupa', name: 'Şampiyonluk Kupası', cost: 580, emoji: '🏆', desc: 'Masaların fatihine yakışır altın kupa.' },
    'props_kilic': { id: 'kilic', name: 'Orta Çağ Kılıcı', cost: 500, emoji: '🗡️', desc: 'Güçlü bir yakın dövüş silahı.' },
    'props_oyuncak_araba': { id: 'oyuncak_araba', name: 'Küçük Oyuncak Araba', cost: 600, emoji: '🚗', desc: 'Eğlenceli bir oyuncak araba.' },
    'props_sigara': { id: 'sigara', name: 'Tüten Sigara', cost: 10000, emoji: '🚬', desc: 'Hafif dumanı tüten karizmatik el sigarası.' },
    'props_k2_energy_drink': { id: 'k2_energy_drink', name: 'K2 Buzlu Enerji İçeceği', cost: 150, emoji: '⚡', desc: 'Buz gibi neon siber enerji içeceği (8 açılı).' },
    'props_k2_skateboard': { id: 'k2_skateboard', name: 'K2 Grafiti Sokak Kaykayı', cost: 350, emoji: '🛹', desc: 'Ayak altına inen, +%50 hız kazandıran ve itme animasyonlu profesyonel sokak kaykayı!' },
    'props_popcorn': { id: 'popcorn', name: 'Taze Patlamış Mısır', cost: 15, emoji: '🍿', desc: 'Sıcak ve çıtır sinema patlamış mısırı.' },
    'props_kola': { id: 'kola', name: 'Buzlu Kutu Kola', cost: 10, emoji: '🥤', desc: 'Buz gibi serinletici gazlı kola.' },
    'props_hotdog': { id: 'hotdog', name: 'Sosisli Sandviç', cost: 25, emoji: '🌭', desc: 'Hardallı ketçaplı leziz sosisli sandviç.' },
    'props_chips': { id: 'chips', name: 'Tırtıklı Patates Cipsi', cost: 15, emoji: '🍟', desc: 'Tuzlu ve çıtır çıtır patates cipsi.' },
    'props_jammer': { id: 'jammer', name: 'Sinyal Kesici (Jammer)', cost: 500, emoji: '📡', desc: 'Hedef oyuncunun chate yazmasını 1 dk engeller.' },
    'props_gasp_bicagi': { id: 'gasp_bicagi', name: 'Gasp Bıçağı', cost: 2000, emoji: '🗡️', desc: 'Günde 1 kez oyuncudan 2.000 TL gasbeder.' },
    'props_mug_knife': { id: 'gasp_bicagi', name: 'Gasp Bıçağı', cost: 2000, emoji: '🗡️', desc: 'Günde 1 kez oyuncudan 2.000 TL gasbeder.' },
    'props_zeus_yildirimi': { id: 'zeus_yildirimi', name: "Zeus'un İlahi Yıldırımı", cost: 2, emoji: '⚡', desc: '1 kullanımlık ilahi Olimpos mızrağı. İstediğin oyuncunun üstüne ilahi yıldırımı indirip 30 saniye kül et!' },
    'props_izbandut': { id: 'izbandut', name: 'İzbandut Koruma', cost: 5000, emoji: '🕴️', desc: 'Mafya fedaisi. Gasp, Zeus yıldırımı ve jammere karşı can siperi olur. Çantadan kuşanılıp dinlenmeye çekilebilir.' },
    'props_doberman': { id: 'doberman', name: 'Doberman Koruma', cost: 4000, emoji: '🐕‍🦺', desc: 'Sadık koruma köpeği. Gasp teşebbüslerini havada püskürtür. Çantadan kuşanılıp dinlenmeye çekilebilir.' },
    'props_pet_doberman': { id: 'doberman', name: 'Doberman Koruma', cost: 4000, emoji: '🐕‍🦺', desc: 'Sadık koruma köpeği. Gasp teşebbüslerini havada püskürtür. Çantadan kuşanılıp dinlenmeye çekilebilir.' },
    'props_anon_mask': { id: 'anon_mask', name: 'Gizli Kimlik Maskesi', cost: 3000, emoji: '🎭', desc: '30 dakika boyunca profilini hayalete dönüştürür, konuşma balonlarına dumanlı aura katar ve kimliğini gizler.' },
    'anon_mask': { id: 'anon_mask', name: 'Gizli Kimlik Maskesi', cost: 3000, emoji: '🎭', desc: '30 dakika boyunca profilini hayalete dönüştürür, konuşma balonlarına dumanlı aura katar ve kimliğini gizler.' },
    // Botanik Çiçekler & Tohumlar
    'props_tohum_papatya': { id: 'tohum_papatya', name: 'Papatya Tohumu', cost: 100, emoji: '🌼', desc: 'Tarlaya ekilebilir papatya tohumu.' },
    'props_tohum_lale': { id: 'tohum_lale', name: 'Lale Tohumu', cost: 150, emoji: '🌷', desc: 'Tarlaya ekilebilir sultan lalesi tohumu.' },
    'props_tohum_gul': { id: 'tohum_gul', name: 'Gül Tohumu', cost: 250, emoji: '🌹', desc: 'Tarlaya ekilebilir kadife gül tohumu.' },
    'props_tohum_sakayik': { id: 'tohum_sakayik', name: 'Şakayık Tohumu', cost: 400, emoji: '🌸', desc: 'Tarlaya ekilebilir zarif şakayık tohumu.' },
    'props_tohum_lavanta': { id: 'tohum_lavanta', name: 'Lavanta Tohumu', cost: 400, emoji: '🪻', desc: 'Tarlaya ekilebilir dağ lavantası tohumu.' },
    'props_tohum_orkide': { id: 'tohum_orkide', name: 'Orkide Tohumu', cost: 600, emoji: '🌺', desc: 'Tarlaya ekilebilir kraliyet orkidesi tohumu.' },
    'props_tohum_aycicegi': { id: 'tohum_aycicegi', name: 'Ayçiçeği Tohumu', cost: 1000, emoji: '🌻', desc: 'Tarlaya ekilebilir dev ayçiçeği tohumu.' },
    'props_cicek_papatya': { id: 'cicek_papatya', name: 'Taze Papatya', cost: 140, emoji: '🌼', desc: 'Mis kokulu taze kır papatyası.' },
    'props_cicek_lale': { id: 'cicek_lale', name: 'Sultan Lalesi', cost: 210, emoji: '🌷', desc: 'Canlı renkli Osmanlı lalesi.' },
    'props_cicek_gul': { id: 'cicek_gul', name: 'Kırmızı Gül', cost: 350, emoji: '🌹', desc: 'Romantik kadife kırmızı gül.' },
    'props_cicek_sakayik': { id: 'cicek_sakayik', name: 'Zarif Şakayık', cost: 280, emoji: '🌸', desc: 'Katmerli pembe zarif şakayık.' },
    'props_cicek_lavanta': { id: 'cicek_lavanta', name: 'Dağ Lavantası', cost: 560, emoji: '🪻', desc: 'Ferahlatıcı mor lavanta buketi.' },
    'props_cicek_orkide': { id: 'cicek_orkide', name: 'Kraliyet Orkidesi', cost: 840, emoji: '🌺', desc: 'Nadir bulunan mor orkide çiçeği.' },
    'props_cicek_aycicegi': { id: 'cicek_aycicegi', name: 'Altın Ayçiçeği', cost: 1400, emoji: '🌻', desc: 'Güneşe bakan dev ayçiçeği.' },
    'props_bitki_suyu': { id: 'bitki_suyu', name: 'Bitki Besin Suyu', cost: 50, emoji: '🧪', desc: 'Bitkileri canlandıran özel iksir.' },
    // Madenler & Cevherler
    'props_ore_komur': { id: 'ore_komur', name: 'Kömür Cevheri', cost: 15, emoji: '🪨', desc: 'Madenden çıkarılan yanıcı siyah taş.' },
    'props_ore_bakir': { id: 'ore_bakir', name: 'Bakır Cevheri', cost: 35, emoji: '🥉', desc: 'İşlenebilir turuncu metal cevheri.' },
    'props_ore_demir': { id: 'ore_demir', name: 'Demir Cevheri', cost: 80, emoji: '🪙', desc: 'Ağır ve dayanıklı sanayi madeni.' },
    'props_kazma': { id: 'kazma', name: 'Madenci Kazması', cost: 200, emoji: '⛏️', desc: 'Kayaları kırmak için sağlam çelik kazma.' },
    'props_pet_pitbull': { id: 'pet_pitbull', name: 'Koruma Köpeği (Pitbull)', cost: 3000, emoji: '🐕', desc: 'Peşinizden gelen sadık ve heybetli koruma köpeği.' },
    'props_pet_izbandut': { id: 'pet_izbandut', name: 'İzbandut Koruma', cost: 5000, emoji: '🕶️', desc: 'Siyah takım elbiseli devasa özel koruma.' },
    // --- BOTANİK & TARIM SİSTEMİ İTEMLERİ (6 ÇİÇEK SETİ - EN UCUZ ÇİÇEK 1000 TL) ---
    // 1. Papatya (20 Dk Fide -> 40 Dk Çiçek)
    'props_tohum_papatya': { id: 'tohum_papatya', name: 'Papatya Tohumu', cost: 100, emoji: '🌱', desc: '20 dakikada fideye dönüşen taze kır papatyası tohumu.' },
    'props_fide_papatya': { id: 'fide_papatya', name: 'Papatya Fidesi', cost: 500, emoji: '🌿', desc: 'Hasat edilmiş genç papatya fidesi.' },
    'props_cicek_papatya': { id: 'cicek_papatya', name: 'Kır Papatyası', cost: 1000, emoji: '🌼', desc: 'Doğal taze kır papatyası. Elde taşınabilir ve 1000 TL\'ye satılır.' },
    // 2. Lale (30 Dk Fide -> 60 Dk Çiçek)
    'props_tohum_lale': { id: 'tohum_lale', name: 'Lale Tohumu', cost: 150, emoji: '🌱', desc: '30 dakikada fideye dönüşen zarif sultan lalesi tohumu.' },
    'props_fide_lale': { id: 'fide_lale', name: 'Lale Fidesi', cost: 750, emoji: '🌿', desc: 'Hasat edilmiş genç sultan lalesi fidesi.' },
    'props_cicek_lale': { id: 'cicek_lale', name: 'Sultan Lalesi', cost: 1500, emoji: '🌷', desc: 'Asil kırmızı-altın sultan lalesi. Elde taşınabilir ve 1500 TL\'ye satılır.' },
    // 3. Gül (45 Dk Fide -> 90 Dk Çiçek)
    'props_tohum_gul': { id: 'tohum_gul', name: 'Gül Tohumu', cost: 250, emoji: '🌱', desc: '45 dakikada fideye dönüşen asil kadife gül tohumu.' },
    'props_fide_gul': { id: 'fide_gul', name: 'Gül Fidesi', cost: 1100, emoji: '🌿', desc: 'Hasat edilmiş genç gül fidesi.' },
    'props_cicek_gul': { id: 'cicek_gul', name: 'Kırmızı Gül', cost: 2200, emoji: '🌹', desc: 'Olgun taze kırmızı gül. Elde taşınabilir ve 2200 TL\'ye satılır.' },
    // 4. Şakayık (30 Dk Fide -> 90 Dk Çiçek | Toplam 120 Dk / 2 Saat)
    'props_tohum_sakayik': { id: 'tohum_sakayik', name: 'Şakayık Tohumu', cost: 400, emoji: '🌱', desc: '30 dakikada fideye dönüşen katmerli zarif şakayık tohumu.' },
    'props_fide_sakayik': { id: 'fide_sakayik', name: 'Şakayık Fidesi', cost: 1800, emoji: '🌿', desc: 'Hasat edilmiş genç şakayık fidesi.' },
    'props_cicek_sakayik': { id: 'cicek_sakayik', name: 'Zarif Şakayık', cost: 3600, emoji: '🌸', desc: 'Katmerli pembe zarif şakayık. Elde taşınabilir ve 3600 TL\'ye satılır.' },
    // 5. Lavanta (60 Dk Fide -> 120 Dk Çiçek)
    'props_tohum_lavanta': { id: 'tohum_lavanta', name: 'Lavanta Tohumu', cost: 400, emoji: '🌱', desc: '60 dakikada fideye dönüşen mis kokulu dağ lavantası tohumu.' },
    'props_fide_lavanta': { id: 'fide_lavanta', name: 'Lavanta Fidesi', cost: 1750, emoji: '🌿', desc: 'Hasat edilmiş genç dağ lavantası fidesi.' },
    'props_cicek_lavanta': { id: 'cicek_lavanta', name: 'Dağ Lavantası', cost: 3500, emoji: '🪻', desc: 'Huzur veren mor dağ lavantası. Elde taşınabilir ve 3500 TL\'ye satılır.' },
    // 5. Orkide (90 Dk Fide -> 180 Dk Çiçek)
    'props_tohum_orkide': { id: 'tohum_orkide', name: 'Orkide Tohumu', cost: 600, emoji: '🌱', desc: '90 dakikada fideye dönüşen büyüleyici kraliyet orkidesi tohumu.' },
    'props_fide_orkide': { id: 'fide_orkide', name: 'Orkide Fidesi', cost: 2750, emoji: '🌿', desc: 'Hasat edilmiş genç mor orkide fidesi.' },
    'props_cicek_orkide': { id: 'cicek_orkide', name: 'Mor Kraliyet Orkidesi', cost: 5500, emoji: '🌸', desc: 'Nadir mor kraliyet orkidesi. Elde taşınabilir ve 5500 TL\'ye satılır.' },
    // 6. Ayçiçeği (120 Dk Fide -> 240 Dk Çiçek - En Değerli)
    'props_tohum_aycicegi': { id: 'tohum_aycicegi', name: 'Ayçiçeği Tohumu', cost: 1000, emoji: '🌱', desc: '120 dakikada fideye dönüşen dev altın ayçiçeği tohumu.' },
    'props_fide_aycicegi': { id: 'fide_aycicegi', name: 'Ayçiçeği Fidesi', cost: 4750, emoji: '🌿', desc: 'Hasat edilmiş genç güneş ayçiçeği fidesi.' },
    'props_cicek_aycicegi': { id: 'cicek_aycicegi', name: 'Güneş Ayçiçeği', cost: 9500, emoji: '🌻', desc: 'Işıl ışıl parıldayan dev güneş ayçiçeği. Elde taşınabilir ve 9500 TL\'ye satılır.' },
    // Sulama ve Gübre
    'props_bitki_suyu': { id: 'bitki_suyu', name: 'Özel Bitki Suyu', cost: 50, emoji: '💧', desc: 'Fidenin çiçeğe dönüşmesi için gerekli can suyu.' },
    'props_organik_gubre': { id: 'organik_gubre', name: 'Organik Gübre', cost: 100, emoji: '🧪', desc: 'Fidenin çiçeğe dönüşmesi için gerekli mineral gübre.' },
    // --- YENİ EL EŞYALARI (DİNOZOR, SU TABANCASI, DRONE, SÜPÜRGE, BAYRAKLAR) ---
    'props_oyuncak_dinozor': { id: 'oyuncak_dinozor', name: 'Sevimli Peluş Dinozor', cost: 320, emoji: '🦖', desc: 'Yeşil sevimli peluş T-Rex dinozor.' },
    'props_su_tabancasi': { id: 'su_tabancasi', name: 'Neon Oyuncak Su Tabancası', cost: 380, emoji: '🔫', desc: 'Basınçlı su püskürtme animasyonlu neon su tabancası.' },
    'props_drone': { id: 'drone', name: 'Uçan Kameralı Mini Drone', cost: 650, emoji: '🛸', desc: 'Havada asılı süzülen, dönen pervaneli ve LED ışıklı quadcopter drone.' },
    'props_supurge': { id: 'supurge', name: 'Modern Elektrikli Süpürge', cost: 420, emoji: '🧹', desc: 'Siklon hazneli, LED ışıklı ve zemin emiş partiküllü elektrikli süpürge.' },
    'props_turk_bayragi': { id: 'turk_bayragi', name: 'Şanlı Türk Bayrağı', cost: 100, emoji: '🇹🇷', desc: 'Altın alemli ahşap direkte dalgalanan şanlı al bayrak.' },
    'props_bayrak_gs': { id: 'bayrak_gs', name: 'Galatasaray Taraftar Bayrağı', cost: 250, emoji: '🚩', desc: 'Sarı-kırmızı 4 yıldızlı dalgalanan asil GS bayrağı.' },
    'props_bayrak_fb': { id: 'bayrak_fb', name: 'Fenerbahçe Taraftar Bayrağı', cost: 250, emoji: '🚩', desc: 'Sarı-lacivert çubuklu dalgalanan FB bayrağı.' },
    'props_bayrak_bjk': { id: 'bayrak_bjk', name: 'Beşiktaş Taraftar Bayrağı', cost: 250, emoji: '🚩', desc: 'Siyah-beyaz kartal armalı dalgalanan BJK bayrağı.' },
    'props_bayrak_ts': { id: 'bayrak_ts', name: 'Trabzonspor Taraftar Bayrağı', cost: 250, emoji: '🚩', desc: 'Bordo-mavi çubuklu dalgalanan TS bayrağı.' }
};

function getPropInfo(itemKey) {
    if (ALL_PROPS_INFO[itemKey]) {
        return ALL_PROPS_INFO[itemKey];
    }
    let propId = itemKey ? itemKey.replace('props_', '') : '';
    if (typeof WARDROBE_CATALOG !== 'undefined' && WARDROBE_CATALOG.props) {
        let found = WARDROBE_CATALOG.props.find(p => p.id === propId);
        if (found) {
            return {
                id: found.id,
                name: found.name,
                cost: found.cost || 0,
                emoji: found.icon || '🖐️',
                desc: found.description || 'El Aksesuarı'
            };
        }
    }
    let cleanName = propId.replace(/^k2_/, 'K2 ').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    return { id: propId, name: cleanName, cost: 0, emoji: '🖐️', desc: 'El Aksesuarı' };
}
window.getPropInfo = getPropInfo;

var isItemInventoryOpen = false;
let bagPage = 1;
const BAG_PAGE_SIZE = 15; // 5x3 Izgara
let bagFilter = 'all'; // 'all', 'foods', 'tools', 'pets'
let bagSearchQuery = '';
let bagHoveredItemKey = null;

function openItemInventoryModal() {
    isItemInventoryOpen = true;
    bagPage = 1;
    bagSearchQuery = '';
    const searchInput = document.getElementById('sanalikaBagSearch');
    if (searchInput) searchInput.value = '';
    renderItemInventoryUI();
    const modal = document.getElementById('itemInventoryModal');
    if (modal) modal.style.display = 'flex';
    BazaarDrag.attach('itemInventoryModalCard', 'itemInventoryHeader');
    BazaarDrag.center('itemInventoryModalCard');
}
window.openItemInventoryModal = openItemInventoryModal;

function closeItemInventoryModal() {
    isItemInventoryOpen = false;
    const modal = document.getElementById('itemInventoryModal');
    if (modal) modal.style.display = 'none';
}
window.closeItemInventoryModal = closeItemInventoryModal;

function setBagFilter(filter) {
    bagFilter = filter;
    bagPage = 1;
    document.querySelectorAll('.sanalika-bag-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.style.background = '#ffffff';
        btn.style.border = '1.5px solid #cbd5e1';
        btn.style.color = '#475569';
        btn.style.boxShadow = 'none';
    });
    const activeBtn = document.querySelector('button[onclick="setBagFilter(\'' + filter + '\')"]');
    if (activeBtn) {
        activeBtn.classList.add('active');
        activeBtn.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        activeBtn.style.border = '1.5px solid #b45309';
        activeBtn.style.color = '#ffffff';
        activeBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.15)';
    }
    renderItemInventoryUI();
}
window.setBagFilter = setBagFilter;

function handleBagSearch(val) {
    bagSearchQuery = window.foldSearchText(val);
    bagPage = 1;
    renderItemInventoryUI();
}
window.handleBagSearch = handleBagSearch;

function clearBagSearch() {
    bagSearchQuery = '';
    const searchInput = document.getElementById('sanalikaBagSearch');
    if (searchInput) searchInput.value = '';
    renderItemInventoryUI();
}
window.clearBagSearch = clearBagSearch;

function changeBagPage(delta) {
    bagPage += delta;
    renderItemInventoryUI();
}
window.changeBagPage = changeBagPage;

function updatePropsCountBadge() {
    let propInv = window.myPropInventory || {};
    let totalCount = 0;
    for (let k in propInv) {
        if (k.startsWith('props_') && k !== 'props_none' && k !== 'props_ore_elmas') {
            totalCount += (propInv[k] || 0);
        }
    }
    const badge = document.getElementById('myPropsCountBadge');
    if (badge) badge.innerText = totalCount;
    const capBadge = document.getElementById('bagCapacityBadge');
    if (capBadge) capBadge.innerText = totalCount + ' / 15 Eşya';
}

function previewBagItem(itemKey) {
    bagHoveredItemKey = itemKey;
    const pEmoji = document.getElementById('bagPreviewEmoji');
    const pName = document.getElementById('bagPreviewName');
    const pDesc = document.getElementById('bagPreviewDesc');
    const pBadge = document.getElementById('bagPreviewActionBadge');
    if (!pEmoji || !pName || !pDesc) return;

    if (!itemKey) {
        // Şu an elde tutulanı göster
        let curHeld = (typeof myAvatar !== 'undefined' && myAvatar && myAvatar.heldItem && myAvatar.heldItem !== 'none') ? myAvatar.heldItem : null;
        if (curHeld) {
            let info = getPropInfo('props_' + curHeld);
            pEmoji.innerText = info.emoji || '🖐️';
            pName.innerText = info.name;
            pDesc.innerText = '🖐️ Şu an elinde taşınıyor. Bırakmak için tıkla.';
            if (pBadge) {
                pBadge.innerText = '🖐️ Elinde';
                pBadge.style.color = '#15803d';
                pBadge.style.background = '#dcfce7';
                pBadge.style.borderColor = '#86efac';
            }
        } else {
            pEmoji.innerText = '🖐️';
            pName.innerText = 'Bir eşyaya tıkla veya eline al';
            pDesc.innerText = 'Elinde tutmak istediğin eşyayı seç.';
            if (pBadge) {
                pBadge.innerText = 'Seçim Yap';
                pBadge.style.color = '#d97706';
                pBadge.style.background = '#fef3c7';
                pBadge.style.borderColor = '#fde68a';
            }
        }
        return;
    }

    const info = getPropInfo(itemKey);
    const isMask = (info.id === 'anon_mask');
    const isMaskActive = isMask && ((typeof myAvatar !== 'undefined' && myAvatar && myAvatar.anonMaskExpiresAt > Date.now()) || (typeof window.myAnonMaskExpiresAt !== 'undefined' && window.myAnonMaskExpiresAt > Date.now()));
    const isHeld = (typeof myAvatar !== 'undefined' && myAvatar && myAvatar.heldItem === info.id);
    pEmoji.innerText = info.emoji || '🖐️';
    pName.innerText = info.name;
    pDesc.innerText = info.desc || 'El Aksesuarı';

    if (pBadge) {
        if (isMask) {
            if (isMaskActive) {
                pBadge.innerText = '🎭 Maskeyi Çıkar';
                pBadge.style.color = '#dc2626';
                pBadge.style.background = '#fee2e2';
                pBadge.style.borderColor = '#fca5a5';
            } else {
                pBadge.innerText = '🎭 Maskeyi Tak (30 Dk)';
                pBadge.style.color = '#15803d';
                pBadge.style.background = '#dcfce7';
                pBadge.style.borderColor = '#86efac';
            }
        } else if (isHeld) {
            pBadge.innerText = '🖐️ Elinde (Bırak)';
            pBadge.style.color = '#dc2626';
            pBadge.style.background = '#fee2e2';
            pBadge.style.borderColor = '#fca5a5';
        } else {
            pBadge.innerText = '🖐️ Eline Al';
            pBadge.style.color = '#0284c7';
            pBadge.style.background = '#e0f2fe';
            pBadge.style.borderColor = '#bae6fd';
        }
    }
}
window.previewBagItem = previewBagItem;

function renderItemInventoryUI() {
    let propInv = window.myPropInventory || {};

    // Maden Envanterini Çantaya Senkronize Et
    if (typeof window !== 'undefined' && window.miningClient && window.miningClient.state) {
        const ores = window.miningClient.state.ores;
        if (ores) {
            // Satılan cevher (0) çantadan da düşer
            for (const ore of ['komur', 'bakir', 'demir']) {
                if (ores[ore] > 0) propInv['props_ore_' + ore] = ores[ore];
                else delete propInv['props_ore_' + ore];
            }
        }
        if (window.miningClient.state.pickaxeExpiresAt && window.miningClient.state.pickaxeExpiresAt > Date.now()) {
            propInv['props_kazma'] = 1;
        } else {
            delete propInv['props_kazma'];
        }
    }

    updatePropsCountBadge();

    // 1. Sanalika Kompakt 4x3 Izgara Render
    const sanalikaGrid = document.getElementById('sanalikaBagGrid');
    if (sanalikaGrid) {
        // Çantada en az 1 adet bulunan eşyalar
        let ownedKeys = Object.keys(propInv).filter(k => k.startsWith('props_') && k !== 'props_none' && k !== 'props_ore_elmas' && propInv[k] > 0);

        // Filtreleme (Tümü, Yiyecek, Botanik, Petler, Madenler)
        let filteredKeys = ownedKeys.filter(k => {
            let info = getPropInfo(k);
            if (bagSearchQuery && !window.foldSearchText(info.name).includes(bagSearchQuery)) {
                return false;
            }
            const keyLower = k.toLowerCase();
            const idLower = (info.id || '').toLowerCase();
            const nameLower = (info.name || '').toLowerCase();

            // 1. Yiyecek & İçecek
            const isFood = (keyLower.includes('cay') || keyLower.includes('oralet') || keyLower.includes('kahve') || keyLower.includes('gazoz') || keyLower.includes('kola') || keyLower.includes('popcorn') || keyLower.includes('hotdog') || keyLower.includes('chips') || keyLower.includes('energy_drink'));

            // 2. Botanik (Tohumlar, Çiçekler, Bitkiler, Gübre vb.)
            const isBotanic = (keyLower.includes('tohum') || keyLower.includes('cicek') || keyLower.includes('papatya') || keyLower.includes('lale') || keyLower.includes('gul') || keyLower.includes('lavanta') || keyLower.includes('orkide') || keyLower.includes('aycicegi') || keyLower.includes('bitki_suyu') || keyLower.includes('gubre') || nameLower.includes('tohum') || nameLower.includes('çiçek') || nameLower.includes('bitki') || nameLower.includes('gül') || nameLower.includes('lale') || nameLower.includes('papatya'));

            // 3. Petler (Evcil Hayvanlar, Korumalar)
            const isPet = (keyLower.includes('pet') || keyLower.includes('dog') || keyLower.includes('cat') || keyLower.includes('pitbull') || keyLower.includes('doberman') || keyLower.includes('izbandut') || keyLower.includes('horse') || keyLower.includes('baba'));

            // 4. Madenler (Cevherler, Elmas, Kazma vb.)
            const isMining = (keyLower.includes('komur') || keyLower.includes('bakir') || keyLower.includes('demir') || keyLower.includes('elmas') || keyLower.includes('diamond') || keyLower.includes('kazma') || keyLower.includes('kulce') || keyLower.includes('ore') || nameLower.includes('kömür') || nameLower.includes('bakır') || nameLower.includes('demir') || nameLower.includes('elmas') || nameLower.includes('kazma') || nameLower.includes('cevher'));

            if (bagFilter === 'foods') {
                return isFood;
            } else if (bagFilter === 'botanic') {
                return isBotanic;
            } else if (bagFilter === 'pets') {
                return isPet;
            } else if (bagFilter === 'mining') {
                return isMining;
            }
            return true;
        });

        const totalPages = Math.max(1, Math.ceil(filteredKeys.length / BAG_PAGE_SIZE));
        if (bagPage > totalPages) bagPage = totalPages;
        if (bagPage < 1) bagPage = 1;

        const pageText = document.getElementById('sanalikaBagPageText');
        if (pageText) pageText.innerText = bagPage + ' / ' + totalPages;

        const startIdx = (bagPage - 1) * BAG_PAGE_SIZE;
        const pageKeys = filteredKeys.slice(startIdx, startIdx + BAG_PAGE_SIZE);

        let html = '';
        for (let i = 0; i < BAG_PAGE_SIZE; i++) {
            if (i < pageKeys.length) {
                const itemKey = pageKeys[i];
                const info = getPropInfo(itemKey);
                const count = propInv[itemKey] || 0;
                const isMask = (info.id === 'anon_mask');
                const isMaskActive = isMask && ((typeof myAvatar !== 'undefined' && myAvatar && myAvatar.anonMaskExpiresAt > Date.now()) || (typeof window.myAnonMaskExpiresAt !== 'undefined' && window.myAnonMaskExpiresAt > Date.now()));
                
                const isGuard = (info.id === 'izbandut' || info.id === 'pet_izbandut');
                const isGuardActive = isGuard && ((window.myBodyguardsEquipped || 0) > 0);

                const isDoberman = (info.id === 'doberman' || info.id === 'pet_doberman');
                const isDobermanActive = isDoberman && (window.myDobermanEquipped !== false && window.myHasDoberman);

                const isHeld = (typeof myAvatar !== 'undefined' && myAvatar && myAvatar.heldItem === info.id);
                const isItemActive = (isHeld || isMaskActive || isGuardActive || isDobermanActive);

                const activeStyle = isItemActive
                    ? 'background: #fef3c7; border: 2px solid #f59e0b; box-shadow: 0 0 10px rgba(245, 158, 11, 0.45); transform: translateY(-1px);'
                    : 'background: #ffffff; border: 1.5px solid #e2e8f0;';

                let inHandBadge = '';
                if (isMaskActive) {
                    inHandBadge = '<div class="bz-btag" style="position: absolute; top: 2px; left: 2px; font-size: 7px; font-weight: 900; background: #6366f1; color: #ffffff; padding: 1px 3px; border-radius: 3px; line-height: 1.1; box-shadow: 0 1px 2px rgba(0,0,0,0.2);">🎭 TAKILI</div>';
                } else if (isGuard) {
                    inHandBadge = isGuardActive
                        ? '<div class="bz-btag" style="position: absolute; top: 2px; left: 2px; font-size: 7px; font-weight: 900; background: #10b981; color: #ffffff; padding: 1px 3px; border-radius: 3px; line-height: 1.1; box-shadow: 0 1px 2px rgba(0,0,0,0.2);">🕴️ AKTİF</div>'
                        : '<div class="bz-btag" style="position: absolute; top: 2px; left: 2px; font-size: 7px; font-weight: 900; background: #64748b; color: #ffffff; padding: 1px 3px; border-radius: 3px; line-height: 1.1; box-shadow: 0 1px 2px rgba(0,0,0,0.2);">💤 DİNLENMEDE</div>';
                } else if (isDoberman) {
                    inHandBadge = isDobermanActive
                        ? '<div class="bz-btag" style="position: absolute; top: 2px; left: 2px; font-size: 7px; font-weight: 900; background: #10b981; color: #ffffff; padding: 1px 3px; border-radius: 3px; line-height: 1.1; box-shadow: 0 1px 2px rgba(0,0,0,0.2);">🐕‍🦺 AKTİF</div>'
                        : '<div class="bz-btag" style="position: absolute; top: 2px; left: 2px; font-size: 7px; font-weight: 900; background: #64748b; color: #ffffff; padding: 1px 3px; border-radius: 3px; line-height: 1.1; box-shadow: 0 1px 2px rgba(0,0,0,0.2);">💤 DİNLENMEDE</div>';
                } else if (isHeld) {
                    inHandBadge = '<div class="bz-btag" style="position: absolute; top: 2px; left: 2px; font-size: 7px; font-weight: 900; background: #f59e0b; color: #1e1e1e; padding: 1px 3px; border-radius: 3px; line-height: 1.1; box-shadow: 0 1px 2px rgba(0,0,0,0.2);">🖐️ ELİNDE</div>';
                }

                const redBar = isItemActive
                    ? '<div style="width: 70%; height: 2px; background: #ef4444; border-radius: 1px; margin-top: 1px;"></div>'
                    : '<div style="width: 75%; height: 3px; background: transparent; margin-top: 2px;"></div>';

                const isFarmItem = (itemKey.startsWith('props_tohum_') || itemKey === 'props_bitki_suyu' || itemKey === 'props_organik_gubre');
                const dragAttrs = isFarmItem ? 'draggable="true" ondragstart="if(window.handleFarmingItemDragStart)window.handleFarmingItemDragStart(event,\'' + itemKey + '\')" ondragend="if(window.handleFarmingItemDragEnd)window.handleFarmingItemDragEnd(event)" onmousedown="if(window.handleFarmingItemMouseDown)window.handleFarmingItemMouseDown(event,\'' + itemKey + '\')" ontouchstart="if(window.handleFarmingItemTouchStart)window.handleFarmingItemTouchStart(event,\'' + itemKey + '\')" data-farm-item="' + itemKey + '" ' : '';
                const dragHint = isFarmItem ? '<span title="Tarlaya sürükleyip bırakabilirsiniz!" style="position: absolute; top: 3px; right: 3px; font-size: 8px; opacity: 0.75;">🎯</span>' : '';

                let clickAction = '';
                if (isMask) {
                    clickAction = isMaskActive ? "if(window.socket)socket.emit('removeAnonMask');" : "if(window.socket)socket.emit('useAnonMask');";
                } else if (isGuard) {
                    clickAction = "if(typeof toggleEquipBodyguard==='function')toggleEquipBodyguard();else if(window.socket)socket.emit('toggleEquipBodyguard');";
                } else if (isDoberman) {
                    clickAction = "if(typeof toggleEquipDoberman==='function')toggleEquipDoberman();else if(window.socket)socket.emit('toggleEquipDoberman');";
                } else {
                    clickAction = (typeof myAvatar !== 'undefined' && myAvatar && myAvatar.heldItem === info.id) ? "unequipCurrentProp();" : "equipPropItem('" + itemKey + "');";
                }

                html += '<div class="sanalika-bag-slot" ' + dragAttrs +
                    'onclick="' + clickAction + ' renderItemInventoryUI(); previewBagItem(\'' + itemKey + '\');" ' +
                    'onmouseenter="previewBagItem(\'' + itemKey + '\')" ' +
                    'onmouseleave="previewBagItem(null)" ' +
                    'title="' + info.name + ' (x' + count + ')" ' +
                    'style="aspect-ratio: 1; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; position: relative; padding: 2px; transition: all 0.15s ease; ' + activeStyle + '">' +
                    dragHint +
                    inHandBadge +
                    '<div style="font-size: 21px; line-height: 1; filter: drop-shadow(0 2px 3px rgba(0,0,0,0.25));">' + info.emoji + '</div>' +
                    redBar +
                    (count > 1 ? '<span style="position: absolute; bottom: 2px; right: 2px; font-size: 8px; font-weight: 800; color: #1e293b; background: rgba(255,255,255,0.92); padding: 0 3px; border-radius: 3px; border: 1px solid rgba(0,0,0,0.15); box-shadow: 0 1px 2px rgba(0,0,0,0.1);">x' + count + '</span>' : '') +
                    '</div>';
            } else {
                // Boş Sanalika Çanta Yuvası (Recessed Vault Slot)
                html += '<div class="sanalika-bag-slot is-empty" style="aspect-ratio: 1; border-radius: 8px; background: rgba(241, 245, 249, 0.7); border: 1.5px dashed #cbd5e1; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 1px 2px rgba(0,0,0,0.03);">' +
                    '<span style="color: #cbd5e1; font-size: 11px; font-weight: 800;">+</span>' +
                    '</div>';
            }
        }
        sanalikaGrid.innerHTML = html;
        previewBagItem(null);
        return;
    }

    // Geriye dönük uyumluluk (eski liste varsa)
    const list = document.getElementById('itemInventoryList');
    if (!list) return;
    list.innerHTML = "";
    let allKeys = new Set([
        ...Object.keys(ALL_PROPS_INFO),
        ...Object.keys(propInv).filter(k => k.startsWith('props_') && k !== 'props_none' && k !== 'props_ore_elmas')
    ]);
    for (let itemKey of allKeys) {
        let info = getPropInfo(itemKey);
        let count = propInv[itemKey] || 0;
        let isHeld = (myAvatar && myAvatar.heldItem === info.id);
        let card = document.createElement('div');
        card.style.cssText = `background: rgba(30,41,59,0.7); border: 1px solid ${isHeld ? '#38bdf8' : 'rgba(255,255,255,0.1)'}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;`;
        let statusBadge = isHeld ? '<span style="color:#38bdf8;">🖐️ Elinde</span>' : '';
        let countBadge = count > 0 ? `<span style="color:#fbbf24;">x${count}</span>` : '';
        card.innerHTML = `<div style="display:flex; justify-content:space-between;"><span>${info.emoji} ${info.name} ${countBadge}</span>${statusBadge}</div>`;
        list.appendChild(card);
    }
}

function equipPropItem(itemKey) {
    let propId = itemKey.replace('props_', '');
    if (propId === 'anon_mask') {
        const isMaskActive = ((typeof myAvatar !== 'undefined' && myAvatar && myAvatar.anonMaskExpiresAt > Date.now()) || (typeof window.myAnonMaskExpiresAt !== 'undefined' && window.myAnonMaskExpiresAt > Date.now()));
        if (typeof socket !== 'undefined' && socket.connected) {
            if (isMaskActive) {
                socket.emit('removeAnonMask');
            } else {
                socket.emit('useAnonMask');
            }
        }
        return;
    }
    if (propId === 'izbandut' || propId === 'pet_izbandut') {
        if (typeof toggleEquipBodyguard === 'function') {
            toggleEquipBodyguard();
        } else if (typeof socket !== 'undefined' && socket.connected) {
            socket.emit('toggleEquipBodyguard');
        }
        return;
    }
    if (propId === 'doberman' || propId === 'pet_doberman') {
        if (typeof toggleEquipDoberman === 'function') {
            toggleEquipDoberman();
        } else if (typeof socket !== 'undefined' && socket.connected) {
            socket.emit('toggleEquipDoberman');
        }
        return;
    }
    socket.emit('equipPropItem', { itemKey: itemKey });
    if (propId === 'sigara') {
        if (typeof myAvatar !== 'undefined' && myAvatar) {
            myAvatar.heldItem = 'sigara';
            myAvatar._k2CigLit = false;
            myAvatar._k2UseLighter = true;
            if (typeof triggerK2SmokeAnimation === 'function') {
                triggerK2SmokeAnimation(myAvatar, true);
            }
        }
        if (typeof previewAvatar !== 'undefined' && previewAvatar) {
            previewAvatar.heldItem = 'sigara';
            previewAvatar._k2CigLit = false;
            previewAvatar._k2UseLighter = true;
            if (typeof triggerK2SmokeAnimation === 'function') {
                triggerK2SmokeAnimation(previewAvatar, true);
            }
        }
    }
}

function buyPropFromBag(propId) {
    socket.emit('buyWardrobeItem', { category: 'props', id: propId });
}

function openGiftItemPickerDirect(itemKey) {
    let target = prompt("Bu eşyayı kime hediye etmek istiyorsunuz? (Kullanıcı adını yazın):");
    if (!target || !target.trim()) return;
    target = target.trim();
    if (!confirm(`${target} kullanıcısına 1 adet bu eşyayı hediye etmek istediğinizden emin misiniz?`)) return;
    socket.emit('giftPropItem', {
        targetUsername: target,
        itemKey: itemKey
    });
}
