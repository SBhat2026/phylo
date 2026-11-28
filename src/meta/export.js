// Stats portability: Base64 of {v,t,data} over every phylo.v2.* key except transient ones.
import * as store from './storage.js';
import { reload } from './settings.js';

const SKIP = new Set(['migrated']);
const enc = (s) => { const b = new TextEncoder().encode(s); let r = ''; for (const c of b) r += String.fromCharCode(c); return btoa(r); };
const dec = (s) => { const r = atob(s.trim()); return new TextDecoder().decode(Uint8Array.from(r, (c) => c.charCodeAt(0))); };

export function exportCode() {
  const data = store.dump(); for (const k of SKIP) delete data[k];
  return enc(JSON.stringify({ v: 1, app: 'phylo', data }));
}

export function importCode(code) {
  let obj;
  try { obj = JSON.parse(dec(String(code))); } catch { return { ok: false, error: 'That code is not valid.' }; }
  if (!obj || obj.app !== 'phylo' || obj.v !== 1 || typeof obj.data !== 'object' || !obj.data) return { ok: false, error: 'That code is not a Phylo save.' };
  const keys = Object.keys(obj.data).filter((k) => /^(hist\.|tally\.|seed\.|settings$)/.test(k));
  for (const k of keys) store.set(k, obj.data[k]);
  store.set('migrated', 1); reload();
  return { ok: true, imported: keys.length };
}
