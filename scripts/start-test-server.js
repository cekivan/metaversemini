// scripts/start-test-server.js - Regresyon/E2E testleri için CANLI VERİTABANINA DOKUNMAYAN sunucu.
// Kullanım:  npm run start:test
//   - Varsayılan: MongoDB kapalı, veri test-data/data.json (gitignore'da; her başlatmada sıfırlanır).
//   - Ayrı bir test veritabanı istenirse: .env'e MONGO_URI_TEST=... ekleyin (canlı MONGO_URI ile aynı olamaz).
//   - TEST_KEEP_DATA=true ise test-data/data.json sıfırlanmaz.
//   - Port: TEST_PORT (varsayılan 3000; scratch/ betikleri localhost:3000 bekler).
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
// .env'i yalnızca okumak için ayrıştır; process.env'e yazma (canlı MONGO_URI sızmasın)
let fileEnv = {};
try { fileEnv = require('dotenv').parse(fs.readFileSync(path.join(ROOT, '.env'))); } catch (_) { }
const liveUri = process.env.MONGO_URI || fileEnv.MONGO_URI || '';
const testUri = process.env.MONGO_URI_TEST || fileEnv.MONGO_URI_TEST || '';

if (testUri) {
    if (liveUri && testUri.trim() === liveUri.trim()) {
        console.error('❌ MONGO_URI_TEST canlı MONGO_URI ile aynı. Test sunucusu başlatılmadı.');
        process.exit(1);
    }
    process.env.USE_MONGODB = 'true';
    process.env.MONGO_URI = testUri;
    console.log('🧪 [TEST SUNUCUSU]: Ayrı test veritabanı kullanılıyor (MONGO_URI_TEST).');
} else {
    process.env.USE_MONGODB = 'false';
    process.env.MONGO_URI = 'off';
    console.log('🧪 [TEST SUNUCUSU]: MongoDB KAPALI, yalnızca test-data/data.json.');
}

const dataDir = path.join(ROOT, 'test-data');
const dataFile = path.join(dataDir, 'data.json');
fs.mkdirSync(dataDir, { recursive: true });
if (process.env.TEST_KEEP_DATA !== 'true' || !fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ users: {} }, null, 2));
}
process.env.DATA_FILE = dataFile;
process.env.PORT = process.env.TEST_PORT || '3000';
console.log(`🧪 [TEST SUNUCUSU]: Veri dosyası ${dataFile}, port ${process.env.PORT}`);

require(path.join(ROOT, 'server.js'));
