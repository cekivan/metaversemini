// public/js/wardrobe.js - Gardırop, Kıyafet Kataloğu ve Özelleştirme Arayüzü

var myMoney = 2000;
window.myMoney = myMoney;
var myInventory = {
    hats: ['none', 'bere', 'k2_skater_bucket'],
    hair: ['none', 'hair_k2_fade_pompadour', 'hair_k2_anime_spiky', 'hair_k2_hime_cut', 'hair_curly_brown'],
    faces: ['none'],
    skins: ['#facc15'],
    outfits: ['outfit_c2_gentleman'],
    tshirts: ['#3b82f6', 'k2_cyber_street', 'k2_graffiti_oversize'],
    pants: ['pants_classic_jeans', 'pants_k2_tactical_jogger', 'pants_k2_skater_cargo'],
    shirts: ['#3b82f6', 'k2_cyber_street', 'k2_graffiti_oversize'],
    shoes: ['none', 'sneakers', 'shoes_k2_chunky_sneaker', 'shoes_k2_skate_pro', 'shoes_k2_high_sneakers', 'shoes_k2_nb_runner'],
    watches: ['none'],
    props: ['none', 'k2_energy_drink', 'k2_skateboard']
};
window.myInventory = myInventory;
var myAvatar = {
    model: 'k4c',
    k4c: { hair: 'hair_fade_quiff', hat: 'none', shirt: 'tee_street_04', pants: 'pants_cargo', shoes: 'sneaker_street' },
    hat: 'none',
    hair: 'none',
    face: 'none',
    skinColor: '#ffd1a4',
    color: 'k2_cyber_street',
    shirt: 'k2_cyber_street',
    shirtColor: 'k2_cyber_street',
    pants: 'pants_k2_tactical_jogger',
    pantsColor: 'original',
    outfit: null,
    watch: 'none',
    heldItem: 'none',
    shoes: 'shoes_k2_skate_pro',
    shoesColor: 'original'
};
window.myAvatar = myAvatar;

// Sanalika Stili Tüm Gardırop Renk Paleti (Orijinal + 9 Klasik Canlı Renk)
// Renk paletleri ve WARDROBE_CATALOG: public/js/wardrobeCatalog.js
let selectedWardrobeColor = 'original';
window.selectedWardrobeColor = selectedWardrobeColor;


var currentWardrobeTab = 'hats';
window.currentWardrobeTab = currentWardrobeTab;
var wardrobeGenderFilter = 'male';
window.wardrobeGenderFilter = wardrobeGenderFilter;
var wardrobePage = 1;
window.wardrobePage = wardrobePage;
var WARDROBE_PAGE_SIZE = 9; // 3x3 Izgara (9 Slot)
window.WARDROBE_PAGE_SIZE = WARDROBE_PAGE_SIZE;
var isWardrobeOpen = false;
window.isWardrobeOpen = isWardrobeOpen;

// getPlayerGender tek kaynak olarak main.js içinde tanımlıdır.

function setWardrobeGenderFilter(filter) {
    wardrobeGenderFilter = filter;
    wardrobePage = 1; // Filtre değiştiğinde 1. sayfaya dön
    document.querySelectorAll('.wardrobe-gender-btn').forEach(btn => btn.classList.remove('active'));
    if (filter === 'female') document.getElementById('genderFilterFemale')?.classList.add('active');
    else if (filter === 'male') document.getElementById('genderFilterMale')?.classList.add('active');
    else document.getElementById('genderFilterAll')?.classList.add('active');
    renderWardrobeActiveGrid();
}
window.setWardrobeGenderFilter = setWardrobeGenderFilter;

function changeWardrobePage(delta) {
    if (currentWardrobeTab === 'boxes') return;
    let allItems = WARDROBE_CATALOG[currentWardrobeTab] || [];
    let curModel = (previewAvatar && previewAvatar.model) || (myAvatar && myAvatar.model) || 'classic_2';
    let items = allItems.filter(item => {
        if (!itemMatchesModel(item.model, curModel, item)) return false;
        if (!item.gender || item.gender === 'all') return true;
        if (wardrobeGenderFilter === 'all') return true;
        return item.gender === wardrobeGenderFilter;
    });

    let totalPages = Math.max(1, Math.ceil(items.length / WARDROBE_PAGE_SIZE));
    let newPage = wardrobePage + delta;
    if (newPage < 1) newPage = 1;
    if (newPage > totalPages) newPage = totalPages;

    if (newPage !== wardrobePage) {
        wardrobePage = newPage;
        renderWardrobeActiveGrid();
    }
}
window.changeWardrobePage = changeWardrobePage;

function updateMoneyDisplay(amount) {
    if (typeof EconomyManager !== 'undefined' && typeof EconomyManager.setMoney === 'function') {
        const num = EconomyManager.setMoney(amount);
        myMoney = num;
        return num;
    }
    const amt = (typeof amount === 'object' && amount !== null && amount.money !== undefined) ? amount.money : amount;
    const num = (typeof amt === 'number') ? amt : (parseInt(amt, 10) || 0);
    myMoney = num;
    window.myMoney = num;
    return num;
}
window.updateMoneyDisplay = updateMoneyDisplay;

function updateDiamondDisplay(amount) {
    if (typeof EconomyManager !== 'undefined' && typeof EconomyManager.setDiamonds === 'function') {
        return EconomyManager.setDiamonds(amount);
    }
    const amt = (typeof amount === 'object' && amount !== null && amount.diamonds !== undefined) ? amount.diamonds : amount;
    const num = (typeof amt === 'number') ? amt : (parseInt(amt, 10) || 0);
    window.myDiamonds = num;
    return num;
}
window.updateDiamondDisplay = updateDiamondDisplay;

var previewAvatar = {
    model: 'karakter_2',
    gender: (typeof window !== 'undefined' && window.myGender) ? window.myGender : 'male',
    hat: 'none',
    hair: 'hair_k2_fade_pompadour',
    face: 'none',
    skinColor: '#ffd1a4',
    color: 'k2_cyber_street',
    shirt: 'k2_cyber_street',
    shirtColor: 'k2_cyber_street',
    pants: 'pants_k2_tactical_jogger',
    pantsColor: 'original',
    outfit: null,
    watch: 'none',
    heldItem: 'none',
    shoes: 'shoes_k2_skate_pro',
    shoesColor: 'original'
};
window.previewAvatar = previewAvatar;

function normalizeAvatarModel(model) {
    if (model === 'karakter_2' || model === 'character_2') return 'karakter_2';
    return model === 'k4c' ? 'k4c' : 'classic_2';
}
window.normalizeAvatarModel = normalizeAvatarModel;

function itemMatchesModel(itemModel, currentModel, item = null) {
    const cur = normalizeAvatarModel(currentModel);
    // K2 ve K4C (ve gelecekteki modern karakterler) Evrensel İskelet Motoru v2 ile
    // tüm modern + klasik mağaza kıyafetlerini ortak gardırop olarak paylaşır.
    if (cur === 'karakter_2' || cur === 'k4c') {
        return true;
    }
    // Karakter 1 (classic_2): kendi klasik retro gardırobu + ortak ('all') eşyalarla ayrı tutulur.
    if (!itemModel || itemModel === 'all') return true;
    if (Array.isArray(itemModel)) {
        return itemModel.includes('classic_2') || itemModel.includes('classic');
    }
    return itemModel === 'classic_2' || itemModel === 'classic';
}

function sanitizeAvatarForModel(av, targetModel) {
    if (!av) return;
    targetModel = normalizeAvatarModel(targetModel);
    if (!av.watch) av.watch = 'none';
    av.model = targetModel;

    // Eğer Karakter 1 (Klasik) modeline geçildiyse, K2/K4C özel parçalarını klasik varsayılanlara sıfırla
    if (targetModel === 'classic_2') {
        const k4cTops = ['tee_street_04', 'hoodie_urban', 'crop_sport', 'shirt_classic', 'jacket_bomber'];
        const k4cPants = ['pants_cargo', 'jeans_classic', 'shorts_street', 'skirt_pleated'];
        const k4cShoes = ['sneaker_street', 'sneaker_runner', 'boot_urban'];
        if (av.shirt && (av.shirt.startsWith('top_k2_') || av.shirt === 'k2_cyber_street' || av.shirt === 'k2_graffiti_oversize' || k4cTops.includes(av.shirt))) {
            av.shirt = '#3b82f6';
            av.color = '#3b82f6';
        }
        if (av.pants && (av.pants.startsWith('pants_k2_') || k4cPants.includes(av.pants))) {
            av.pants = 'pants_classic_jeans';
        }
        if (av.hair && (av.hair.startsWith('hair_k2_') || av.hair.startsWith('hair_fade_') || av.hair === 'hair_long_waves' || av.hair === 'hair_wolf_cut')) {
            av.hair = 'none';
        }
        if (av.hat && (av.hat.startsWith('hair_k2_') || av.hat === 'k4c_hat_beanie')) {
            av.hat = 'none';
        }
        if (av.shoes && ((av.shoes.startsWith('shoes_k2_') && av.shoes !== 'shoes_k2_high_sneakers' && av.shoes !== 'shoes_k2_nb_runner') || k4cShoes.includes(av.shoes))) {
            av.shoes = 'sneakers';
        }
        if (av.outfit && ((av.outfit.startsWith('outfit_k2_') || av.outfit.startsWith('dress_k2_')) && av.outfit !== 'outfit_k2_cat')) {
            av.outfit = null;
        }
        if (av.watch === 'watch_k2_tourbillon_astral') {
            av.watch = 'none';
        }
        if (av.face && (av.face === 'shadow_stubble_scar' || av.face === 'cute_blush_freckles' || av.face === 'goth_eyeliner_heart')) {
            av.face = 'none';
        }
    }
}
window.sanitizeAvatarForModel = sanitizeAvatarForModel;

function selectAvatarBodyModel(modelId) {
    let validModel = normalizeAvatarModel(modelId);
    if (!previewAvatar) previewAvatar = { ...myAvatar };
    previewAvatar.model = validModel;
    myAvatar.model = validModel;
    window.selectedModelId = validModel;

    sanitizeAvatarForModel(previewAvatar, validModel);
    sanitizeAvatarForModel(myAvatar, validModel);

    if (typeof players !== 'undefined' && players[myId]) {
        players[myId].model = validModel;
        Object.assign(players[myId], myAvatar);
    }
    if (typeof socket !== 'undefined' && socket.emit) {
        socket.emit('setAvatarModel', { model: validModel });
    }
    updateModelSelectorUI();
    renderWardrobeUI();
    if (typeof drawAvatarPreview === 'function') drawAvatarPreview();
}
window.selectAvatarBodyModel = selectAvatarBodyModel;

// Karakter düğmeleri: [düğme, rozet yazısı, rozet rengi, düğme zemini, düğme kenarı]
const WARDROBE_MODEL_BUTTONS = {
    classic_2: ['btnModelClassic', '🚶 Karakter 1 (Klasik)', '#34d399', '#10b981, #059669', '#a7f3d0'],
    karakter_2: ['btnModelKarakter2', '🌟 Karakter 2 (Eklemli)', '#facc15', '#f59e0b, #d97706', '#fde68a'],
    k4c: ['btnModelK4C', '🧪 K4C (Deneme)', '#7dd3fc', '#0ea5e9, #0369a1', '#bae6fd']
};

