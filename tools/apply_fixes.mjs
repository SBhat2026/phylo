// Applies data/fixes/*.json ({id: {field: value}}) to animals.json. Idempotent; the only writer of animals.json
// besides add_ids.mjs. Rules: ids are immutable, unknown ids are an error, `null` value deletes nothing (sets null).
// Usage: node tools/apply_fixes.mjs [--check]   (--check exits 1 if animals.json would change)
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson, writeJson } from './lib.mjs';

const check = process.argv.includes('--check');
const animals = readJson('animals.json');
const byId = new Map(animals.map((a) => [a.id, a]));
const dir = join(ROOT, 'data/fixes');
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const errors = [];
let changed = 0;
const seen = new Map(); // id.field -> file, to detect two patch files disagreeing
for (const f of files) {
  const patch = readJson(`data/fixes/${f}`);
  for (const [id, fields] of Object.entries(patch)) {
    const a = byId.get(id);
    if (!a) { errors.push(`${f}: unknown id ${id}`); continue; }
    for (const [k, v] of Object.entries(fields)) {
      if (k === 'id') { errors.push(`${f}: ${id}: id is immutable`); continue; }
      const key = `${id}.${k}`;
      if (seen.has(key) && JSON.stringify(a[k]) !== JSON.stringify(v))
        errors.push(`${f}: ${key} also patched by ${seen.get(key)}`);
      seen.set(key, f);
      if (JSON.stringify(a[k]) !== JSON.stringify(v)) { a[k] = v; changed++; }
    }
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(2); }
if (check) { console.log(`${changed} pending changes`); process.exit(changed ? 1 : 0); }
writeJson('animals.json', animals);
console.log(`applied ${files.length} patch files, ${changed} field changes`);
