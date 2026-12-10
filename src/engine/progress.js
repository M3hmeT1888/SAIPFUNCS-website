// Bölüm kilidi ilerlemesi. Sadece ileri gider: eski bir bölümü tekrar oynamak kilitleri geri kapatmaz.
const KEY = 'unlockedLevel';

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // Bazı gizli sekmelerde localStorage erişimi hata fırlatır.
  }
}

export function getUnlockedLevel(storage = defaultStorage()) {
  try {
    const value = parseInt(storage?.getItem(KEY), 10);
    return Number.isFinite(value) && value >= 1 ? value : 1;
  } catch {
    return 1;
  }
}

export function unlockLevel(level, storage = defaultStorage()) {
  const next = Math.max(getUnlockedLevel(storage), level);
  try {
    storage?.setItem(KEY, String(next));
  } catch {
    // Kaydedilemedi: oyun yine de oynanabilir.
  }
  return next;
}