function updateModelSelectorUI() {
    const cur = normalizeAvatarModel((previewAvatar && previewAvatar.model) || (myAvatar && myAvatar.model));
    const badge = document.getElementById('currentModelBadge');
    if (badge) {
        badge.innerText = WARDROBE_MODEL_BUTTONS[cur][1];
        badge.style.color = WARDROBE_MODEL_BUTTONS[cur][2];
    }
    for (const model in WARDROBE_MODEL_BUTTONS) {
        const [id, , , fill, edge] = WARDROBE_MODEL_BUTTONS[model];
        const btn = document.getElementById(id), on = model === cur;
        if (!btn) continue;
        btn.setAttribute('aria-pressed', String(on));
        btn.style.background = on ? `linear-gradient(135deg, ${fill})` : 'rgba(30, 41, 59, 0.6)';
        btn.style.border = on ? `1.5px solid ${edge}` : '1px solid rgba(255, 255, 255, 0.15)';
        btn.style.color = on ? '#ffffff' : '#94a3b8';
    }
}
window.updateModelSelectorUI = updateModelSelectorUI;

function isItemOwned(category, id, colorId = null) {
    if (id === 'none' || id === 'watch_none' || id === '#facc15' || id === '#3b82f6') return true;
    if (id === 'pants_classic_jeans' || id === 'outfit_c2_gentleman' || id === 'k2_cyber_street' || id === 'pants_k2_tactical_jogger' || id === 'hair_k2_anime_spiky' || id === 'hair_k2_hime_cut' || id === 'hair_curly_brown' || id === 'goth_face_veil' || id === 'beard' || id === 'viking_beard') {
        if (!colorId || colorId === 'original') return true;
    }
    let normCat = (category === 'watch' || category === 'watches') ? 'watches' : ((category === 'hair' || category === 'hairs') ? 'hair' : (category.endsWith('s') ? category : (category + 's')));
    let key = `${normCat}_${id}`;
    if (normCat === 'hair') {
        if (id === 'none') return true;
        const activeInv = (typeof window !== 'undefined' && window.myInventory) || myInventory;
        if (Array.isArray(activeInv)) {
            if (activeInv.includes(id) || activeInv.includes(`hair_${id}`) || activeInv.includes(`hats_${id}`) || activeInv.includes(`hairs_${id}`)) return true;
        } else if (activeInv && typeof activeInv === 'object') {
            if (activeInv.hair && activeInv.hair.includes(id)) return true;
            if (activeInv.hats && activeInv.hats.includes(id)) return true;
        }
        if (typeof currentUserData !== 'undefined' && currentUserData && Array.isArray(currentUserData.inventory)) {
            if (currentUserData.inventory.includes(id) || currentUserData.inventory.includes(`hair_${id}`) || currentUserData.inventory.includes(`hats_${id}`) || currentUserData.inventory.includes(`hairs_${id}`)) return true;
        }
    }
    if (normCat === 'props') {
        let propInv = window.myPropInventory || {};
        return (propInv[key] && propInv[key] > 0);
    }
    if (normCat === 'costumes' && (id === 'costume_none' || id === 'none')) return true;
    if (id === 'costume_invisibility' || id === 'invisibility') {
        const uInv = (typeof window !== 'undefined' && window.myInventory) || (typeof myInventory !== 'undefined' && myInventory);
        if (Array.isArray(uInv) && (uInv.includes('costume_invisibility') || uInv.includes('outfits_costume_invisibility') || uInv.includes('costumes_costume_invisibility') || uInv.includes('invisibility'))) return true;
        if (typeof myAvatar !== 'undefined' && myAvatar && (myAvatar.invisibilityExpiresAt > Date.now() || myAvatar.outfit === 'costume_invisibility' || myAvatar.costume === 'costume_invisibility')) return true;
        return true; // Kullanıcı isteği: Kıyafetlerim takım sekmesinde direkt erişilebilir
    }
    // Tüm kostümler için genel sahiplik kontrolü (Takım Elbise sekmesinde ve Kostümler sekmesinde ortak):
    if (id && id.startsWith('costume_')) {
        if (id === 'costume_none') return true;
        const activeInv = (typeof window !== 'undefined' && window.myInventory) || (typeof myInventory !== 'undefined' && myInventory);
        if (Array.isArray(activeInv)) {
            if (activeInv.includes(id) || activeInv.includes(`costumes_${id}`) || activeInv.includes(`outfits_${id}`)) return true;
        } else if (activeInv && typeof activeInv === 'object') {
            if (activeInv.costumes && activeInv.costumes.includes(id)) return true;
            if (activeInv.outfits && activeInv.outfits.includes(id)) return true;
        }
        if (typeof currentUserData !== 'undefined' && currentUserData && Array.isArray(currentUserData.inventory)) {
            if (currentUserData.inventory.includes(id) || currentUserData.inventory.includes(`costumes_${id}`) || currentUserData.inventory.includes(`outfits_${id}`)) return true;
        }
        if (typeof myAvatar !== 'undefined' && myAvatar && (myAvatar.costume === id || myAvatar.outfit === id)) return true;
        return false;
    }
    if (normCat === 'watches' && id === 'none') return true;
    if (normCat === 'shoes' && (id === 'none' || id === 'sneakers' || id === 'flats')) {
        if (!colorId || colorId === 'original') return true;
    }

    const activeInv = (typeof window !== 'undefined' && window.myInventory) || myInventory;
    if (Array.isArray(activeInv)) {
        let altKey = id.startsWith(normCat + '_') ? id : null;
        if (colorId && colorId !== 'original') {
            const variantKey = `${key}__${colorId}`;
            return activeInv.includes(variantKey) || activeInv.includes(key) || activeInv.includes(id);
        } else {
            if (activeInv.includes(key)) return true;
            if (activeInv.includes(`${key}__original`)) return true;
            if (activeInv.includes(id)) return true;
            if (altKey && activeInv.includes(altKey)) return true;
            // Kullanıcı bu ürünün herhangi bir renk varyantına sahipse sahiplik onaylanır
            if (activeInv.some(x => x === key || x === id || x.startsWith(`${key}__`) || (altKey && x.startsWith(`${altKey}__`)))) return true;
        }
    } else if (activeInv && activeInv[normCat]) {
        return activeInv[normCat].includes(id) || activeInv[normCat].includes(key);
    }
    return false;
}

function openWardrobe() {
    // 1. Modalı hemen görünür kıl (Canvas layoutunun ve contextinin sıfır kalmasını önle)
    const modal = document.getElementById('wardrobeModal');
    if (modal) modal.style.display = 'flex';

    isWardrobeOpen = true;
    window.isWardrobeOpen = true;

    // myAvatar güvencesi
    if (!myAvatar || !myAvatar.model) {
        if (typeof window !== 'undefined' && window.myAvatar && window.myAvatar.model) {
            myAvatar = { ...window.myAvatar };
        } else if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) {
            myAvatar = { ...players[myId] };
        }
    }

    const userGen = (typeof getPlayerGender === 'function') ? getPlayerGender() : (window.myGender || (myAvatar && myAvatar.gender) || 'male');
    const isFem = (userGen === 'female');
    if (myAvatar) {
        myAvatar.gender = userGen;
        myAvatar.isFemale = isFem;
        if (!myAvatar.model) myAvatar.model = 'karakter_2';
    }

    previewAvatar = { ...(myAvatar || {}) };
    previewAvatar.gender = userGen;
    previewAvatar.isFemale = isFem;
    previewAvatar.id = (typeof window !== 'undefined' && window.myId) ? window.myId : (typeof myId !== 'undefined' ? myId : 'preview_self');
    if (myAvatar && myAvatar.face) {
        previewAvatar.face = myAvatar.face;
        previewAvatar.faceColor = myAvatar.faceColor || 'original';
    }

    if (!previewAvatar.model) {
        previewAvatar.model = (myAvatar && myAvatar.model) || 'karakter_2';
    }

    // Kıyafetlerin ilk açılışta null gelme durumuna karşı emniyet kalkanı
    if (previewAvatar.model === 'karakter_2') {
        if (!previewAvatar.shirt && !previewAvatar.outfit) {
            previewAvatar.shirt = isFem ? 'top_k2_pastel_hoodie' : 'k2_cyber_street';
            previewAvatar.shirtColor = previewAvatar.shirt;
            previewAvatar.color = previewAvatar.shirt;
        }
        if (!previewAvatar.pants && !previewAvatar.outfit) {
            previewAvatar.pants = isFem ? 'pants_k2_cargo_mini' : 'pants_k2_tactical_jogger';
        }
        if (!previewAvatar.shoes) {
            previewAvatar.shoes = isFem ? 'shoes_k2_chunky_sneaker' : 'shoes_k2_skate_pro';
        }
        if (!previewAvatar.hair || previewAvatar.hair === 'none') {
            previewAvatar.hair = isFem ? 'hair_k2_hime_cut' : 'hair_k2_fade_pompadour';
        }
    } else if (previewAvatar.model !== 'k4c') { // K4C'de boş alan "kendi parçasını giy" demektir
        if (!previewAvatar.shirt && !previewAvatar.outfit) {
            previewAvatar.shirt = previewAvatar.color || (isFem ? 'dress_pink' : '#3b82f6');
            previewAvatar.shirtColor = previewAvatar.shirt;
            previewAvatar.color = previewAvatar.shirt;
        }
        if (!previewAvatar.pants && !previewAvatar.outfit) {
            previewAvatar.pants = isFem ? '#ffd1a4' : 'pants_classic_jeans';
        }
        if (!previewAvatar.shoes) {
            previewAvatar.shoes = isFem ? 'flats' : 'sneakers';
        }
    }

    window.previewAvatar = previewAvatar;
    window.myAvatar = myAvatar;

    // Erkek karakter için default erkek, kadın karakter için default kadın kıyafetleri
    wardrobeGenderFilter = isFem ? 'female' : 'male';
    wardrobePage = 1;
    setWardrobeGenderFilter(wardrobeGenderFilter);

    updateModelSelectorUI();
    renderWardrobeUI();

    // Canvas'ı anında bir kez çizdir
    if (typeof drawAvatarPreview === 'function') {
        drawAvatarPreview();
    }

    const _prevLoop = (typeof avatarPreviewLoop === 'function') ? avatarPreviewLoop : (typeof window.avatarPreviewLoop === 'function' ? window.avatarPreviewLoop : null);
    if (_prevLoop) {
        if (typeof window.stopAvatarPreviewLoop === 'function') window.stopAvatarPreviewLoop();
        window._avatarPreviewRafId = requestAnimationFrame(_prevLoop);
    }
}

function closeWardrobe() {
    isWardrobeOpen = false;
    window.isWardrobeOpen = false;
    if (typeof window.stopAvatarPreviewLoop === 'function') window.stopAvatarPreviewLoop();
    previewAvatar = { ...myAvatar };
    window.previewAvatar = previewAvatar;
    const modal = document.getElementById('wardrobeModal');
    if (modal) modal.style.display = 'none';
}

