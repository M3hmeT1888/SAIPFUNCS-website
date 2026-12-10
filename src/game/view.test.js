import { describe, it, expect } from 'vitest';
import { fitZoom, fitView, pinchZoom, MIN_ZOOM, MAX_ZOOM, FIT_MIN_ZOOM } from './view';

describe('fitZoom', () => {
  const lvl1 = [{ x: -7, y: 4 }, { x: 7, y: -3 }];

  it('geniş ekranda bölümün kendi zoom değeri korunur', () => {
    expect(fitZoom({ width: 1080, height: 800 }, lvl1, 1.1)).toBe(1.1);
  });

  it('dar telefon ekranında her nokta görünecek kadar uzaklaşır', () => {
    const size = { width: 390, height: 420 };
    const zoom = fitZoom(size, lvl1, 1.1);
    expect(zoom).toBeLessThan(1.1);
    const unit = 50 * zoom;
    for (const p of lvl1) {
      expect(Math.abs(p.x) * unit).toBeLessThanOrEqual(size.width / 2);
      expect(Math.abs(p.y) * unit).toBeLessThanOrEqual(size.height / 2);
    }
  });

  it('sonsuz değerler (sonsuz engeller) yok sayılır', () => {
    expect(fitZoom({ width: 1080, height: 800 }, [...lvl1, { x: 0, y: Infinity }], 1.1)).toBe(1.1);
  });

  it('boyut henüz 0 iken bölüm zoom değerini döner', () => {
    expect(fitZoom({ width: 0, height: 0 }, lvl1, 0.8)).toBe(0.8);
  });

  it('otomatik sığdırmada en küçük zoom sınırının altına inmez', () => {
    expect(fitZoom({ width: 100, height: 100 }, [{ x: 100, y: 100 }], 1)).toBe(FIT_MIN_ZOOM);
    expect(FIT_MIN_ZOOM).toBeLessThan(MIN_ZOOM);
  });
});

describe('pinchZoom', () => {
  it('parmaklar açılınca orantılı yakınlaşır', () => {
    expect(pinchZoom(1, 100, 150)).toBeCloseTo(1.5);
  });
  it('sınırlar içinde kalır', () => {
    expect(pinchZoom(1, 100, 1000)).toBe(MAX_ZOOM);
    expect(pinchZoom(1, 100, 1)).toBe(MIN_ZOOM);
  });
  it('başlangıç mesafesi 0 ise zoom değişmez', () => {
    expect(pinchZoom(1.2, 0, 50)).toBe(1.2);
  });
});

describe('fitView (ortalayarak sığdırma)', () => {
  it('kamerayı noktaların ortasına alır ve hepsini gösterir', () => {
    const size = { width: 390, height: 460 };
    const pts = [{ x: 10, y: 10 }, { x: 18, y: -6 }];
    const { zoom, pan } = fitView(size, pts, 0.5);
    const unit = 50 * zoom;
    expect(pan.x).toBeCloseTo(-14 * unit);
    expect(pan.y).toBeCloseTo(2 * unit);
    for (const p of pts) {
      const sx = size.width / 2 + pan.x + p.x * unit;
      const sy = size.height / 2 + pan.y - p.y * unit;
      expect(sx).toBeGreaterThanOrEqual(0); expect(sx).toBeLessThanOrEqual(size.width);
      expect(sy).toBeGreaterThanOrEqual(0); expect(sy).toBeLessThanOrEqual(size.height);
    }
  });

  it('ortalamak, orijine göre sığdırmaktan daha yakın görünüm verir', () => {
    const size = { width: 390, height: 460 };
    const pts = [{ x: 10, y: 10 }, { x: 18, y: -6 }];
    expect(fitView(size, pts, 0.5).zoom).toBeGreaterThan(fitZoom(size, pts, 0.5));
  });
});

describe('ekran kenarı payı', () => {
  it('telefonda noktalar üst/alt butonların altında kalmaz (en az 52px), yanlardan en az 24px', () => {
    const size = { width: 390, height: 400 };
    const pts = [{ x: -16, y: 17 }, { x: 14, y: -15 }];
    const { zoom, pan } = fitView(size, pts, 0.5);
    const unit = 50 * zoom;
    for (const p of pts) {
      const sx = size.width / 2 + pan.x + p.x * unit;
      const sy = size.height / 2 + pan.y - p.y * unit;
      expect(sx).toBeGreaterThanOrEqual(24); expect(sx).toBeLessThanOrEqual(size.width - 24);
      expect(sy).toBeGreaterThanOrEqual(52); expect(sy).toBeLessThanOrEqual(size.height - 52);
    }
  });
});
