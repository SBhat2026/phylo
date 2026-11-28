import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from '../../tools/lib.mjs';
const animals = readJson('animals.json');
test('2760 animals, none dropped', () => assert.equal(animals.length, 2760));
test('ids unique and slug-shaped', () => {
  const ids = animals.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});
test('legacy fields intact', () => {
  for (const a of animals)
    for (const k of ['common_name', 'scientific_name', 'kingdom', 'phylum', 'class', 'order', 'family', 'genus', 'species', 'diet', 'continents', 'notes', 'tier'])
      assert.ok(k in a, `${a.id} missing ${k}`);
});