function switchWardrobeTab(tabName) {
    currentWardrobeTab = tabName;
    wardrobePage = 1; // Sekme değiştiğinde 1. sayfaya dön
    ['tabHats', 'tabHair', 'tabFaces', 'tabSkins', 'tabCostumes', 'tabOutfits', 'tabTshirts', 'tabPants', 'tabShoes', 'tabWatches', 'tabProps', 'tabMysteryBoxes'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.classList.remove('active');
    });
    if (tabName === 'hats') document.getElementById('tabHats')?.classList.add('active');
    if (tabName === 'hair') document.getElementById('tabHair')?.classList.add('active');
    if (tabName === 'faces') document.getElementById('tabFaces')?.classList.add('active');
    if (tabName === 'skins') document.getElementById('tabSkins')?.classList.add('active');
    if (tabName === 'costumes') document.getElementById('tabCostumes')?.classList.add('active');
    if (tabName === 'outfits') document.getElementById('tabOutfits')?.classList.add('active');
    if (tabName === 'tshirts' || tabName === 'shirts') document.getElementById('tabTshirts')?.classList.add('active');
    if (tabName === 'pants') document.getElementById('tabPants')?.classList.add('active');
    if (tabName === 'shoes') document.getElementById('tabShoes')?.classList.add('active');
    if (tabName === 'watches') document.getElementById('tabWatches')?.classList.add('active');
    if (tabName === 'props') document.getElementById('tabProps')?.classList.add('active');
    if (tabName === 'boxes') document.getElementById('tabMysteryBoxes')?.classList.add('active');

    const genderBar = document.getElementById('wardrobeGenderBar');
    if (genderBar) {
        genderBar.style.display = (tabName === 'boxes') ? 'none' : 'flex';
    }
    document.getElementById('wardrobeModal')?.classList.toggle('is-boxes', tabName === 'boxes');

    // Sekme değiştiğinde renk seçimini otomatik olarak o eşyanın orijinaline sıfırla
    selectedWardrobeColor = 'original';
    window.selectedWardrobeColor = 'original';
    updateWardrobeColorPickerUI();
    renderWardrobeActiveGrid();
}

function previewWardrobeItem(category, id) {
    // Kullanıcı yeni bir eşyaya bastığında önceki renk seçiminden (ör. kırmızı) DEVAM ETMESİN,
    // otomatik olarak daima eşyanın kendi orijinal rengine dönsün!
    selectedWardrobeColor = 'original';
    window.selectedWardrobeColor = 'original';

    if (previewAvatar) {
        if (category === 'hats') {
            previewAvatar.hatColor = 'original';
        } else if (category === 'hair') {
            previewAvatar.hairColor = (myAvatar && myAvatar.hairColor) || 'original'; // Boya yeni modelde de kalır
        } else if (category === 'faces') {
            previewAvatar.faceColor = 'original';
        } else if (category === 'outfits') {
            previewAvatar.outfitColor = 'original';
            previewAvatar.costumeColor = 'original';
            previewAvatar.color = 'original';
            previewAvatar.shirtColor = 'original';
            previewAvatar.pantsColor = 'original';
        } else if (category === 'tshirts' || category === 'shirts') {
            previewAvatar.shirtColor = 'original';
            previewAvatar.color = 'original';
            previewAvatar.outfitColor = 'original';
        } else if (category === 'pants') {
            previewAvatar.pantsColor = 'original';
            previewAvatar.outfitColor = 'original';
        } else if (category === 'shoes') {
            previewAvatar.shoesColor = 'original';
        }
    }
    if (category === 'costumes' || (id && id.startsWith('costume_'))) {
        if (id === 'costume_none' || id === 'none') {
            previewAvatar.costume = null;
            if (category === 'outfits') previewAvatar.outfit = null;
        } else {
            previewAvatar.costume = id;
            if (category === 'outfits') previewAvatar.outfit = id;
        }
    } else {
        previewAvatar.costume = null;
        if (category === 'hats') {
            previewAvatar.hat = id;
        }
        else if (category === 'hair') {
            previewAvatar.hair = id;
            if (!previewAvatar.hairColor) {
                previewAvatar.hairColor = 'original';
            }
        }
        else if (category === 'faces') {
            previewAvatar.face = id;
            previewAvatar._selectedFaceCategory = true;
        }
        else if (category === 'skins') previewAvatar.skinColor = id;
        else if (category === 'outfits') {
            previewAvatar.outfit = id;
            previewAvatar.color = id;
            previewAvatar.shirt = null; // Takım hem üstü hem altı kapsar
            previewAvatar.pants = null;
        }
        else if (category === 'tshirts' || category === 'shirts') {
            previewAvatar.shirt = id;
            previewAvatar.color = id;
            previewAvatar.outfit = null; // Tişört seçilince tam takım devreden çıkar
            if (!previewAvatar.pants && previewAvatar.model !== 'k4c') {
                previewAvatar.pants = (previewAvatar.model === 'karakter_2' ? 'pants_k2_tactical_jogger' : 'pants_classic_jeans');
            }
        }
        else if (category === 'pants') {
            previewAvatar.pants = id;
            previewAvatar.outfit = null; // Pantolon seçilince tam takım devreden çıkar
            if (!previewAvatar.shirt && previewAvatar.model !== 'k4c') {
                previewAvatar.shirt = (previewAvatar.model === 'karakter_2' ? 'k2_cyber_street' : '#3b82f6');
                previewAvatar.color = previewAvatar.shirt;
            }
        }
        else if (category === 'shoes') previewAvatar.shoes = id;
        else if (category === 'watches') previewAvatar.watch = id;
        else if (category === 'props') {
            previewAvatar.heldItem = id;
            if (id === 'sigara') {
                previewAvatar._k2CigLit = false;
                previewAvatar._k2UseLighter = true;
                if (typeof triggerK2SmokeAnimation === 'function') {
                    triggerK2SmokeAnimation(previewAvatar, true);
                }
            }
        }
    }

    // Kıyafet, tişört, pantolon, şapka vb. denerken mevcut yüz halini (bıyık, sakal, makyajsız hal) daima koru!
    if (category !== 'faces') {
        if (!previewAvatar.face || previewAvatar.face === 'none') {
            if (myAvatar && myAvatar.face && myAvatar.face !== 'none') {
                previewAvatar.face = myAvatar.face;
                previewAvatar.faceColor = myAvatar.faceColor || 'original';
            }
        }
    }

    // Kullanıcının kimliğini ve cinsiyetini daima koru (Kıyafet denerken cinsiyet ve yüz asla değişmez)
    const currentGen = (typeof getPlayerGender === 'function') ? getPlayerGender() : (window.myGender || (myAvatar && myAvatar.gender) || 'male');
    previewAvatar.gender = currentGen;
    previewAvatar.isFemale = (currentGen === 'female');
    previewAvatar.id = (typeof window !== 'undefined' && window.myId) ? window.myId : (typeof myId !== 'undefined' ? myId : 'preview_self');

    renderWardrobeUI();
}

function renderWardrobeUI() {
    updateMoneyDisplay(myMoney);

    // Rozetleri ve isimleri güncelle
    const pName = players[myId] ? players[myId].name : "Kivre";
    const nameElem = document.getElementById('previewPlayerName');
    if (nameElem) nameElem.innerText = pName;

    const hatItem = WARDROBE_CATALOG.hats.find(h => h.id === previewAvatar.hat);
    const faceItem = WARDROBE_CATALOG.faces.find(f => f.id === previewAvatar.face);
    const skinItem = WARDROBE_CATALOG.skins.find(s => s.id === previewAvatar.skinColor);
    const outfitItem = (WARDROBE_CATALOG.outfits || []).find(o => o.id === previewAvatar.outfit);
    const tshirtItem = (WARDROBE_CATALOG.tshirts || []).find(t => t.id === (previewAvatar.shirt || previewAvatar.color));
    const pantsItem = (WARDROBE_CATALOG.pants || []).find(p => p.id === previewAvatar.pants);
    const shoeItem = (WARDROBE_CATALOG.shoes || []).find(s => s.id === previewAvatar.shoes);
    const watchItem = (WARDROBE_CATALOG.watches || []).find(w => w.id === previewAvatar.watch);
    const propItem = WARDROBE_CATALOG.props.find(p => p.id === previewAvatar.heldItem);

    const hBadge = document.getElementById('currentHatBadge');
    const fBadge = document.getElementById('currentFaceBadge');
    const sBadge = document.getElementById('currentSkinBadge');
    const outBadge = document.getElementById('currentOutfitBadge');
    const tsBadge = document.getElementById('currentTshirtBadge');
    const ptBadge = document.getElementById('currentPantsBadge');
    const shBadge = document.getElementById('currentShoeBadge');
    const wBadge = document.getElementById('currentWatchBadge');
    const pBadge = document.getElementById('currentPropBadge');

    if (hBadge) hBadge.innerText = hatItem ? `${hatItem.icon} ${hatItem.name}` : 'Yok';
    if (fBadge) fBadge.innerText = faceItem ? `${faceItem.icon} ${faceItem.name}` : 'Sade';
    if (sBadge) sBadge.innerText = skinItem ? skinItem.name : 'Klasik Sarı';
    if (outBadge) outBadge.innerText = outfitItem ? `${outfitItem.icon || '👗'} ${outfitItem.name}` : (previewAvatar.outfit ? previewAvatar.outfit : '-');
    if (tsBadge) tsBadge.innerText = previewAvatar.outfit ? 'Takım Kapsıyor' : (tshirtItem ? `${tshirtItem.icon || '👕'} ${tshirtItem.name}` : (previewAvatar.shirt ? previewAvatar.shirt : '-'));
    if (ptBadge) ptBadge.innerText = previewAvatar.outfit ? 'Takım Kapsıyor' : (pantsItem ? `${pantsItem.icon || '👖'} ${pantsItem.name}` : (previewAvatar.pants ? previewAvatar.pants : '-'));
    if (shBadge) shBadge.innerText = shoeItem ? `${shoeItem.icon} ${shoeItem.name}` : 'Sneaker';
    if (wBadge) wBadge.innerText = watchItem ? `${watchItem.icon || '⌚'} ${watchItem.name}` : 'Yok';
    if (pBadge) pBadge.innerText = propItem ? `${propItem.icon} ${propItem.name}` : 'Boş El';
    updateModelSelectorUI();
    updateK2HairColorPickerUI();
    renderWardrobeActiveGrid();
    if (typeof drawAvatarPreview === 'function') drawAvatarPreview();
}

