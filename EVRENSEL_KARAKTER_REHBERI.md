# Evrensel Karakter & Kıyafet Mimarisi Rehberi (`UniversalRigV2`)

Bu rehber, oyuna gelecekte ekleyeceğin her yeni karakter modelinin (**K5, K6, chibi, uzun, stilize vb.**) tek tek kıyafet çizmeye gerek kalmadan oyundaki **tüm kıyafet, elbise, takım elbise, saç, şapka, İSG bareti, Optika gözlüğü, sakal, saat, renk boyası ve 30+ el eşyasıyla** anında %100 uyumlu çalışması için izlenecek standart sözleşmeyi anlatır.

---

## 1. 5 Bağımsız Evrensel Motor (`public/js/renderers/wardrobe/`)

| Motor Dosyası | Sorumluluğu | Gereken Sözleşme |
|---|---|---|
| `garmentCatalog.js` + `garmentEngine.js` | Tüm üstler, altlar, 26 takım/elbise (`resolveOutfit`), 4 İSG reflektör yeleği, 16 ayakkabı + renk boyama | `bodyRig` (`bones`, `body`, `style`) |
| `hairCatalog.js` + `hairEngine.js` | Tüm 26 saç modeli (topuz, ikili kuyruk, başörtüsü, alevli saç dahil) + 16 berber boyası | `headRig` (`head`, `style`) |
| `hatEngine.js` | Tüm 17 şapka/taç/kulaklık + 6 EN 397 İSG güvenlik bareti + renk boyama | `headRig` (`head`, `style`) |
| `faceAccessoryEngine.js` | 9 Optika/gardırop gözlüğü, sakal/bıyık/peçe, yüz efektleri + renk boyama | `headRig` (`head.face`) |
| `socketAttachmentEngine.js` | 30+ el eşyası (`heldItemsRenderer.js`), sırt çantası, sokak kaykayı, 4 kol saati | `sockets` (`handNear`, `wristNear`, `backPack`) |

---

## 2. Yeni Bir Karakter (Örn. K5) Nasıl Bağlanır? (~40 Satır)

Yeni karakter renderer’ın **sadece kendi çıplak gövdesini, yüzünü ve animasyonunu** çizer. Kıyafetleri otomatik giymek için yalnızca şu **3 standart nesneyi** üretip motorları çağırır:

### A) Gövde Sözleşmesi (`bodyRig`)
```js
const bodyRig = {
    view,       // 'front' | 'frontDiag' | 'side' | 'backDiag' | 'back'
    isLeft,     // sola bakarken aynalanıyorsa true (yazı/baskı ters dönmez)
    female, sit, floor,
    bones: {
        legs: { far: { hip, knee, ankle, lift, footA, soleShow }, near: { ... } },
        arms: { far: { sh, elbow, hand }, near: { ... } }
    },
    body: {
        sy, hy, wy, bx, thighLen, shinLen, footScale,
        torsoDims: { cx, nx, nb, sL, sR, wL, wR, hL, hR, lobes },
        torsoPath: (ctx) => { /* gövde dış hattı */ },
        legW: { tw0, tw1, sw0, sw1 },
        armW: { cap, uw0, uw1, fw0, fw1 }
    },
    style: { shade, cel, celN, lineWidth: 0.75 }
};
```
Çizim sırası içinde (örnek: `karakter4cRenderer.js`):
- Bacak üstüne: `GarmentEngine.drawLegBottom(ctx, bodyRig, leg, bottomItem, isFar)` + `GarmentEngine.drawShoe(...)`
- Gövde üstüne: `GarmentEngine.drawPelvisBottom(...)` + `GarmentEngine.drawTorsoTop(...)`
- Kol üstüne: `GarmentEngine.drawArmSleeve(...)` + `GarmentEngine.drawShoulderBlend(...)`

### B) Kafa Sözleşmesi (`headRig`)
```js
const headRig = {
    head: {
        rx, ry, botY, cx, sway, view, female,
        hasHat: !!p.hat,
        headPath: (ctx) => { /* kafa dış hattı */ },
        face: { // 'front' | 'frontDiag' | 'side' için:
            eyes: [{ x, y, s, side }, ...],
            mouth: { x, y, s },
            nose: { x, y },
            blush: [{ x, y, s }, ...]
        }
    },
    style: { shade, cel, celN, lineWidth: 0.75 }
};
```
Kafa çizimi içinde:
1. Arka saç: `HairEngine.drawHair(ctx, headRig, hairItem, 'back')` (gövde arkasında)
2. Kafa tabanı + göz/ağız + `FaceAccessoryEngine.draw(ctx, headRig, faceItem, 'skin')` (kırpılmış) + `'chin'`
3. Saç kütlesi: `HairEngine.drawHair(ctx, headRig, hairItem, 'over')`
4. Kaşlar + gözlük/peçe: `FaceAccessoryEngine.draw(ctx, headRig, faceItem, 'over')`
5. Şapka/baret: `HatEngine.draw(ctx, headRig, hatItem)`

### C) Dünya-Uzayı Soketleri (`sockets` / `P.anchors`)
Renderer her karede aynalanmamış dünya koordinatlarını döndürür ve `p._lastAnchors = sockets` olarak yazar:
```js
const sockets = {
    headTop, headCenter, nameTag, neck, backPack,
    handNear, wristNear, handFar, footNear, footFar
};
```
- Gövdeden önce: `SocketAttachmentEngine.drawUnder(ctx, x, y, p, prevSockets, facing, isPreview, isMoving, isSitting, modelId)`
- Gövdeden sonra: `SocketAttachmentEngine.drawOver(ctx, x, y, p, sockets, facing, isPreview, modelId)`
- İsim etiketi (`nameTag`) ve Anonim Maske (`headCenter`) `avatarRenderer.js` tarafından `p._lastAnchors` üzerinden otomatik hizalanır!

---

## 3. Yeni Bir Kıyafet / Saç / Şapka Eklemek

Yeni bir ürün eklerken **hiçbir karakter dosyasına dokunulmaz**:
1. `WARDROBE_CATALOG` (`public/js/wardrobe.js`) ve fiyat listesine (`public/js/economyPrices.js`) eklenir.
2. Yalnızca ilgili evrensel kataloğa **1 satırlık oransal tarif** girilir:
   - Üst/Alt/Takım/Ayakkabı → `public/js/renderers/wardrobe/garmentCatalog.js`
   - Saç → `public/js/renderers/wardrobe/hairCatalog.js`
   - Şapka/Baret → `public/js/renderers/wardrobe/hatEngine.js`
   - Gözlük/Yüz → `public/js/renderers/wardrobe/faceAccessoryEngine.js`
3. O ürün **K4C ve gelecekteki K5, K6... tüm karakterlerde** 8 açıda ve 11 renk boyasıyla anında çalışır!
