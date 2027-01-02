// public/js/dressingRoom.js — "Dolabım": sahip olunan kıyafetler, karakter seçimi ve kombinler
// Karakter ortada durur; kategori ya da kombin listesi yanında (dik telefonda altında) tek panel olarak açılır.

var isDressingRoomOpen = false;
var dressingAvatar = null;      // "Kabul Et"e kadar denenen görünüm
let dressingPanel = '';         // '' | kategori | 'looks'
let dressingPanelIsNew = false; // açılış kayması yalnızca panel ilk açılırken oynar
let dressingWear = {};          // karakter değiştirip dönünce o karakterin son hali
let dressingLooks = {};         // { model: [kombin] } — sunucudan gelir
let dressingDeleteId = '';
let dressingFacingIdx = 0;
const dressingShift = { x: 0, y: 0 };

const DRESSING_FACINGS = [['down', 'Ön'], ['down-right', 'Sağ Ön'], ['right', 'Sağ Profil'], ['up-right', 'Sağ Arka'], ['up', 'Arka'], ['up-left', 'Sol Arka'], ['left', 'Sol Profil'], ['down-left', 'Sol Ön']];
const DRESSING_MAX_LOOKS = 9;
const DRESSING_LEFT = ['hats', 'faces', 'watches', 'outfits', 'looks'];

// part: oyuncu nesnesindeki alan, none: "çıkar" kartı, empty: boş dolap yazısı
const DRESSING_CATEGORIES = {
    hats: { part: 'hat', name: 'Şapkalarım', icon: '🧢', none: ['Şapka Yok', '🚫'], empty: 'Henüz şapkan yok. Şapka dükkânından alabilirsin.' },
    faces: { part: 'face', name: 'Yüz & Gözlüklerim', icon: '🕶️', none: ['Sade', '🙂'], empty: 'Henüz gözlüğün yok. Gözlük dükkânından alabilirsin.' },
    watches: { part: 'watch', name: 'Saatlerim', icon: '⌚', empty: 'Henüz saatin yok. Saat dükkânından alabilirsin.' },
    outfits: { part: 'outfit', name: 'Kostüm & Takımlarım', icon: '👗', empty: 'Henüz takımın yok. Giyim dükkânlarından alabilirsin.' },
    hair: { part: 'hair', name: 'Saç Modellerim', icon: '💇', none: ['Saç Modeli Yok', '🚫'], empty: 'Bu karakter için saçın yok. Berberden alabilirsin.' },
    tshirts: { part: 'shirt', name: 'Tişört & Üstlerim', icon: '👕', empty: 'Bu karakter için üst kıyafetin yok. Giyim dükkânından alabilirsin.' },
    pants: { part: 'pants', name: 'Pantolon & Altlarım', icon: '👖', empty: 'Bu karakter için alt kıyafetin yok. Giyim dükkânından alabilirsin.' },
    shoes: { part: 'shoes', name: 'Ayakkabılarım', icon: '👞', none: ['Yalınayak', '🦶'], empty: 'Bu karakter için ayakkabın yok. Ayakkabı dükkânından alabilirsin.' }
};
const DRESSING_WEAR_KEYS = ['hat', 'hatColor', 'hair', 'hairColor', 'face', 'faceColor', 'watch', 'outfit', 'outfitColor', 'costume', 'shirt', 'shirtColor', 'color', 'pants', 'pantsColor', 'shoes', 'shoesColor', 'k4c'];

const dressingEl = (id) => document.getElementById(id);
const dressingIsFemale = () => dressingAvatar.gender === 'female';
const dressingEsc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dressingDefaults() {
    if (dressingAvatar.model === 'karakter_2') return { shirt: dressingIsFemale() ? 'top_k2_cyber_crop' : 'k2_cyber_street', pants: dressingIsFemale() ? 'pants_k2_cargo_mini' : 'pants_k2_tactical_jogger' };
    return { shirt: dressingIsFemale() ? '#ec4899' : '#3b82f6', pants: 'pants_classic_jeans' };
}

function openDressingRoomModal() {
    isDressingRoomOpen = true;
    dressingAvatar = JSON.parse(JSON.stringify(myAvatar || {}));
    dressingAvatar.gender = (typeof getPlayerGender === 'function') ? getPlayerGender() : (window.myGender || dressingAvatar.gender || 'male');
    dressingAvatar.isFemale = dressingIsFemale();
    dressingAvatar.id = window.myId || 'preview_self';
    dressingAvatar.model = normalizeAvatarModel(dressingAvatar.model);
    const isK4C = dressingAvatar.model === 'k4c'; // K4C'de boş alan "kendi parçasını giy" demektir
    if (!dressingAvatar.outfit && !isK4C) {
        const base = dressingDefaults();
        if (!dressingAvatar.shirt) dressingAvatar.shirt = dressingAvatar.color || base.shirt;
        if (!dressingAvatar.pants) dressingAvatar.pants = base.pants;
    }
    if (!dressingAvatar.shoes) dressingAvatar.shoes = isK4C ? 'none' : 'sneakers';
    if (!dressingAvatar.k4c) dressingAvatar.k4c = window.K4CAvatar.defaults(dressingIsFemale());
    window.K4CAvatar.load().then(() => {
        if (isDressingRoomOpen) drawDressingAvatar();
    });

    dressingPanel = '';
    dressingWear = {};
    dressingDeleteId = '';
    dressingFacingIdx = 0;
    dressingShift.x = dressingShift.y = 0;
    dressingEl('dressingRoomModal').style.display = 'flex';
    renderDressingRoom();
}
window.openDressingRoomModal = openDressingRoomModal;

