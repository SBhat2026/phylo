import { buildTaxonLookup } from './taxonomy.js';

const fold = (s) => (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// Friendly group words -> taxon names.
export const GROUP_WORDS = {
  'big cat': 'panthera', 'cat': 'felidae', 'cats': 'felidae', 'dog': 'canidae', 'dogs': 'canidae', 'bear': 'ursidae', 'bears': 'ursidae',
  'bird': 'aves', 'birds': 'aves', 'mammal': 'mammalia', 'mammals': 'mammalia', 'reptile': 'reptilia', 'reptiles': 'reptilia',
  'amphibian': 'amphibia', 'amphibians': 'amphibia', 'insect': 'insecta', 'insects': 'insecta', 'spider': 'arachnida', 'spiders': 'arachnida',
  'snake': 'serpentes', 'snakes': 'serpentes', 'shark': 'chondrichthyes', 'sharks': 'chondrichthyes', 'whale': 'cetacea', 'whales': 'cetacea',
  'primate': 'primates', 'monkey': 'primates', 'monkeys': 'primates', 'owl': 'strigiformes', 'owls': 'strigiformes', 'frog': 'anura', 'frogs': 'anura',
  'bat': 'chiroptera', 'bats': 'chiroptera', 'rodent': 'rodentia', 'rodents': 'rodentia', 'crab': 'decapoda', 'butterfly': 'lepidoptera',
};

export function buildSearch(index) {
  const taxa = buildTaxonLookup(index);
  const rows = index.animals.map((a) => ({
    id: a.id, label: a.common_name, sci: a.scientific_name, f: fold(a.common_name), s: fold(a.scientific_name),
    al: (a.aliases || []).map(fold),
  }));
  return { rows, taxa, index };
}

// opts: {exclude:Set<id>, allowed:Set<id>|null, limit}
export function search(S, query, opts = {}) {
  const q = fold(query);
  const limit = opts.limit || 8;
  if (!q) return [];
  const out = [];
  const seen = new Set();
  for (const r of S.rows) {
    if (opts.exclude?.has(r.id) || (opts.allowed && !opts.allowed.has(r.id))) continue;
    let score = -1;
    if (r.f === q) score = 100;
    else if (r.f.startsWith(q)) score = 80;
    else if (r.f.split(' ').some((w) => w.startsWith(q))) score = 65;
    else if (r.al.some((x) => x.startsWith(q))) score = 60;
    else if (r.s.startsWith(q)) score = 55;
    else if (r.f.includes(q)) score = 40;
    else if (q.length >= 4) {
      const d = Math.min(lev(q, r.f.slice(0, q.length + 1), 2), ...r.f.split(' ').map((w) => lev(q, w, 2)));
      if (d <= (q.length >= 6 ? 2 : 1)) score = 20 - d;
    }
    if (score >= 0) out.push({ score, kind: 'animal', id: r.id, label: r.label, why: r.sci });
  }
  out.sort((a, b) => b.score - a.score || a.label.length - b.label.length);
  const res = out.slice(0, limit);
  for (const r of res) seen.add(r.id);
  // taxon probes
  const tname = GROUP_WORDS[q] || q;
  const hits = S.taxa.get(tname);
  if (hits && !opts.noProbe) for (const h of hits) res.push({ kind: 'taxon', name: h.name, rank: h.rank, key: h.key, label: h.name, why: `${h.rank} · ${h.size} animals · probe (1 move)` });
  return res;
}
