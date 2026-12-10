# 🚀 SaipFuncs | Fizik & Matematik Simülasyonu

**SaipFuncs**, matematiksel fonksiyonları fiziksel bir ortamda simüle eden, interaktif bir öğrenme ve test platformudur. Kullanıcıların doğrusal ve karmaşık fonksiyonlar (parabol vb.) üzerinde bir nesnenin hareketini gözlemlemesine olanak tanır.

![Versiyon](https://img.shields.io/badge/version-1.2.0-blue)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

---

## 🛠 Öne Çıkan Özellikler

* **Dinamik Fonksiyon Motoru:**
    * **Sürükleme Modu:** $y = ax + b$ formülündeki parametreleri slider (kaydırıcı) ile anlık değiştirme.
    * **Yazma Modu:** $x^2$, $2x^2 - 3$, $\sin(x)$, $\sqrt{x}$ gibi fonksiyonları doğrudan metin olarak girme desteği.
    * Desteklenenler: `+ - * / ^`, örtük çarpma (`2x`, `2(x+1)`), `sin cos tan sqrt abs log exp pi e`.
    * Denklemler [mathjs](https://mathjs.org) ile güvenli şekilde okunur; yazılan metin JavaScript olarak çalıştırılmaz.
* **Gelişmiş Navigasyon (Map System):**
    * Mouse tekerleği ile **Zoom (Yakınlaşma/Uzaklaşma)**.
    * Basılı tutarak serbestçe **Pan (Kaydırma)** yapabilme.
    * Tek tıkla **⌖ Merkeze Dön** özelliği.
* **Gerçekçi Fizik Motoru:**
    * Yerçekimi, sürtünme ve eğim ivmelenmesi hesaplamaları.
    * Eğimli yüzeylerde (paraboller dahil) gerçekçi kayma ve salınım hareketi.
* **Oyunlaştırma:**
    * Özel tasarlanmış **Level Sistemi**.
    * **Sandbox Modu = Bölüm Tasarlayıcı:** Topu ve portalı yerleştir, sabit veya yukarı-aşağı hareket eden duvarlar ekle,
      bölümünü isimle kaydet ve "Dene" sekmesinde oyna. Tasarımlar tarayıcında saklanır (paylaşım yok).
    * Otomatik tekrar (Auto-Restart) seçeneği.
* **Modern UI/UX:**
    * Genişletilebilir/Daraltılabilir sol kontrol paneli.
    * Sayısal verileri elle girerken odak kaybında otomatik sıfırlama (Self-Healing Input).

---

## 🚀 Başlangıç

Projeyi yerel makinenizde çalıştırmak için:

1.  **Depoyu Klonlayın:**
    ```bash
    git clone https://github.com/M3hmeT1888/SAIPFUNCS-website.git
    ```
2.  **Bağımlılıkları Yükleyin:**
    ```bash
    npm install
    ```
3.  **Geliştirme Sunucusunu Başlatın:**
    ```bash
    npm run dev
    ```

### Diğer Komutlar

| Komut | Açıklama |
|---|---|
| `npm test` | Motor testlerini (parser, fizik, ilerleme) çalıştırır |
| `npm run lint` | ESLint ile kodu kontrol eder |
| `npm run build` | Yayın için `dist/` klasörüne derler |

---

## 🗂 Proje Yapısı

```
src/
├── engine/          # React'ten bağımsız, test edilen oyun motoru
│   ├── parser.js    #   Güvenli denklem okuyucu (mathjs)
│   ├── physics.js   #   Fizik adımı + ekran hızından bağımsız sabit zaman adımı
│   ├── customLevels.js# Oyuncunun kaydettiği bölümler (localStorage)
│   └── progress.js  #   Bölüm kilidi kaydı (sadece ileri gider)
├── game/
│   ├── levels.jsx       # Bölüm tasarımları (yeni bölüm = listeye bir nesne)
│   ├── EditorPanel.jsx  # Sandbox "Tasarla" paneli
│   ├── editorGeometry.js# Editör hesapları: ızgara, taşıma, boyutlandırma
│   ├── useSimulation.js # Oyun döngüsü, başlat/duraklat
│   ├── render.js        # Canvas çizimi
│   └── GameLayout.jsx   # Ortak yan panel + kontroller
└── pages/           # Sayfalar (ana menü, bölümler, sandbox, sonsuz mod...)
```

---

## 👨‍💻 Geliştirici
**Mehmet Çelik**
*Aselsan MTAL - Elektronik ve Savunma Elektroniği Öğrencisi*
*Rota Aerospace - Algoritma Geliştirici*

---