function renderWardrobeActiveGrid() {
    const grid = document.getElementById('wardrobeActiveGrid');
    if (!grid) return;

    const paginationBar = document.getElementById('wardrobePaginationBar');

    if (currentWardrobeTab === 'boxes') {
        if (paginationBar) paginationBar.style.display = 'none';
        grid.style.display = 'block';
        grid.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:8px; width:100%; padding:2px 0;">
                <div style="font-size:11px; color:#cbd5e1; background:rgba(15,23,42,0.6); padding:6px 10px; border-radius:8px; border:1px solid rgba(255,255,255,0.1);">
                    🎁 <b>Şanslı Kutu Sistemi:</b> Her kutudan değerli ve nadir eşyalar çıkabilir! Pet kutusunda tüm petler eşit (%33.3) şansa sahipken, diğer kutularda dinamik şans algoritması çalışır.
                </div>

                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:8px; width:100%;">
                    
                    <!-- 1. KIYAFET KUTUSU -->
                    <div class="wardrobe-item-card" style="background: linear-gradient(145deg, rgba(30, 27, 75, 0.85), rgba(15, 23, 42, 0.95)); border: 1.5px solid #818cf8; border-radius: 10px; padding: 10px 8px; text-align: center; display:flex; flex-direction:column; justify-content:space-between; height: 180px; box-sizing:border-box;">
                        <div>
                            <div style="font-size: 32px; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5)); margin-bottom: 3px;">🎁👗</div>
                            <div style="font-weight: 800; font-size: 13px; color: #c7d2fe;">Kıyafet Kutusu</div>
                            <div style="display:inline-block; font-size: 9px; font-weight: 800; background: rgba(99, 102, 241, 0.3); color: #818cf8; padding: 2px 6px; border-radius: 6px; margin: 2px 0 4px 0; border: 1px solid rgba(99, 102, 241, 0.4);">
                                Tüm Giysiler Dahil
                            </div>
                            <div style="font-size: 10px; color: #94a3b8; line-height: 1.3;">
                                Şapkalar, takım elbiseler, tişörtler, pantolonlar ve saatler!
                            </div>
                        </div>
                        <button onclick="openMysteryBox('clothes')" style="width: 100%; padding: 6px; border-radius: 6px; background: linear-gradient(135deg, #6366f1, #4f46e5); border: none; color: white; font-weight: 800; font-size: 11px; cursor: pointer; box-shadow: 0 2px 8px rgba(99, 102, 241, 0.4);">
                            🛒 500 TL ile Aç
                        </button>
                    </div>

                    <!-- 2. EL EŞYALARI KUTUSU -->
                    <div class="wardrobe-item-card" style="background: linear-gradient(145deg, rgba(69, 26, 3, 0.85), rgba(15, 23, 42, 0.95)); border: 1.5px solid #f59e0b; border-radius: 10px; padding: 10px 8px; text-align: center; display:flex; flex-direction:column; justify-content:space-between; height: 180px; box-sizing:border-box; position:relative;">
                        <div style="position:absolute; top:-6px; right:6px; background: linear-gradient(135deg, #ef4444, #dc2626); color: white; font-size: 8px; font-weight: 900; padding: 1px 6px; border-radius: 8px; box-shadow: 0 2px 4px rgba(239, 68, 68, 0.5);">
                            🔥 10.000 TL SİGARA!
                        </div>
                        <div>
                            <div style="font-size: 32px; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5)); margin-bottom: 3px;">🎁🚬</div>
                            <div style="font-weight: 800; font-size: 13px; color: #fde68a;">El Eşyaları Kutusu</div>
                            <div style="display:inline-block; font-size: 9px; font-weight: 800; background: rgba(245, 158, 11, 0.3); color: #fbbf24; padding: 2px 6px; border-radius: 6px; margin: 2px 0 4px 0; border: 1px solid rgba(245, 158, 11, 0.4);">
                                Aksesuar & Sigara
                            </div>
                            <div style="font-size: 10px; color: #94a3b8; line-height: 1.3;">
                                10.000 TL Tüten Sigara, Nargile, Tespihler ve Gitarlar!
                            </div>
                        </div>
                        <button onclick="openMysteryBox('props')" style="width: 100%; padding: 6px; border-radius: 6px; background: linear-gradient(135deg, #f59e0b, #d97706); border: none; color: white; font-weight: 800; font-size: 11px; cursor: pointer; box-shadow: 0 2px 8px rgba(245, 158, 11, 0.4);">
                            🛒 1.500 TL ile Aç
                        </button>
                    </div>

                    <!-- 3. PET KUTUSU -->
                    <div class="wardrobe-item-card" style="background: linear-gradient(145deg, rgba(80, 7, 36, 0.85), rgba(15, 23, 42, 0.95)); border: 1.5px solid #ec4899; border-radius: 10px; padding: 10px 8px; text-align: center; display:flex; flex-direction:column; justify-content:space-between; height: 180px; box-sizing:border-box; position:relative;">
                        <div style="position:absolute; top:-6px; right:6px; background: linear-gradient(135deg, #10b981, #059669); color: white; font-size: 8px; font-weight: 900; padding: 1px 6px; border-radius: 8px; box-shadow: 0 2px 4px rgba(16, 185, 129, 0.5);">
                            🐾 15 DK SÜRELİ
                        </div>
                        <div>
                            <div style="font-size: 32px; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5)); margin-bottom: 3px;">🎁🐾</div>
                            <div style="font-weight: 800; font-size: 13px; color: #fbcfe8;">15 Dk Pet Kutusu</div>
                            <div style="display:inline-block; font-size: 9px; font-weight: 800; background: rgba(236, 72, 153, 0.3); color: #f472b6; padding: 2px 6px; border-radius: 6px; margin: 2px 0 4px 0; border: 1px solid rgba(236, 72, 153, 0.4);">
                                Eşit İhtimal (%33.3)
                            </div>
                            <div style="font-size: 10px; color: #94a3b8; line-height: 1.3;">
                                Sevimli Kedi 🐱, Sadık Köpek 🐶 veya Hızlı Fare 🐭!
                            </div>
                        </div>
                        <button onclick="openMysteryBox('pet')" style="width: 100%; padding: 6px; border-radius: 6px; background: linear-gradient(135deg, #ec4899, #db2777); border: none; color: white; font-weight: 800; font-size: 11px; cursor: pointer; box-shadow: 0 2px 8px rgba(236, 72, 153, 0.4);">
                            🛒 1.750 TL ile Aç
                        </button>
                    </div>

                </div>
            </div>
        `;
        return;
    }

    // Normal giyim eşyaları için 3x3 Izgara ve Sayfalama
    grid.style.display = 'grid';
    if (paginationBar) paginationBar.style.display = 'flex';

    let allItems = WARDROBE_CATALOG[currentWardrobeTab] || [];
    let curModel = (previewAvatar && previewAvatar.model) || (myAvatar && myAvatar.model) || 'classic_2';
    let items = allItems.filter(item => {
        if (!itemMatchesModel(item.model, curModel, item)) {
            return false;
        }
        if (!item.gender || item.gender === 'all') return true;
        if (wardrobeGenderFilter === 'all') return true;
        return item.gender === wardrobeGenderFilter;
    });

    const totalPages = Math.max(1, Math.ceil(items.length / WARDROBE_PAGE_SIZE));
    if (wardrobePage > totalPages) wardrobePage = totalPages;
    if (wardrobePage < 1) wardrobePage = 1;

    // Sayfalama arayüzünü güncelle
    const pageBadge = document.getElementById('wardrobePageBadge');
    const prevBtn = document.getElementById('wardrobePrevPageBtn');
    const nextBtn = document.getElementById('wardrobeNextPageBtn');
    if (pageBadge) pageBadge.innerText = `${wardrobePage} / ${totalPages}`;
    if (prevBtn) {
        prevBtn.style.opacity = wardrobePage <= 1 ? '0.35' : '1';
        prevBtn.style.pointerEvents = wardrobePage <= 1 ? 'none' : 'auto';
    }
    if (nextBtn) {
        nextBtn.style.opacity = wardrobePage >= totalPages ? '0.35' : '1';
        nextBtn.style.pointerEvents = wardrobePage >= totalPages ? 'none' : 'auto';
    }

    const startIdx = (wardrobePage - 1) * WARDROBE_PAGE_SIZE;
    const pageItems = items.slice(startIdx, startIdx + WARDROBE_PAGE_SIZE);

    let html = '';

    for (let slotIdx = 0; slotIdx < WARDROBE_PAGE_SIZE; slotIdx++) {
        if (slotIdx < pageItems.length) {
            const item = pageItems[slotIdx];

            let isEquippedActive = false;
            let isBeingPreviewed = false;

            if (currentWardrobeTab === 'hats') {
                isEquippedActive = (myAvatar.hat === item.id || (!myAvatar.hat && item.id === 'none'));
                isBeingPreviewed = (previewAvatar.hat === item.id || (!previewAvatar.hat && item.id === 'none'));
            } else if (currentWardrobeTab === 'hair') {
                isEquippedActive = (myAvatar.hair === item.id || (!myAvatar.hair && item.id === 'none'));
                isBeingPreviewed = (previewAvatar.hair === item.id || (!previewAvatar.hair && item.id === 'none'));
            } else if (currentWardrobeTab === 'faces') {
                isEquippedActive = (myAvatar.face === item.id);
                isBeingPreviewed = (previewAvatar.face === item.id);
            } else if (currentWardrobeTab === 'skins') {
                isEquippedActive = (myAvatar.skinColor === item.id);
                isBeingPreviewed = (previewAvatar.skinColor === item.id);
            } else if (currentWardrobeTab === 'costumes') {
                isEquippedActive = (myAvatar.costume === item.id || (!myAvatar.costume && item.id === 'costume_none'));
                isBeingPreviewed = (previewAvatar.costume === item.id || (!previewAvatar.costume && item.id === 'costume_none'));
            } else if (currentWardrobeTab === 'outfits') {
                const isCostumeItem = (item.id && item.id.startsWith('costume_'));
                isEquippedActive = (myAvatar.outfit === item.id || (isCostumeItem && myAvatar.costume === item.id));
                isBeingPreviewed = (previewAvatar.outfit === item.id || (isCostumeItem && previewAvatar.costume === item.id));
            } else if (currentWardrobeTab === 'tshirts' || currentWardrobeTab === 'shirts') {
                isEquippedActive = (!myAvatar.outfit && (myAvatar.shirt === item.id || myAvatar.color === item.id));
                isBeingPreviewed = (!previewAvatar.outfit && (previewAvatar.shirt === item.id || previewAvatar.color === item.id));
            } else if (currentWardrobeTab === 'pants') {
                isEquippedActive = (!myAvatar.outfit && myAvatar.pants === item.id);
                isBeingPreviewed = (!previewAvatar.outfit && previewAvatar.pants === item.id);
            } else if (currentWardrobeTab === 'shoes') {
                isEquippedActive = (myAvatar.shoes === item.id);
                isBeingPreviewed = (previewAvatar.shoes === item.id);
            } else if (currentWardrobeTab === 'watches') {
                isEquippedActive = (myAvatar.watch === item.id || (!myAvatar.watch && item.id === 'none'));
                isBeingPreviewed = (previewAvatar.watch === item.id || (!previewAvatar.watch && item.id === 'none'));
            } else if (currentWardrobeTab === 'props') {
                isEquippedActive = (myAvatar.heldItem === item.id || ((!myAvatar.heldItem || myAvatar.heldItem === 'none') && item.id === 'none'));
                isBeingPreviewed = (previewAvatar.heldItem === item.id || ((!previewAvatar.heldItem || previewAvatar.heldItem === 'none') && item.id === 'none'));
            }

            let activeColorHex = 'original';
            const curOpt = WARDROBE_COLOR_OPTIONS.find(o => o.id === selectedWardrobeColor);
            if (curOpt) activeColorHex = curOpt.hex;

            // Renk ve kuşanılmış olma eşleştirmesi
            if (currentWardrobeTab === 'hats') {
                const curCol = myAvatar.hatColor || 'original';
                isEquippedActive = (myAvatar.hat === item.id || (!myAvatar.hat && item.id === 'none')) && (curCol === activeColorHex || (curCol === 'original' && selectedWardrobeColor === 'original'));
            } else if (currentWardrobeTab === 'hair') {
                isEquippedActive = (myAvatar.hair === item.id || (!myAvatar.hair && item.id === 'none'));
            } else if (currentWardrobeTab === 'faces') {
                const curCol = myAvatar.faceColor || 'original';
                isEquippedActive = (myAvatar.face === item.id) && (curCol === activeColorHex || (curCol === 'original' && selectedWardrobeColor === 'original'));
            } else if (currentWardrobeTab === 'outfits') {
                const curCol = myAvatar.outfitColor || myAvatar.color || 'original';
                const isCostumeItem = (item.id && item.id.startsWith('costume_'));
                isEquippedActive = (myAvatar.outfit === item.id || (isCostumeItem && myAvatar.costume === item.id)) && (curCol === activeColorHex || (curCol === 'original' && selectedWardrobeColor === 'original') || isCostumeItem);
            } else if (currentWardrobeTab === 'tshirts' || currentWardrobeTab === 'shirts') {
                const curCol = myAvatar.shirtColor || myAvatar.color || 'original';
                isEquippedActive = (!myAvatar.outfit && (myAvatar.shirt === item.id || myAvatar.color === item.id)) && (curCol === activeColorHex || (curCol === 'original' && selectedWardrobeColor === 'original'));
            } else if (currentWardrobeTab === 'pants') {
                const curCol = myAvatar.pantsColor || 'original';
                isEquippedActive = (!myAvatar.outfit && myAvatar.pants === item.id) && (curCol === activeColorHex || (curCol === 'original' && selectedWardrobeColor === 'original'));
            } else if (currentWardrobeTab === 'shoes') {
                const curCol = myAvatar.shoesColor || 'original';
                isEquippedActive = (myAvatar.shoes === item.id) && (curCol === activeColorHex || (curCol === 'original' && selectedWardrobeColor === 'original'));
            }

            let owned = isItemOwned(currentWardrobeTab, item.id, selectedWardrobeColor);

            let visualHtml = "";
            if (item.icon) {
                visualHtml = `<div class="wardrobe-item-icon" style="font-size:30px; line-height: 1; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.6)); margin-bottom: 2px;">${item.icon}</div>`;
            } else if (item.color) {
                let isRound = currentWardrobeTab === 'skins';
                visualHtml = `<div style="width:26px; height:26px; border-radius:${isRound ? '50%' : '6px'}; background:${item.color}; border:2px solid rgba(255,255,255,0.7); box-shadow:0 3px 6px rgba(0,0,0,0.4); margin-bottom: 2px;"></div>`;
            }

            let buttonHtml = "";
            let propCount = 0;
            if (currentWardrobeTab === 'props' && item.id === 'none') {
                if (isEquippedActive) {
                    buttonHtml = `<button disabled style="width:100%; padding:3.5px 4px; border-radius:5px; background:rgba(56,189,248,0.2); border:1px solid #38bdf8; color:#38bdf8; font-weight:800; font-size:10px; cursor:default;">⭐ Boş El</button>`;
                } else {
                    buttonHtml = `<button onclick="event.stopPropagation(); unequipCurrentProp();" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #10b981, #059669); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer;">✋ Kuşan</button>`;
                }
            } else if (currentWardrobeTab === 'props' && item.id !== 'none') {
                let pKey = `props_${item.id}`;
                propCount = (window.myPropInventory && window.myPropInventory[pKey]) || 0;
                if (isEquippedActive) {
                    buttonHtml = `<button onclick="event.stopPropagation(); if (typeof unequipCurrentProp==='function') unequipCurrentProp();" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #ef4444, #dc2626); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer; box-shadow:0 1px 3px rgba(239,68,68,0.4);" title="Elindeki eşyayı çantana bırak">✕ Çıkar</button>`;
                } else if (propCount > 0) {
                    buttonHtml = `<button onclick="event.stopPropagation(); if (typeof equipPropItem==='function') equipPropItem('${pKey}')" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #10b981, #059669); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer;">🖐️ Eline Al</button>`;
                } else {
                    buttonHtml = `<button onclick="event.stopPropagation(); buyWardrobeItem('props', '${item.id}')" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #f59e0b, #d97706); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer;">🛒 ${item.cost} TL</button>`;
                }
            } else {
                if (isEquippedActive) {
                    if (currentWardrobeTab === 'costumes' || (item.id && item.id.startsWith('costume_'))) {
                        buttonHtml = `<button onclick="event.stopPropagation(); unequipWardrobeItem('${currentWardrobeTab}', '${item.id}')" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #ef4444, #dc2626); border:none; color:white; font-weight:800; font-size:9.5px; cursor:pointer; box-shadow:0 1px 3px rgba(239,68,68,0.4);" title="Kostümü çıkar ve eski kıyafetlerine dön">✕ Kostümü Çıkar</button>`;
                    } else if (currentWardrobeTab === 'skins') {
                        buttonHtml = `<button disabled style="width:100%; padding:3.5px 4px; border-radius:5px; background:rgba(16,185,129,0.2); border:1px solid #10b981; color:#34d399; font-weight:800; font-size:10px; cursor:default;">⭐ Seçili</button>`;
                    } else {
                        buttonHtml = `<button onclick="event.stopPropagation(); unequipWardrobeItem('${currentWardrobeTab}', '${item.id}')" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #ef4444, #dc2626); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer; box-shadow:0 1px 3px rgba(239,68,68,0.4);" title="Bu eşyayı çıkar ve varsayılana dön">✕ Çıkar</button>`;
                    }
                } else if (owned) {
                    buttonHtml = `<button onclick="event.stopPropagation(); buyWardrobeItem('${currentWardrobeTab}', '${item.id}', '${selectedWardrobeColor}')" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #10b981, #059669); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer;">✅ Kuşan</button>`;
                } else {
                    buttonHtml = `<button onclick="event.stopPropagation(); buyWardrobeItem('${currentWardrobeTab}', '${item.id}', '${selectedWardrobeColor}')" style="width:100%; padding:3.5px 4px; border-radius:5px; background:linear-gradient(135deg, #f59e0b, #d97706); border:none; color:white; font-weight:800; font-size:10px; cursor:pointer;">🛒 ${item.cost} TL</button>`;
                }
            }

            let previewBadge = isBeingPreviewed ? `<div style="font-size:9px; color:#facc15; font-weight:bold; line-height:1;">👀 Deneniyor</div>` : '';
            let countTag = propCount > 0 ? `<span style="background:linear-gradient(135deg, #f59e0b, #d97706); color:white; font-size:9px; font-weight:800; padding:1px 4px; border-radius:6px; margin-left:2px;">x${propCount}</span>` : '';

            // Sanalika Stili 4 Bölümlü Renk Çarkı Rozeti
            let sanalikaBadgeHtml = "";
            const isPropCat = (currentWardrobeTab === 'props');
            const showVariants = !isPropCat && currentWardrobeTab !== 'costumes' && currentWardrobeTab !== 'skins' && item.id !== 'none' && item.id !== 'watch_none' && !item.id.startsWith('costume_');

            if (showVariants) {
                sanalikaBadgeHtml = `
                    <div class="sanalika-quadrant-badge" title="Renk Kombinasyonları Mevcut" style="position: absolute; top: 4px; right: 4px; z-index: 6; pointer-events: none; filter: drop-shadow(0 1px 3px rgba(0,0,0,0.5));">
                        <svg width="16" height="16" viewBox="0 0 24 24" style="display: block;">
                            <defs>
                                <clipPath id="sqBadgeClip_${item.id}">
                                    <circle cx="12" cy="12" r="10" />
                                </clipPath>
                            </defs>
                            <g clip-path="url(#sqBadgeClip_${item.id})">
                                <rect x="0" y="0" width="12" height="12" fill="#ef4444" />
                                <rect x="12" y="0" width="12" height="12" fill="#facc15" />
                                <rect x="0" y="12" width="12" height="12" fill="#10b981" />
                                <rect x="12" y="12" width="12" height="12" fill="#38bdf8" />
                            </g>
                            <line x1="12" y1="2" x2="12" y2="22" stroke="#ffffff" stroke-width="2" />
                            <line x1="2" y1="12" x2="22" y2="12" stroke="#ffffff" stroke-width="2" />
                            <circle cx="12" cy="12" r="10" fill="none" stroke="#ffffff" stroke-width="2" />
                        </svg>
                    </div>
                `;
            }

            html += `
            <div class="wardrobe-item-card ${isEquippedActive ? 'equipped' : ''} ${isBeingPreviewed ? 'previewing' : ''}" 
                 onclick="previewWardrobeItem('${currentWardrobeTab}', '${item.id}')" 
                 title="${item.name}">
                ${sanalikaBadgeHtml}
                ${visualHtml}
                <div style="font-size:10.5px; font-weight:700; color:#f8fafc; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:96%; line-height:1.15;">${item.name} ${countTag}</div>
                ${previewBadge}
                <div style="width:100%;">${buttonHtml}</div>
            </div>`;
        } else {
            // Boş Slot (3x3 ızgarayı sabit tutar)
            html += `
                <div class="wardrobe-empty-slot" style="background: rgba(15, 23, 42, 0.35); border: 1.5px dashed rgba(255,255,255,0.08); border-radius: 10px; display: flex; align-items: center; justify-content: center; box-sizing: border-box;">
                    <span style="color: rgba(255,255,255,0.12); font-size: 16px; font-weight: 800;">-</span>
                </div>
            `;
        }
    }

    grid.innerHTML = html;
}

