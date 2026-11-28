// Settings + <html data-theme data-contrast data-motion>.
//   data-theme: auto|light|dark   data-contrast: normal|high   data-motion: full|reduce
import * as store from './storage.js';

export const DEFAULTS = { theme: 'auto', contrast: false, motion: 'auto', sound: false, hard: false, onlyPossible: true };
const subs = new Set();
let cur = null;

function load() { if (!cur) cur = { ...DEFAULTS, ...store.get('settings', {}) }; return cur; }
export function getAll() { return { ...load() }; }
export function get(key) { return load()[key]; }

export function set(key, val) {
  if (!(key in DEFAULTS)) return false;
  load()[key] = val; store.set('settings', cur);
  apply(); for (const f of subs) f(key, val, getAll());
  return true;
}
export function subscribe(cb) { subs.add(cb); return () => subs.delete(cb); }

export function resolveMotion(s = load()) {
  if (s.motion === 'reduce') return 'reduce';
  try { if (s.motion === 'auto' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'reduce'; } catch { /* ignore */ }
  return 'full';
}

export function apply(root = globalThis.document?.documentElement) {
  const s = load();
  if (!root) return;
  root.dataset.theme = s.theme;
  root.dataset.contrast = s.contrast ? 'high' : 'normal';
  root.dataset.motion = resolveMotion(s);
}

// Test hook: drop the in-memory copy so the next read reloads from storage.
export function reload() { cur = null; }
