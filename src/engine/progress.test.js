import { describe, it, expect, beforeEach } from 'vitest';
import { getUnlockedLevel, unlockLevel } from './progress';

function memoryStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

describe('progress', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  it('başlangıçta 1. bölüm açıktır', () => {
    expect(getUnlockedLevel(storage)).toBe(1);
  });

  it('kilit açılır', () => {
    unlockLevel(3, storage);
    expect(getUnlockedLevel(storage)).toBe(3);
  });

  it('eski bölümü tekrar oynamak ilerlemeyi geri almaz', () => {
    unlockLevel(5, storage);
    unlockLevel(2, storage); // 1. bölümü tekrar kazandı
    expect(getUnlockedLevel(storage)).toBe(5);
  });

  it('bozuk veya erişilemeyen storage çökertmez', () => {
    storage.setItem('unlockedLevel', 'abc');
    expect(getUnlockedLevel(storage)).toBe(1);
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    expect(getUnlockedLevel(broken)).toBe(1);
    expect(() => unlockLevel(2, broken)).not.toThrow();
  });
});