function unequipCurrentProp() {
    if (typeof previewAvatar !== 'undefined' && previewAvatar) {
        previewAvatar.heldItem = 'none';
    }
    if (typeof myAvatar !== 'undefined' && myAvatar) {
        myAvatar.heldItem = 'none';
    }
    if (typeof equipPropItem === 'function') {
        equipPropItem('props_none');
    } else if (typeof socket !== 'undefined' && socket.connected) {
        socket.emit('equipPropItem', { itemKey: 'props_none' });
    }
}
window.unequipCurrentProp = unequipCurrentProp;

function unequipWardrobeItem(category, itemId) {
    if (!myAvatar) return;

    if (category === 'costumes' || (itemId && itemId.startsWith('costume_'))) {
        myAvatar.costume = null;
        if (typeof previewAvatar !== 'undefined' && previewAvatar) previewAvatar.costume = null;
        if (typeof players !== 'undefined' && players[myId]) players[myId].costume = null;
        if (typeof dressingAvatar !== 'undefined' && dressingAvatar) dressingAvatar.costume = null;
        socket.emit('buyWardrobeItem', { category: 'costumes', id: 'costume_none' });
        if (typeof showGameNotification === 'function') showGameNotification('🎭 Kostüm çıkarıldı.');
    } else if (category === 'outfits') {
        const isK4C = (myAvatar.model === 'k4c');
        const defShirt = isK4C ? null : (myAvatar.model === 'karakter_2' ? 'k2_cyber_street' : '#3b82f6');
        const defPants = isK4C ? null : (myAvatar.model === 'karakter_2' ? 'pants_k2_tactical_jogger' : 'pants_classic_jeans');
        myAvatar.outfit = null;
        myAvatar.costume = null;
        myAvatar.shirt = defShirt;
        myAvatar.color = defShirt;
        myAvatar.shirtColor = 'original';
        myAvatar.pants = defPants;
        myAvatar.pantsColor = 'original';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) {
            previewAvatar.outfit = null;
            previewAvatar.costume = null;
            previewAvatar.shirt = defShirt;
            previewAvatar.color = defShirt;
            previewAvatar.shirtColor = 'original';
            previewAvatar.pants = defPants;
            previewAvatar.pantsColor = 'original';
        }
        if (typeof players !== 'undefined' && players[myId]) {
            players[myId].outfit = null;
            players[myId].costume = null;
            players[myId].shirt = defShirt;
            players[myId].color = defShirt;
            players[myId].shirtColor = 'original';
            players[myId].pants = defPants;
            players[myId].pantsColor = 'original';
        }
        socket.emit('saveDressingOutfit', {
            avatar: {
                ...myAvatar,
                outfit: null,
                costume: null,
                shirt: defShirt,
                shirtColor: 'original',
                pants: defPants,
                pantsColor: 'original',
                shoes: myAvatar.shoes || (isK4C ? 'none' : 'sneakers'),
                hat: myAvatar.hat || 'none',
                face: myAvatar.face || 'none'
            }
        });
        if (typeof showGameNotification === 'function') showGameNotification('👗 Kıyafet çıkarıldı, varsayılan giysilere dönüldü.');
    } else if (category === 'hats') {
        myAvatar.hat = 'none';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) previewAvatar.hat = 'none';
        if (typeof players !== 'undefined' && players[myId]) players[myId].hat = 'none';
        socket.emit('buyWardrobeItem', { category: 'hats', id: 'none' });
        if (typeof showGameNotification === 'function') showGameNotification('🧢 Şapka çıkarıldı.');
    } else if (category === 'hair') {
        myAvatar.hair = 'none';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) previewAvatar.hair = 'none';
        if (typeof players !== 'undefined' && players[myId]) players[myId].hair = 'none';
        socket.emit('buyWardrobeItem', { category: 'hair', id: 'none' });
        if (typeof showGameNotification === 'function') showGameNotification('💇 Saç modeli çıkarıldı.');
    } else if (category === 'faces') {
        myAvatar.face = 'none';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) previewAvatar.face = 'none';
        if (typeof players !== 'undefined' && players[myId]) players[myId].face = 'none';
        socket.emit('buyWardrobeItem', { category: 'faces', id: 'none' });
        if (typeof showGameNotification === 'function') showGameNotification('🕶️ Yüz aksesuarı çıkarıldı.');
    } else if (category === 'watches') {
        myAvatar.watch = 'none';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) previewAvatar.watch = 'none';
        if (typeof players !== 'undefined' && players[myId]) players[myId].watch = 'none';
        socket.emit('buyWardrobeItem', { category: 'watches', id: 'none' });
        if (typeof showGameNotification === 'function') showGameNotification('⌚ Saat çıkarıldı.');
    } else if (category === 'shoes') {
        const defShoes = (myAvatar.model === 'k4c' ? 'none' : (window.myGender === 'female' ? 'flats' : 'sneakers'));
        myAvatar.shoes = defShoes;
        if (typeof previewAvatar !== 'undefined' && previewAvatar) previewAvatar.shoes = defShoes;
        if (typeof players !== 'undefined' && players[myId]) players[myId].shoes = defShoes;
        socket.emit('buyWardrobeItem', { category: 'shoes', id: defShoes });
        if (typeof showGameNotification === 'function') showGameNotification('👟 Ayakkabı varsayılana döndürüldü.');
    } else if (category === 'tshirts' || category === 'shirts') {
        const isK4C = (myAvatar.model === 'k4c');
        const defShirt = isK4C ? null : (myAvatar.model === 'karakter_2' ? 'k2_cyber_street' : '#3b82f6');
        myAvatar.shirt = defShirt;
        myAvatar.color = defShirt;
        myAvatar.shirtColor = 'original';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) {
            previewAvatar.shirt = defShirt;
            previewAvatar.color = defShirt;
            previewAvatar.shirtColor = 'original';
        }
        if (typeof players !== 'undefined' && players[myId]) {
            players[myId].shirt = defShirt;
            players[myId].color = defShirt;
            players[myId].shirtColor = 'original';
        }
        if (isK4C) {
            socket.emit('saveDressingOutfit', { avatar: { ...myAvatar, shirt: null, shirtColor: 'original' } });
        } else {
            socket.emit('buyWardrobeItem', { category: 'shirts', id: defShirt });
        }
        if (typeof showGameNotification === 'function') showGameNotification('👕 Tişört varsayılana döndürüldü.');
    } else if (category === 'pants') {
        const isK4C = (myAvatar.model === 'k4c');
        const defPants = isK4C ? null : (myAvatar.model === 'karakter_2' ? 'pants_k2_tactical_jogger' : 'pants_classic_jeans');
        myAvatar.pants = defPants;
        myAvatar.pantsColor = 'original';
        if (typeof previewAvatar !== 'undefined' && previewAvatar) {
            previewAvatar.pants = defPants;
            previewAvatar.pantsColor = 'original';
        }
        if (typeof players !== 'undefined' && players[myId]) {
            players[myId].pants = defPants;
            players[myId].pantsColor = 'original';
        }
        if (isK4C) {
            socket.emit('saveDressingOutfit', { avatar: { ...myAvatar, pants: null, pantsColor: 'original' } });
        } else {
            socket.emit('buyWardrobeItem', { category: 'pants', id: defPants });
        }
        if (typeof showGameNotification === 'function') showGameNotification('👖 Pantolon varsayılana döndürüldü.');
    } else if (category === 'props') {
        if (typeof unequipCurrentProp === 'function') unequipCurrentProp();
    }

    if (typeof previewAvatar !== 'undefined' && previewAvatar) {
        previewAvatar = { ...myAvatar };
    }
    renderWardrobeActiveGrid();
    if (typeof drawAvatarPreview === 'function') drawAvatarPreview();
    if (typeof renderDressingAvatar === 'function') renderDressingAvatar();
    if (typeof updateDressingCategoryCounts === 'function') updateDressingCategoryCounts();
}
window.unequipWardrobeItem = unequipWardrobeItem;

