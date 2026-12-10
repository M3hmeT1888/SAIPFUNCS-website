import { describe, it, expect } from 'vitest';
import { snap, createObstacleAt, moveObstacle, resizeObstacle, hitTest, GRID, MIN_SIZE, MAX_OBSTACLES } from './editorGeometry';

const box = { x1: 0, x2: 2, y1: 0, y2: 2 };

describe('editorGeometry', () => {
  it('sabitler', () => {
    expect([GRID, MIN_SIZE, MAX_OBSTACLES]).toEqual([0.5, 0.5, 20]);
  });

  it('snap 0.5 ızgaraya yuvarlar', () => {
    expect(snap(1.26)).toBe(1.5);
    expect(snap(-0.74)).toBe(-0.5);
    expect(Object.is(snap(-0.1), -0)).toBe(false); // -0 yerine 0
  });

  it('createObstacleAt merkezi ızgaraya oturtup 2x2 duvar üretir', () => {
    expect(createObstacleAt({ x: 0.3, y: 0.1 })).toEqual({ x1: -0.5, x2: 1.5, y1: -1, y2: 1 });
  });

  it('moveObstacle ızgaraya oturur ve girdiyi değiştirmez', () => {
    const o = { ...box };
    expect(moveObstacle(o, 0.3, 1.2)).toEqual({ x1: 0.5, x2: 2.5, y1: 1, y2: 3 });
    expect(o).toEqual(box);
  });

  it('resizeObstacle köşeden boyutlandırır', () => {
    expect(resizeObstacle(box, 'se', { x: 3.1, y: -1.2 })).toEqual({ x1: 0, x2: 3, y1: -1, y2: 2 });
    expect(resizeObstacle(box, 'nw', { x: -1, y: 4.2 })).toEqual({ x1: -1, x2: 2, y1: 0, y2: 4 });
  });

  it('resizeObstacle karşı köşeyi geçince ters dönmez, en küçük boyutta kalır', () => {
    expect(resizeObstacle(box, 'se', { x: -5, y: 10 })).toEqual({ x1: 0, x2: 0.5, y1: 1.5, y2: 2 });
    expect(resizeObstacle(box, 'nw', { x: 9, y: -9 })).toEqual({ x1: 1.5, x2: 2, y1: 0, y2: 0.5 });
  });

  it('resizeObstacle ve moveObstacle hareket ayarını korur', () => {
    const moving = { ...box, oscillate: { amplitude: 2, speed: 1 } };
    expect(resizeObstacle(moving, 'ne', { x: 4, y: 4 }).oscillate).toEqual({ amplitude: 2, speed: 1 });
    expect(moveObstacle(moving, 1, 1).oscillate).toEqual({ amplitude: 2, speed: 1 });
  });

  describe('hitTest', () => {
    const unit = 50; // 1 birim = 50px → tutamaç yarıçapı 0.2 birim
    const scene = (over = {}) => ({
      ball: { x: -5, y: 5 }, target: { x: 5, y: -2 },
      obstacles: [box, { x1: 1, x2: 3, y1: 1, y2: 3 }], selectedIndex: null, ...over,
    });

    it('boş alan', () => expect(hitTest({ x: -8, y: -8 }, scene(), unit)).toEqual({ kind: 'none' }));
    it('top duvarın üstündeyse top seçilir', () => {
      expect(hitTest({ x: 0.5, y: 0.5 }, scene({ ball: { x: 0.5, y: 0.5 } }), unit)).toEqual({ kind: 'ball' });
    });
    it('portal', () => expect(hitTest({ x: 5.2, y: -2 }, scene(), unit)).toEqual({ kind: 'target' }));
    it('üst üste duvarlarda üstteki (son) seçilir', () => {
      expect(hitTest({ x: 1.5, y: 1.5 }, scene(), unit)).toEqual({ kind: 'obstacle', index: 1 });
    });
    it('seçili duvarın köşe tutamacı her şeyden önce gelir', () => {
      const s = scene({ selectedIndex: 0, ball: { x: 2, y: 0 } });
      expect(hitTest({ x: 2.1, y: 0.05 }, s, unit)).toEqual({ kind: 'handle', index: 0, corner: 'se' });
    });
    it('hareketli duvarın isabeti taban konumuna göredir', () => {
      const s = scene({ obstacles: [{ ...box, oscillate: { amplitude: 3, speed: 1 } }] });
      expect(hitTest({ x: 1, y: 1 }, s, unit)).toEqual({ kind: 'obstacle', index: 0 });
    });
  });
});

describe('hitTest dokunmatik ekran', () => {
  const unit = 30; // telefonda uzaklaşmış görünüm
  const scene = { ball: { x: -5, y: 5 }, target: { x: 5, y: -2 }, obstacles: [{ x1: 0, x2: 2, y1: 0, y2: 2 }], selectedIndex: 0 };

  it('parmak için köşe tutamacı daha geniş yakalanır', () => {
    const p = { x: 2.5, y: -0.5 }; // köşeden 15px uzakta
    expect(hitTest(p, scene, unit).kind).not.toBe('handle');
    expect(hitTest(p, scene, unit, { touch: true })).toEqual({ kind: 'handle', index: 0, corner: 'se' });
  });

  it('parmak için top daha geniş yakalanır', () => {
    const p = { x: -5 + 0.75, y: 5 }; // 22.5px
    expect(hitTest(p, scene, unit).kind).toBe('none');
    expect(hitTest(p, scene, unit, { touch: true })).toEqual({ kind: 'ball' });
  });
});
