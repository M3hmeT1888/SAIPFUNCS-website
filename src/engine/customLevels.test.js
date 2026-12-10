import { describe, it, expect, beforeEach } from 'vitest';
import {
  listCustomLevels, saveCustomLevel, deleteCustomLevel, loadDraft, saveDraft, sanitizeLevel, EMPTY_LEVEL, hasUnsavedChanges,
} from './customLevels';

function memoryStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}
const brokenStorage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

const wall = { x1: 0, x2: 2, y1: 0, y2: 2 };
const sample = () => ({ name: 'Benim', start: { x: -5, y: 5 }, target: { x: 5, y: -2 }, obstacles: [wall] });

describe('customLevels', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  it('kaydedip listeler', () => {
    const saved = saveCustomLevel(sample(), storage);
    expect(saved.id).toBeTypeOf('string');
    const list = listCustomLevels(storage);
    expect(list).toHaveLength(1);
    expect(list[0].obstacles).toEqual([wall]);
  });

  it('aynı id güncellenir, kopya oluşmaz', () => {
    const saved = saveCustomLevel(sample(), storage);
    saveCustomLevel({ ...saved, name: 'Yeni isim' }, storage);
    const list = listCustomLevels(storage);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Yeni isim');
  });

  it('en son kaydedilen en üstte', () => {
    saveCustomLevel({ ...sample(), name: 'A' }, storage);
    const b = saveCustomLevel({ ...sample(), name: 'B' }, storage);
    saveCustomLevel({ ...sample(), name: 'C' }, storage);
    saveCustomLevel(b, storage); // B güncellendi → en üste çıkar
    expect(listCustomLevels(storage).map((l) => l.name)).toEqual(['B', 'C', 'A']);
  });

  it('siler', () => {
    const saved = saveCustomLevel(sample(), storage);
    deleteCustomLevel(saved.id, storage);
    expect(listCustomLevels(storage)).toEqual([]);
  });

  it('bozuk kayıtlar atlanır', () => {
    const good = { ...sample(), id: 'ok', updatedAt: 1 };
    storage.setItem('customLevels', JSON.stringify([
      null, { name: 'a' }, good, { ...sample(), id: 'nan', start: { x: NaN, y: 1 } },
    ]));
    const list = listCustomLevels(storage);
    expect(list.map((l) => l.id)).toEqual(['ok']);
    storage.setItem('customLevels', '{bozuk json');
    expect(listCustomLevels(storage)).toEqual([]);
  });

  it('geçersiz duvar atlanır', () => {
    const lvl = sanitizeLevel({ ...sample(), obstacles: [wall, { x1: 2, x2: 0, y1: 0, y2: 1 }, { x1: 'a' }] });
    expect(lvl.obstacles).toEqual([wall]);
  });

  it('oscillate sınırlara kırpılır', () => {
    const lvl = sanitizeLevel({ ...sample(), obstacles: [{ ...wall, oscillate: { amplitude: 99, speed: 0 } }] });
    expect(lvl.obstacles[0].oscillate).toEqual({ amplitude: 6, speed: 0.2 });
  });

  it('20\'den fazla duvar kırpılır', () => {
    const lvl = sanitizeLevel({ ...sample(), obstacles: Array.from({ length: 25 }, () => wall) });
    expect(lvl.obstacles).toHaveLength(20);
  });

  it('isimsiz bölüme varsayılan isim verilir', () => {
    expect(sanitizeLevel({ ...sample(), name: '   ' }).name).toBe(EMPTY_LEVEL.name);
  });

  it('storage hatası çökertmez', () => {
    expect(listCustomLevels(brokenStorage)).toEqual([]);
    expect(() => saveCustomLevel(sample(), brokenStorage)).not.toThrow();
    expect(() => deleteCustomLevel('x', brokenStorage)).not.toThrow();
    expect(loadDraft(brokenStorage)).toBeNull();
    expect(() => saveDraft(sample(), brokenStorage)).not.toThrow();
  });

  it('taslak kaydedilir ve geri okunur', () => {
    expect(loadDraft(storage)).toBeNull();
    saveDraft(sample(), storage);
    expect(loadDraft(storage)).toMatchObject(sample());
  });
});

describe('review düzeltmeleri', () => {
  it('kaydetme başarısız olursa null döner', () => {
    expect(saveCustomLevel(sample(), brokenStorage)).toBeNull();
  });

  it('hasUnsavedChanges: boş yeni tasarım değişmemiş sayılır', () => {
    expect(hasUnsavedChanges({ ...EMPTY_LEVEL, start: { ...EMPTY_LEVEL.start }, target: { ...EMPTY_LEVEL.target }, obstacles: [] }, [])).toBe(false);
  });

  it('hasUnsavedChanges: kaydedilmemiş duvar eklenmiş tasarım değişmiş sayılır', () => {
    expect(hasUnsavedChanges({ ...sample() }, [])).toBe(true);
  });

  it('hasUnsavedChanges: kayıtlıyla aynıysa değişmemiş, farklıysa değişmiş', () => {
    const storage = memoryStorage();
    const saved = saveCustomLevel(sample(), storage);
    const list = listCustomLevels(storage);
    expect(hasUnsavedChanges(saved, list)).toBe(false);
    expect(hasUnsavedChanges({ ...saved, obstacles: [] }, list)).toBe(true);
  });

  it('hasUnsavedChanges: kayıtlı listede olmayan id (silinmiş) değişmiş sayılır', () => {
    expect(hasUnsavedChanges({ ...sample(), id: 'yok' }, [])).toBe(true);
  });
});