function updateWardrobeColorPickerUI() {
    const container = document.getElementById('wardrobeColorPickerContainer');
    if (!container) return;

    const colorEligibleTabs = ['hats', 'faces', 'outfits', 'tshirts', 'shirts', 'pants', 'shoes'];
    if (!colorEligibleTabs.includes(currentWardrobeTab)) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'flex';
    const origInfo = getActiveItemOriginalInfo(currentWardrobeTab);

    // Aktif seçili eşyanın izin verilen özel renk paleti var mı? (Örn: Sadece Kırmızı, Lacivert, Siyah olan Bileklikli Sneakers)
    let allowedColors = null;
    let activeItemId = null;
    if (typeof previewAvatar !== 'undefined' && previewAvatar) {
        if (currentWardrobeTab === 'hats') activeItemId = previewAvatar.hat;
        else if (currentWardrobeTab === 'faces') activeItemId = previewAvatar.face;
        else if (currentWardrobeTab === 'outfits') activeItemId = previewAvatar.outfit || previewAvatar.costume;
        else if (currentWardrobeTab === 'tshirts' || currentWardrobeTab === 'shirts') activeItemId = previewAvatar.shirt || previewAvatar.color;
        else if (currentWardrobeTab === 'pants') activeItemId = previewAvatar.pants;
        else if (currentWardrobeTab === 'shoes') activeItemId = previewAvatar.shoes;
    }
    if (typeof WARDROBE_CATALOG !== 'undefined') {
        const normTab = (currentWardrobeTab === 'shirts') ? 'tshirts' : currentWardrobeTab;
        const catItems = WARDROBE_CATALOG[normTab] || [];
        const found = catItems.find(x => x.id === activeItemId);
        if (found && Array.isArray(found.allowedColors)) {
            allowedColors = found.allowedColors;
        }
    }

    const availableColors = allowedColors
        ? WARDROBE_COLOR_OPTIONS.filter(o => allowedColors.includes(o.id) || allowedColors.includes(o.hex))
        : WARDROBE_COLOR_OPTIONS;

    // Seçili renk bu eşyada izin verilmiyorsa orijinal renge sıfırla
    if (selectedWardrobeColor !== 'original' && !availableColors.some(o => o.id === selectedWardrobeColor || o.hex === selectedWardrobeColor)) {
        selectedWardrobeColor = 'original';
        window.selectedWardrobeColor = 'original';
    }

    const label = document.getElementById('wardrobeActiveColorLabel');
    if (label) {
        if (selectedWardrobeColor === 'original') {
            label.innerText = `✨ Orijinal (${origInfo.name})`;
        } else {
            const activeOpt = availableColors.find(o => o.id === selectedWardrobeColor || o.hex === selectedWardrobeColor) || availableColors[0];
            label.innerText = activeOpt ? activeOpt.label : '';
        }
    }

    const swatchesContainer = document.getElementById('wardrobeColorSwatches');
    if (!swatchesContainer) return;

    swatchesContainer.innerHTML = availableColors.map(opt => {
        const isSelected = (selectedWardrobeColor === opt.id) || (selectedWardrobeColor === opt.hex);
        const activeClass = isSelected
            ? 'border: 2px solid #ffffff; box-shadow: 0 0 8px #38bdf8, inset 0 0 4px rgba(255,255,255,0.8); transform: scale(1.18);'
            : 'border: 1px solid rgba(255,255,255,0.3); opacity: 0.85;';

        let bgStyle = opt.bg;
        let titleText = opt.name;
        let innerHtml = '';
        if (opt.id === 'original') {
            bgStyle = origInfo.hex;
            titleText = `✨ Orijinal (${origInfo.name})`;
            innerHtml = `<span style="font-size: 8px; line-height: 16px; display: flex; align-items: center; justify-content: center; pointer-events: none; filter: drop-shadow(0 0 2px rgba(0,0,0,0.8));">✨</span>`;
        }

        return `
            <button type="button" class="bz-eb" title="${titleText}" aria-label="${titleText}" aria-pressed="${isSelected}"
                 onclick="selectWardrobeColor('${opt.id}', '${opt.hex}', event)"
                 style="width: 16px; height: 16px; padding: 0; border-radius: 50%; background: ${bgStyle}; cursor: pointer; transition: all 0.15s ease; display: inline-flex; align-items: center; justify-content: center; ${activeClass}">
                ${innerHtml}
            </button>
        `;
    }).join('');
}
window.updateWardrobeColorPickerUI = updateWardrobeColorPickerUI;
window.updateK2HairColorPickerUI = updateWardrobeColorPickerUI;

