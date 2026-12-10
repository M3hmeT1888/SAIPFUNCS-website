# Sandbox: Bölüm Tasarlama + Easter Egg Kaldırma — Tasarım

## Amaç
Oyuncu Sandbox'ta kendi bölümünü kurup kendisi oynayarak eğlensin. Paylaşım yok; her şey tarayıcıda kalır.
Aynı turda easter egg tamamen kaldırılır. Mobil uyum bundan sonraki ayrı iş.

## Hedefler
- Topu ve portalı sürükleyerek yerleştirme (mevcut).
- Duvar ekleme, taşıma, köşeden boyutlandırma, silme.
- Seçili duvarı "hareketli" yapma (yukarı-aşağı salınım: genlik + hız).
- Tasarımı isimle kaydetme; "Bölümlerim" listesinden açma / silme.
- "Dene" sekmesinde bölümü denklemle (yazma veya kaydırıcı modu) oynama.

## Hedef dışı
- Link ile paylaşma, sunucu, topluluk bölümleri.
- Yerçekimi/sürtünme ayarı (sabit: 0.0002 / 0.999).
- Ölümcül zemin, eğik/yuvarlak engel gibi yeni engel türleri.
- Mobil düzen (sonraki iş). Ancak fare olayları pointer events ile yazılır ki mobilde dokunma kolay eklensin.

## Yaklaşımlar
- **A) Mevcut /sandbox'ı genişlet — SEÇİLDİ.** Motor (`useSimulation`, `stepBall`, `drawScene`) hiç değişmeden tasarlanan bölümü oynatır; bölüm verisi `levels.jsx`'teki yapıyla aynı.
- B) Ayrı /editor sayfası — reddedildi: Sandbox ile kod tekrarı geri gelir.

## Tasarım

### Veri
```js
{ id, name, start:{x,y}, target:{x,y},
  obstacles: [{ x1, x2, y1, y2, oscillate?: { amplitude, speed } }],
  updatedAt }
```
- `src/engine/customLevels.js`: localStorage `customLevels` anahtarında liste; `list / save / remove / load`.
  Bozuk veriyi atlar, storage hatasında çökmez (progress.js gibi).
- Kaydedilmemiş çalışma `sandboxDraft` anahtarında otomatik tutulur; sayfa yenilenince kaybolmaz.

### Ekran
- Yan panel üstünde **TASARLA / DENE** sekmeleri.
- **Tasarla:** `+ Duvar Ekle` (ekran ortasına 2×2 duvar), seçili duvar için `Hareketli` anahtarı + genlik (0.5–6) ve hız (0.2–3) kaydırıcıları, `Seçileni Sil` (Delete tuşu da siler), isim kutusu, `KAYDET`, `YENİ`, `Bölümlerim` listesi (aç / sil).
- **Dene:** mevcut Sürükleme/Yazma modları ve BAŞLAT kontrolleri. Bu sekmede hiçbir şey sürüklenemez; sadece pan/zoom.
- Pan/zoom ve "Merkeze Dön" her iki sekmede.

### Canvas etkileşimi (Tasarla)
- Öncelik: köşe tutamacı → top → portal → duvar gövdesi → boş alan (pan).
- Seçili duvar beyaz kenarlık + 4 köşe tutamacıyla gösterilir.
- Hareketler 0.5 birimlik ızgaraya oturur (matematiksel çözümü kolaylaştırır). En küçük duvar 0.5×0.5.
- Hareketli duvar Tasarla'da sabit (taban konumu) + salınım aralığı soluk kesik çizgiyle; Dene'de canlı hareket.
- En fazla 20 duvar.

### Easter egg kaldırma
`/extra` route + `extra.jsx`, ana sayfa `+` butonu, Sandbox "BANA İNANMIYOR MUSUN?" butonu ve "Asukam..." yazısı,
`public/saipbulent.*`, README "Easter Egg" bölümü silinir.

### Test
- `customLevels`: kaydet/listele/sil, bozuk veri, storage hatası.
- Editör geometrisi (`src/game/editorGeometry.js`): ızgaraya oturtma, köşeden boyutlandırma (ters çevirme ve min boyut), isabet testi öncelikleri.
- Uçtan uca: duvar ekle → kaydet → yenile → listeden aç → Dene'de duvara çarpınca top sıfırlanır.

## Kurucuya bırakılanlar
Renk tonları, buton yerleşiminin ayrıntıları, ikonlar — mevcut neon temayla tutarlı olmak şartıyla.