function closeDressingRoomModal() {
    isDressingRoomOpen = false;
    stopDressingAvatarLoop();
    const modal = dressingEl('dressingRoomModal');
    if (modal) modal.style.display = 'none';
}
window.closeDressingRoomModal = closeDressingRoomModal;

// Esc önce açık paneli, sonra pencereyi kapatır
function dressingEscape() {
    if (!dressingPanel) return closeDressingRoomModal();
    const from = dressingPanel;
    dressingPanel = '';
    renderDressingRoom();
    const btn = from === 'looks' ? dressingEl('dressingLooksBtn') : dressingEl('dressingSlot_' + from);
    if (btn) btn.focus({ preventScroll: true });
}
window.dressingEscape = dressingEscape;

function isK4CFreeItem(category, itemId) {
    const list = window.K4CAvatar && window.K4CAvatar.ITEMS && window.K4CAvatar.ITEMS[category];
    return Array.isArray(list) && list.some(([id]) => id === itemId);
}

function getDressingOwnedItems(category, curModel) {
    const normCat = (category === 'watch' || category === 'watches') ? 'watches' : ((category === 'hair' || category === 'hairs') ? 'hair' : (category.endsWith('s') ? category : (category + 's')));
    const prefix = `${normCat}_`;
    let catalog = (window.WARDROBE_CATALOG && window.WARDROBE_CATALOG[category]) || [];
    
    // TAKIM / ELBİSELER SEKEMESİNE: Hayvan Kostümleri ve Görünmezlik Kostümü Ekle
    if (category === 'outfits') {
        const animalCostumes = (window.WARDROBE_CATALOG && window.WARDROBE_CATALOG.costumes) || [];
        const extraCostumes = [];
        if (!catalog.some(i => i.id === 'costume_invisibility')) {
            extraCostumes.push({
                id: 'costume_invisibility',
                name: 'Görünmezlik Kostümü',
                cost: 6000,
                color: '#38bdf8',
                icon: '👻',
                isOutfit: true,
                model: 'all',
                description: 'Giydiğinizde başkaları sizi ve nickinizi asla göremez. Sadece siz kendinizi silüet olarak görürsünüz!'
            });
        }
        animalCostumes.forEach(c => {
            if (c.id !== 'costume_none' && !catalog.some(i => i.id === c.id)) {
                extraCostumes.push({
                    ...c,
                    isOutfit: true
                });
            }
        });
        catalog = [...catalog, ...extraCostumes];
    }

    const catalogMap = new Map();
    catalog.forEach(item => catalogMap.set(item.id, item));

    const ownedList = [];
    if (curModel === 'k4c' && window.K4CAvatar && window.K4CAvatar.ITEMS && window.K4CAvatar.ITEMS[category]) {
        window.K4CAvatar.ITEMS[category].forEach(([id, name, icon]) => {
            ownedList.push({ id, name, icon, displayName: name, colorId: 'original', colorHex: 'original' });
        });
    }
    const seenKeys = new Set();

    // 1. Envanterdeki dinamik ve renk varyantlı kayıtları tara (Örn: hats_hair_k2_hime_cut__red veya hair_k2_hime_cut__red)
    let invList = [];
    const sourceInv = (typeof window !== 'undefined' && window.myInventory) || (typeof myInventory !== 'undefined' && myInventory);
    if (sourceInv) {
        if (Array.isArray(sourceInv)) {
            invList = invList.concat(sourceInv);
        } else if (typeof sourceInv === 'object') {
            for (let c in sourceInv) {
                if (Array.isArray(sourceInv[c])) {
                    sourceInv[c].forEach(k => {
                        if (k.startsWith(prefix) || k.includes('__')) invList.push(k);
                        else invList.push(`${c}_${k}`);
                    });
                }
            }
        }
    }
    if (typeof currentUserData !== 'undefined' && currentUserData && Array.isArray(currentUserData.inventory)) {
        invList = invList.concat(currentUserData.inventory);
    }

    invList.forEach(rawKey => {
        let cleanKey = rawKey;
        if (category === 'hair') {
            if (cleanKey.startsWith('hairs_')) cleanKey = cleanKey.slice('hairs_'.length);
            else if (cleanKey.startsWith('hats_hair_')) cleanKey = cleanKey.slice('hats_'.length);
            else if (cleanKey.startsWith('hats_')) cleanKey = cleanKey.slice('hats_'.length);
            else if (cleanKey.startsWith('hair_hair_')) cleanKey = cleanKey.slice('hair_'.length);
        } else if (category === 'hats') {
            if (cleanKey.startsWith('hats_')) cleanKey = cleanKey.slice('hats_'.length);
        } else if (category === 'watches') {
            if (cleanKey.startsWith('watches_watch_')) cleanKey = cleanKey.slice('watches_'.length);
            else if (cleanKey.startsWith('watches_')) cleanKey = cleanKey.slice('watches_'.length);
        } else if (cleanKey.startsWith(prefix)) {
            cleanKey = cleanKey.slice(prefix.length);
        } else if (category === 'outfits' && cleanKey.startsWith('costumes_')) {
            cleanKey = cleanKey.slice('costumes_'.length);
        }
        let baseId = cleanKey;
        let colorId = 'original';

        if (cleanKey.includes('__')) {
            const parts = cleanKey.split('__');
            baseId = parts[0];
            colorId = parts[1] || 'original';
        }

        let catItem = catalogMap.get(baseId);
        if (!catItem && category === 'hair' && catalogMap.has('hair_' + baseId)) {
            baseId = 'hair_' + baseId;
            catItem = catalogMap.get(baseId);
        }
        if (!catItem && category === 'watches' && catalogMap.has('watch_' + baseId)) {
            baseId = 'watch_' + baseId;
            catItem = catalogMap.get(baseId);
        }
        if (!catItem) return;

        // Katı segment filtresi: Saçlar çekmecesinde şapka/baret, Şapkalar çekmecesinde saç olamaz
        if (category === 'hair' && baseId.startsWith('baret_')) return;
        if (category === 'hats' && baseId.startsWith('hair_')) return;

        if (typeof itemMatchesModel === 'function' && !itemMatchesModel(catItem.model, curModel, catItem)) {
            return;
        }

        const uniqueKey = `${baseId}__${colorId}`;
        if (seenKeys.has(uniqueKey)) return;
        seenKeys.add(uniqueKey);

        const colorOpt = (window.WARDROBE_COLOR_OPTIONS || []).find(o => o.id === colorId) || { name: 'Orijinal', hex: 'original', bg: '#f59e0b', label: '✨ Orijinal' };

        ownedList.push({
            ...catItem,
            id: baseId,
            colorId: colorId,
            colorHex: colorOpt.hex,
            colorName: colorOpt.name,
            colorBg: colorOpt.bg,
            inventoryKey: rawKey,
            displayName: colorId !== 'original' ? `${catItem.name} (${colorOpt.name})` : catItem.name
        });
    });

    // 2. Ücretsiz veya başlangıçta varsayılan olan katalog eşyaları (none, bere, default jeans vb.)
    catalog.forEach(catItem => {
        const isOwned = (typeof isItemOwned === 'function' && (isItemOwned(category, catItem.id, 'original') || (category === 'outfits' && isItemOwned('costumes', catItem.id, 'original'))));
        if (isOwned) {
            const uniqueKey = `${catItem.id}__original`;
            if (!seenKeys.has(uniqueKey)) {
                if (typeof itemMatchesModel === 'function' && !itemMatchesModel(catItem.model, curModel, catItem)) {
                    return;
                }
                seenKeys.add(uniqueKey);
                ownedList.push({
                    ...catItem,
                    id: catItem.id,
                    colorId: 'original',
                    colorHex: 'original',
                    colorName: 'Orijinal',
                    colorBg: '#f59e0b',
                    inventoryKey: catItem.id.startsWith('costume_') ? `costumes_${catItem.id}` : `${prefix}${catItem.id}`,
                    displayName: catItem.name
                });
            }
        }
    });

    return ownedList;
}
window.getDressingOwnedItems = getDressingOwnedItems;

