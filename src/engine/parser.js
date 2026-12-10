// Güvenli denklem okuyucu.
// mathjs'in sadece ihtiyaç duyulan parçalarıyla kurulmuş, kısıtlı bir sürümü kullanılır:
// kullanıcının yazdığı metin JavaScript olarak ÇALIŞTIRILMAZ, sadece matematik olarak yorumlanır.
import {
  create,
  parseDependencies,
  addDependencies,
  subtractDependencies,
  multiplyDependencies,
  divideDependencies,
  powDependencies,
  modDependencies,
  unaryMinusDependencies,
  unaryPlusDependencies,
  sinDependencies,
  cosDependencies,
  tanDependencies,
  sqrtDependencies,
  absDependencies,
  logDependencies,
  expDependencies,
  piDependencies,
  eDependencies,
} from 'mathjs';

const math = create(
  {
    parseDependencies,
    addDependencies,
    subtractDependencies,
    multiplyDependencies,
    divideDependencies,
    powDependencies,
    modDependencies,
    unaryMinusDependencies,
    unaryPlusDependencies,
    sinDependencies,
    cosDependencies,
    tanDependencies,
    sqrtDependencies,
    absDependencies,
    logDependencies,
    expDependencies,
    piDependencies,
    eDependencies,
  },
  // predictable: sqrt(-1) gibi durumlarda karmaşık sayı yerine NaN döner.
  { predictable: true },
);

const ZERO = () => 0;

/**
 * Metni bir kez derler, sonucu tekrar tekrar kullanılabilen bir fonksiyon olarak döndürür.
 * - Boş metin: y = 0
 * - Geçersiz metin: y = 0 ve Türkçe hata mesajı
 * - Tanımsız nokta (örn. sqrt(-1), 1/0): NaN → o noktada zemin yok
 */
export function compileFunction(text) {
  const source = (text ?? '').trim().toLowerCase();
  if (!source) return { fn: ZERO, error: null };

  let compiled;
  try {
    compiled = math.parse(source).compile();
  } catch {
    return { fn: ZERO, error: 'Denklem okunamadı. Yazımı kontrol et.' };
  }

  // Bilinmeyen değişken/fonksiyon hataları ancak hesaplarken ortaya çıkar: bir kez dene.
  try {
    const sample = compiled.evaluate({ x: 0.5 });
    if (typeof sample !== 'number') {
      return { fn: ZERO, error: 'Denklem bir sayı üretmiyor.' };
    }
  } catch (e) {
    const msg = String(e?.message ?? '');
    const unknown = msg.match(/Undefined (?:symbol|function) (\w+)/);
    return {
      fn: ZERO,
      error: unknown
        ? `"${unknown[1]}" tanınmıyor. Sadece x değişkenini ve sin, cos, tan, sqrt, abs, log, exp, pi, e kullanabilirsin.`
        : 'Denklem hesaplanamadı. Yazımı kontrol et.',
    };
  }

  const fn = (x) => {
    try {
      const y = compiled.evaluate({ x });
      return typeof y === 'number' && Number.isFinite(y) ? y : NaN;
    } catch {
      return NaN;
    }
  };
  return { fn, error: null };
}
