# Sandbox Bölüm Tasarlama Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sandbox'ı, oyuncunun duvarlı (sabit/hareketli) kendi bölümünü tasarlayıp tarayıcıya kaydettiği ve oynadığı bir editöre çevirmek; easter egg'i kaldırmak.

**Architecture:** Tasarım verisi `levels.jsx` ile aynı şekilde bir bölüm nesnesi. Saf mantık (`customLevels.js`, `editorGeometry.js`) React'ten bağımsız ve testli. Mevcut `useSimulation` / `drawScene` küçük eklemelerle editör görselini çizer; Sandbox sayfası Tasarla/Dene sekmelerini yönetir.

**Tech Stack:** React 18, Vite 5, Tailwind 3, Vitest 2, Playwright (doğrulama).

**Spec:** `docs/superpowers/specs/2026-12-10-sandbox-level-editor-design.md`

## Global Constraints
- Fizik sabit: gravity 0.0002, friction 0.999, zoom 1.
- Izgara adımı 0.5; en küçük duvar 0.5×0.5; en fazla 20 duvar.
- Hareketli duvar: genlik 0.5–6, hız 0.2–3 (rad/sn); varsayılan genlik 2, hız 1.
- Yeni duvar: ekran ortasına (görünümün merkezine) ızgaraya oturmuş 2×2.
- localStorage anahtarları: `customLevels` (liste), `sandboxDraft` (taslak).
- Tüm arayüz metinleri Türkçe, mevcut neon temayla.
- Canvas olayları pointer events (`onPointerDown/Move/Up`) ile.

## Review Focus
- Duvar köşesi karşı köşenin ötesine sürüklenince duvar ters dönmemeli/kaybolmamalı → Task 3 `resizeObstacle` testi.
- Aynı isimle tekrar kaydetme yeni kopya değil, açık olan bölümü güncellemeli → Task 2 `saveCustomLevel` testi.
- Elle bozulmuş localStorage verisi (eksik alan, NaN, `null`) sayfayı çökertmemeli → Task 2 `bozuk kayıtlar atlanır` testi.
- Dene'deyken Tasarla'ya dönünce top başlangıç noktasına dönmeli, oyun durmalı → Task 5 e2e adımı.
- Input kutusuna yazarken Delete/Backspace duvarı silmemeli → Task 5 e2e adımı.

---

### Task 1: Easter egg'i kaldır

**Files:**
- Delete: `src/pages/extra.jsx`, `public/saipbulent.png`, `public/saipbulent.webp`
- Modify: `src/App.jsx` (`/extra` route + import), `src/pages/home.jsx` (sağ üst `+` butonu), `src/pages/sandbox.jsx` (footer: "Asukam..." + "BANA İNANMIYOR MUSUN?"), `README.md` ("🤫 Easter Egg" bölümü)

- [ ] **Step 1:** Yukarıdakileri sil/çıkar.
- [ ] **Step 2:** `grep -rniE "extra|saipbulent|asukam|inanm" src public README.md index.html` → çıktı yok.
- [ ] **Step 3:** `npm run lint && npm test && npm run build` → hepsi başarılı.
- [ ] **Step 4:** Commit: `Easter egg kaldırıldı`.

### Task 2: Özel bölüm kaydı (`customLevels.js`)

**Files:**
- Create: `src/engine/customLevels.js`, `src/engine/customLevels.test.js`

