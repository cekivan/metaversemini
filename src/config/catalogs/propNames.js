// src/config/catalogs/propNames.js - Merkezi El Eşyası (Prop) Görünen Ad Kataloğu
const PROP_NAMES = {
    'baglama': 'Oyma Dut Bağlama',
    'gitar': 'Akustik Gitar',
    'sirtcantasi': 'Gezgin Sırt Çantası',
    'nargile': 'Tüten Nargile',
    'cay': 'İnce Belli Çay',
    'oralet': 'Sıcak Kıraathane Oraleti',
    'kahve': 'Közde Türk Kahvesi',
    'balon': 'Uçan Kırmızı Balon',
    'gazoz': 'Nostaljik Şişe Gazoz',
    'tespih': 'Oltu Taşı Tespih',
    'tespih2': 'Çift Katmanlı Tespih',
    'olta': 'Balıkçı Oltası',
    'asagold': 'Altın Başlıklı Asa',
    'kupa': 'Şampiyonluk Kupası',
    'kilic': 'Orta Çağ Kılıcı',
    'oyuncak_araba': 'Küçük Oyuncak Araba',
    'sigara': 'Tüten Sigara',
    'k2_energy_drink': 'K2 Buzlu Enerji İçeceği',
    'k2_skateboard': 'K2 Grafiti Sokak Kaykayı',
    'zeus_yildirimi': "Zeus'un İlahi Yıldırımı"
};

function getPropDisplayName(propId) {
    if (!propId) return '';
    const cleanId = String(propId).replace('props_', '');
    if (PROP_NAMES[cleanId]) return PROP_NAMES[cleanId];
    return cleanId.replace(/^k2_/, 'K2 ').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

module.exports = {
    PROP_NAMES,
    getPropDisplayName
};
