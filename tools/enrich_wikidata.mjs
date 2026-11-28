// Wikidata (CC0) -> wikidata id, status (P141), mass_kg (P2067, SI-normalized), aliases, image file (P18).
// Joins on P225 = scientific_name. Idempotent; raw responses cached in data/cache/ (gitignored).
// Writes data/fixes/a_wikidata.json (patch, applied by tools/apply_fixes.mjs). Only fills fields not already set.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson, writeJson } from './lib.mjs';

const UA = 'phylo-enrich/0.1 (https://github.com/SBhat2026/phylo)';
const STATUS = { Q211005: 'LC', Q719675: 'NT', Q278113: 'VU', Q11394: 'EN', Q219127: 'CR', Q239509: 'EW', Q237350: 'EX', Q3245245: 'DD' };
const cacheDir = join(ROOT, 'data/cache/wikidata');
mkdirSync(cacheDir, { recursive: true });

const animals = readJson('animals.json');
const names = [...new Set(animals.map((a) => a.scientific_name).filter(Boolean))];
const CH = 120;
const rows = new Map();

async function sparql(q) {
  for (let t = 0; t < 5; t++) {
    const r = await fetch('https://query.wikidata.org/sparql', {
      method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'query=' + encodeURIComponent(q),
    });
    if (r.ok) return r.json();
    await new Promise((s) => setTimeout(s, 3000 * (t + 1)));
  }
  throw new Error('sparql failed');
}
for (let i = 0; i < names.length; i += CH) {
  const chunk = names.slice(i, i + CH);
  const f = join(cacheDir, `chunk_${i}.json`);
  let data;
  if (existsSync(f)) data = JSON.parse(readFileSync(f, 'utf8'));
  else {
    const vals = chunk.map((n) => JSON.stringify(n)).join(' ');
    data = await sparql(`SELECT ?n ?item (SAMPLE(?st) AS ?status) (GROUP_CONCAT(DISTINCT STR(?m); separator="|") AS ?masses)
      (SAMPLE(?im) AS ?img) (GROUP_CONCAT(DISTINCT ?al; separator="|") AS ?aliases) WHERE {
      VALUES ?n { ${vals} } ?item wdt:P225 ?n .
      OPTIONAL { ?item wdt:P141 ?st } OPTIONAL { ?item p:P2067/psn:P2067/wikibase:quantityAmount ?m }
      OPTIONAL { ?item wdt:P18 ?im }
      OPTIONAL { ?item rdfs:label ?al FILTER(LANG(?al)="en") } }
      GROUP BY ?n ?item`);
    writeFileSync(f, JSON.stringify(data));
    await new Promise((s) => setTimeout(s, 1500));
  }
  for (const b of data.results.bindings) {
    const n = b.n.value;
    const cur = { item: b.item.value.split('/').pop(), status: STATUS[b.status?.value.split('/').pop()],
      masses: (b.masses?.value || '').split('|').filter(Boolean).map(Number).filter((x) => x > 0),
      img: b.img ? decodeURIComponent(b.img.value.split('/Special:FilePath/')[1] || '') : '',
      labels: (b.aliases?.value || '').split('|').filter(Boolean) };
    if (rows.has(n)) rows.get(n).ambiguous = true; else rows.set(n, cur);
  }
  process.stderr.write(`\r${Math.min(i + CH, names.length)}/${names.length}`);
}
const patch = {}, review = [];
for (const a of animals) {
  const r = rows.get(a.scientific_name);
  if (!r) continue;
  const p = {};
  if (r.ambiguous) review.push(`- ${a.id}: scientific name matches several Wikidata items; used ${r.item}`);
  p.wikidata = r.item;
  if (r.status && !a.status) p.status = r.status;
  if (r.masses.length && a.mass_kg == null) p.mass_kg = Number(r.masses.sort((x, y) => x - y)[Math.floor(r.masses.length / 2)].toPrecision(4));
  if (r.img && !a.image_file) p.image_file = r.img;
  const al = r.labels.filter((l) => l.toLowerCase() !== a.common_name.toLowerCase());
  if (al.length && !a.aliases) p.aliases = al;
  patch[a.id] = p;
}
writeJson('data/fixes/a_wikidata.json', patch);
writeFileSync(join(ROOT, 'data/review/a_wikidata.md'),
  `# Wikidata join\n\nMatched ${Object.keys(patch).length}/${animals.length} by P225.\n\n## Ambiguous\n${review.join('\n') || '(none)'}\n\n## Unmatched\n` +
  animals.filter((a) => !patch[a.id]).map((a) => `- ${a.id} (${a.scientific_name})`).join('\n') + '\n');
console.log(`\nmatched ${Object.keys(patch).length}/${animals.length}`);
