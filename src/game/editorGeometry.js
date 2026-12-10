// Bölüm editörünün saf geometri hesapları: ızgara, taşıma, boyutlandırma, tıklama testi.
export { MAX_OBSTACLES } from '../engine/customLevels';

export const GRID = 0.5;
export const MIN_SIZE = 0.5;
const DEFAULT_SIZE = 2;
const HANDLE_RADIUS_PX = 10;
const BALL_GRAB_RADIUS = 0.6;
const TARGET_GRAB_RADIUS = 0.55;
// Parmak fareden kalındır: dokunmatik ekranda yakalama alanları en az bu kadar piksel.
const TOUCH_HANDLE_RADIUS_PX = 20;
const TOUCH_GRAB_RADIUS_PX = 26;

/** En yakın 0.5'e yuvarlar (-0 yerine 0 döner). */
export function snap(v) {
  return Math.round(v / GRID) * GRID + 0;
}

export function createObstacleAt(center) {
  const cx = snap(center.x);
  const cy = snap(center.y);
  const h = DEFAULT_SIZE / 2;
  return { x1: cx - h, x2: cx + h, y1: cy - h, y2: cy + h };
}

export function moveObstacle(o, dx, dy) {
  const sx = snap(o.x1 + dx) - o.x1;
  const sy = snap(o.y1 + dy) - o.y1;
  return { ...o, x1: o.x1 + sx, x2: o.x2 + sx, y1: o.y1 + sy, y2: o.y2 + sy };
}

// Köşe adları ekrana göre: n = üst (büyük y), s = alt, w = sol, e = sağ.
const CORNERS = {
  nw: (o) => ({ x: o.x1, y: o.y2 }),
  ne: (o) => ({ x: o.x2, y: o.y2 }),
  sw: (o) => ({ x: o.x1, y: o.y1 }),
  se: (o) => ({ x: o.x2, y: o.y1 }),
};

/** Sürüklenen köşeyi taşır; karşı köşe sabit kalır, duvar ters dönmez ve MIN_SIZE'ın altına inmez. */
export function resizeObstacle(o, corner, p) {
  const x = snap(p.x);
  const y = snap(p.y);
  const next = { ...o };
  if (corner.endsWith('w')) next.x1 = Math.min(x, o.x2 - MIN_SIZE);
  else next.x2 = Math.max(x, o.x1 + MIN_SIZE);
  if (corner.startsWith('n')) next.y2 = Math.max(y, o.y1 + MIN_SIZE);
  else next.y1 = Math.min(y, o.y2 - MIN_SIZE);
  return next;
}

const inside = (p, o) => p.x >= o.x1 && p.x <= o.x2 && p.y >= o.y1 && p.y <= o.y2;

/**
 * Tıklanan noktada ne var? Öncelik: seçili duvarın köşesi → top → portal → duvarlar (üstteki önce).
 * Hareketli duvarlar taban konumlarına göre test edilir (editörde sabit çizilirler).
 * touch: true → parmak için daha geniş yakalama alanları.
 */
export function hitTest(p, { ball, target, obstacles, selectedIndex }, unitPx, { touch = false } = {}) {
  const selected = selectedIndex != null ? obstacles[selectedIndex] : null;
  const grab = (r) => (touch ? Math.max(r, TOUCH_GRAB_RADIUS_PX / unitPx) : r);
  if (selected) {
    const r = (touch ? TOUCH_HANDLE_RADIUS_PX : HANDLE_RADIUS_PX) / unitPx;
    for (const [corner, at] of Object.entries(CORNERS)) {
      const c = at(selected);
      if (Math.abs(p.x - c.x) <= r && Math.abs(p.y - c.y) <= r) return { kind: 'handle', index: selectedIndex, corner };
    }
  }
  if (Math.hypot(p.x - ball.x, p.y - ball.y) < grab(BALL_GRAB_RADIUS)) return { kind: 'ball' };
  if (Math.hypot(p.x - target.x, p.y - target.y) < grab(TARGET_GRAB_RADIUS)) return { kind: 'target' };
  for (let i = obstacles.length - 1; i >= 0; i--) {
    if (inside(p, obstacles[i])) return { kind: 'obstacle', index: i };
  }
  return { kind: 'none' };
}

export const cornerPoints = (o) => Object.entries(CORNERS).map(([corner, at]) => ({ corner, ...at(o) }));
