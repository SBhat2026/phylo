import { RANKS, depthBetween, cladeSizeOf } from './taxonomy.js';

export const BANDS = [
  { glyph: '⬛', word: 'Cold' }, { glyph: '🟥', word: 'Far' }, { glyph: '🟧', word: 'Same class' },
  { glyph: '🟨', word: 'Same order' }, { glyph: '🟩', word: 'Same family' }, { glyph: '🟦', word: 'Same genus' },
  { glyph: '⭐', word: 'You got it' },
];

export const TRAIT_KEYS = ['size', 'diet', 'habitat', 'range', 'activity', 'status'];
const ORDERED = {
  size: ['tiny', 'small', 'medium', 'large', 'huge'],
  status: ['LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX'],
};
const RELATED_DIET = [['carnivore', 'piscivore', 'insectivore', 'scavenger'], ['herbivore', 'frugivore', 'granivore', 'nectarivore'], ['omnivore']];

const lc = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v);
const asArr = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);

export function traitValue(a, key) {
  switch (key) {
    case 'range': return asArr(a.continents);
    case 'diet': return a.diet ? lc(a.diet) : '';
    case 'habitat': return asArr(a.habitat);
    default: return a[key] ?? '';
  }
}

function compareTrait(key, g, t) {
  const gv = traitValue(g, key), tv = traitValue(t, key);
  const empty = (v) => v === '' || v == null || (Array.isArray(v) && !v.length);
  const label = Array.isArray(gv) ? gv.join(', ') : String(gv);
  if (empty(gv) || empty(tv)) return { key, status: 'unknown', dir: null, guessValue: gv, label: label || '?' };
  if (Array.isArray(gv)) {
    const s = new Set(tv.map(lc)); const hit = gv.filter((x) => s.has(lc(x))).length;
    const status = hit === gv.length && hit === tv.length ? 'exact' : hit ? 'partial' : 'miss';
    return { key, status, dir: null, guessValue: gv, label };
  }
  if (ORDERED[key]) {
    const o = ORDERED[key], gi = o.indexOf(gv), ti = o.indexOf(tv);
    if (gi < 0 || ti < 0) return { key, status: 'unknown', dir: null, guessValue: gv, label };
    const d = ti - gi;
    return { key, status: d === 0 ? 'exact' : Math.abs(d) === 1 ? 'partial' : 'miss', dir: d > 0 ? 'up' : d < 0 ? 'down' : null, guessValue: gv, label };
  }
  if (gv === tv) return { key, status: 'exact', dir: null, guessValue: gv, label };
  if (key === 'diet' && RELATED_DIET.some((g2) => g2.includes(gv) && g2.includes(tv))) return { key, status: 'partial', dir: null, guessValue: gv, label };
  return { key, status: 'miss', dir: null, guessValue: gv, label };
}

// Channel 1+2+3 for a guess against the target.
export function evaluateGuess(guess, target, index) {
  const depth = depthBetween(index, guess.id, target.id);
  const win = guess.id === target.id;
  const sharedDepth = Math.min(depth, 7);
  const sharedRank = RANKS[sharedDepth - 1];
  const sharedClade = win ? guess.common_name : String(target[sharedRank] || '');
  const sharedSize = win ? 1 : cladeSizeOf(index, target.id, sharedDepth);
  const closeness = win ? 100 : Math.round(100 * (1 - Math.log(sharedSize) / Math.log(index.N)));
  return {
    win, depth: sharedDepth, band: sharedDepth - 1, sharedRank, sharedClade, sharedSize, closeness,
    traits: TRAIT_KEYS.map((k) => compareTrait(k, guess, target)),
  };
}
