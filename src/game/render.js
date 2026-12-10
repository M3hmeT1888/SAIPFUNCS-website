// Canvas çizimi. Fizikten ayrı tutuldu: sadece ekrana çizer, oyun durumunu değiştirmez.
import { obstacleOffset } from '../engine/physics';
import { cornerPoints } from './editorGeometry';

export const BASE_UNIT_SIZE = 50;

/**
 * Ekran ↔ dünya koordinat dönüşümü için görünüm bilgisi.
 * size: CSS pikseli cinsinden canvas boyutu (cihaz piksel yoğunluğundan bağımsız).
 */
export function getViewport(size, view) {
  const unit = BASE_UNIT_SIZE * view.zoom;
  return {
    unit,
    cx: size.width / 2 + view.pan.x,
    cy: size.height / 2 + view.pan.y,
    width: size.width,
    height: size.height,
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

// Dünya dikdörtgenini ekrana çevirir; sonsuz kenarları ekranın biraz dışına kırpar.
function toScreenRect(vp, x1, x2, y1, y2) {
  const { unit, cx, cy, width, height } = vp;
  const left = Math.max(cx + x1 * unit, -10);
  const right = Math.min(cx + x2 * unit, width + 10);
  const top = Math.max(cy - y2 * unit, -10);
  const bottom = Math.min(cy - y1 * unit, height + 10);
  return right > left && bottom > top ? { left, top, w: right - left, h: bottom - top } : null;
}

function drawEditorExtras(ctx, vp, obstacles, selectedIndex, handleSize = 8) {
  ctx.save();
  // Hareketli duvarların gidip geleceği aralık: soluk kesik çizgi.
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
  for (const o of obstacles) {
    if (!o.oscillate) continue;
    const a = o.oscillate.amplitude;
    const r = toScreenRect(vp, o.x1, o.x2, o.y1 - a, o.y2 + a);
    if (r) ctx.strokeRect(r.left, r.top, r.w, r.h);
  }
  ctx.setLineDash([]);

  const sel = selectedIndex != null ? obstacles[selectedIndex] : null;
  const r = sel && toScreenRect(vp, sel.x1, sel.x2, sel.y1, sel.y2);
  if (r) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(r.left, r.top, r.w, r.h);
    ctx.fillStyle = '#ffffff';
    for (const c of cornerPoints(sel)) {
      ctx.fillRect(vp.cx + c.x * vp.unit - handleSize / 2, vp.cy - c.y * vp.unit - handleSize / 2, handleSize, handleSize);
    }
  }
  ctx.restore();
}

function drawObstacles(ctx, vp, obstacles, time, editor) {
  for (const o of obstacles) {
    // Editörde duvarlar taban konumunda durur.
    const dy = editor ? 0 : obstacleOffset(o, time);
    const r = toScreenRect(vp, o.x1, o.x2, o.y1 + dy, o.y2 + dy);
    if (!r) continue;

    ctx.fillStyle = o.oscillate ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.15)';
    ctx.fillRect(r.left, r.top, r.w, r.h);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = o.oscillate ? 3 : 2;
    ctx.shadowBlur = o.oscillate ? 0 : 15;
    ctx.shadowColor = '#ef4444';
    ctx.strokeRect(r.left, r.top, r.w, r.h);
    ctx.shadowBlur = 0;
  }
}

// Çok uzaklaşınca (telefon) top ve portal kaybolmasın: en küçük çizim boyutu.
const markerScale = (zoom) => Math.max(zoom, 0.5);

function drawPortal(ctx, vp, target, viewZoom) {
  const zoom = markerScale(viewZoom);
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

function drawBall(ctx, vp, ball, viewZoom) {
  const zoom = markerScale(viewZoom);
  ctx.beginPath();
  ctx.arc(vp.cx + ball.x * vp.unit, vp.cy - ball.y * vp.unit, 12 * zoom, 0, Math.PI * 2);
  ctx.fillStyle = '#f43f5e';
  ctx.fill();
}

/** editor: { selectedIndex } verilirse duvarlar sabit, salınım aralığı ve seçim tutamaçları çizilir. */
export function drawScene(ctx, vp, { fn, lineColor, ball, target, obstacles, zoom, time, editor }) {
  ctx.clearRect(0, 0, vp.width, vp.height);
  drawGrid(ctx, vp);
  drawObstacles(ctx, vp, obstacles, time, editor);
  if (editor) drawEditorExtras(ctx, vp, obstacles, editor.selectedIndex, editor.handleSize);
  drawPortal(ctx, vp, target, zoom);
  drawFunction(ctx, vp, fn, lineColor);
  drawBall(ctx, vp, ball, zoom);
}
