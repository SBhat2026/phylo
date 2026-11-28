import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const animals = JSON.parse(readFileSync(new URL('../../animals.json', import.meta.url), 'utf8'));
const ENUM = {
  size: ['tiny', 'small', 'medium', 'large', 'huge'],
  activity: ['diurnal', 'nocturnal', 'crepuscular', 'cathemeral'],
  status: ['LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'DD'],
};
test('enriched enum fields are valid', () => {
  for (const a of animals) for (const [k, vals] of Object.entries(ENUM))
    if (a[k] !== undefined) assert.ok(vals.includes(a[k]), `${a.id}.${k}=${a[k]}`);
});
test('mass_kg numeric when present; aliases are string arrays', () => {
  for (const a of animals) {
    if (a.mass_kg !== undefined) assert.ok(typeof a.mass_kg === 'number' && a.mass_kg >= 0, a.id);
    if (a.aliases !== undefined) assert.ok(Array.isArray(a.aliases) && a.aliases.every((s) => typeof s === 'string'), a.id);
  }
});
