// src/databaseGate.js - Veritabanı hazır olana kadar girişleri kapalı tutar ve bağlanmayı yeniden dener.
// Eskiden ilk bağlantı kurulamazsa oyun veritabanı olmadan açılıyor, o sıradaki kazançlar kaybolabiliyordu.
const NOT_READY_MESSAGE = '🔧 Sunucu hazırlanıyor, birkaç saniye sonra tekrar dene.';
const RETRY_MS = 5000;

let ready = true; // Veritabanı kullanılmıyorsa (yerel/test) giriş hep açıktır; connectUntilReady başlayınca kapanır

let inUse = false; // Oyun veritabanıyla mı çalışıyor (yerel/test modunda false kalır)

function isReady() { return ready; }
function isInUse() { return inUse; }
function markReady() { ready = true; }

// connect() başarılıysa true döner; false dönerse ya da hata atarsa RETRY_MS sonra yeniden denenir
async function connectUntilReady(connect, { retryMs = RETRY_MS, onRetry = () => { } } = {}) {
    inUse = true;
    ready = false;
    for (let attempt = 1; ; attempt++) {
        let error = null;
        try {
            if (await connect()) { markReady(); return attempt; }
        } catch (err) {
            error = err;
        }
        onRetry(attempt, error);
        await new Promise(resolve => setTimeout(resolve, retryMs));
    }
}

module.exports = { NOT_READY_MESSAGE, RETRY_MS, isReady, isInUse, markReady, connectUntilReady };