function selectWardrobeColor(colorId, colorHex, event) {
    if (event && event.stopPropagation) event.stopPropagation();
    selectedWardrobeColor = colorId;
    window.selectedWardrobeColor = colorId;

    if (!previewAvatar) previewAvatar = { ...myAvatar };

    const effectiveCol = (colorId === 'original') ? 'original' : colorHex;

    if (currentWardrobeTab === 'hats') {
        previewAvatar.hatColor = effectiveCol;
    } else if (currentWardrobeTab === 'hair') {
        previewAvatar.hairColor = effectiveCol;
    } else if (currentWardrobeTab === 'faces') {
        previewAvatar.faceColor = effectiveCol;
    } else if (currentWardrobeTab === 'outfits') {
        previewAvatar.outfitColor = effectiveCol;
        previewAvatar.color = effectiveCol;
    } else if (currentWardrobeTab === 'tshirts' || currentWardrobeTab === 'shirts') {
        previewAvatar.shirtColor = effectiveCol;
        previewAvatar.color = effectiveCol;
    } else if (currentWardrobeTab === 'pants') {
        previewAvatar.pantsColor = effectiveCol;
    } else if (currentWardrobeTab === 'shoes') {
        previewAvatar.shoesColor = effectiveCol;
    }

    if (typeof drawAvatarPreview === 'function') drawAvatarPreview();
    updateWardrobeColorPickerUI();
    renderWardrobeActiveGrid();
}
window.selectWardrobeColor = selectWardrobeColor;
window.selectK2HairColor = selectWardrobeColor;

function buyWardrobeItem(category, id, colorId = null) {
    const colId = colorId || selectedWardrobeColor || 'original';
    const colorOpt = WARDROBE_COLOR_OPTIONS.find(o => o.id === colId || o.hex === colId) || { id: 'original', hex: 'original' };
    const payload = { 
        category: category, 
        id: id,
        color: colorOpt.id,
        colorHex: colorOpt.hex
    };
    if (category === 'hats') {
        payload.hatColor = colorOpt.hex;
    } else if (category === 'hair') {
        payload.hairColor = colorOpt.hex;
    } else if (category === 'faces') {
        payload.faceColor = colorOpt.hex;
    }
    socket.emit('buyWardrobeItem', payload);
}

socket.on('wardrobeUpdate', (data) => {
    if (data.inventory) {
        myInventory = data.inventory;
        window.myInventory = data.inventory;
    }
    if (data.skinSets) {
        mySkinSets = { ...mySkinSets, ...data.skinSets };
        window.mySkinSets = mySkinSets;
    }
    if (data.activeSlot) {
        currentSkinSlot = data.activeSlot;
        window.currentSkinSlot = currentSkinSlot;
    }
    if (data.avatar) {
        const prevHeld = myAvatar ? myAvatar.heldItem : null;
        myAvatar = data.avatar;
        if (!myAvatar.gender && (window.myGender || typeof getPlayerGender === 'function')) {
            myAvatar.gender = window.myGender || getPlayerGender();
        }
        if (data.avatar.model) {
            myAvatar.model = normalizeAvatarModel(data.avatar.model);
        } else if (!myAvatar.model) {
            myAvatar.model = 'classic_2';
        }
        if (myAvatar.outfit) {
            myAvatar.shirt = null;
            myAvatar.pants = null;
        } else if (myAvatar.model !== 'k4c') { // K4C'de boş alan "kendi parçasını giy" demektir
            if (!myAvatar.shirt) myAvatar.shirt = myAvatar.color || '#3b82f6';
            if (!myAvatar.pants) myAvatar.pants = 'pants_classic_jeans';
        }
        if (!myAvatar.shoes) myAvatar.shoes = myAvatar.model === 'k4c' ? 'none' : (window.myGender === 'female' ? 'flats' : 'sneakers');
        if (!myAvatar.watch) myAvatar.watch = 'none';
        if (data.avatar.hair !== undefined) myAvatar.hair = data.avatar.hair;
        if (data.avatar.hairColor !== undefined) {
            myAvatar.hairColor = data.avatar.hairColor;
        }
        if (myAvatar.heldItem === 'sigara' && prevHeld !== 'sigara') {
            myAvatar._k2CigLit = false;
            myAvatar._k2UseLighter = true;
            if (typeof triggerK2SmokeAnimation === 'function') {
                triggerK2SmokeAnimation(myAvatar, true);
            }
        }
        previewAvatar = { ...myAvatar };
        if (players[myId]) Object.assign(players[myId], myAvatar);
    }
    updateSkinSetsUI();
    updateModelSelectorUI();
    renderWardrobeUI();
});

socket.on('playerAvatarChange', (data) => {
    const rawAv = data.avatar || {};
    const avModel = normalizeAvatarModel(rawAv.model || data.model);
    const isK4C = (avModel === 'k4c');
    const av = {
        model: avModel,
        hat: data.hat !== undefined ? data.hat : (rawAv.hat !== undefined ? rawAv.hat : 'none'),
        hair: data.hair !== undefined ? data.hair : (rawAv.hair !== undefined ? rawAv.hair : 'none'),
        face: data.face !== undefined ? data.face : (rawAv.face !== undefined ? rawAv.face : 'none'),
        skinColor: data.skinColor || rawAv.skinColor || '#ffd1a4',
        color: isK4C ? (data.color || rawAv.color || null) : (data.color || rawAv.color || '#3b82f6'),
        shirt: isK4C ? (data.shirt || rawAv.shirt || null) : (data.shirt || rawAv.shirt || rawAv.color || '#3b82f6'),
        pants: isK4C ? (data.pants || rawAv.pants || null) : (data.pants || rawAv.pants || 'pants_classic_jeans'),
        outfit: (data.outfit !== undefined ? data.outfit : rawAv.outfit) || null,
        watch: data.watch || rawAv.watch || 'none',
        heldItem: data.heldItem || rawAv.heldItem || 'none',
        shoes: data.shoes !== undefined ? data.shoes : (rawAv.shoes !== undefined ? rawAv.shoes : (isK4C ? 'none' : 'sneakers'))
    };
    if (data.k4c || rawAv.k4c) av.k4c = data.k4c || rawAv.k4c;
    if (!isK4C) {
        if (!av.shirt) av.shirt = av.color || '#3b82f6';
        if (!av.pants) av.pants = 'pants_classic_jeans';
    }
    if (!av.watch) av.watch = data.watch || 'none';
    if (data.hairColor !== undefined) {
        av.hairColor = data.hairColor;
    } else if (data.avatar && data.avatar.hairColor !== undefined) {
        av.hairColor = data.avatar.hairColor;
    }
    if (data.hatColor !== undefined) av.hatColor = data.hatColor;
    if (data.faceColor !== undefined) av.faceColor = data.faceColor;
    if (data.outfitColor !== undefined) av.outfitColor = data.outfitColor;
    if (data.shirtColor !== undefined) av.shirtColor = data.shirtColor;
    if (data.pantsColor !== undefined) av.pantsColor = data.pantsColor;
    if (data.shoesColor !== undefined) av.shoesColor = data.shoesColor;
    if (data.costume !== undefined) av.costume = data.costume;
    else if (data.avatar && data.avatar.costume !== undefined) av.costume = data.avatar.costume;

    if (players[data.id]) {
        const prevHeld = players[data.id].heldItem;
        Object.assign(players[data.id], av);
        if (av.heldItem === 'sigara' && prevHeld !== 'sigara') {
            players[data.id]._k2CigLit = false;
            players[data.id]._k2UseLighter = true;
            if (typeof triggerK2SmokeAnimation === 'function') {
                triggerK2SmokeAnimation(players[data.id], true);
            }
        }
    }
    if (data.id === myId) {
        const prevMyHeld = myAvatar ? myAvatar.heldItem : null;
        myAvatar = { ...myAvatar, ...av };
        if (!myAvatar.gender && (window.myGender || typeof getPlayerGender === 'function')) {
            myAvatar.gender = window.myGender || getPlayerGender();
        }
        previewAvatar = { ...myAvatar };
        if (av.heldItem === 'sigara' && prevMyHeld !== 'sigara') {
            myAvatar._k2CigLit = false;
            myAvatar._k2UseLighter = true;
            if (typeof triggerK2SmokeAnimation === 'function') {
                triggerK2SmokeAnimation(myAvatar, true);
            }
        }
        renderWardrobeUI();
    }
});

// --- 8 AÇILI AVATAR ÖNİZLEME DÖNDÜRME SİSTEMİ ---
const PREVIEW_FACING_ANGLES = [
    { key: 'down', label: 'Ön (Güney)' },
    { key: 'down-right', label: 'Sağ İleri' },
    { key: 'right', label: 'Sağ Profil' },
    { key: 'up-right', label: 'Sağ Geri' },
    { key: 'up', label: 'Tam Arka' },
    { key: 'up-left', label: 'Sol Geri' },
    { key: 'left', label: 'Sol Profil' },
    { key: 'down-left', label: 'Sol İleri' }
];
const PREVIEW_FACING_ANGLES_4WAY = [
    { key: 'down', label: 'Ön (Nostaljik)' },
    { key: 'right', label: 'Sağ Profil' },
    { key: 'up', label: 'Tam Arka' },
    { key: 'left', label: 'Sol Profil' }
];
window.previewFacing = 'down';

function rotateAvatarPreview(delta) {
    let curModel = (previewAvatar && previewAvatar.model) || (myAvatar && myAvatar.model) || 'classic_2';
    let isClassic = (curModel === 'classic');
    let anglesList = isClassic ? PREVIEW_FACING_ANGLES_4WAY : PREVIEW_FACING_ANGLES;

    let curIdx = anglesList.findIndex(a => a.key === (window.previewFacing || 'down'));
    if (curIdx === -1) curIdx = 0;
    let nextIdx = (curIdx + delta + anglesList.length) % anglesList.length;
    window.previewFacing = anglesList[nextIdx].key;
    let badge = document.getElementById('previewFacingBadge');
    if (badge) badge.innerText = anglesList[nextIdx].label;
    if (typeof drawAvatarPreview === 'function') drawAvatarPreview();
}
window.rotateAvatarPreview = rotateAvatarPreview;

(function setupPreviewCanvasDrag() {
    function initDrag() {
        let canvas = document.getElementById('avatarPreviewCanvas');
        if (!canvas) return;
        let isDragging = false;
        let startX = 0;

        canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX;
            canvas.style.cursor = 'grabbing';
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            let diffX = e.clientX - startX;
            if (Math.abs(diffX) > 22) {
                rotateAvatarPreview(diffX > 0 ? 1 : -1);
                startX = e.clientX;
            }
        });

        window.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                canvas.style.cursor = 'grab';
            }
        });
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', initDrag);
    } else {
        initDrag();
    }
})();

// --- AION 2 TARZI SKİN SETLERİ (PRESET 1 - 2 - 3) VE ŞANSLI KUTU SİSTEMİ ---
let currentSkinSlot = 1;
window.currentSkinSlot = 1;
let mySkinSets = {
    1: { name: 'Racon' },
    2: { name: 'Sahil' },
    3: { name: 'Şık' }
};
window.mySkinSets = mySkinSets;

