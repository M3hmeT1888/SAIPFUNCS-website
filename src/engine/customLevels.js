// Oyuncunun Sandbox'ta tasarladığı bölümler. Sadece bu tarayıcıda (localStorage) saklanır.
const LIST_KEY = 'customLevels';
const DRAFT_KEY = 'sandboxDraft';
export const MAX_OBSTACLES = 20;
const AMPLITUDE = { min: 0.5, max: 6 };
const SPEED = { min: 0.2, max: 3 };

export const EMPTY_LEVEL = Object.freeze({
  name: 'Yeni bölüm',
  start: { x: -5, y: 5 },
  target: { x: 5, y: -2 },
  obstacles: [],
});

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, { min, max }) => Math.min(max, Math.max(min, v));
const point = (p) => (p && isNum(p.x) && isNum(p.y) ? { x: p.x, y: p.y } : null);

function sanitizeObstacle(o) {
  if (!o || ![o.x1, o.x2, o.y1, o.y2].every(isNum) || o.x1 >= o.x2 || o.y1 >= o.y2) return null;
  const clean = { x1: o.x1, x2: o.x2, y1: o.y1, y2: o.y2 };
  if (o.oscillate && isNum(o.oscillate.amplitude) && isNum(o.oscillate.speed)) {
    clean.oscillate = { amplitude: clamp(o.oscillate.amplitude, AMPLITUDE), speed: clamp(o.oscillate.speed, SPEED) };
  }
  return clean;
}

/** Elle bozulmuş veya eski veriyi güvenli bir bölüme çevirir; kurtarılamıyorsa null. */
export function sanitizeLevel(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const start = point(raw.start);
  const target = point(raw.target);
  if (!start || !target) return null;
  const obstacles = (Array.isArray(raw.obstacles) ? raw.obstacles : [])
    .map(sanitizeObstacle)
    .filter(Boolean)
    .slice(0, MAX_OBSTACLES);
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 40) : EMPTY_LEVEL.name;
  const level = { name, start, target, obstacles };
  if (typeof raw.id === 'string') level.id = raw.id;
  if (isNum(raw.updatedAt)) level.updatedAt = raw.updatedAt;
  return level;
}

function read(key, storage) {
  try {
    const text = storage?.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Yazabildiyse true. Gizli sekme / kota dolu gibi durumlarda false (oyun yine de çalışır). */
function write(key, value, storage) {
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `lvl-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Kayıtlı bölümler, en son değiştirilen en üstte. */
export function listCustomLevels(storage = defaultStorage()) {
  const raw = read(LIST_KEY, storage);
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeLevel).filter((l) => l && l.id);
}

/**
 * Yeni bölümü ekler ya da aynı id'li bölümü günceller (eşleşme isimle değil id ile).
 * Kaydedilen bölümü, tarayıcı kaydetmeye izin vermezse null döndürür.
 */
export function saveCustomLevel(level, storage = defaultStorage()) {
  const clean = sanitizeLevel(level) ?? { ...EMPTY_LEVEL };
  const saved = { ...clean, id: clean.id ?? newId(), updatedAt: Date.now() };
  const others = listCustomLevels(storage).filter((l) => l.id !== saved.id);
  return write(LIST_KEY, [saved, ...others], storage) ? saved : null;
}

const content = (l) => {
  const c = sanitizeLevel(l);
  return c && JSON.stringify([c.name, c.start, c.target, c.obstacles]);
};

/** Tasarım, kayıtlı haline (ya da kayıtsızsa boş bölüme) göre değişmiş mi? */
export function hasUnsavedChanges(design, savedLevels) {
  const base = design.id ? savedLevels.find((l) => l.id === design.id) : EMPTY_LEVEL;
  return !base || content(design) !== content(base);
}

export function deleteCustomLevel(id, storage = defaultStorage()) {
  write(LIST_KEY, listCustomLevels(storage).filter((l) => l.id !== id), storage);
}

export function loadDraft(storage = defaultStorage()) {
  return sanitizeLevel(read(DRAFT_KEY, storage));
}

export function saveDraft(level, storage = defaultStorage()) {
  write(DRAFT_KEY, level, storage);
}