// --- Üstündekiler ---
function dressingWorn(cat) {
    const part = DRESSING_CATEGORIES[cat].part;
    if ((cat === 'tshirts' || cat === 'pants') && dressingWorn('outfits') !== 'none') return 'none';
    if (dressingAvatar.model === 'k4c') {
        if (cat === 'outfits') return dressingAvatar.outfit || dressingAvatar.costume || 'none';
        const direct = dressingAvatar[part];
        if (direct && direct !== 'none') return direct;
        return (cat in window.K4CAvatar.SLOT && dressingAvatar.k4c) ? (dressingAvatar.k4c[part] || 'none') : 'none';
    }
    let v = dressingAvatar[part] || (cat === 'outfits' ? dressingAvatar.costume : '') || 'none';
    return v;
}
function dressingColor(cat) {
    const c = dressingAvatar[DRESSING_CATEGORIES[cat].part + 'Color'];
    return typeof c === 'string' && /^#/.test(c) && c !== dressingWorn(cat) ? c : 'original';
}
const dressingOwned = (cat) => getDressingOwnedItems(cat, dressingAvatar.model).filter((i) => i.id !== 'none' && i.id !== 'costume_none');

function dressingPicture(cat, id, color, cls, icon) {
    const isSlot = cls === 'bz-gres';
    const isHexId = typeof id === 'string' && /^#[0-9a-f]{3,8}$/i.test(id);
    if (isHexId) {
        return `<span class="bz-gsw${isSlot ? ' is-slot' : ''}" style="background:${dressingEsc(id)}"></span>`;
    }
    const sym = icon || (DRESSING_CATEGORIES[cat] && DRESSING_CATEGORIES[cat].icon) || '✨';
    return `<span class="bz-gico${isSlot ? ' is-slot' : ''}">${dressingEsc(sym)}</span>`;
}

