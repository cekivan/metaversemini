// scripts/start-local-server.js - Canlı MongoDB'ye BAĞLANMADAN yerel data.json ile sunucuyu başlatır.
// Kullanım: npm run start:local
//   - MongoDB KAPALI (canlı veritabanına asla dokunmaz).
//   - Doğrudan kök klasördeki yerel data.json dosyasını (yasin, maltoroz, Elyesa vb.) kullanır.
//   - Port: LOCAL_PORT veya PORT (varsayılan 3000).
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const dataFile = path.join(ROOT, 'data.json');

if (!fs.existsSync(dataFile)) {
    console.error(`❌ Yerel veri dosyası bulunamadı: ${dataFile}`);
    process.exit(1);
}

process.env.USE_MONGODB = 'false';
process.env.MONGO_URI = 'off';
process.env.DATA_FILE = dataFile;
process.env.PORT = process.env.LOCAL_PORT || process.env.PORT || '3000';

console.log(`🏠 [YEREL SUNUCU]: MongoDB KAPALI, yerel veri dosyası ${dataFile}, port ${process.env.PORT}`);

require(path.join(ROOT, 'server.js'));
