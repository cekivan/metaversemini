// src/config/profilePanels.js — Profil penceresi panelleri ve elmas fiyatları (0 = ücretsiz)
// Renkler istemcide: public/js/bazaar/bazaarProfile.js. Liste iki yerde aynı olmalı (tests/profilePanels.test.js denetler).
const PROFILE_PANELS = {
    beyaz: { name: 'Beyaz', price: 0 },
    koyu: { name: 'Koyu', price: 0 },
    gun: { name: 'Gün Batımı', price: 10 },
    zumrut: { name: 'Zümrüt Saray', price: 10 }
};
const DEFAULT_PANEL = 'beyaz';

const isPanel = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PROFILE_PANELS, id);
const ownedPanels = (userData) => (Array.isArray(userData && userData.profilePanels) ? userData.profilePanels : []).filter(isPanel);
const ownsPanel = (userData, id) => isPanel(id) && (PROFILE_PANELS[id].price === 0 || ownedPanels(userData).includes(id));
// Listeden kalkan ya da sahip olunmayan panel varsayılana döner
const panelOf = (userData) => (userData && ownsPanel(userData, userData.profilePanel) ? userData.profilePanel : DEFAULT_PANEL);

module.exports = { PROFILE_PANELS, DEFAULT_PANEL, isPanel, ownedPanels, ownsPanel, panelOf };
