const NS = 'naw_';
const mem = new Map();

function safeGet(k) {
  try { return localStorage.getItem(NS + k); } catch (e) { return mem.has(k) ? mem.get(k) : null; }
}
function safeSet(k, v) {
  try { localStorage.setItem(NS + k, v); } catch (e) { mem.set(k, v); }
}

export const store = {
  get(key, fallback = null) {
    const raw = safeGet(key);
    if (raw === null || raw === undefined) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  },
  set(key, value) { safeSet(key, JSON.stringify(value)); },
  remove(key) {
    try { localStorage.removeItem(NS + key); } catch (e) { mem.delete(key); }
  },
};

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function seededRandom(seedStr) {
  let h = 2166136261;
  for (const c of seedStr) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return ((h >>> 0) % 100000) / 100000;
  };
}
