// public/js/wardrobeCatalog.js - Gardırop Renk Paletleri ve Ürün Kataloğu (wardrobe.js'ten ayrıştırıldı)

const WARDROBE_COLOR_OPTIONS = [
    { id: 'original', name: 'Orijinal', hex: 'original', bg: 'linear-gradient(135deg, #f59e0b, #3b82f6)', label: '✨ Orijinal' },
    { id: 'red', name: 'Kırmızı', hex: '#dc2626', bg: '#dc2626', label: '🔴 Kırmızı' },
    { id: 'navy', name: 'Lacivert', hex: '#1e3a8a', bg: '#1e3a8a', label: '🔵 Lacivert' },
    { id: 'blonde', name: 'Sarı', hex: '#facc15', bg: '#facc15', label: '🟡 Sarı' },
    { id: 'green', name: 'Yeşil', hex: '#10b981', bg: '#10b981', label: '🟢 Yeşil' },
    { id: 'blue', name: 'Mavi', hex: '#0284c7', bg: '#0284c7', label: '🔵 Mavi' },
    { id: 'black', name: 'Siyah', hex: '#18181b', bg: '#18181b', label: '⚫ Siyah' },
    { id: 'white', name: 'Beyaz', hex: '#ffffff', bg: '#f8fafc', label: '⚪ Beyaz' },
    { id: 'pink', name: 'Pembe', hex: '#ec4899', bg: '#ec4899', label: '🌸 Pembe' },
    { id: 'purple', name: 'Mor', hex: '#9333ea', bg: '#9333ea', label: '🟣 Mor' },
    { id: 'brown', name: 'Kumral', hex: '#92400e', bg: '#92400e', label: '🟤 Kumral' }
];
const K2_HAIR_COLOR_OPTIONS = WARDROBE_COLOR_OPTIONS;
window.K2_HAIR_COLOR_OPTIONS = WARDROBE_COLOR_OPTIONS;
window.WARDROBE_COLOR_OPTIONS = WARDROBE_COLOR_OPTIONS;

