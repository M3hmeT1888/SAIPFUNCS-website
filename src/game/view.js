// Görünüm (kamera) hesapları: ekrana sığdırma ve iki parmakla zoom.
import { BASE_UNIT_SIZE } from './render';

export const MIN_ZOOM = 0.3; // Elle zoom sınırları
export const MAX_ZOOM = 3;
export const FIT_MIN_ZOOM = 0.15; // Otomatik sığdırma çok dar ekranda biraz daha uzaklaşabilir
const FIT_MARGIN = 0.5; // Noktaların etrafında bırakılan boşluk (birim)
// Köşelerdeki butonlar (MENÜ, ZORU GEÇ, MERKEZE DÖN) noktaları örtmesin: ekran kenarından piksel payı.
const EDGE_X = 24;
const EDGE_Y = 52;

const clamp = (z, min, max) => Math.min(max, Math.max(min, z));

function extents(points, center) {
  let hw = 0;
  let hh = 0;
  for (const p of points) {
    if (Number.isFinite(p.x)) hw = Math.max(hw, Math.abs(p.x - center.x));
    if (Number.isFinite(p.y)) hh = Math.max(hh, Math.abs(p.y - center.y));
  }
  return { hw, hh };
}

function zoomFor({ width, height }, { hw, hh }, maxZoom) {
  const unit = Math.min((width / 2 - EDGE_X) / (hw + FIT_MARGIN), (height / 2 - EDGE_Y) / (hh + FIT_MARGIN));
  return clamp(Math.min(maxZoom, unit / BASE_UNIT_SIZE), FIT_MIN_ZOOM, MAX_ZOOM);
}

/**
 * Orijin merkezdeyken verilen noktaların hepsi ekrana sığacak en büyük zoom.
 * Bölümün kendi zoom değerini (maxZoom) asla aşmaz: geniş ekranda görünüm değişmez.
 */
export function fitZoom(size, points, maxZoom) {
  if (!(size.width > 0 && size.height > 0)) return maxZoom;
  return zoomFor(size, extents(points, { x: 0, y: 0 }), maxZoom);
}

/** Kamerayı noktaların ortasına alıp hepsini sığdırır (rastgele konumlu Sonsuz Mod için). */
export function fitView(size, points, maxZoom) {
  const finite = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (!(size.width > 0 && size.height > 0) || finite.length === 0) return { zoom: maxZoom, pan: { x: 0, y: 0 } };
  const xs = finite.map((p) => p.x);
  const ys = finite.map((p) => p.y);
  const center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  const zoom = zoomFor(size, extents(finite, center), maxZoom);
  const unit = BASE_UNIT_SIZE * zoom;
  return { zoom, pan: { x: -center.x * unit, y: center.y * unit } };
}

export function pinchZoom(startZoom, startDistance, distance) {
  if (!(startDistance > 0)) return startZoom;
  return clamp(startZoom * (distance / startDistance), MIN_ZOOM, MAX_ZOOM);
}
