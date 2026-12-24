# metaversemini — Claude Code notları

Kullanıcıyla Türkçe konuş.

## Proje
- Node.js + Express 5 + Socket.io ile çok oyunculu 2D metaverse. Giriş noktası `server.js`; sunucu kodu `src/` (handlers, coordinators, engines); istemci `public/js/`.
- Ana veri kaynağı MongoDB (`.env` içindeki `MONGO_URI`). `data.json` yerel bir kopyadır: sunucu açılırken MongoDB'deki kullanıcıları yükleyip `data.json`'a geri yazar. Kullanıcı silme/değiştirme işleri MongoDB'de yapılmalı; yalnızca `data.json`'ı değiştirmek kalıcı olmaz.
- Canlı ortam Render (kod yorumlarına göre, proxy arkasında).

## Kalıcı kararlar (kullanıcı verdi, değiştirme)
- Modlar para ve elmas düzenleyebilir; admin ile aynı yetki. İstisna: modlar admin hesaplarının bakiyesini değiştiremez (24.11.2026 kararı).
- Yetki yalnızca MongoDB'deki `role` alanından okunur (`admin` | `mod` | `user`); kullanıcı adı listesi yok. Elyesa moddur.
- Para aktarımı (`sendMoney`, `sendStageTip`, `giftPropItem`) için en az level 3 gerekir; hesap yaşı koşulu yok.
- Bahisli masa oyunları (`bet > 0`: masa açma, katılma, koltuk devralma) için en az level 2 gerekir; ücretsiz masalar (`bet === 0`) tüm seviyelere açıktır (03.12.2026 kararı).
- IP adresleri kalıcı olarak kaydedilmez (`knownIps` yok). IP yalnızca bellek içi giriş/kayıt hız limiti için kullanılır.
- Şifresiz (legacy) hesaplar giriş yapamaz.

## Çalışma kuralları
- Veritabanından veri silmeden ya da toplu değiştirmeden önce yedek al (`mongodump`) ve kullanıcıdan onay iste.
- Testler canlı MongoDB'ye bağlanmamalı; ayrı bir test veritabanı kullan. Birim testleri: `npm test`. Sunucuya bağlanan testler için sunucuyu `npm run start:test` ile başlat (MongoDB kapalı, `test-data/data.json`), asla `npm start` ile değil. Proje modüllerini require eden geçici betiklerde `DATA_FILE`'ı geçici dosyaya ayarla (yoksa çıkışta gerçek data.json yeniden yazılır).
- Önceki değişiklikler Antigravity ile yapıldı ve özetleri iki kez kodla uyuşmadı. "Yapıldı" denen her şeyi koddan ve testle doğrula.
- Şifre, token ya da `.env` içeriğini dosyalara veya notlara yazma.

## Devam eden iş
Güvenlik incelemesinin durumu ve bekleyen maddeler `DEVIR_NOTU.md` dosyasında. Oturuma başlarken oku.