// --- Çizim ---
function renderDressingRoom() {
    if (!isDressingRoomOpen) return;
    const hasOutfit = dressingWorn('outfits') !== 'none';
    for (const cat in DRESSING_CATEGORIES) {
        const slot = dressingEl('dressingSlot_' + cat), info = DRESSING_CATEGORIES[cat], id = dressingWorn(cat), items = dressingOwned(cat);
        const worn = id !== 'none' ? ((window.WARDROBE_CATALOG[cat] || []).concat(window.WARDROBE_CATALOG.costumes || []).find((i) => i.id === id) || items.find((i) => i.id === id)) : null;
        const label = info.name + (worn ? ': ' + worn.name : '');
        slot.title = label;
        slot.setAttribute('aria-label', label);
        slot.setAttribute('aria-expanded', String(dressingPanel === cat));
        slot.innerHTML = (worn ? dressingPicture(cat, id, dressingColor(cat), 'bz-gres', worn.icon || info.icon) : `<span class="bz-gbos">${info.icon}</span>`)
            + (hasOutfit && (cat === 'tshirts' || cat === 'pants') ? '<small class="is-set">(Takımda)</small>' : `<small>x${items.length}</small>`);
    }
    document.querySelectorAll('#dressingModels button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.model === dressingAvatar.model)));
    dressingEl('dressingAngleBadge').textContent = DRESSING_FACINGS[dressingFacingIdx][1];
    dressingEl('dressingLooksBtn').setAttribute('aria-expanded', String(dressingPanel === 'looks'));
    renderDressingPanel();
    moveDressingStage();
    syncDressingAvatarLoop();
}

function renderDressingPanel() {
    const box = dressingEl('dressingPanel');
    const oldGrid = dressingEl('dressingItemsGrid');
    const scroll = oldGrid && !dressingPanelIsNew ? [oldGrid.scrollLeft, oldGrid.scrollTop] : [0, 0];
    if (!dressingPanel) { box.style.display = 'none'; box.innerHTML = ''; return; }

    const looks = dressingPanel === 'looks', info = DRESSING_CATEGORIES[dressingPanel];
    const list = looks ? (dressingLooks[dressingAvatar.model] || []) : dressingOwned(dressingPanel);
    const none = !looks && info.none && !(dressingAvatar.model === 'k4c' && !(dressingPanel in window.K4CAvatar.SLOT)) ? 1 : 0;
    const isEmpty = !looks && !list.length;
    const cards = looks ? list.length + (list.length < DRESSING_MAX_LOOKS ? 1 : 0) : (isEmpty ? 0 : list.length + none);
    const title = looks ? '⭐ Kombinlerim' : `${info.icon} ${info.name}`;
    let emptyText = isEmpty ? info.empty : '';
    if (isEmpty && dressingAvatar.model === 'k4c') emptyText = 'K4C deneme aşamasında; bu bölümde henüz parçası yok.';

    box.className = `bz-dpan ${dressingSide()}${dressingPanelIsNew ? ' yeni' : ''}${cards > 4 ? ' cok' : ''}${isEmpty ? ' yok' : ''}`;
    box.setAttribute('aria-label', looks ? 'Kombinlerim' : info.name);
    box.innerHTML = `<div class="bz-dbas"><span>${title}</span><small>${looks ? `${list.length} / ${DRESSING_MAX_LOOKS}` : list.length}</small></div>`
        + (isEmpty ? `<p class="bz-dyok">${emptyText}</p>` : '')
        + `<div id="dressingItemsGrid">${looks ? dressingLookCards(list) : (isEmpty ? '' : dressingItemCards(list, none))}${dressingBlanks(cards)}</div>`;
    box.style.display = 'flex';
    dressingPanelIsNew = false;
    const grid = dressingEl('dressingItemsGrid');
    grid.scrollLeft = scroll[0];
    grid.scrollTop = scroll[1];
}

function dressingItemCards(list, none) {
    const cat = dressingPanel, info = DRESSING_CATEGORIES[cat], worn = dressingWorn(cat), color = dressingColor(cat);
    // Berberde boyanmış saç hiçbir renkli karta uymaz; o zaman saçın asıl kartı seçili görünür
    const variantWorn = list.some((o) => o.id === worn && o.colorId !== 'original' && o.colorHex === color);
    const canTakeOff = !(dressingAvatar.model === 'k4c' && (cat === 'tshirts' || cat === 'pants'));
    return list.map((it, i) => {
        const isOn = it.id === worn && (it.colorId === 'original' ? !variantWorn : it.colorHex === color);
        const name = dressingEsc(it.displayName || it.name);
        const badge = it.colorId !== 'original' ? `<div class="bz-drenk"><i style="background:${it.colorBg}"></i>${dressingEsc(it.colorName)}</div>` : '';
        const off = isOn && canTakeOff ? `<button type="button" class="bz-dcik" data-act="off" title="Çıkar" aria-label="${name}: çıkar">✕</button>` : '';
        return `<div class="bz-dslot" data-act="wear" data-i="${i}" role="button" tabindex="0" aria-pressed="${isOn}" aria-label="${name}" title="${name}">${badge}${off}${dressingPicture(cat, it.id, it.colorHex, 'bz-gimg', it.icon)}<div class="bz-gad">${name}</div></div>`;
    }).join('') + (none ? `<div class="bz-dslot" data-act="off" role="button" tabindex="0" aria-pressed="${worn === 'none'}" aria-label="${info.none[0]}" title="${info.none[0]}"><div class="bz-gyok">${info.none[1]}</div><div class="bz-gad">${info.none[0]}</div></div>` : '');
}

function dressingLookCards(list) {
    return list.map((look, i) => {
        const isOn = dressingWearsLook(look), sure = dressingDeleteId === look.id, n = `Kombin ${i + 1}`;
        const av = dressingWithLook(look);
        return `<div class="bz-dslot kom" data-act="look" data-id="${dressingEsc(look.id)}" role="button" tabindex="0" aria-pressed="${isOn}" aria-label="${n}: dene" title="${n}">${BazaarItemArt.figure(av, JSON.stringify([look, av.model, av.gender, av.skinColor, av.hairColor]), 'bz-komimg')}<span class="bz-komad">${n}</span>`
            + `<button type="button" class="bz-dcik${sure ? ' is-sure' : ''}" data-act="look-del" data-id="${dressingEsc(look.id)}" aria-label="${n}: ${sure ? 'silmeyi onayla' : 'sil'}">${sure ? 'Sil?' : '✕'}</button></div>`;
    }).join('') + (list.length < DRESSING_MAX_LOOKS ? '<div class="bz-dslot kom is-add" data-act="look-save" role="button" tabindex="0" aria-label="Üstündekini kombin olarak kaydet" title="Üstündekini kaydet"><b>＋</b><span>Kaydet</span></div>' : '');
}

// Eski usul boş kutular; kaç sütun göründüğüne göre fazlası CSS ile gizlenir (b3 üç, b4 dört, b2 iki sütun, b1 tek sıra)
function dressingBlanks(n) {
    const fill = (cols, min) => Math.max(min, Math.ceil(n / cols) * cols);
    const need = [['b3', fill(3, 9)], ['b4', fill(4, 8)], ['b2', fill(2, 8)], ['b1', Math.max(4, n)]];
    const total = Math.max(...need.map((q) => q[1]));
    let out = '';
    for (let i = n; i < total; i++) out += `<div class="bz-dbos ${need.filter((q) => i < q[1]).map((q) => q[0]).join(' ')}"></div>`;
    return out;
}

// --- Yer: masaüstünde başlıktan sürüklenir; kenara yanaşınca panel boş kalan tarafa açılır ---
const dressingCanDrag = () => document.body.classList.contains('bz-desk');
function dressingSide() {
    const want = DRESSING_LEFT.includes(dressingPanel) ? 'sol' : 'sag';
    if (!dressingCanDrag()) return want;
    const w = dressingEl('dressingRoomModal').clientWidth, need = Math.min(290, w / 2 - 150) + 14, free = (w - 268) / 2;
    const left = free + dressingShift.x, right = free - dressingShift.x;
    if (want === 'sol' && left < need && right > left) return 'sag';
    if (want === 'sag' && right < need && left > right) return 'sol';
    return want;
}
function moveDressingStage() {
    const drag = dressingCanDrag();
    dressingEl('dressingHeader').classList.toggle('tas', drag);
    dressingEl('dressingStage').style.transform = drag && (dressingShift.x || dressingShift.y) ? `translate(${dressingShift.x}px, ${dressingShift.y}px)` : '';
}

// --- Karakter ---
let dressingRafId = 0;
function dressingNeedsAnimation() {
    if (!dressingAvatar) return false;
    const c = dressingAvatar.costume || dressingAvatar.outfit || '';
    if (typeof c === 'string' && c.startsWith('costume_')) return true;
    if (dressingAvatar.hair === 'hair_k2_flaming_fire') return true;
    if (dressingAvatar.model === 'k4c' && window.K4CAvatar && !window.K4CAvatar.ready()) return true;
    return false;
}
function stopDressingAvatarLoop() {
    if (dressingRafId) {
        cancelAnimationFrame(dressingRafId);
        dressingRafId = 0;
    }
}
function drawDressingAvatar() {
    const c = dressingEl('dressingAvatarCanvas');
    if (!c || !dressingAvatar) return;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.scale(6, 6);
    BazaarItemArt.drawFigure(ctx, dressingAvatar, DRESSING_FACINGS[dressingFacingIdx][0], 0);
}
// Sabit kıyafetlerde yalnızca değişimde tek kare çizilir; animasyonlu kostüm/alev saçta hafif döngü çalışır
function syncDressingAvatarLoop() {
    drawDressingAvatar();
    if (!isDressingRoomOpen || !dressingNeedsAnimation()) {
        stopDressingAvatarLoop();
        return;
    }
    if (dressingRafId) return;
    let last = 0;
    const step = (t) => {
        if (!isDressingRoomOpen || !dressingNeedsAnimation()) {
            dressingRafId = 0;
            return;
        }
        if (t - last > 50) { last = t; drawDressingAvatar(); }
        dressingRafId = requestAnimationFrame(step);
    };
    dressingRafId = requestAnimationFrame(step);
}

function rotateDressingAvatar(delta) {
    dressingFacingIdx = (dressingFacingIdx + delta + DRESSING_FACINGS.length) % DRESSING_FACINGS.length;
    dressingEl('dressingAngleBadge').textContent = DRESSING_FACINGS[dressingFacingIdx][1];
    drawDressingAvatar();
}
window.rotateDressingAvatar = rotateDressingAvatar;

// Aynı düğmeye yeniden basmak paneli kapatır; aynı anda tek panel açık durur
function toggleDressingPanel(name) {
    dressingPanel = dressingPanel === name ? '' : name;
    dressingPanelIsNew = !!dressingPanel;
    dressingDeleteId = '';
    renderDressingRoom();
}
window.toggleDressingPanel = toggleDressingPanel;

// --- Giy / çıkar ---
function wearDressingItem(cat, item) {
    const part = DRESSING_CATEGORIES[cat].part, a = dressingAvatar, color = item.colorHex || 'original';
    if (a.model === 'k4c' && isK4CFreeItem(cat, item.id)) {
        a.k4c = { ...(a.k4c || window.K4CAvatar.defaults(dressingIsFemale())), [part]: item.id };
        a[part] = (cat === 'tshirts' || cat === 'pants') ? null : 'none';
        if (cat !== 'hair') a[part + 'Color'] = 'original';
        if (cat === 'tshirts' || cat === 'pants' || cat === 'outfits') {
            a.outfit = a.costume = null;
        }
    } else if (cat === 'outfits') {
        // Takım hem üstü hem altı kaplar
        a.outfit = item.id;
        a.costume = item.id.startsWith('costume_') && item.id !== 'costume_invisibility' ? item.id : null;
        a.outfitColor = a.shirtColor = a.color = color;
        a.shirt = a.pants = null;
    } else if (cat === 'tshirts' || cat === 'pants') {
        const base = dressingDefaults();
        a.outfit = a.costume = null;
        a[part] = item.id;
        a[part + 'Color'] = color;
        if (cat === 'tshirts') a.color = color === 'original' ? item.id : color;
        if (a.model !== 'k4c') {
            if (!a.shirt) { a.shirt = a.color = base.shirt; a.shirtColor = 'original'; }
            if (!a.pants) { a.pants = base.pants; a.pantsColor = 'original'; }
        }
    } else if (cat === 'hair') {
        a.hair = item.id;
        if (color !== 'original') a.hairColor = color; // saç boyası yeni modelde de kalır
        if (a.model === 'k4c' && a.k4c) a.k4c = { ...a.k4c, hair: 'none' };
    } else {
        a[part] = item.id;
        if (cat !== 'watches') a[part + 'Color'] = color;
        if (a.model === 'k4c' && a.k4c && (cat === 'hats' || cat === 'shoes')) {
            a.k4c = { ...a.k4c, [part]: 'none' };
        }
    }
    renderDressingRoom();
}

function takeOffDressingItem(cat) {
    const part = DRESSING_CATEGORIES[cat].part, a = dressingAvatar;
    if (cat === 'outfits') {
        const base = dressingDefaults();
        a.outfit = a.costume = null;
        a.outfitColor = a.shirtColor = a.pantsColor = 'original';
        if (a.model !== 'k4c') {
            a.shirt = a.color = base.shirt;
            a.pants = base.pants;
        }
    } else if (a.model === 'k4c' && (cat === 'hats' || cat === 'hair' || cat === 'shoes')) {
        a[part] = 'none';
        if (cat !== 'hair') a[part + 'Color'] = 'original';
        a.k4c = { ...(a.k4c || window.K4CAvatar.defaults(dressingIsFemale())), [part]: 'none' };
    } else if (cat === 'tshirts' || cat === 'pants') {
        a[part] = a.model === 'k4c' ? null : dressingDefaults()[part];
        a[part + 'Color'] = 'original';
        if (cat === 'tshirts' && a.model !== 'k4c') a.color = a.shirt;
    } else {
        a[part] = 'none';
        if (cat !== 'watches' && cat !== 'hair') a[part + 'Color'] = 'original';
    }
    renderDressingRoom();
}

function randomizeDressingOutfit() {
    if (!dressingAvatar) return;
    const pick = (cat, filterFn) => {
        let list = dressingOwned(cat);
        if (filterFn) list = list.filter(filterFn);
        if (!list.length) return null;
        const cur = dressingWorn(cat);
        const diff = list.filter((it) => it.id !== cur);
        const pool = diff.length ? diff : list;
        return pool[Math.floor(Math.random() * pool.length)];
    };

    const a = dressingAvatar;
    const isK4C = a.model === 'k4c';
    if (isK4C && !a.k4c) a.k4c = window.K4CAvatar.defaults(dressingIsFemale());
    const setSlot = (cat, item) => {
        const part = DRESSING_CATEGORIES[cat].part;
        if (!item) {
            a[part] = (cat === 'tshirts' || cat === 'pants') ? null : 'none';
            if (cat !== 'watches' && cat !== 'hair') a[part + 'Color'] = 'original';
            if (isK4C && a.k4c && (cat === 'hats' || cat === 'hair' || cat === 'shoes')) a.k4c[part] = 'none';
            return;
        }
        const col = item.colorHex || 'original';
        if (isK4C && isK4CFreeItem(cat, item.id)) {
            a.k4c = { ...a.k4c, [part]: item.id };
            a[part] = (cat === 'tshirts' || cat === 'pants') ? null : 'none';
            if (cat !== 'hair') a[part + 'Color'] = 'original';
        } else {
            a[part] = item.id;
            if (cat === 'hair') { if (col !== 'original') a.hairColor = col; }
            else if (cat !== 'watches') a[part + 'Color'] = col;
            if (cat === 'tshirts') a.color = col === 'original' ? item.id : col;
            if (isK4C && a.k4c && (cat === 'hats' || cat === 'hair' || cat === 'shoes')) a.k4c[part] = 'none';
        }
    };

    const regularOutfits = dressingOwned('outfits').filter((it) => !it.id.startsWith('costume_'));
    const useOutfit = regularOutfits.length > 0 && Math.random() < 0.28;
    if (useOutfit) {
        const it = pick('outfits', (o) => !o.id.startsWith('costume_'));
        if (it) {
            const col = it.colorHex || 'original';
            a.outfit = it.id;
            a.costume = null;
            a.outfitColor = a.shirtColor = a.color = col;
            a.shirt = a.pants = null;
        }
    } else {
        const base = dressingDefaults();
        a.outfit = a.costume = null;
        const shirt = pick('tshirts'), pants = pick('pants');
        if (shirt) setSlot('tshirts', shirt);
        else if (!isK4C) { a.shirt = a.color = base.shirt; a.shirtColor = 'original'; }
        if (pants) setSlot('pants', pants);
        else if (!isK4C) { a.pants = base.pants; a.pantsColor = 'original'; }
    }

    const hair = pick('hair');
    if (hair) setSlot('hair', hair);
    const shoes = pick('shoes');
    if (shoes) setSlot('shoes', shoes);
    const hat = pick('hats');
    setSlot('hats', (hat && Math.random() < 0.35) ? hat : null);
    const face = pick('faces');
    setSlot('faces', (face && Math.random() < 0.35) ? face : null);
    const watch = pick('watches');
    setSlot('watches', (watch && Math.random() < 0.45) ? watch : null);

    const cv = dressingEl('dressingAvatarCanvas');
    if (cv) {
        cv.classList.remove('is-pop');
        void cv.offsetWidth;
        cv.classList.add('is-pop');
        setTimeout(() => cv.classList.remove('is-pop'), 200);
    }
    renderDressingRoom();
}
window.randomizeDressingOutfit = randomizeDressingOutfit;

// --- Karakter değiştirme ---
function switchDressingModel(modelId) {
    if (!dressingAvatar) return;
    const a = dressingAvatar, model = normalizeAvatarModel(modelId);
    if (a.model === model) return;
    const pick = () => Object.fromEntries(DRESSING_WEAR_KEYS.map((k) => [k, a[k]]));
    dressingWear[a.model] = JSON.parse(JSON.stringify(pick()));
    a.model = model;
    if (dressingWear[model]) Object.assign(a, dressingWear[model]);
    else if (model !== 'k4c') {
        // Yeni karaktere olmayan parçalar çıkar, üst ve alt başlangıç parçasına döner
        const base = dressingDefaults();
        for (const cat in DRESSING_CATEGORIES) {
            const part = DRESSING_CATEGORIES[cat].part, id = a[part];
            if (!id || id === 'none' || getDressingOwnedItems(cat, model).some((i) => i.id === id)) continue;
            a[part] = base[part] || (cat === 'outfits' ? null : cat === 'shoes' ? 'sneakers' : 'none');
            if (cat !== 'hair') a[part + 'Color'] = 'original';
        }
        if (!a.outfit) {
            a.shirt = a.shirt || base.shirt;
            a.pants = a.pants || base.pants;
            a.color = /^#/.test(a.shirtColor || '') ? a.shirtColor : a.shirt;
        }
    } else {
        if (window.K4CAvatar && !window.K4CAvatar.ready()) {
            window.K4CAvatar.load().then(() => {
                if (isDressingRoomOpen) syncDressingAvatarLoop();
            }).catch(() => {});
        }
    }
    if (model === 'classic_2' && typeof sanitizeAvatarForModel === 'function') {
        sanitizeAvatarForModel(a, model);
    }
    dressingDeleteId = '';
    renderDressingRoom();
}
window.switchDressingModel = switchDressingModel;

// --- Kombinler ---
const DRESSING_LOOK_PARTS = ['hat', 'hair', 'face', 'watch', 'shoes', 'outfit', 'shirt', 'pants'];
function dressingWithLook(look) {
    const a = { ...dressingAvatar };
    if (look.k4c) a.k4c = { ...look.k4c };
    const hasStoreFields = DRESSING_LOOK_PARTS.some((p) => p in look);
    if (!hasStoreFields && look.k4c) {
        // Eski salt-k4c kombin kayıtları için geriye dönük uyumluluk
        for (const p of DRESSING_LOOK_PARTS) {
            a[p] = ['outfit', 'shirt', 'pants'].includes(p) ? null : 'none';
            if (p !== 'watch' && p !== 'hair') a[p + 'Color'] = 'original';
        }
        a.costume = null;
        return a;
    }
    for (const p of DRESSING_LOOK_PARTS) {
        a[p] = look[p] || (['outfit', 'shirt', 'pants'].includes(p) ? null : 'none');
        if (p !== 'watch' && p !== 'hair') a[p + 'Color'] = look[p + 'Color'] || 'original';
    }
    if (look.hairColor) a.hairColor = look.hairColor;
    a.costume = a.outfit && a.outfit.startsWith('costume_') ? a.outfit : null;
    a.color = a.outfit ? a.outfitColor : (/^#/.test(a.shirtColor) ? a.shirtColor : a.shirt);
    return a;
}
function dressingWearsLook(look) {
    const a = dressingAvatar;
    if (look.k4c) {
        const k4cMatch = !a.costume && a.k4c && Object.keys(look.k4c).every((k) => (a.k4c[k] || 'none') === look.k4c[k]);
        if (!k4cMatch) return false;
        const hasStoreFields = DRESSING_LOOK_PARTS.some((p) => p in look);
        if (!hasStoreFields) return !a.outfit && !a.shirt && !a.pants;
    }
    const hex = (v) => (/^#/.test(v || '') ? v : 'original');
    return DRESSING_LOOK_PARTS.every((p) => {
        const v = a.outfit && (p === 'shirt' || p === 'pants') ? 'none' : (a[p] || 'none');
        if (v !== (look[p] || 'none')) return false;
        return ['watch', 'hair'].includes(p) || v === 'none' || hex(a[p + 'Color']) === hex(look[p + 'Color']) || hex(a[p + 'Color']) === v;
    });
}
function setDressingLooks(looks) {
    dressingLooks = looks && typeof looks === 'object' ? looks : {};
    if (isDressingRoomOpen && dressingPanel === 'looks') renderDressingPanel();
}
socket.on('loginSuccess', (data) => { if (data && data.looks) setDressingLooks(data.looks); });
socket.on('looksUpdate', (data) => {
    if (!data) return;
    setDressingLooks(data.looks);
    if (data.note && typeof showFloatingToast === 'function') showFloatingToast('⭐ ' + data.note);
});

// --- Kaydet ---
function saveAndApplyDressingOutfit() {
    if (!dressingAvatar) return;
    socket.emit('saveDressingOutfit', { avatar: dressingAvatar });
    if (dressingAvatar.outfit !== 'costume_invisibility') {
        dressingAvatar.invisibilityExpiresAt = 0;
        if (typeof players !== 'undefined' && players[myId]) players[myId].invisibilityExpiresAt = 0;
    }
    // Sunucu yanıtı gelene kadar yeni görünüm hemen çizilir; reddedilen parça wardrobeUpdate ile düzelir
    myAvatar = { ...myAvatar, ...dressingAvatar };
    window.previewAvatar = { ...myAvatar };
    if (typeof players !== 'undefined' && players[myId]) {
        Object.assign(players[myId], myAvatar);
        if (players[myId].avatar) Object.assign(players[myId].avatar, myAvatar);
    }
    if (typeof updateModelSelectorUI === 'function') updateModelSelectorUI();
    if (window.HudShell && typeof window.HudShell.refreshAvatarPortrait === 'function') window.HudShell.refreshAvatarPortrait();
    closeDressingRoomModal();
}
window.saveAndApplyDressingOutfit = saveAndApplyDressingOutfit;

// --- Olaylar ---
(function bindDressingRoom() {
    const panel = dressingEl('dressingPanel'), header = dressingEl('dressingHeader'), modal = dressingEl('dressingRoomModal');
    if (!panel || !header) return;
    const act = (e) => {
        const el = e.target.closest('[data-act]');
        if (!el) return;
        const looks = dressingLooks[dressingAvatar.model] || [];
        const look = looks.find((l) => l.id === el.dataset.id);
        const kind = el.dataset.act;
        if (kind !== 'look-del') dressingDeleteId = '';
        if (kind === 'wear') {
            const item = dressingOwned(dressingPanel)[+el.dataset.i];
            if (!item) return;
            if (dressingPanel === 'outfits' && dressingWorn('outfits') === item.id) takeOffDressingItem('outfits');
            else wearDressingItem(dressingPanel, item);
        } else if (kind === 'off') takeOffDressingItem(dressingPanel);
        else if (kind === 'look' && look) { Object.assign(dressingAvatar, dressingWithLook(look)); renderDressingRoom(); }
        else if (kind === 'look-save') socket.emit('saveLook', { avatar: dressingAvatar });
        else if (kind === 'look-del' && look) {
            if (dressingDeleteId === look.id) { dressingDeleteId = ''; socket.emit('deleteLook', { model: dressingAvatar.model, id: look.id }); }
            else { dressingDeleteId = look.id; renderDressingPanel(); }
        }
    };
    panel.addEventListener('click', act);
    panel.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.bz-dslot')) { e.preventDefault(); act(e); }
    });

    let from = null;
    header.addEventListener('pointerdown', (e) => {
        if (!dressingCanDrag() || e.button || e.target.closest('button')) return;
        from = { x: e.clientX - dressingShift.x, y: e.clientY - dressingShift.y };
        header.setPointerCapture(e.pointerId);
    });
    header.addEventListener('pointermove', (e) => {
        if (!from) return;
        const card = header.parentElement, limX = Math.max(0, (modal.clientWidth - card.offsetWidth) / 2), limY = Math.max(0, (modal.clientHeight - card.offsetHeight) / 2);
        dressingShift.x = Math.max(-limX, Math.min(limX, e.clientX - from.x));
        dressingShift.y = Math.max(-limY, Math.min(limY, e.clientY - from.y));
        moveDressingStage();
        if (dressingPanel) { panel.classList.toggle('sol', dressingSide() === 'sol'); panel.classList.toggle('sag', dressingSide() === 'sag'); }
    });
    const drop = () => { from = null; };
    header.addEventListener('pointerup', drop);
    header.addEventListener('pointercancel', drop);
    window.addEventListener('bazaar:layout', () => { if (isDressingRoomOpen) { dressingShift.x = dressingShift.y = 0; renderDressingRoom(); } });
})();
