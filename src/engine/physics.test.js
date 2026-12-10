import { describe, it, expect } from 'vitest';
import { createClock, stepBall, PHYSICS_STEP } from './physics';
import { compileFunction } from './parser';

// Eski lvl1.jsx içindeki updatePhysics'in birebir kopyası (referans).
function originalStep(b, getFuncY, gravity, friction) {
  b.vy -= gravity; b.x += b.vx; b.y += b.vy;
  const lineY = getFuncY(b.x);
  if (b.y - 0.24 <= lineY && b.y - 0.24 > lineY - 2.0) {
    b.y = lineY + 0.24;
    const dx = 0.01; const y1 = getFuncY(b.x - dx); const y2 = getFuncY(b.x + dx);
    const derivative = (y2 - y1) / (2 * dx);
    b.vx -= derivative * 0.0005; b.vy = derivative * b.vx; b.vx *= friction;
  }
}

const farBounds = { minX: -1e9, maxX: 1e9, minY: -1e9, maxY: 1e9 };

describe('createClock (sabit zaman adımı)', () => {
  it('60Hz ve 144Hz ekranda 1 saniyede aynı sayıda fizik adımı çalışır', () => {
    const count = (fps) => {
      const clock = createClock();
      let steps = 0;
      for (let i = 0; i < fps; i++) steps += clock.advance(1 / fps);
      return steps;
    };
    expect(count(60)).toBe(240);
    expect(count(144)).toBe(240);
    expect(count(30)).toBe(240);
  });

  it('60Hz ekranda kare başına 4 adım (eski davranış)', () => {
    const clock = createClock();
    expect(clock.advance(1 / 60)).toBe(4);
  });

  it('sekme arka planda kalınca dev bir sıçrama yapmaz', () => {
    const clock = createClock();
    expect(clock.advance(10)).toBeLessThanOrEqual(Math.round(0.25 / PHYSICS_STEP));
  });
});

describe('stepBall', () => {
  it('eski motorla aynı yörüngeyi üretir', () => {
    const { fn } = compileFunction('-0.3x^2 + 0.2x');
    const level = { gravity: 0.0002, friction: 0.999, obstacles: [] };
    const mine = { x: -3, y: 4, vx: 0, vy: 0 };
    const ref = { ...mine };
    for (let i = 0; i < 2000; i++) {
      stepBall(mine, fn, level, { target: { x: 999, y: 999 }, bounds: farBounds, time: 0 });
      originalStep(ref, fn, level.gravity, level.friction);
    }
    expect(mine.x).toBeCloseTo(ref.x, 10);
    expect(mine.y).toBeCloseTo(ref.y, 10);
  });

  it('bölüm 1 bilinen çözümle kazanılır', () => {
    const { fn } = compileFunction('-0.5x + 0.5');
    const level = { gravity: 0.0002, friction: 0.999, obstacles: [] };
    const ball = { x: -7, y: 4, vx: 0, vy: 0 };
    let result = null;
    for (let i = 0; i < 240 * 60 && !result; i++) {
      result = stepBall(ball, fn, level, { target: { x: 7, y: -3 }, bounds: farBounds, time: 0 });
    }
    expect(result).toBe('win');
  });

  it('engele çarpınca "dead" döner', () => {
    const level = { gravity: 0.0002, friction: 0.999, obstacles: [{ x1: -2, x2: 2, y1: 3, y2: Infinity }] };
    const ball = { x: -1, y: 5, vx: 0, vy: 0 };
    expect(stepBall(ball, () => 0, level, { target: { x: 99, y: 99 }, bounds: farBounds, time: 0 })).toBe('dead');
  });

  it('hareketli engel zamanla yer değiştirir', () => {
    const level = { gravity: 0, friction: 1, obstacles: [{ x1: -2, x2: 2, y1: -5, y2: 5, oscillate: { amplitude: 3, speed: 1.2 } }] };
    const opts = (time) => ({ target: { x: 99, y: 99 }, bounds: farBounds, time });
    // y = 7: engel en üstteyken (+3 → -2..8) içeride, en alttayken (-3 → -8..2) dışarıda
    const t_top = (Math.PI / 2) / 1.2;
    const t_bottom = (3 * Math.PI / 2) / 1.2;
    expect(stepBall({ x: 0, y: 7, vx: 0, vy: 0 }, () => -100, level, opts(t_top))).toBe('dead');
    expect(stepBall({ x: 0, y: 7, vx: 0, vy: 0 }, () => -100, level, opts(t_bottom))).toBeNull();
  });

  it('sınır dışına çıkınca "dead" döner', () => {
    const level = { gravity: 0.0002, friction: 0.999, obstacles: [] };
    const ball = { x: 0, y: -10, vx: 0, vy: 0 };
    const bounds = { minX: -5, maxX: 5, minY: -5, maxY: 5 };
    expect(stepBall(ball, () => -100, level, { target: { x: 99, y: 99 }, bounds, time: 0 })).toBe('dead');
  });

  it('tanımsız noktada (NaN) zemin yok, top düşer', () => {
    const level = { gravity: 0.0002, friction: 0.999, obstacles: [] };
    const ball = { x: -1, y: 0.2, vx: 0, vy: 0 };
    stepBall(ball, () => NaN, level, { target: { x: 99, y: 99 }, bounds: farBounds, time: 0 });
    expect(ball.vy).toBeLessThan(0);
    expect(ball.y).toBeLessThan(0.2);
  });
});