function selectSkinSetSlot(slot) {
    slot = parseInt(slot) || 1;
    currentSkinSlot = slot;
    window.currentSkinSlot = slot;
    updateSkinSetsUI();

    let saved = mySkinSets && mySkinSets[slot];
    let isSlotSaved = saved && (saved.isSaved || saved.hat || saved.shirt || saved.model);
    if (isSlotSaved) {
        socket.emit('applySkinSet', { slot: slot });
        if (typeof previewAvatar !== 'undefined') {
            previewAvatar = {
                ...previewAvatar,
                model: (typeof normalizeAvatarModel === 'function') ? normalizeAvatarModel(saved.model || 'classic_2') : (saved.model || 'classic_2'),
                hat: saved.hat || 'bere',
                hair: saved.hair || 'none',
                face: saved.face || 'none',
                skinColor: saved.skinColor || '#facc15',
                color: saved.color || '#3b82f6',
                shirt: saved.shirt || '#3b82f6',
                pants: saved.pants || 'pants_classic_jeans',
                outfit: saved.outfit || null,
                watch: saved.watch || 'none',
                heldItem: saved.heldItem || 'none',
                shoes: saved.shoes || 'sneakers'
            };
            if (typeof renderAvatarPreview === 'function') renderAvatarPreview();
        }
    } else {
        if (typeof showFloatingToast === 'function') {
            showFloatingToast(`ℹ️ ${slot}. Set henüz boş. Kombinini yapıp "Sete Kaydet"e bas!`);
        } else if (typeof showFloatingText === 'function') {
            showFloatingText(`ℹ️ ${slot}. Set henüz boş. Kombinini yapıp "Sete Kaydet"e bas!`, '#38bdf8');
        }
    }
}
window.selectSkinSetSlot = selectSkinSetSlot;

function saveCurrentSkinSet() {
    let slot = currentSkinSlot || 1;
    let avToSave = previewAvatar ? { ...previewAvatar } : { ...myAvatar };
    let defaultNames = { 1: 'Racon', 2: 'Sahil', 3: 'Şık' };
    let setName = (mySkinSets && mySkinSets[slot] && mySkinSets[slot].name) || defaultNames[slot] || ('Set ' + slot);

    let setPayload = {
        model: avToSave.model || (myAvatar && myAvatar.model) || 'karakter_2',
        hat: avToSave.hat || 'bere',
        hair: avToSave.hair || 'none',
        face: avToSave.face || 'none',
        skinColor: avToSave.skinColor || '#facc15',
        color: avToSave.color || '#3b82f6',
        shirt: avToSave.outfit ? null : (avToSave.shirt || avToSave.color || '#3b82f6'),
        pants: avToSave.outfit ? null : (avToSave.pants || 'pants_classic_jeans'),
        outfit: avToSave.outfit || null,
        watch: avToSave.watch || 'none',
        heldItem: avToSave.heldItem || 'none',
        shoes: avToSave.shoes || 'sneakers',
        name: setName,
        isSaved: true
    };

    socket.emit('saveSkinSet', {
        slot: slot,
        avatar: setPayload,
        name: setName
    });

    if (!mySkinSets) mySkinSets = {};
    mySkinSets[slot] = setPayload;
    window.mySkinSets = mySkinSets;
    updateSkinSetsUI();

    if (typeof showSocialNotificationToast === 'function') {
        showSocialNotificationToast('💾', `${slot}. Skin Seti Kaydedildi`, `${setName} kombinin başarıyla saklandı.`);
    } else if (typeof showFloatingToast === 'function') {
        showFloatingToast(`💾 ${slot}. Set başarıyla kaydedildi!`);
    }
}
window.saveCurrentSkinSet = saveCurrentSkinSet;

function updateSkinSetsUI() {
    [1, 2, 3].forEach(slot => {
        let btn = document.getElementById(`skinSetSlot${slot}`);
        if (!btn) return;
        let isActive = (currentSkinSlot === slot);
        let saved = mySkinSets && mySkinSets[slot];
        let hasData = saved && (saved.isSaved || saved.hat || saved.shirt || saved.model);

        if (isActive) {
            btn.style.borderColor = '#facc15';
            btn.style.background = 'linear-gradient(135deg, rgba(250, 204, 21, 0.4), rgba(202, 138, 4, 0.4))';
            btn.style.color = '#fef08a';
            btn.style.boxShadow = '0 0 12px rgba(250, 204, 21, 0.5)';
            btn.innerHTML = `${slot} ${hasData ? '⭐' : ''}`;
        } else {
            btn.style.borderColor = hasData ? '#38bdf8' : 'rgba(255,255,255,0.15)';
            btn.style.background = hasData ? 'rgba(14, 165, 233, 0.18)' : 'rgba(30, 41, 59, 0.6)';
            btn.style.color = hasData ? '#7dd3fc' : '#94a3b8';
            btn.style.boxShadow = 'none';
            btn.innerHTML = `${slot} ${hasData ? '✓' : ''}`;
        }
    });
}
window.updateSkinSetsUI = updateSkinSetsUI;

// --- ŞANSLI KUTU SATIN ALMA VE ÖDÜL KONTROLÜ ---
let lastBoxReward = null;

function openMysteryBox(type) {
    if (!socket || !socket.emit) return;
    socket.emit('openMysteryBox', { type: type });
}
window.openMysteryBox = openMysteryBox;

socket.on('skinSetsUpdate', (data) => {
    if (data.skinSets) {
        mySkinSets = { ...mySkinSets, ...data.skinSets };
        window.mySkinSets = mySkinSets;
    }
    if (data.activeSlot) {
        currentSkinSlot = data.activeSlot;
        window.currentSkinSlot = currentSkinSlot;
    }
    updateSkinSetsUI();
});

socket.on('loginSuccess', (data) => {
    if (data && data.avatar) {
        myAvatar = { ...(myAvatar || {}), ...data.avatar };
        if (!myAvatar.gender && (data.gender || window.myGender)) {
            myAvatar.gender = data.gender || window.myGender;
        }
        if (myAvatar.model === 'karakter_2') {
            const isFem = (myAvatar.gender === 'female');
            if (!myAvatar.shirt && !myAvatar.outfit) {
                myAvatar.shirt = isFem ? 'top_k2_pastel_hoodie' : 'k2_cyber_street';
                myAvatar.shirtColor = myAvatar.shirt;
                myAvatar.color = myAvatar.shirt;
            }
            if (!myAvatar.pants && !myAvatar.outfit) {
                myAvatar.pants = isFem ? 'pants_k2_cargo_mini' : 'pants_k2_tactical_jogger';
            }
            if (!myAvatar.shoes) {
                myAvatar.shoes = isFem ? 'shoes_k2_chunky_sneaker' : 'shoes_k2_skate_pro';
            }
            if (!myAvatar.hair || myAvatar.hair === 'none') {
                myAvatar.hair = isFem ? 'hair_k2_hime_cut' : 'hair_k2_fade_pompadour';
            }
        }
        window.myAvatar = myAvatar;
        previewAvatar = { ...myAvatar };
        window.previewAvatar = previewAvatar;
    }
    if (data && data.skinSets) {
        mySkinSets = { ...mySkinSets, ...data.skinSets };
        window.mySkinSets = mySkinSets;
        updateSkinSetsUI();
    }
});

socket.on('mysteryBoxReward', (data) => {
    lastBoxReward = data.reward;
    const modal = document.getElementById('mysteryBoxRewardModal');
    if (!modal) return;

    const r = data.reward;
    const titleElem = document.getElementById('mbrBoxTitle');
    const badgeElem = document.getElementById('mbrRarityBadge');
    const iconElem = document.getElementById('mbrItemIcon');
    const nameElem = document.getElementById('mbrItemName');
    const costElem = document.getElementById('mbrItemCost');
    const noticeElem = document.getElementById('mbrNoticeText');
    const equipBtn = document.getElementById('mbrEquipBtn');

    if (titleElem) {
        titleElem.innerText = data.boxType === 'pet' ? '🐾 ŞANSLI PET ÇIKTI!' : (data.boxType === 'props' ? '🖐️ EL EŞYASI KAZANDIN!' : '👗 KIYAFET KAZANDIN!');
    }

    if (badgeElem) {
        badgeElem.innerText = r.rarity || 'Nadir';
        if (r.isJackpot || r.cost >= 5000) {
            badgeElem.style.background = 'linear-gradient(135deg, #ef4444, #b91c1c)';
            badgeElem.innerText = '🔥 EFSANEVİ JACKPOT!';
        } else if (r.rarity === 'Efsanevi' || r.isPet) {
            badgeElem.style.background = 'linear-gradient(135deg, #ec4899, #8b5cf6)';
        } else {
            badgeElem.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        }
    }

    if (iconElem) iconElem.innerText = r.icon || '🎁';
    if (nameElem) nameElem.innerText = r.name || 'Özel Eşya';
    if (costElem) costElem.innerText = (r.cost || 0).toLocaleString() + ' TL';

    if (noticeElem) {
        if (r.isPet) {
            noticeElem.innerHTML = '🐾 <b>15 Dakika</b> boyunca yanından ayrılmayacak ve seninle gezecek!';
            if (equipBtn) equipBtn.style.display = 'none';
        } else {
            noticeElem.innerHTML = r.alreadyOwned ? '💡 Bu eşyaya zaten sahiptin, gardırobunda mevcut!' : '🎉 Envanterine başarıyla eklendi!';
            if (equipBtn) {
                equipBtn.style.display = 'block';
                equipBtn.innerText = '⚡ Hemen Kuşan';
            }
        }
    }

    modal.style.display = 'flex';
    renderWardrobeUI();
});

function equipRewardFromBox() {
    if (!lastBoxReward) {
        closeMysteryBoxRewardModal();
        return;
    }
    const r = lastBoxReward;
    if (r.category === 'props' && r.id) {
        // El eşyası çantaya eklendi bile; satın alma isteği aynı eşyayı parayla bir daha alırdı
        if (typeof equipPropItem === 'function') equipPropItem(`props_${r.id}`);
    } else if (r.category && r.id) {
        buyWardrobeItem(r.category, r.id, 'original');
    }
    closeMysteryBoxRewardModal();
}
window.equipRewardFromBox = equipRewardFromBox;

function closeMysteryBoxRewardModal() {
    const modal = document.getElementById('mysteryBoxRewardModal');
    if (modal) modal.style.display = 'none';
    lastBoxReward = null;
}
window.closeMysteryBoxRewardModal = closeMysteryBoxRewardModal;

window.isItemOwned = isItemOwned;
window.itemMatchesModel = itemMatchesModel;
window.WARDROBE_CATALOG = WARDROBE_CATALOG;

function selectWardrobeItemColor(category, colorHex, itemId, evt) {
    if (evt && evt.stopPropagation) evt.stopPropagation();
    if (!previewAvatar) previewAvatar = { ...myAvatar };

    const matchOpt = WARDROBE_COLOR_OPTIONS.find(o => o.hex === colorHex || o.id === colorHex);
    if (matchOpt) {
        selectedWardrobeColor = matchOpt.id;
        window.selectedWardrobeColor = matchOpt.id;
    }

    if (category === 'hair') {
        previewAvatar.hairColor = colorHex; // Yalnız önizleme; saç berberde boyanır
    } else if (category === 'hats') {
        previewAvatar.hatColor = colorHex;
    } else if (category === 'faces') {
        previewAvatar.faceColor = colorHex;
    } else if (category === 'outfits') {
        previewAvatar.outfitColor = colorHex;
        previewAvatar.color = colorHex;
    } else if (category === 'tshirts' || category === 'shirts') {
        previewAvatar.shirtColor = colorHex;
        previewAvatar.color = colorHex;
    } else if (category === 'pants') {
        previewAvatar.pantsColor = colorHex;
    } else if (category === 'shoes') {
        previewAvatar.shoesColor = colorHex;
    }

    if (typeof drawAvatarPreview === 'function') drawAvatarPreview();
    renderWardrobeUI();
    if (typeof updateK2HairColorPickerUI === 'function') updateK2HairColorPickerUI();
}
window.selectWardrobeItemColor = selectWardrobeItemColor;