// Eşyaların Tasarlanan Özgün / İlk Orijinal Renkleri ve İsimleri
const ITEM_ORIGINAL_COLORS = {
    // Takım Elbiseler, Elbiseler & Kostümler
    'outfit_k2_tuxedo': { hex: '#18181b', name: 'Siyah' },
    'outfit_k2_street_overcoat': { hex: '#27272a', name: 'Antrasit' },
    'outfit_k2_techwear_bomber': { hex: '#18181b', name: 'Siyah & Turuncu' },
    'outfit_k2_cyber_chic': { hex: '#c084fc', name: 'Pastel Lila' },
    'outfit_k2_kpop_rebel': { hex: '#18181b', name: 'Siyah Deri' },
    'dress_k2_scarlet_gala': { hex: '#dc2626', name: 'Kırmızı' },
    'dress_k2_cyber_street': { hex: '#0ea5e9', name: 'Neon Mavi' },
    'dress_k2_goth_grunge': { hex: '#581c87', name: 'Gotik Mor' },
    'outfit_c2_gentleman': { hex: '#334155', name: 'Slate Lacivert' },
    'outfit_c2_street_cool': { hex: '#0f766e', name: 'Zümrüt Yeşili' },
    'outfit_c2_casual_polo': { hex: '#1e3a8a', name: 'Marin Mavi' },
    'outfit_c2_femme_chic': { hex: '#ec4899', name: 'Pastel Pembe' },
    'outfit_k2_cat': { hex: '#18181b', name: 'Siyah' },
    'costume_invisibility': { hex: '#38bdf8', name: 'Hayalet Mavi' },
    'dress_pink': { hex: '#ec4899', name: 'Pembe' },
    'dress_black': { hex: '#18181b', name: 'Zarif Siyah' },
    'dress_red': { hex: '#e11d48', name: 'Kırmızı' },
    'dress_emerald': { hex: '#059669', name: 'Zümrüt Yeşili' },
    'dress_lavender': { hex: '#c084fc', name: 'Lavanta' },
    'dress_bridal': { hex: '#ffffff', name: 'Kuğu Beyazı' },
    'outfit_goth': { hex: '#581c87', name: 'Gotik Mor' },
    'outfit_business': { hex: '#fb7185', name: 'Pudra' },
    'outfit_boho': { hex: '#ea580c', name: 'Bohem Turuncu' },
    'outfit_sporty': { hex: '#38bdf8', name: 'Pastel Mavi' },
    'dress_vintage_polka': { hex: '#dc2626', name: 'Vintage Kırmızı' },
    'dress_ocean_blue': { hex: '#06b6d4', name: 'Okyanus Mavisi' },
    'outfit_turtleneck_skirt': { hex: '#fef3c7', name: 'Krem' },

    // Tişörtler & Üstler
    'k2_cyber_street': { hex: '#0f172a', name: 'Koyu Grafit' },
    'k2_graffiti_oversize': { hex: '#18181b', name: 'Siyah Grafiti' },
    'top_k2_cyber_crop': { hex: '#06b6d4', name: 'Camgöbeği' },
    'top_k2_grunge_oversize': { hex: '#4c1d95', name: 'Koyu Mor' },
    'top_k2_pastel_hoodie': { hex: '#f472b6', name: 'Açık Pembe' },
    'top_k2_urban_hoodie': { hex: '#18181b', name: 'Mat Siyah' },
    'top_k2_y2k_butterfly_crop': { hex: '#ffffff', name: 'Saf Beyaz' },
    'top_k2_boxy_street_tee': { hex: '#18181b', name: 'Siyah' },
    'top_k2_corset_bustier': { hex: '#f8fafc', name: 'Kırık Beyaz' },
    'top_k2_asymmetric_cutout': { hex: '#0f172a', name: 'Gece Siyahı' },
    // ISG ve Maden Ekipman Renkleri
    'baret_beyaz': { hex: '#f8fafc', name: 'Mühendis Beyazı' },
    'baret_sari': { hex: '#facc15', name: 'Madenci Sarısı' },
    'baret_turuncu': { hex: '#f97316', name: 'Formen Turuncusu' },
    'baret_mavi': { hex: '#0284c7', name: 'Teknisyen Mavisi' },
    'baret_kirmizi': { hex: '#dc2626', name: 'İSG Kırmızısı' },
    'baret_yesil': { hex: '#16a34a', name: 'Çevre Yeşili' },
    'vest_reflector_yellow': { hex: '#84cc16', name: 'Neon Sarı-Yeşil' },
    'vest_reflector_orange': { hex: '#f97316', name: 'Neon Turuncu' },
    'vest_reflector_blue': { hex: '#2563eb', name: 'Saks Mavisi' },
    'vest_reflector_red': { hex: '#dc2626', name: 'İSG Kırmızısı' },
    '#3b82f6': { hex: '#3b82f6', name: 'Mavi' },
    '#ef4444': { hex: '#ef4444', name: 'Kırmızı' },
    '#10b981': { hex: '#10b981', name: 'Yeşil' },
    '#8b5cf6': { hex: '#8b5cf6', name: 'Mor' },
    '#f59e0b': { hex: '#f59e0b', name: 'Turuncu' },
    '#0f172a': { hex: '#0f172a', name: 'Gece Siyahı' },
    'polo': { hex: '#f8fafc', name: 'Beyaz' },
    'hoodie': { hex: '#6366f1', name: 'İndigo' },
    'leather': { hex: '#18181b', name: 'Siyah Deri' },
    'skirt_crop': { hex: '#f43f5e', name: 'Pembe' },
    'skirt_denim': { hex: '#38bdf8', name: 'Açık Kot' },

    // Pantolonlar & Altlar
    'pants_k2_tactical_jogger': { hex: '#1e293b', name: 'Taktik Grafit' },
    'pants_k2_skater_cargo': { hex: '#3f3f46', name: 'Füme Kargo' },
    'pants_k2_cargo_mini': { hex: '#1e293b', name: 'Taktik Grafit' },
    'pants_k2_flared_jeans': { hex: '#1d4ed8', name: 'Mavi Jean' },
    'pants_k2_goth_fishnet': { hex: '#18181b', name: 'Siyah Fileli' },
    'pants_k2_parachute_cargo': { hex: '#d4b996', name: 'Bej Kargo' },
    'pants_k2_wide_leg_denim': { hex: '#0284c7', name: 'Açık Mavi Jean' },
    'pants_k2_low_rise_flare': { hex: '#1e293b', name: 'Koyu Füme' },
    'pants_k2_leather_cargo': { hex: '#18181b', name: 'Mat Siyah Deri' },
    'pants_classic_jeans': { hex: '#2563eb', name: 'Klasik Mavi Jean' },
    'pants_classic_black': { hex: '#1e293b', name: 'Kumaş Siyah' },
    'pants_classic_beige': { hex: '#d4b996', name: 'Bej Chino' },
    'pants_classic_cargo_olive': { hex: '#4d5d3b', name: 'Zeytin Yeşili' },
    'pants_classic_white_skirt': { hex: '#ffffff', name: 'Beyaz Etek' },

    // Şapkalar & Saçlar
    'hair_k2_fade_pompadour': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_anime_spiky': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_twin_tails': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_wavy_shoulder': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_hime_cut': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_ponytail': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_messy_bun': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_curtain_bangs': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_k2_french_bob': { hex: '#26150b', name: 'Doğal Siyah' },
    'hair_long': { hex: '#3e2723', name: 'Koyu Kahve' },
    'hair_wavy': { hex: '#4e342e', name: 'Kahve' },
    'hair_ponytail': { hex: '#3e2723', name: 'Koyu Kahve' },
    'hair_braids': { hex: '#5d4037', name: 'Kahve Örgü' },
    'hair_bob': { hex: '#3e2723', name: 'Koyu Kahve' },
    'hair_hijab': { hex: '#1e293b', name: 'Koyu Lacivert' },
    'hair_blonde_curls': { hex: '#facc15', name: 'Altın Sarı' },
    'hair_bun_chopsticks': { hex: '#3e2723', name: 'Koyu Kahve' },
    'hair_redhead_wavy': { hex: '#dc2626', name: 'Kızıl' },
    'hair_pigtails_ribbon': { hex: '#3e2723', name: 'Koyu Kahve' },
    'hair_curly_brown': { hex: '#92400e', name: 'Kıvırcık Kahve' },
    'bere': { hex: '#dc2626', name: 'Kırmızı' },
    'kasket': { hex: '#475569', name: 'Füme' },
    'fes': { hex: '#b91c1c', name: 'Bordo' },
    'cowboy': { hex: '#78350f', name: 'Deri Kahve' },
    'korsan': { hex: '#18181b', name: 'Siyah' },
    'sihirbaz': { hex: '#18181b', name: 'Siyah' },
    'kulaklik': { hex: '#0ea5e9', name: 'Neon Mavi' },
    'k2_skater_bucket': { hex: '#1e293b', name: 'Füme' },
    'beret_pink': { hex: '#ec4899', name: 'Pembe' },
    'crown': { hex: '#eab308', name: 'Altın' },

    // Yüz & Sakallar
    'beard': { hex: '#26150b', name: 'Doğal Sakal' },
    'viking_beard': { hex: '#26150b', name: 'Doğal Viking Sakalı' },
    'shadow_stubble_scar': { hex: '#26150b', name: 'Doğal Kirli Sakal' },
    'mustache': { hex: '#1e1e1e', name: 'Doğal Siyah' },
    'goth_face_veil': { hex: '#18181b', name: 'Siyah File' },
    'sunglasses': { hex: '#0f172a', name: 'Siyah Cam' },
    'sunglasses_retro': { hex: '#0f172a', name: 'Asetat Siyah' },
    'sunglasses_aviator': { hex: '#0284c7', name: 'Kobalt Mavi' },
    'sunglasses_cateye': { hex: '#b91c1c', name: 'Bordo Kırmızı' },
    'sunglasses_cyber': { hex: '#00f3ff', name: 'Neon Siber Cyan' },
    'sunglasses_lennon': { hex: '#facc15', name: 'Altın Amber' },
    'sunglasses_polar': { hex: '#38bdf8', name: 'Kutup Buz Mavisi' },
    'sunglasses_star': { hex: '#ec4899', name: 'Festival Pembe' },
    'sunglasses_pixel': { hex: '#0f172a', name: 'Thug Life Siyah' },
    'cute_blush_freckles': { hex: '#f472b6', name: 'Doğal Pembe' },
    'goth_eyeliner_heart': { hex: '#18181b', name: 'Siyah Eyeliner' },

    // Ayakkabılar
    'shoes_k2_high_sneakers': { hex: '#dc2626', name: 'Kırmızı' },
    'shoes_k2_nb_runner': { hex: '#64748b', name: 'Miras Grisi' },
    'shoes_k2_chunky_sneaker': { hex: '#ffffff', name: 'Beyaz' },
    'shoes_k2_skate_pro': { hex: '#18181b', name: 'Siyah' },
    'shoes_k2_goth_boots': { hex: '#18181b', name: 'Siyah' },
    'sneakers': { hex: '#ffffff', name: 'Beyaz' },
    'classic': { hex: '#1c1917', name: 'Siyah Kösele' },
    'boots': { hex: '#78350f', name: 'Kahve' },
    'heels': { hex: '#dc2626', name: 'Kırmızı' },
    'heels_gold': { hex: '#facc15', name: 'Altın' },
    'boots_thigh_high': { hex: '#18181b', name: 'Siyah' },
    'sandals_gladiator': { hex: '#78350f', name: 'Kahve' },
    'flats': { hex: '#ec4899', name: 'Pembe' }
};
window.ITEM_ORIGINAL_COLORS = ITEM_ORIGINAL_COLORS;

function getActiveItemOriginalInfo(category) {
    let itemId = null;
    if (typeof previewAvatar !== 'undefined' && previewAvatar) {
        if (category === 'hats') itemId = previewAvatar.hat;
        else if (category === 'hair') itemId = previewAvatar.hair;
        else if (category === 'faces') itemId = previewAvatar.face;
        else if (category === 'outfits') itemId = previewAvatar.outfit || previewAvatar.costume;
        else if (category === 'tshirts' || category === 'shirts') itemId = previewAvatar.shirt || previewAvatar.color;
        else if (category === 'pants') itemId = previewAvatar.pants;
        else if (category === 'shoes') itemId = previewAvatar.shoes;
    }
    if (itemId && ITEM_ORIGINAL_COLORS[itemId]) {
        return ITEM_ORIGINAL_COLORS[itemId];
    }
    if (typeof WARDROBE_CATALOG !== 'undefined') {
        const norm = (category === 'shirts') ? 'tshirts' : category;
        const list = WARDROBE_CATALOG[norm] || [];
        const itemObj = list.find(x => x.id === itemId);
        if (itemObj && itemObj.color && itemObj.color.startsWith('#')) {
            return { hex: itemObj.color, name: itemObj.name || 'Orijinal' };
        }
    }
    return { hex: '#18181b', name: 'Orijinal' };
}
window.getActiveItemOriginalInfo = getActiveItemOriginalInfo;

