// src/config/avatarModels.js — Karakter modelleri, K4C'nin kendi parçaları ve kayıtlı kombin kuralları
// K4C deneme aşamasında: parçaları ücretsizdir ve 1./2. karakterin kıyafetlerinden ayrı (avatar.k4c) saklanır.
// Liste istemcideki public/js/renderers/k4c/k4cBridge.js ile aynı olmalı (tests/avatarLooks.test.js denetler).
const K4C_PARTS = {
    hair: ['hair_fade_quiff', 'hair_wolf_messy', 'hair_long_waves', 'k4c_hair_swoop', 'k4c_hair_bob', 'k4c_hair_pony'],
    hat: ['k4c_hat_beanie'],
    shirt: ['tee_street_04', 'hoodie_urban', 'crop_sport', 'shirt_classic', 'jacket_bomber'],
    pants: ['pants_cargo', 'jeans_classic', 'shorts_street', 'skirt_pleated'],
    shoes: ['sneaker_street', 'sneaker_runner', 'boot_urban']
};
const K4C_OPTIONAL = new Set(['hair', 'hat', 'shoes']);
const MAX_LOOKS = 9;

function normalizeModel(model) {
    if (model === 'karakter_2' || model === 'character_2') return 'karakter_2';
    return model === 'k4c' ? 'k4c' : 'classic_2';
}

function defaultK4C(isFemale) {
    return isFemale
        ? { hair: 'hair_long_waves', hat: 'none', shirt: 'shirt_classic', pants: 'skirt_pleated', shoes: 'boot_urban' }
        : { hair: 'hair_fade_quiff', hat: 'none', shirt: 'tee_street_04', pants: 'pants_cargo', shoes: 'sneaker_street' };
}

// Listede olmayan her değer mevcut parçaya, o da yoksa başlangıç parçasına döner
function cleanK4C(parts, current, isFemale) {
    const req = (parts && typeof parts === 'object') ? parts : {};
    const cur = (current && typeof current === 'object') ? current : {};
    const base = defaultK4C(isFemale);
    const out = {};
    for (const slot of Object.keys(K4C_PARTS)) {
        const ok = (v) => K4C_PARTS[slot].includes(v) || (v === 'none' && K4C_OPTIONAL.has(slot));
        out[slot] = ok(req[slot]) ? req[slot] : (ok(cur[slot]) ? cur[slot] : base[slot]);
    }
    return out;
}

// Eski üç "Set" kaydı ilk açılışta kombin olarak görünür; kayıtların kendisi silinmez
function looksOf(userData) {
    if (userData.looks && typeof userData.looks === 'object') return userData.looks;
    const looks = {};
    const sets = (userData.skinSets && typeof userData.skinSets === 'object') ? userData.skinSets : {};
    for (const slot of ['1', '2', '3']) {
        const s = sets[slot];
        if (!s || !s.isSaved) continue;
        const model = normalizeModel(s.model);
        const look = { id: 'set' + slot };
        for (const f of ['hat', 'hair', 'face', 'watch', 'shoes']) look[f] = s[f] || 'none';
        look.outfit = s.outfit || null;
        look.shirt = s.outfit ? null : (s.shirt || null);
        look.pants = s.outfit ? null : (s.pants || null);
        (looks[model] = looks[model] || []).push(look);
    }
    return looks;
}

module.exports = { K4C_PARTS, MAX_LOOKS, normalizeModel, defaultK4C, cleanK4C, looksOf };
