import { depthBetween, RANKS } from './taxonomy.js';

function memberSet(index, key) {
  const cache = (index.memberSets ||= new Map());
  let s = cache.get(key);
  if (!s) cache.set(key, (s = new Set(index.members.get(key) || [])));
  return s;
}

// Animals that would have produced identical tree feedback for every constraint so far.
// constraints: {type:'guess', id, depth} | {type:'probe', key, yes} | {type:'rank', depth, name}
export function candidateIds(index, constraints) {
  const out = [];
  for (const a of index.animals) {
    let ok = true;
    for (const c of constraints) {
      if (c.type === 'guess') {
        if (c.depth === 7) { if (a.id !== c.id) { ok = false; break; } }
        else if (a.id === c.id || depthBetween(index, c.id, a.id) !== c.depth) { ok = false; break; }
      } else if (c.type === 'probe') {
        const inside = memberSet(index, c.key).has(a.id);
        if (inside !== c.yes) { ok = false; break; }
      } else if (c.type === 'rank') {
        if (index.paths.get(a.id)[c.depth - 1] !== c.name.toLowerCase()) { ok = false; break; }
      }
    }
    if (ok) out.push(a.id);
  }
  return out;
}