const WARDROBE_CATALOG = {
    hats: [
        { id: 'none', name: 'Şapka Yok', cost: 0, icon: '🚫', model: 'all' },
        // Klasik & Klasik 2 Şapkalar
        { id: 'bere', name: 'Kırmızı Bere', cost: 200, icon: '🔴', gender: 'male', model: ['classic', 'classic_2'] },
        { id: 'kasket', name: 'Kıraathane Kasketi', cost: 260, icon: '🧢', gender: 'male', model: ['classic', 'classic_2'] },
        { id: 'fes', name: 'Osmanlı Fesi', cost: 320, icon: '🏮', gender: 'male', model: ['classic', 'classic_2'] },
        { id: 'cowboy', name: 'Kovboy Şapkası', cost: 380, icon: '🤠', gender: 'male', model: ['classic', 'classic_2'] },
        { id: 'korsan', name: 'Korsan Kaptanı', cost: 420, icon: '🏴‍☠️', model: ['classic', 'classic_2'] },
        { id: 'sihirbaz', name: 'Sihirbaz Silindiri', cost: 360, icon: '🎩', model: ['classic', 'classic_2'] },
        { id: 'kulaklik', name: 'DJ Kulaklığı', cost: 250, icon: '🎧', model: ['classic', 'classic_2'] },
        { id: 'k2_skater_bucket', name: 'Sokak Kova Şapka', cost: 280, icon: '🧢', model: 'all', description: 'Grafiti sokak stili çift dikişli salaş kova şapka (8 açılı)' },
        { id: 'beret_pink', name: 'Pembe Fransız Bere', cost: 260, icon: '🌸', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'crown', name: 'Prenses Tacı', cost: 480, icon: '👑', gender: 'female', model: ['classic', 'classic_2'] },
        // Şantiye & Kaya Madeni İSG Baretleri (EN 397 Standardı)
        { id: 'baret_beyaz', name: 'Beyaz Mühendis Bareti', cost: 150, icon: '⛑️', model: 'all', gender: 'all', description: 'Mühendis, mimar ve İSG uzmanı beyaz koruyucu güvenlik bareti (Çene bağlı ve tepe kavisli)' },
        { id: 'baret_sari', name: 'Sarı Madenci Bareti', cost: 120, icon: '👷', model: 'all', gender: 'all', description: 'Klasik maden ve şantiye saha işçisi darbe sönümleyici sarı güvenlik bareti' },
        { id: 'baret_turuncu', name: 'Turuncu Formen Bareti', cost: 140, icon: '⛑️', model: 'all', gender: 'all', description: 'Şantiye şefi, formen ve sörveyan yüksek görünürlüklü turuncu baret' },
        { id: 'baret_mavi', name: 'Mavi Teknisyen Bareti', cost: 130, icon: '⛑️', model: 'all', gender: 'all', description: 'Bakım, elektrikçi ve teknik operatör koruyucu emniyet bareti' },
        { id: 'baret_kirmizi', name: 'Kırmızı İSG & Yangın Bareti', cost: 140, icon: '⛑️', model: 'all', gender: 'all', description: 'İş sağlığı ve güvenliği denetçisi ve acil durum amiri kırmızı bareti' },
        { id: 'baret_yesil', name: 'Yeşil Çevre & Güvenlik Bareti', cost: 130, icon: '⛑️', model: 'all', gender: 'all', description: 'Çevre mühendisi ve saha güvenlik görevlisi yeşil koruyucu baret' }
    ],
    hair: [
        { id: 'none', name: 'Saç Modeli Yok', cost: 0, icon: '🚫', model: 'all' },
        // Kadın Saç Modelleri
        { id: 'hair_long', name: 'Uzun Düz Saç', cost: 260, icon: '👩', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_wavy', name: 'Dalgalı Saç', cost: 320, icon: '💇‍♀️', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_ponytail', name: 'At Kuyruğu', cost: 280, icon: '👱‍♀️', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_braids', name: 'Örgülü Saç', cost: 290, icon: '👧', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_bob', name: 'Küt Kesim Saç', cost: 240, icon: '👩‍🦰', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_hijab', name: 'Şık Başörtüsü', cost: 250, icon: '🧕', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_blonde_curls', name: 'Altın Bukleli Uzun Saç', cost: 310, icon: '👱‍♀️', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_bun_chopsticks', name: 'Zarif Topuz & Çiçekli Toka', cost: 290, icon: '🌸', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_redhead_wavy', name: 'Kızıl Dalgalı Romantik Saç', cost: 300, icon: '👩‍🦰', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_pigtails_ribbon', name: 'Kurdeleli İkili Yan Saç', cost: 280, icon: '🎀', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'hair_curly_brown', name: 'Kıvırcık Kahverengi Saç', cost: 290, icon: '👩‍🦱', gender: 'all', model: ['classic', 'classic_2', 'karakter_2'], hasColorVariants: true, description: '8 açılı zengin çikolata tonlarında 3D hacimli bukleli kıvırcık saç' },
        { id: 'hair_k2_twin_tails', name: 'K2 İkili Yandan Kuyruk', cost: 290, icon: '👧', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Renkli neon tokalı, omuzlara inen ikili sokak at kuyruğu' },
        { id: 'hair_k2_wavy_shoulder', name: 'K2 Dalgalı Omuz Saçı', cost: 320, icon: '💇‍♀️', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Yandan ayrımlı, köprücük kemiğine dökülen havalı dalgalı saç' },
        { id: 'hair_k2_hime_cut', name: 'K2 Gotik Düz Perçem Saç (Hime)', cost: 300, icon: '🖤', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Düz alın perçemli, angel-ring parlak ve yanakları çerçeveleyen asil gotik saç' },
        { id: 'hair_k2_fade_pompadour', name: 'K2 Modern Fade Pompadour', cost: 320, icon: '💈', gender: 'male', model: 'karakter_2', hasColorVariants: true, description: 'Yanları degradeli kısa traşlı, üstü hacimli geriye taranmış modern pompadour' },
        { id: 'hair_k2_anime_spiky', name: 'K2 Anime Dikenli Saç', cost: 340, icon: '⚡', gender: 'male', model: 'karakter_2', hasColorVariants: true, description: 'Sivri tutamlı ve havalı manga/anime savaşçı saçı' },
        { id: 'hair_k2_ponytail', name: 'K2 Yüksek At Kuyruğu', cost: 320, icon: '👱‍♀️', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Tepeden toplanmış, sırtına dökülen ve yürürken zarifçe salınan at kuyruğu' },
        { id: 'hair_k2_messy_bun', name: 'K2 Dağınık Sokak Topuzu', cost: 330, icon: '🎀', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Tepede salaş dağınık topuz ve şakaklardan sarkan ince bukleler' },
        { id: 'hair_k2_curtain_bangs', name: 'K2 Estetik Perde Kâküllü Dalgalı', cost: 340, icon: '💇‍♀️', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Yüzü iki yandan çerçeveleyen havalı perde kâküller ve omuzlara dökülen doğal katlı dalgalar' },
        { id: 'hair_k2_french_bob', name: 'K2 Şık Fransız Bob & Kâkül', cost: 330, icon: '💇‍♀️', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Çene hizasında küt kesim modern Fransız bob, düz parlak kâkül ve Paris sokak zarafeti' },
        { id: 'hair_k2_layered_blowout', name: 'K2 Hacimli Uzun Katlı Fön', cost: 360, icon: '💇‍♀️', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Göğse kadar uzanan, ışıltılı ve dolgun fönlü lüks estetik kat kat dökülen saç' },
        { id: 'hair_k2_half_up_braid', name: 'K2 Bohem Yarım Örgülü Taç', cost: 350, icon: '💇‍♀️', gender: 'female', model: 'karakter_2', hasColorVariants: true, description: 'Arkada taç gibi toplanmış zarif bohem örgü, omuzlara ve sırta dökülen dalgalı tutamlar' },
        { id: 'hair_k2_flaming_fire', name: '🔥 Alev Alan Yanan Saç', cost: 650, icon: '🔥', gender: 'all', model: 'karakter_2', hasColorVariants: true, description: 'Sürekli alev alev yanan, göğe doğru ateş dilleri yükselen ve kor kıvılcımları saçan absürt efsanevi alev saç! (Hem Kız Hem Erkek)' }
    ],
    faces: [
        { id: 'none', name: 'Sade', cost: 0, icon: '🙂', model: 'all' },
        { id: 'mustache', name: 'Pala Bıyık', cost: 240, icon: '🥸', gender: 'male', model: 'all' },
        { id: 'sunglasses', name: 'Havalı Gözlük', cost: 300, icon: '🕶️', model: 'all' },
        { id: 'sunglasses_retro', name: 'Sanalika Retro Wayfarer', cost: 50, icon: '🕶️', model: 'all', hasColorVariants: true, description: 'Kalın siyah asetat çerçeve, füme degrade camlar ve gümüş perçinler.' },
        { id: 'sunglasses_aviator', name: 'Matrix Krom Aviator', cost: 75, icon: '🕶️', model: 'all', hasColorVariants: true, description: 'İnce çift köprülü titanyum çerçeve ve yansımalı mavi camlar.' },
        { id: 'sunglasses_cateye', name: 'Vintage Kedi Gözü', cost: 60, icon: '👓', model: 'all', hasColorVariants: true, description: 'Dışa doğru sivrilen retro feminen kedi gözü çerçeve ve zarif altın detaylar.' },
        { id: 'sunglasses_cyber', name: 'Neon Siber Vizör 2077', cost: 100, icon: '🥽', model: 'all', hasColorVariants: true, description: 'Fütüristik tek parça kavisli neon vizör ve siber başlık braketleri.' },
        { id: 'sunglasses_lennon', name: 'John Lennon Yuvarlak', cost: 80, icon: '🧐', model: 'all', hasColorVariants: true, description: 'Kusursuz yuvarlak altın tel çerçeve ve retro vintage camlar.' },
        { id: 'sunglasses_polar', name: 'Buz Mavisi Polarize Sport', cost: 45, icon: '🕶️', model: 'all', hasColorVariants: true, description: 'Dinamik kavisli spor çerçeve ve ayna efektli kutup mavisi polarize camlar.' },
        { id: 'sunglasses_star', name: 'Rockstar Neon Yıldız', cost: 70, icon: '⭐', model: 'all', hasColorVariants: true, description: 'Işıltılı 5 köşeli yıldız çerçeveler ve festival rockstar camları.' },
        { id: 'sunglasses_pixel', name: 'Thug Life 8-Bit Piksel', cost: 90, icon: '🕶️', model: 'all', description: 'Efsanevi basamaklı 8-bit siyah pikselli gözlük ve beyaz parlama noktaları.' },
        { id: 'beard', name: 'Kirli Sakal (Stubble)', cost: 360, icon: '🧔', gender: 'male', model: 'all', description: 'Ağzı açık bırakan, çene ve bıyık hattını saran usta 3 günlük kirli sakal' },
        { id: 'viking_beard', name: 'Örgülü Viking Sakalı', cost: 380, icon: '🧔', gender: 'male', model: 'all', description: 'Ağız çevresinden dolanan bıyık, çeneden inen gür örgü ve 2 altın toka' },
        { id: 'goth_face_veil', name: 'Gotik Fileli Hilme & Peçe', cost: 320, icon: '🕸️', gender: 'female', model: 'all', hasColorVariants: true, description: 'Gözleri ve burnu örten zarif elmas desenli gotik fileli peçe, hilme tülü & kadife gül' },
        { id: 'shadow_stubble_scar', name: 'K2 Çizik Yara İzi & Kirli Sakal', cost: 350, icon: '⚔️', gender: 'male', model: 'karakter_2', description: 'Yanak ve kaş üzerinden geçen karizmatik çizik yara izi ve gölgeli kirli sakal' },
        { id: 'cute_blush_freckles', name: 'K2 Anime Allık & Çiller', cost: 280, icon: '🌸', gender: 'female', model: 'karakter_2', description: 'Yanaklarda tatlı pembe allık kızarıklığı ve burun üstünde sevimli minik çiller' },
        { id: 'goth_eyeliner_heart', name: 'K2 Kedi Gözü Eyeliner & Kalp', cost: 300, icon: '🖤', gender: 'female', model: 'karakter_2', description: 'Keskin siyah kanatlı kedi gözü eyeliner ve sol elmacık kemiğinde minik siyah kalp' }
    ],
    skins: [
        { id: '#facc15', name: 'Klasik Sarı', cost: 0, color: '#facc15', model: 'all' },
        { id: '#ffd1a4', name: 'Açık Ten', cost: 240, color: '#ffd1a4', model: 'all' },
        { id: '#d2996c', name: 'Buğday Ten', cost: 300, color: '#d2996c', model: 'all' },
        { id: '#8d5524', name: 'Esmer Ten', cost: 360, color: '#8d5524', model: 'all' }
    ],
    // 1. KIYAFET / TAKIM (Hem Alt Hem Üst Set)
    outfits: [
        // Klasik 2 Özel Tasarım Setler (Yeni Model için Özel Kombinler)
        { id: 'costume_invisibility', name: 'Görünmezlik Kostümü', cost: 6000, color: '#38bdf8', icon: '👻', isOutfit: true, model: 'all', description: 'Giydiğinizde diğer oyuncular sizi ve nickinizi asla göremez. Sadece siz kendinizi silüet olarak görürsünüz!' },
        { id: 'outfit_c2_gentleman', name: 'Beyefendi Yelekli Takım', cost: 380, color: '#334155', icon: '🤵', isOutfit: true, model: 'classic_2', description: 'Yelekli şık ceket, kravat ve kumaş pantolon' },
        { id: 'outfit_c2_street_cool', name: 'Sokak Stili Bomber & Jean', cost: 340, color: '#0f766e', icon: '🧥', isOutfit: true, model: 'classic_2', description: 'Yeşil bomber ceket, beyaz tişört ve rahat jean' },
        { id: 'outfit_c2_casual_polo', name: 'Marin Çizgili Polo & Chino', cost: 310, color: '#1e3a8a', icon: '👕', isOutfit: true, model: 'classic_2', description: 'Lacivert-beyaz marin polo ve bej chino pantolon' },
        { id: 'outfit_c2_femme_chic', name: 'Zarif Pastel Blazer Takım', cost: 360, color: '#ec4899', icon: '💃', gender: 'female', isOutfit: true, model: 'classic_2', description: 'Pastel pembe şık blazer ceket ve kalem etek' },

        // Klasik & Klasik 2 Kadın Elbiseleri
        { id: 'dress_pink', name: 'Pembe Çiçekli Elbise', cost: 280, color: '#ec4899', icon: '👗', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_black', name: 'Zarif Siyah Gece Elbisesi', cost: 380, color: '#18181b', icon: '👗', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_red', name: 'Kırmızı Kokteyl Elbisesi', cost: 310, color: '#e11d48', icon: '💃', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_emerald', name: 'Zümrüt Yeşil İpek Elbise', cost: 340, color: '#059669', icon: '👗', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_lavender', name: 'Lavanta Bahar Elbisesi', cost: 290, color: '#c084fc', icon: '🌸', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_bridal', name: 'Masalsı Beyaz Gelinlik', cost: 490, color: '#ffffff', icon: '👰', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'outfit_goth', name: 'Gotik Elbise Kombini', cost: 360, color: '#581c87', icon: '🖤', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'outfit_business', name: 'Pudra Şık Kadın Takımı', cost: 330, color: '#fb7185', icon: '🧥', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'outfit_boho', name: 'Bohem Şifon Elbise & Yelek', cost: 280, color: '#ea580c', icon: '🌻', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'outfit_sporty', name: 'Pastel Fitness Takımı', cost: 250, color: '#38bdf8', icon: '🎽', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_vintage_polka', name: 'Vintage Puantiyeli Elbise', cost: 300, color: '#dc2626', icon: '💃', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_ocean_blue', name: 'Okyanus Mavisi Elbise', cost: 270, color: '#06b6d4', icon: '🌊', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'outfit_turtleneck_skirt', name: 'Krem Balıkçı & Ekose Takım', cost: 290, color: '#fef3c7', icon: '🧣', gender: 'female', isOutfit: true, model: ['classic', 'classic_2'] },
        { id: 'dress_k2_cyber_street', name: 'K2 Siber Neon Mini Elbise', cost: 360, color: '#0ea5e9', icon: '👗', gender: 'female', isOutfit: true, model: 'karakter_2', description: 'Neon pembe askılı, siber şeritli ve jartiyer detaylı modern A-kesim mini sokak elbisesi' },
        { id: 'dress_k2_goth_grunge', name: 'K2 Gotik Grunge Elbise', cost: 380, color: '#581c87', icon: '🖤', gender: 'female', isOutfit: true, model: 'karakter_2', description: 'Korse kesimli, gümüş zincirli çift katmanlı gotik pileli sokak elbisesi & choker' },
        { id: 'outfit_k2_tuxedo', name: 'K2 İtalyan Siyah Smokin', cost: 450, color: '#18181b', icon: '🤵', gender: 'male', isOutfit: true, model: 'karakter_2', description: 'Saten sivri yakalı siyah smokin ceket, beyaz gömlek, kırmızı papyon ve kumaş pantolon' },
        { id: 'outfit_k2_street_overcoat', name: 'K2 Sokak Kabanı & Deri Kombin', cost: 420, color: '#27272a', icon: '🧥', gender: 'male', isOutfit: true, model: 'karakter_2', description: 'Uzun antrasit sokak trençkotu, siyah boğazlı triko ve kargo pantolon' },
        { id: 'dress_k2_scarlet_gala', name: 'K2 Yırtmaçlı Kırmızı Gala Elbisesi', cost: 440, color: '#dc2626', icon: '💃', gender: 'female', isOutfit: true, model: 'karakter_2', description: 'Omuzları açık, yandan derin yırtmaçlı ve altın kemer detaylı kırmızı gala elbisesi' },
        { id: 'outfit_k2_kpop_rebel', name: 'K2 K-Pop Rebel Kombini', cost: 430, color: '#7c3aed', icon: '🎸', gender: 'female', isOutfit: true, model: 'karakter_2', description: 'Fermuarlı kısa deri motorcu ceketi, ekose mini etek, file çorap ve beyaz crop top' },
        { id: 'outfit_k2_techwear_bomber', name: 'K2 Tokyo Techwear Bomber & Kargo', cost: 460, color: '#18181b', icon: '🥷', gender: 'male', isOutfit: true, model: 'karakter_2', description: 'Turuncu fermuarlı mat siyah bomber ceket, katmanlı beyaz alt etek, kolda MA-1 pilot etiketi ve taktik kargo jogger' },
        { id: 'outfit_k2_cyber_chic', name: 'K2 Cyber Chic Crop & Plise Takım', cost: 450, color: '#c084fc', icon: '✨', gender: 'female', isOutfit: true, model: 'karakter_2', description: 'Ayrık kolluklu pastel lila büstiyer, gümüş tokalı kemer, çift zincirli katmanlı plise mini etek ve dizüstü tül çorap' },
        { id: 'outfit_k2_cat', name: 'Sevimli Kedi Kostümü', cost: 3200, color: '#18181b', icon: '🐱', isOutfit: true, model: 'all', hasColorVariants: true, description: 'Kulaklı kapüşon, pati eldivenler, çıngıraklı tasma ve sallanan kuyruklu tulum kedi kostümü!' }
    ],
    // 2. TİŞÖRT / ÜST (Sadece Üst)
    tshirts: [
        // Klasik & Klasik 2 Tişörtler ve Üstler
        { id: '#3b82f6', name: 'Mavi Tişört', cost: 0, color: '#3b82f6', icon: '👕', model: ['classic', 'classic_2'] },
        { id: '#ef4444', name: 'Kırmızı Tişört', cost: 100, color: '#ef4444', icon: '👕', model: ['classic', 'classic_2'] },
        { id: '#10b981', name: 'Yeşil Tişört', cost: 100, color: '#10b981', icon: '👕', model: ['classic', 'classic_2'] },
        { id: '#8b5cf6', name: 'Mor Tişört', cost: 100, color: '#8b5cf6', icon: '👕', model: ['classic', 'classic_2'] },
        { id: '#f59e0b', name: 'Turuncu Tişört', cost: 100, color: '#f59e0b', icon: '👕', model: ['classic', 'classic_2'] },
        { id: '#0f172a', name: 'Gece Siyahı Tişört', cost: 100, color: '#0f172a', icon: '👕', model: ['classic', 'classic_2'] },
        { id: 'polo', name: 'Beyaz Polo Yaka', cost: 160, color: '#f8fafc', icon: '👔', model: ['classic', 'classic_2'] },
        { id: 'hoodie', name: 'Oversize Hoodie', cost: 220, color: '#6366f1', icon: '🧥', model: ['classic', 'classic_2'] },
        { id: 'leather', name: 'Klasik Deri Ceket', cost: 350, color: '#18181b', icon: '🥼', model: ['classic', 'classic_2'] },
        { id: 'skirt_crop', name: 'Pembe Crop Üst', cost: 220, color: '#f43f5e', icon: '👚', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'skirt_denim', name: 'Kot Ceket & Üst', cost: 240, color: '#38bdf8', icon: '🎽', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'k2_cyber_street', name: 'K2 Siber Sokak Tişörtü', cost: 240, color: '#0ea5e9', icon: '⚡', model: 'karakter_2', description: 'Neon mavi siber şeritli 8 açılı modern oversize tişört' },
        { id: 'k2_graffiti_oversize', name: 'K2 Grafiti Oversize Tişört', cost: 260, color: '#18181b', icon: '🎨', model: 'karakter_2', description: 'Canlı neon grafiti sprey desenli ve sırt baskılı oversize sokak tişörtü' },
        { id: 'top_k2_cyber_crop', name: 'K2 Siber Neon Crop Top', cost: 260, color: '#06b6d4', icon: '🎽', gender: 'female', model: 'karakter_2', description: 'Göbeği açık, neon mavi & pembe askılı modern siber crop top' },
        { id: 'top_k2_grunge_oversize', name: 'K2 Grunge Düşük Omuz Tişört', cost: 250, color: '#4c1d95', icon: '👚', gender: 'female', model: 'karakter_2', description: 'Tek omzu açıkta bırakan salaş gotik mor sokak tişörtü' },
        { id: 'top_k2_pastel_hoodie', name: 'K2 Pastel Crop Hoodie', cost: 270, color: '#f472b6', icon: '🧥', gender: 'female', model: 'karakter_2', description: 'Kapüşon ipli tatlı pastel pembe kısa sokak hoodisi' },
        { id: 'top_k2_urban_hoodie', name: 'K2 Tokyo Urban Oversize Hoodie', cost: 320, color: '#18181b', icon: '🧥', model: 'karakter_2', hasColorVariants: true, description: 'Dökümlü kanguru cepli, beyaz metalik agletli kordonlu, uzun dökümlü kollu ve ense kapüşonlu premium salaş oversize sokak hoodisi' },
        { id: 'top_k2_y2k_butterfly_crop', name: 'K2 Y2K Kelebek Crop Top', cost: 280, color: '#ffffff', icon: '🦋', gender: 'female', model: 'karakter_2', description: 'Modern Y2K estetiği, göbeği açık beyaz crop top ve ortasında parlayan pembe kelebek motifi' },
        { id: 'top_k2_boxy_street_tee', name: 'K2 Minimalist Boxy Street Tişört', cost: 270, color: '#18181b', icon: '👕', gender: 'female', model: 'karakter_2', description: 'Düşük omuzlu salaş modern boxy kesim siyah sokak tişörtü, minimal beyaz tipografi baskılı' },
        { id: 'top_k2_corset_bustier', name: 'K2 Bağcıklı Korse Büstiyer', cost: 320, color: '#f8fafc', icon: '🤍', gender: 'female', model: 'karakter_2', description: 'Modern balenli korse dikişli, vücuda oturan lüks beyaz büstiyer ve gümüş halkalı bağcıklar' },
        { id: 'top_k2_asymmetric_cutout', name: 'K2 Asimetrik Cutout Sokak Üstü', cost: 290, color: '#0f172a', icon: '🖤', gender: 'female', model: 'karakter_2', description: 'Tek omzu açıkta bırakan, köprücük kemiğinde modern cutout pencereli şık siyah üst' },
        // Şantiye & Kaya Madeni Reflektörlü İş Yelekleri (EN ISO 20471 Standardı)
        { id: 'vest_reflector_yellow', name: 'Neon Sarı Reflektörlü Yelek', cost: 180, color: '#84cc16', icon: '🦺', model: 'all', gender: 'all', description: 'Fosforlu neon sarı-yeşil yüksek görünürlüklü saha yeleği, 3M gümüş reflektör şeritli ve İSG kimlik cepli' },
        { id: 'vest_reflector_orange', name: 'Neon Turuncu Reflektörlü Yelek', cost: 180, color: '#f97316', icon: '🦺', model: 'all', gender: 'all', description: 'Yol ve maden saha emniyet yeleği, parlak neon turuncu ve çift reflektör şeritli' },
        { id: 'vest_reflector_blue', name: 'Mavi Reflektörlü Mühendis Yeleği', cost: 190, color: '#2563eb', icon: '🦺', model: 'all', gender: 'all', description: 'Teknik denetim ve saha mühendisi saks mavisi yelek, çift reflektör şeritli' },
        { id: 'vest_reflector_red', name: 'Kırmızı Reflektörlü İSG Yeleği', cost: 190, color: '#dc2626', icon: '🦺', model: 'all', gender: 'all', description: 'İş sağlığı & güvenlik amiri yetkili yeleği, parlak kırmızı ve yüksek yansıtıcılı' }
    ],
    // 3. PANTOLON / ALT (Sadece Alt)
    pants: [
        // Klasik & Klasik 2 Pantolonlar (Klasik Vücut Oranlarına Özel)
        { id: 'pants_classic_jeans', name: 'Klasik Mavi Jean', cost: 0, color: '#2563eb', icon: '👖', model: ['classic', 'classic_2'], description: 'Rahat kesim klasik mavi kot pantolon' },
        { id: 'pants_classic_black', name: 'Klasik Kumaş Siyah', cost: 190, color: '#1e293b', icon: '👖', model: ['classic', 'classic_2'], description: 'Resmi ve şık siyah kumaş pantolon' },
        { id: 'pants_classic_beige', name: 'Klasik Bej Chino', cost: 170, color: '#d4b996', icon: '👖', model: ['classic', 'classic_2'], description: 'Zarif bej keten chino pantolon' },
        { id: 'pants_classic_cargo_olive', name: 'Zeytin Yeşili Kargo', cost: 200, color: '#4d5d3b', icon: '👖', model: ['classic', 'classic_2'], description: 'Çok cepli rahat zeytin yeşili kargo' },
        { id: 'pants_classic_white_skirt', name: 'Klasik Beyaz Pileli Etek', cost: 210, color: '#ffffff', icon: '👗', gender: 'female', model: ['classic', 'classic_2'], description: 'Zarif beyaz mini pileli etek' },
        { id: 'pants_k2_tactical_jogger', name: 'K2 Taktik Urban Kargo', cost: 220, color: '#334155', icon: '👖', model: 'karakter_2', description: 'Yanları tokalı cepli 8 açılı taktik kargo jogger' },
        { id: 'pants_k2_skater_cargo', name: 'K2 Skater Salaş Kargo', cost: 220, color: '#3f3f46', icon: '👖', model: 'karakter_2', description: 'Diz eskitmeli, gümüş zincirli bol kesim sokak skater kargo pantolonu' },
        { id: 'pants_k2_cargo_mini', name: 'K2 Taktik Kargo Mini Etek', cost: 260, color: '#1e293b', icon: '👗', gender: 'female', model: 'karakter_2', description: 'Metal tokalı kemerli ve yan cepli siyah kargo mini etek' },
        { id: 'pants_k2_flared_jeans', name: 'K2 İspanyol Paça Yüksek Bel Jean', cost: 280, color: '#1d4ed8', icon: '👖', gender: 'female', model: 'karakter_2', description: 'Gümüş zincirli, yüksek belli ve paçaları hafif genişleyen sokak kotu' },
        { id: 'pants_k2_goth_fishnet', name: 'K2 Gotik Yırtık Jean & File', cost: 290, color: '#18181b', icon: '🖤', gender: 'female', model: 'karakter_2', description: 'Yırtık dizlerinden file çorap görünen gotik siyah sokak pantolonu' },
        { id: 'pants_k2_parachute_cargo', name: 'K2 Baggy Paraşüt Kargo', cost: 290, color: '#d4b996', icon: '👖', gender: 'female', model: 'karakter_2', description: 'Geniş paçalı salaş paraşüt kargo pantolon, büzgülü bilekler ve metal tokalı yan cepler' },
        { id: 'pants_k2_wide_leg_denim', name: 'K2 Yüksek Bel Wide-Leg Vintage Jean', cost: 310, color: '#0284c7', icon: '👖', gender: 'female', model: 'karakter_2', description: '90\'lar retro açık mavi yıkamalı yüksek bel bol paça kot pantolon' },
        { id: 'pants_k2_low_rise_flare', name: 'K2 Düşük Bel İspanyol Paça Jean', cost: 300, color: '#1e293b', icon: '👖', gender: 'female', model: 'karakter_2', description: 'Y2K tarzı düşük belli, dizden aşağı zarifçe açılan füme/koyu mavi İspanyol paça jean' },
        { id: 'pants_k2_leather_cargo', name: 'K2 Mat Siyah Deri Kargo', cost: 330, color: '#18181b', icon: '🖤', gender: 'female', model: 'karakter_2', description: 'Karizmatik mat vegan deri sokak pantolonu, fermuarlı cepler ve metal perçinler' }
    ],
    // 4. KOL SAATLERİ (Klasik 2 Özel Koleksiyonu)
    watches: [
        { id: 'none', name: 'Saat Yok', cost: 0, icon: '🚫', model: 'classic_2' },
        { id: 'watch_gold_rolex', name: 'Altın Prestij Saat', cost: 500, icon: '⌚', color: '#facc15', model: 'classic_2', description: 'Lüks altın kaplama kordonlu prestij saati' },
        { id: 'watch_leather_classic', name: 'Deri Kordonlu Klasik Saat', cost: 350, icon: '⌚', color: '#78350f', model: 'classic_2', description: 'Klasik kahverengi deri kordonlu saat' },
        { id: 'watch_cyber_sport', name: 'Neon Spor Kronometre', cost: 420, icon: '⏱️', color: '#06b6d4', model: 'classic_2', description: 'Turkuaz neon dijital ekranlı spor saat' },
        { id: 'watch_k2_tourbillon_astral', name: 'K2 Astral Tourbillon Safir Saat', cost: 680, icon: '✨', color: '#0284c7', model: 'karakter_2', description: 'Safir kristal iskelet gövde, dönen altın tourbillon kafesi ve parlayan astral mavi saniye ibreli lüks şaheser saat.' }
    ],
    shoes: [
        { id: 'none', name: 'Yalınayak', cost: 0, icon: '🦶', model: 'all' },
        { id: 'sneakers', name: 'Spor Sneaker', cost: 180, icon: '👟', model: ['classic', 'classic_2'] },
        { id: 'classic', name: 'Kösele Klasik Ayakkabı', cost: 240, icon: '👞', model: ['classic', 'classic_2'] },
        { id: 'boots', name: 'Kışlık Bot', cost: 280, icon: '🥾', model: ['classic', 'classic_2'] },
        { id: 'heels', name: 'Topuklu Stiletto', cost: 320, icon: '👠', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'heels_gold', name: 'Altın Simli Stiletto', cost: 340, icon: '👠', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'boots_thigh_high', name: 'Diz Üstü Süet Çizme', cost: 350, icon: '👢', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'sandals_gladiator', name: 'İncili Gladyatör Sandalet', cost: 220, icon: '👡', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'flats', name: 'Babet & Düz Ayakkabı', cost: 190, icon: '🥿', gender: 'female', model: ['classic', 'classic_2'] },
        { id: 'shoes_k2_high_sneakers', name: 'Bileklikli Sneakers', cost: 350, icon: '👟', model: 'all', hasColorVariants: true, allowedColors: ['original', 'red', 'navy', 'black'], description: 'Air Jordan 1 tarzı yüksek bileklikli, beyaz panelli, siyah swoosh logolu retro sneakers' },
        { id: 'shoes_k2_nb_runner', name: 'New Balance Retro Runner', cost: 340, icon: '👟', model: 'all', hasColorVariants: true, allowedColors: ['original', 'grey', 'navy', 'green', 'black'], description: 'New Balance 990 / 574 tarzı süet panelli, nefes alan file kumaşlı, ikonik N logolu ve ENCAP tabanlı retro koşu ayakkabısı' },
        { id: 'shoes_k2_chunky_sneaker', name: 'K2 Chunky Platform Sneaker', cost: 200, icon: '👟', model: 'karakter_2', description: 'Kalın beyaz tabanlı neon şeritli 8 açılı sokak sneakerı' },
        { id: 'shoes_k2_skate_pro', name: 'K2 Skater Pro Chunky Sneaker', cost: 200, icon: '🛹', model: 'karakter_2', description: 'Süet burunlu, neon yeşil bağcıklı ve sakız tabanlı kaykay sneakerı' },
        { id: 'shoes_k2_goth_boots', name: 'K2 Gotik Kalın Taban Bot', cost: 280, icon: '👢', gender: 'female', model: 'karakter_2', description: 'Gümüş tokalı ve kalın platform tabanlı gotik sokak botu' }
    ],
    props: [
        { id: 'none', name: 'Boş El', cost: 0, icon: '✋', model: 'all' },
        { id: 'baglama', name: 'Anadolu Bağlaması', cost: 440, icon: '🪕', model: 'all' },
        { id: 'gitar', name: 'Akustik Gitar', cost: 700, icon: '🎸', model: 'all' },
        { id: 'sirtcantasi', name: 'Gezgin Sırt Çantası', cost: 440, icon: '🎒', model: 'all' },
        { id: 'nargile', name: 'Tüten Nargile', cost: 1400, icon: '💨', model: 'all' },
        { id: 'cay', name: 'İnce Belli Çay', cost: 200, icon: '☕', model: 'all' },
        { id: 'oralet', name: 'Sıcak Kıraathane Oraleti', cost: 300, icon: '🍵', model: 'all' },
        { id: 'kahve', name: 'Közde Türk Kahvesi', cost: 220, icon: '☕', model: 'all' },
        { id: 'balon', name: 'Uçan Balon', cost: 240, icon: '🎈', model: 'all' },
        { id: 'gazoz', name: 'Nostaljik Gazoz', cost: 280, icon: '🍾', model: 'all' },
        { id: 'tespih', name: 'Kehribar Tespih', cost: 800, icon: '📿', model: 'all' },
        { id: 'tespih2', name: 'Çift Katmanlı Tespih', cost: 900, icon: '📿', model: 'all' },
        { id: 'olta', name: 'Balıkçı Oltası', cost: 400, icon: '🎣', model: 'all' },
        { id: 'asagold', name: 'Yıldızlı Büyü Asası', cost: 520, icon: '🪄', model: 'all' },
        { id: 'kupa', name: 'Şampiyonluk Kupası', cost: 580, icon: '🏆', model: 'all' },
        { id: 'kilic', name: 'Orta Çağ Kılıcı', cost: 500, icon: '🗡️', model: 'all' },
        { id: 'oyuncak_araba', name: 'Küçük Oyuncak Araba', cost: 600, icon: '🚗', model: 'all' },
        { id: 'sigara', name: 'Tüten Sigara', cost: 10000, icon: '🚬', model: 'all', description: 'Hafif dumanı tüten karizmatik el sigarası.' },
        { id: 'k2_energy_drink', name: 'K2 Buzlu Enerji İçeceği', cost: 150, icon: '⚡', model: 'karakter_2', description: 'Buz gibi neon siber enerji içeceği (8 açılı)' },
        { id: 'k2_skateboard', name: 'K2 Grafiti Sokak Kaykayı', cost: 350, icon: '🛹', model: 'karakter_2', description: 'Ayak altına inen, +%50 hız kazandıran ve itme animasyonlu çift burunlu profesyonel sokak kaykayı!' },
        { id: 'sauron_staff', name: 'Karanlık Lord Sauron Asası (Animasyonlu)', cost: 1200, icon: '👁️', model: 'all', description: 'Alev alev parıldayan Sauron gözlü kara demir asa. Dakikada bir yere vurup zeminde lav çatlakları açar (5 sn kalır)!' },
        { id: 'inferno_katana', name: 'Alevli Ejder Katanası (Animasyonlu)', cost: 950, icon: '🗡️', model: 'all', description: 'Altın ejder kabzalı, namlusundan köz damlayan ve havada alev arkı çizen efsanevi katana!' },
        { id: 'oyuncak_dinozor', name: 'Sevimli Peluş Dinozor', cost: 320, icon: '🦖', model: 'all', description: 'Yeşil sevimli peluş T-Rex dinozor oyuncağı' },
        { id: 'su_tabancasi', name: 'Neon Oyuncak Su Tabancası', cost: 380, icon: '🔫', model: 'all', description: 'Basınçlı su püskürtme animasyonlu neon su tabancası' },
        { id: 'drone', name: 'Uçan Kameralı Mini Drone', cost: 650, icon: '🛸', model: 'all', description: 'Havada asılı süzülen, dönen 4 pervaneli ve yeşil/kırmızı yön LED ışıklı quadcopter drone' },
        { id: 'supurge', name: 'Modern Elektrikli Süpürge', cost: 420, icon: '🧹', model: 'all', description: 'Siklon hazneli, LED ışıklı ve zemin emiş partiküllü elektrikli süpürge' },
        { id: 'turk_bayragi', name: 'Şanlı Türk Bayrağı', cost: 100, icon: '🇹🇷', model: 'all', description: 'Altın alemli ahşap direkte dalgalanan şanlı al bayrak' },
        { id: 'bayrak_gs', name: 'Galatasaray Taraftar Bayrağı', cost: 250, icon: '🚩', model: 'all', description: 'Sarı-kırmızı 4 yıldızlı dalgalanan asil Galatasaray bayrağı' },
        { id: 'bayrak_fb', name: 'Fenerbahçe Taraftar Bayrağı', cost: 250, icon: '🚩', model: 'all', description: 'Sarı-lacivert çubuklu dalgalanan Fenerbahçe bayrağı' },
        { id: 'bayrak_bjk', name: 'Beşiktaş Taraftar Bayrağı', cost: 250, icon: '🚩', model: 'all', description: 'Siyah-beyaz kartal armalı dalgalanan Beşiktaş bayrağı' },
        { id: 'bayrak_ts', name: 'Trabzonspor Taraftar Bayrağı', cost: 250, icon: '🚩', model: 'all', description: 'Bordo-mavi çubuklu dalgalanan Trabzonspor bayrağı' },
        { id: 'zeus_yildirimi', name: "Zeus'un İlahi Yıldırımı", cost: 5000, icon: '⚡', model: 'all', description: 'Eldeyken elektrik enerjisi dönen kudretli Olimpos mızrağı. Sahip olduğunuz adet kadar istediğiniz oyuncunun üstüne yıldırımı çarptırıp 30 saniye kül edebilirsiniz!' }
    ],
    costumes: [
        { id: 'costume_zombie_1', name: 'Yürüyen Zombi', cost: 4000, icon: '🧟', model: 'all', description: 'Craftpix zombi sprite seti; beklerken ve yürürken animasyonlu.' },
        { id: 'costume_zombie_2', name: 'Çürümüş Zombi', cost: 4200, icon: '🧟‍♂️', model: 'all', description: 'İkinci zombi görünümü; beklerken ve yürürken animasyonlu.' },
        { id: 'costume_zombie_3', name: 'Yaralı Zombi', cost: 4400, icon: '🧟‍♀️', model: 'all', description: 'Üçüncü zombi görünümü; beklerken ve yürürken animasyonlu.' },
        { id: 'costume_elephant', name: 'Heybetli Gerçekçi Fil', cost: 4500, icon: '🐘', model: 'all', description: 'Devasa gövdesi, kıvrık hortumu, yelpaze kulakları ve fildişi dişleriyle 2.5D gerçek bir fil formu.' },
        { id: 'costume_cockroach', name: 'Silah Çeken Huysuz Hamamböceği', cost: 3800, icon: '🪳', model: 'all', description: 'Cilalı kitin zırhı, uzun antenleri ve arka cebinden silah çıkarıp havaya 3 el ateş eden mafya hamamböceği!' },
        { id: 'costume_bird', name: 'Kartal', cost: 3500, icon: '🦅', model: 'all', description: 'Sekiz yöne uçan kartal; kanat çırpar, süzülür, yön değiştirirken yatar ve hareketsiz kalınca tüner.' },
        { id: 'costume_spider', name: 'Sekiz Bacaklı Karadul', cost: 2900, icon: '🕷️', model: 'all', description: '8 eklemli bacak, kırmızı kum saati desenli gövdesiyle gerçek bir örümcek formu.' },
        { id: 'costume_lion', name: 'Savana Kralı Aslan', cost: 4800, icon: '🦁', model: 'all', description: 'Katmanlı kızıl-altın yelesi, belirgin yüzü ve dört yöne ayrılmış patileriyle izometrik aslan.' },
        { id: 'costume_panda', name: 'Panda', cost: 2600, icon: '🐼', model: 'all', description: '2.5D izometrik 8 yönlü heybetli gövdesi, ağzında taze bambu filizi ve oturduğunda bambu yeme animasyonuyla sevimli panda.' },
        { id: 'costume_frog', name: 'Gerçekten Zıplayan Kurbağa', cost: 3200, icon: '🐸', model: 'all', description: 'Yüksek parabolik zıplamalarla hoplayan, boğaz kesesi atan, vantuzlu parmaklara sahip zehirli kurbağa!' },
        { id: 'costume_trex', name: 'T-Rex', cost: 5000, icon: '🦖', model: 'all', description: '2.5D izometrik 8 yönlü dev Jurassic T-Rex. Güçlü bacakları, savrulan kuyruğu, jilet dişleri ve minik kollarıyla tarih öncesi kralı!' },
        { id: 'costume_anaconda', name: 'Anakonda', cost: 4500, icon: '🐍', model: 'all', description: '2.5D izometrik 8 yönlü dev Amazon anakondası. Yerde S-kıvrımlı dalgalarla sürünür, oturduğunda ise çöreklenip başını kaldırarak tıslar!' },
        { id: 'costume_none', name: 'İnsan Formuna Dön', cost: 0, icon: '❌', model: 'all', description: 'Hayvan kostümünü çıkarıp kendi avatar kıyafetlerinize geri dönün.' }
    ]
};
for (const [category, items] of Object.entries(WARDROBE_CATALOG)) {
    if (category === 'shirts') continue;
    for (const item of items) {
        const priceKey = `${category}_${item.id}`;
        const price = (window.METAVERSE_PRICES && window.METAVERSE_PRICES.WARDROBE_ITEM_PRICES) ? window.METAVERSE_PRICES.WARDROBE_ITEM_PRICES[priceKey] : undefined;
        if (price !== undefined) {
            item.cost = price;
        }
    }
}
WARDROBE_CATALOG.shirts = WARDROBE_CATALOG.tshirts;
window.WARDROBE_CATALOG = WARDROBE_CATALOG;
