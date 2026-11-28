// Brief 5.1. Writes `id` once; existing ids are never regenerated. Idempotent.
import { readJson, writeJson, slugify } from './lib.mjs';
const animals = readJson('animals.json');
const count = {};
for (const a of animals) { const s = slugify(a.scientific_name); count[s] = (count[s] || 0) + 1; }
const used = new Set(animals.filter((a) => a.id).map((a) => a.id));
let added = 0;
for (const a of animals) {
  if (a.id) continue;
  const s = slugify(a.scientific_name);
  let id = s && count[s] === 1 ? s : s ? slugify(`${a.scientific_name}-${a.common_name}`) : slugify(a.common_name);
  if (used.has(id)) throw new Error(`id collision: ${id}`);
  used.add(id); a.id = id; added++;
}
// keep `id` first in each record
writeJson('animals.json', animals.map((a) => ({ id: a.id, ...a })));
console.log(`ids added: ${added}, total ${animals.length}`);
