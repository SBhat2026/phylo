// Idempotent: adds id, fame, isolation to animals.json (never drops/renames), writes data/pool.json.
// ids are written once and preserved on re-runs.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const animals = JSON.parse(readFileSync(join(root, 'animals.json'), 'utf8'));
const easy = new Set(JSON.parse(readFileSync(join(root, 'data/easy_names.json'), 'utf8')));

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const used = new Set(animals.map((a) => a.id).filter(Boolean));
for (const a of animals) {
  if (a.id) continue;
  let id = slug(a.scientific_name || '');
  if (!id || used.has(id)) id = slug((a.scientific_name || '') + ' ' + a.common_name);
  if (!id) id = slug(a.common_name);
  let n = 2, base = id;
  while (used.has(id)) id = base + '-' + n++;
  a.id = id; used.add(id);
}

const orderCount = {};
for (const a of animals) orderCount[a.order] = (orderCount[a.order] || 0) + 1;
const RANKS = ['kingdom', 'phylum', 'class', 'order', 'family', 'genus', 'species'];
for (const a of animals) {
  // fame is derived from the legacy hand-curated EASY set + tier until Wikidata sitelinks are ingested.
  if (a.sitelinks == null) a.fame = easy.has(a.common_name) || a.tier === 1 ? 1 : a.tier === 2 ? 2 : 3; // sitelinks-derived fame (from data fixes) wins
  a.isolation = (orderCount[a.order] || 1) - 1;
}

const oldPar = new Map(JSON.parse(readFileSync(join(root, 'data/pool.json'), 'utf8')).map((p) => [p.id, p.par]));
const pool = animals
  .filter((a) => a.fame <= 2 && RANKS.every((r) => a[r]) && (a.notes || '').length >= 60)
  .map((a) => ({ id: a.id, fame: a.fame, isolation: a.isolation, cls: a.class, order: a.order, ...(oldPar.has(a.id) ? { par: oldPar.get(a.id) } : {}) }));

writeFileSync(join(root, 'animals.json'), JSON.stringify(animals));
writeFileSync(join(root, 'data/pool.json'), JSON.stringify(pool));
console.log(`animals ${animals.length}, ids unique ${used.size}, pool ${pool.length}`);
