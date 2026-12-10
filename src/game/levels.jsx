// Bölüm tasarımları. Yeni bölüm eklemek için bu listeye bir nesne eklemek yeterli.
const Ex = ({ children }) => <strong className="text-purple-300">{children}</strong>;

export const LEVELS = [
  {
    id: 1,
    name: 'BAŞLANGIÇ',
    start: { x: -7, y: 4 },
    target: { x: 7, y: -3 },
    zoom: 1.1,
    gravity: 0.0002,
    friction: 0.999,
    obstacles: [],
    placeholder: 'Örn: -0.5x',
    hint: (
      <>
        * Topu portala ulaştırmak için doğru matematiksel denklemi yaz.<br />
        * İpucu: Aşağı doğru bir eğim için negatif sayılar kullan (Örn: <Ex>-0.5x</Ex>).
      </>
    ),
  },
  {
    id: 2,
    name: 'İŞLER KIZIŞIYOR',
    start: { x: -8, y: 6 },
    target: { x: 5, y: -4 },
    zoom: 1.1,
    gravity: 0.0002,
    friction: 0.999,
    obstacles: [],
    placeholder: 'Örn: -x + 2',
    hint: (
      <>
        * Doğrudan orijinden geçmeyen doğrular için + veya - eklemeleri yapman gerekebilir.<br />
        * İpucu: <Ex>-x - 1</Ex> veya daha karmaşık bir formül deneyebilirsin.
      </>
    ),
  },
  {
    id: 3,
    name: 'DOĞRU ZAMAN doğru adam',
    start: { x: -10, y: 10 },
    target: { x: 10, y: -5 },
    zoom: 0.8,
    gravity: 0.0001,
    friction: 1,
    // Yukarı-aşağı salınan lazer kapısı (eski kodda kare başına 0.02 → 60Hz'de 1.2 rad/sn).
    obstacles: [{ x1: -2, x2: 2, y1: -5, y2: 5, oscillate: { amplitude: 3, speed: 1.2 } }],
    placeholder: '-0.1*x^2 + 4',
    startLabel: 'ATEŞLE!',
    story:
      '"Dikkat! Ortadaki lazer kapısı yukarı-aşağı hareket ediyor. Sadece denklemi çözmek yetmez, topu doğru saniyede ateşlemelisin!"',
  },
  {
    id: 4,
    name: 'ATEŞTEN GÖMLEK',
    start: { x: -8, y: 8 },
    target: { x: 8, y: 4 },
    zoom: 0.8,
    gravity: 0.0001,
    friction: 1,
    obstacles: [{ x1: -2, x2: 2, y1: 3, y2: Infinity }],
    placeholder: 'Örn: 0.1x^2',
    hint: (
      <>
        * Kırmızı lazer duvarına çarpmamak zorundasın! Düz bir çizgi (doğrusal fonksiyon) bu engeli aşamaz.<br />
        * İpucu: Altından geçip yükselmek için x&apos;in karesini kullanmayı dene (Örn: <Ex>0.1x^2</Ex>).
      </>
    ),
  },
  {
    id: 5,
    name: 'HAH GÖRMEDEN!',
    start: { x: -10, y: 10 },
    target: { x: 8, y: 4 },
    zoom: 0.8,
    gravity: 0.0002,
    friction: 0.999,
    obstacles: [
      { x1: -3, x2: 3, y1: 1, y2: Infinity }, // Ortadaki engel
      { x1: -Infinity, x2: Infinity, y1: -Infinity, y2: -5 }, // Alttaki zemin
    ],
    placeholder: 'Örn: 0.1x^2 - 3',
    hint: (
      <>
        * Ortadaki engelin altından geçerek hedefe ulaşmalısın.<br />
        * İpucu: Bu sefer pozitif bir parabol oluşturup, dip noktasını (Y-Keseni) hassas bir şekilde ayarlaman gerekiyor.
      </>
    ),
  },
];

export const LEVEL_COUNT = LEVELS.length;
