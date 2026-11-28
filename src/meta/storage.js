// Safe namespaced storage. Never throws; falls back to memory when localStorage is unavailable.
const NS = 'phylo.v2.';
let backend = null;
const mem = new Map();

function ls() {
  if (backend) return backend;
  try {
    const s = globalThis.localStorage;
    s.setItem(NS + '_t', '1'); s.removeItem(NS + '_t');
    return s;
  } catch { return null; }
}

// Tests inject a backend ({getItem,setItem,removeItem,key,length}) or null to reset.
export function setBackend(b) { backend = b; mem.clear(); }

export function get(key, def = null) {
  let raw = null;
  try { const s = ls(); raw = s ? s.getItem(NS + key) : mem.get(NS + key) ?? null; } catch { raw = mem.get(NS + key) ?? null; }
  if (raw == null) return def;
  try { return JSON.parse(raw); } catch { return def; }
}

export function set(key, val) {
  const raw = JSON.stringify(val);
  try { const s = ls(); if (s) { s.setItem(NS + key, raw); return true; } } catch { /* fall through */ }
  mem.set(NS + key, raw);
  return false;
}

export function remove(key) {
  try { const s = ls(); if (s) s.removeItem(NS + key); } catch { /* ignore */ }
  mem.delete(NS + key);
}

// All phylo.v2.* keys (without prefix) -> parsed value. Used by export.
export function dump() {
  const out = {};
  try {
    const s = ls();
    if (s) for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith(NS)) out[k.slice(NS.length)] = JSON.parse(s.getItem(k)); }
  } catch { /* ignore */ }
  for (const [k, v] of mem) if (k.startsWith(NS)) out[k.slice(NS.length)] = JSON.parse(v);
  return out;
}

// Read-only access to un-namespaced legacy keys (phylo_stats_*).
export function legacy(key) {
  try { const s = ls(); const raw = s ? s.getItem(key) : null; return raw ? JSON.parse(raw) : null; } catch { return null; }
}