**Interfaces:**
- Produces:
  - `listCustomLevels(storage?) -> CustomLevel[]` (updatedAt'e göre yeniden eskiye)
  - `saveCustomLevel(level, storage?) -> CustomLevel` (id yoksa `crypto.randomUUID()` ile üretir; aynı id varsa günceller; updatedAt = Date.now())
  - `deleteCustomLevel(id, storage?) -> void`
  - `loadDraft(storage?) -> CustomLevel | null`, `saveDraft(level, storage?) -> void`
  - `sanitizeLevel(raw) -> CustomLevel | null` (sayılar sonlu değilse null; obstacle'larda x1<x2, y1<y2 değilse o obstacle atlanır; oscillate değerleri sınırlara kırpılır; en fazla 20 obstacle)
  - `CustomLevel = { id?, name, start:{x,y}, target:{x,y}, obstacles:[{x1,x2,y1,y2,oscillate?:{amplitude,speed}}], updatedAt? }`
  - `EMPTY_LEVEL` = `{ name: 'Yeni bölüm', start:{x:-5,y:5}, target:{x:5,y:-2}, obstacles: [] }`

- [ ] **Step 1: Failing tests** (`progress.test.js`'teki `memoryStorage` kalıbı):
  - `kaydedip listeler`: save → list uzunluğu 1, id string.
  - `aynı id güncellenir`: save → name değiştir, aynı id ile save → list uzunluğu 1, yeni isim.
  - `siler`: delete → list boş.
  - `bozuk kayıtlar atlanır`: storage'a `[null, {name:'a'}, {..geçerli..}, {..start.x: NaN..}]` JSON → list uzunluğu 1.
  - `oscillate kırpılır`: amplitude 99 → 6, speed 0 → 0.2.
  - `20'den fazla duvar kırpılır`: 25 obstacle → 20.
  - `storage hatası çökertmez`: throw eden storage → list `[]`, save throw etmez.
  - `taslak`: saveDraft → loadDraft eşit; boşta null.
- [ ] **Step 2:** `npx vitest run src/engine/customLevels.test.js` → FAIL (modül yok).
- [ ] **Step 3:** Implement. JSON parse/stringify, her şey try/catch, sanitize her okumada.
- [ ] **Step 4:** Test → PASS.
- [ ] **Step 5:** Commit.

### Task 3: Editör geometrisi (`editorGeometry.js`)

**Files:**
- Create: `src/game/editorGeometry.js`, `src/game/editorGeometry.test.js`

**Interfaces:**
- Produces:
  - `GRID = 0.5`, `MIN_SIZE = 0.5`, `MAX_OBSTACLES = 20`
  - `snap(v: number) -> number` (0.5'e yuvarlar)
  - `createObstacleAt(center:{x,y}) -> Obstacle` (merkez ızgaraya oturtulur, 2×2)
  - `moveObstacle(o, dx, dy) -> Obstacle` (yeni nesne; sonuç köşeler ızgarada)
  - `resizeObstacle(o, corner: 'nw'|'ne'|'sw'|'se', point:{x,y}) -> Obstacle` (sürüklenen köşe snap'lenir; karşı köşe sabit; karşı köşeye MIN_SIZE'dan fazla yaklaşamaz/geçemez)
  - `hitTest(point, { ball, target, obstacles, selectedIndex }, unitPx) -> { kind: 'handle', index, corner } | { kind: 'ball' } | { kind: 'target' } | { kind: 'obstacle', index } | { kind: 'none' }`
    - Öncelik: seçili duvarın köşe tutamacı (yarıçap 10px / unitPx) → top (0.6) → portal (0.55) → duvarlar (sondan başa: üstte çizilen önce) → none. Duvar isabeti taban konuma göre (salınım yok sayılır).

- [ ] **Step 1: Failing tests:**
  - `snap(1.26) === 1.5`, `snap(-0.74) === -0.5`.
  - `createObstacleAt({x:0.3,y:0.1})` → `{x1:-0.5,x2:1.5,y1:-1,y2:1}` (merkez (0.5, 0)'a oturur).
  - `moveObstacle({x1:0,x2:2,y1:0,y2:2}, 0.3, 1.2)` → `{x1:0.5,x2:2.5,y1:1,y2:3}`.
  - `resizeObstacle({x1:0,x2:2,y1:0,y2:2}, 'se', {x:3.1,y:-1.2})` → `{x1:0,x2:3,y1:-1,y2:2}`.
  - `resizeObstacle(... 'se', {x:-5,y:10})` → `{x1:0,x2:0.5,y1:1.5,y2:2}` (ters dönmez, min boyut).
  - `resizeObstacle` oscillate alanını korur.
  - hitTest: top ile duvar üst üste → `ball`; seçili duvar köşesi → `handle`; iki duvar üst üste → son indeks; boş → `none`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement (saf fonksiyonlar, girdiyi değiştirmez).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit.

### Task 4: Çizim ve simülasyon eklentileri

**Files:**
- Modify: `src/game/render.js`, `src/game/useSimulation.js`

**Interfaces:**
- Consumes: Task 3 sabitleri yok; sadece `obstacleOffset` (mevcut).
- Produces:
  - `drawScene(ctx, vp, {..., editor?: { selectedIndex: number|null } })` — `editor` verilince: duvarlar salınımsız (offset 0) çizilir; hareketli duvarların salınım aralığı (`y1-amp` … `y2+amp`) soluk kesik çizgiyle; seçili duvar beyaz kenarlık + 4 köşede 8px kare tutamaç.
  - `useSimulation({..., editor })` — `editor` live ref üzerinden `drawScene`'e geçer; ayrıca dönüş değerine `setLevelPositions({start, target})` eklenmez (mevcut `placeBall/placeTarget` kullanılır).

- [ ] **Step 1:** render.js'e editör çizimini ekle; obstacle çizimini `offsetFn` parametresiyle editörde 0 yap.
- [ ] **Step 2:** useSimulation: `editor` seçeneğini `live`'a ekle ve `drawScene`'e ilet.
- [ ] **Step 3:** `npm run lint && npm test` → başarılı (mevcut 21+ test bozulmaz).
- [ ] **Step 4:** Commit.

### Task 5: Sandbox sayfası — Tasarla / Dene

**Files:**
- Modify: `src/pages/sandbox.jsx`
- Create: `src/game/EditorPanel.jsx` (Tasarla sekmesinin yan panel içeriği)

**Interfaces:**
- Consumes: Task 2 tüm fonksiyonlar, Task 3 tüm fonksiyonlar, Task 4 `editor` seçeneği, mevcut `useSimulation`, `EquationInput`, `PlayControls`, `GameLayout`.
- Produces: `EditorPanel({ design, selected, onAddWall, onDelete, onToggleMoving, onOscChange, onNameChange, onSave, onNew, onOpen, onRemove, savedLevels })`.

Davranış:
- State: `tab: 'design'|'play'` (varsayılan design), `design: CustomLevel` (ilk değer `loadDraft() ?? EMPTY_LEVEL`), `selectedIndex`, `savedLevels`.
- `design` her değişince `saveDraft(design)`; `useSimulation` `level`'ı `{...design, zoom:1, gravity:0.0002, friction:0.999}`.
- Pan/zoom ve "Merkeze Dön" her iki sekmede (mevcut sandbox davranışı korunur).
- Tab değişince `sim.reset()`; design sekmesine geçince `placeBall(design.start)`, `placeTarget(design.target)`.
- Pointer: design sekmesinde `hitTest` sonucuna göre `drag = {kind, index, corner, startPoint, original}`; move → `moveObstacle/resizeObstacle` ya da top/portal `snap` ile yerleştirilir ve `design.start/target` güncellenir; `none` → pan. Play sekmesinde sadece pan. `setPointerCapture` ile.
- Delete/Backspace: `e.target` input/textarea değilse ve design sekmesindeyse seçili duvarı siler.
- KAYDET: `saveCustomLevel(design)` → dönen id'yi design'a yaz, listeyi yenile, 2 sn "KAYDEDİLDİ" mesajı. YENİ: `EMPTY_LEVEL`, seçim null. Listeden aç: design = o bölüm. Sil: `window.confirm` sonrası.
- `+ Duvar Ekle` MAX_OBSTACLES'a ulaşınca disabled + "En fazla 20 duvar".
- Dene sekmesi: mevcut Sürükleme/Yazma + PlayControls + kazanınca "PORTALA GİRDİ!".

- [ ] **Step 1:** EditorPanel.jsx'i yaz.
- [ ] **Step 2:** sandbox.jsx'i sekmeler + pointer mantığıyla yeniden yaz.
- [ ] **Step 3:** `npm run lint && npm test && npm run build` → başarılı.
- [ ] **Step 4: E2E (Playwright, scratchpad script, `vite preview`):**
  - Duvar ekle → canvas'ta duvar var; köşeden sürükle → boyut değişti.
  - İsim yaz, KAYDET → sayfayı yenile → listede görünür; aç → duvar yerinde.
  - Duvarı hareketli yap → Dene → BAŞLAT; topu duvara düşecek şekilde konumla (`y = 0`, duvar topun altında) → top sıfırlanır (status idle).
  - Dene'de BAŞLAT sonra Tasarla'ya dön → oyun durur, top start'ta.
  - İsim kutusunda Backspace → duvar sayısı değişmez.
  - Konsol hatası yok; Tasarla ve Dene ekran görüntüsü.
- [ ] **Step 5:** README Sandbox özelliklerini güncelle; commit; push.
