import { RANKS } from './taxonomy.js';
import { hash, mulberry32, shuffle } from './rng.js';
import { TRAIT_KEYS, traitValue } from './feedback.js';

export const HINT_COST = { rank: 1, trait: 1, photo: 2, name: 2 };

export function traitHintOrder(puzzleId, target) {
  const known = TRAIT_KEYS.filter((k) => { const v = traitValue(target, k); return Array.isArray(v) ? v.length : !!v; });
  return shuffle(known, mulberry32(hash('hint:' + puzzleId)));
}

export function nameShape(target) {
  const words = (target.common_name || '').trim().split(/\s+/);
  return { words: words.length, first: (words[0] || '')[0] || '' };
}

export function hintAvailable(kind, st, target) {
  if (kind === 'rank') return st.revealedDepth < 6;
  if (kind === 'trait') return st.revealedTraits.length < traitHintOrder(st.puzzleId, target).length;
  if (kind === 'photo') return !!target.image && st.photoSteps < 3;
  if (kind === 'name') return !st.nameShown;
  return false;
}

export function rankHintText(target, depth) {
  return `${RANKS[depth - 1][0].toUpperCase()}${RANKS[depth - 1].slice(1)}: ${target[RANKS[depth - 1]]}`;
}
