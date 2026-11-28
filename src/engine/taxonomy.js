// Rank-path index over the animal list. Everything keys on animal.id, never scientific_name.
export const RANKS = ['kingdom', 'phylum', 'class', 'order', 'family', 'genus', 'species'];
export const RANK_GLOSS = {
  kingdom: 'kingdom (all animals)', phylum: 'phylum (a major body plan)', class: 'class (e.g. mammals, birds)',
  order: 'order (a group of families, e.g. Carnivora)', family: 'family (e.g. cats, Felidae)',
  genus: 'genus (closest relatives)', species: 'species',
};

const norm = (s) => (s || '').toString().trim();

export function pathOf(a) {
  const p = [];
  for (const r of RANKS) p.push(norm(a[r]).toLowerCase());
  return p;
}

export function buildIndex(animals) {
  const byId = new Map();
  const cladeSize = new Map(); // "d|a>b>c" -> count of animals sharing that prefix
  const members = new Map();   // same key -> ids
  const paths = new Map();
  for (const a of animals) {
    byId.set(a.id, a);
    const p = pathOf(a);
    paths.set(a.id, p);
    let key = '';
    for (let d = 1; d <= RANKS.length; d++) {
      if (!p[d - 1]) break;
      key += (d > 1 ? '>' : '') + p[d - 1];
      const k = d + '|' + key;
      cladeSize.set(k, (cladeSize.get(k) || 0) + 1);
      let m = members.get(k); if (!m) members.set(k, (m = [])); m.push(a.id);
    }
  }
  return { animals, byId, paths, cladeSize, members, N: animals.length };
}

// number of consecutive matching ranks from kingdom (1..7). 7 only if same animal (id).
export function depthBetween(index, idA, idB) {
  if (idA === idB) return 7;
  const pa = index.paths.get(idA), pb = index.paths.get(idB);
  let d = 0;
  for (let i = 0; i < 6; i++) { if (pa[i] && pa[i] === pb[i]) d++; else break; }
  return Math.max(d, 1);
}

export function cladeKey(index, id, depth) {
  const p = index.paths.get(id).slice(0, depth);
  return depth + '|' + p.join('>');
}

export function cladeSizeOf(index, id, depth) {
  return index.cladeSize.get(cladeKey(index, id, depth)) || 1;
}

// taxon lookup: name (case-insens) -> [{rank, depth, name, key}]; ambiguous names (e.g. same genus in 2 families) return all.
export function buildTaxonLookup(index) {
  const m = new Map();
  for (const [k, ids] of index.members) {
    const depth = +k.split('|')[0];
    if (depth === 7 || depth === 1) continue;
    const id = ids[0];
    const a = index.byId.get(id);
    const name = norm(a[RANKS[depth - 1]]);
    const lk = name.toLowerCase();
    if (!lk) continue;
    if (!m.has(lk)) m.set(lk, []);
    m.get(lk).push({ rank: RANKS[depth - 1], depth, name, key: k, size: ids.length });
  }
  return m;
}
