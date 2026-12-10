// Canvas çizimi. Fizikten ayrı tutuldu: sadece ekrana çizer, oyun durumunu değiştirmez.
import { obstacleOffset } from '../engine/physics';

export const BASE_UNIT_SIZE = 50;

/** Ekran ↔ dünya koordinat dönüşümü için görünüm bilgisi. */
export function getViewport(canvas, view) {
  const unit = BASE_UNIT_SIZE * view.zoom;
  return {
    unit,
    cx: canvas.width / 2 + view.pan.x,
    cy: canvas.height / 2 + view.pan.y,
    width: canvas.width,
    height: canvas.height,
  };
}

/** Ekranın 100px dışına çıkan top "kayboldu" sayılır (eski davranış). */
export function screenBounds(vp, marginPx = 100) {
  return {
    minX: (-marginPx - vp.cx) / vp.unit,
    maxX: (vp.width + marginPx - vp.cx) / vp.unit,
    minY: (vp.cy - vp.height - marginPx) / vp.unit,
    maxY: (vp.cy + marginPx) / vp.unit,
  };
}

function drawGrid(ctx, vp) {
  const { unit, cx, cy, width, height } = vp;
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.05)';
  ctx.lineWidth = 1;
  ctx.font = '10px monospace';
  const startX = Math.floor(-cx / unit) - 1;
  const endX = Math.ceil((width - cx) / unit) + 1;
  const startY = Math.floor((cy - height) / unit) - 1;
  const endY = Math.ceil(cy / unit) + 1;

  for (let x = startX; x <= endX; x++) {
    ctx.beginPath(); ctx.moveTo(cx + x * unit, 0); ctx.lineTo(cx + x * unit, height); ctx.stroke();
    if (x !== 0) { ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; ctx.fillText(x, cx + x * unit + 4, cy + 12); }
  }
  for (let y = startY; y <= endY; y++) {
    ctx.beginPath(); ctx.moveTo(0, cy - y * unit); ctx.lineTo(width, cy - y * unit); ctx.stroke();
    if (y !== 0) { ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; ctx.fillText(y, cx + 6, cy - y * unit - 4); }
  }

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(width, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, height); ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.fillText('0', cx + 4, cy + 12);
}

function drawObstacles(ctx, vp, obstacles, time) {
  const { unit, cx, cy, width, height } = vp;
  for (const o of obstacles) {
    const dy = obstacleOffset(o, time);
    // Sonsuz engelleri ekranın biraz dışına kadar kırp.
    const left = Math.max(cx + o.x1 * unit, -10);
    const right = Math.min(cx + o.x2 * unit, width + 10);
    const top = Math.max(cy - (o.y2 + dy) * unit, -10);
    const bottom = Math.min(cy - (o.y1 + dy) * unit, height + 10);
    if (right <= left || bottom <= top) continue;

    ctx.fillStyle = o.oscillate ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.15)';
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = o.oscillate ? 3 : 2;
    ctx.shadowBlur = o.oscillate ? 0 : 15;
    ctx.shadowColor = '#ef4444';
    ctx.strokeRect(left, top, right - left, bottom - top);
    ctx.shadowBlur = 0;
  }
}

function drawPortal(ctx, vp, target, zoom) {
  const tx = vp.cx + target.x * vp.unit;
  const ty = vp.cy - target.y * vp.unit;
  ctx.beginPath(); ctx.ellipse(tx, ty, 24 * zoom, 8 * zoom, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#020617'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#a855f7'; ctx.shadowBlur = 20; ctx.shadowColor = '#a855f7'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(tx, ty, 12 * zoom, 3 * zoom, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#d8b4fe'; ctx.lineWidth = 1; ctx.shadowBlur = 0; ctx.stroke();
}

function drawFunction(ctx, vp, fn, color) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  let penDown = false;
  for (let sx = 0; sx < vp.width; sx += 2) {
    const y = fn((sx - vp.cx) / vp.unit);
    // Tanımsız noktada (NaN) çizgiyi kes, sonra yeniden başla.
    if (!Number.isFinite(y)) { penDown = false; continue; }
    const sy = vp.cy - y * vp.unit;
    if (penDown) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
    penDown = true;
  }
  ctx.stroke();
}

function drawBall(ctx, vp, ball, zoom) {
  ctx.beginPath();
  ctx.arc(vp.cx + ball.x * vp.unit, vp.cy - ball.y * vp.unit, 12 * zoom, 0, Math.PI * 2);
  ctx.fillStyle = '#f43f5e';
  ctx.fill();
}

export function drawScene(ctx, vp, { fn, lineColor, ball, target, obstacles, zoom, time }) {
  ctx.clearRect(0, 0, vp.width, vp.height);
  drawGrid(ctx, vp);
  drawObstacles(ctx, vp, obstacles, time);
  drawPortal(ctx, vp, target, zoom);
  drawFunction(ctx, vp, fn, lineColor);
  drawBall(ctx, vp, ball, zoom);
}
