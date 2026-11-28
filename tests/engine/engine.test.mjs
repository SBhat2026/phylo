import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { load, root } from '../../tools/node_data.mjs';
import { evaluateGuess } from '../../src/engine/feedback.js';
import { createGame } from '../../src/engine/game.js';
import { candidateIds } from '../../src/engine/candidates.js';
import { search } from '../../src/engine/search.js';
import { depthBetween } from '../../src/engine/taxonomy.js';
import { dateKey, puzzleNumber, addDays, weekdayMon0, getDaily } from '../../src/engine/daily.js';

const data = await load();
const { index } = data;
const A = (name) => data.animals.find((a) => a.common_name === name);

test('2760 animals, ids unique and non-empty', () => {
  assert.equal(data.animals.length, 2760);
  const ids = new Set(data.animals.map((a) => a.id));
  assert.equal(ids.size, 2760);
  assert.ok(data.animals.every((a) => a.id && typeof a.common_name === 'string'));
});

test('original fields preserved', () => {
  const orig = JSON.parse(readFileSync(new URL('./fixture_first.json', import.meta.url), 'utf8'));
  const a = A(orig.common_name);
  for (const k of Object.keys(orig)) assert.deepEqual(a[k], orig[k]);
});

test('closeness matches brief examples and is monotonic in depth', () => {
  const t = A('Lion');
  const mammal = data.animals.find((a) => a.class === 'Mammalia' && a.order !== t.order);
  const r = evaluateGuess(mammal, t, index);
  assert.equal(r.sharedRank, 'class');
  assert.equal(r.closeness, Math.round(100 * (1 - Math.log(r.sharedSize) / Math.log(2760))));
  assert.ok(r.closeness >= 15 && r.closeness <= 19, 'mammalia ~17, got ' + r.closeness);
  assert.equal(evaluateGuess(t, t, index).closeness, 100);
  // monotonic: deeper shared clade => >= closeness (sample)
  const byDepth = {};
  for (const g of data.animals.slice(0, 600)) { const e = evaluateGuess(g, t, index); (byDepth[e.depth] ||= []).push(e.closeness); }
  const mins = Object.keys(byDepth).sort().map((d) => Math.min(...byDepth[d]));
  for (let i = 1; i < mins.length; i++) assert.ok(mins[i] >= mins[i - 1] - 0.0001);
});

test('candidate counter equals brute force', () => {
  const t = A('Lion');
  const gs = [A('Eagle') || data.animals[5], A('Tiger') || data.animals[9]].filter(Boolean);
  const cons = gs.map((g) => ({ type: 'guess', id: g.id, depth: depthBetween(index, g.id, t.id) }));
  const fast = candidateIds(index, cons);
  const slow = data.animals.filter((a) => cons.every((c) => a.id !== c.id && depthBetween(index, c.id, a.id) === c.depth)).map((a) => a.id);
  assert.deepEqual(fast, slow);
  assert.ok(fast.includes(t.id));
});

test('game flow: guess, probe, hint, win, replay via serialize', () => {
  const t = A('Lion');
  const g = createGame({ mode: 'practice', puzzleId: 'x', targetId: t.id }, data);
  const dog = data.animals.find((a) => a.class === 'Mammalia' && a.order === 'Carnivora' && a.family !== t.family);
  let r = g.apply({ type: 'guess', id: dog.id });
  assert.ok(r.ok); assert.equal(r.result.result.sharedRank, 'order');
  assert.equal(g.apply({ type: 'guess', id: dog.id }).ok, false, 'dupe rejected');
  const key = `5|${index.paths.get(t.id).slice(0, 5).join('>')}`;
  r = g.apply({ type: 'probe', key, name: t.family });
  assert.ok(r.ok); assert.equal(r.result.yes, true);
  assert.ok(g.state().candidates < 200);
  assert.equal(g.apply({ type: 'hint', kind: 'rank' }).ok, true);
  assert.equal(g.state().movesUsed, 3);
  g.apply({ type: 'guess', id: t.id });
  assert.equal(g.state().status, 'won');
  const g2 = createGame({ mode: 'practice', puzzleId: 'x', targetId: t.id }, data);
  g2.restore(g.serialize());
  assert.deepEqual(g2.state().rows, g.state().rows);
});

test('loses at move budget and on give up', () => {
  const t = A('Lion');
  const g = createGame({ mode: 'practice', puzzleId: 'y', targetId: t.id, maxMoves: 3 }, data);
  const others = data.animals.filter((a) => a.id !== t.id).slice(0, 3);
  others.forEach((o) => g.apply({ type: 'guess', id: o.id }));
  assert.equal(g.state().status, 'lost'); assert.ok(g.state().answer);
  const g3 = createGame({ mode: 'practice', puzzleId: 'z', targetId: t.id }, data);
  g3.apply({ type: 'giveup' }); assert.equal(g3.state().status, 'lost');
});

test('search: names, typos, group words, taxon probes', () => {
  const ex = search(data.search, 'lion');
  assert.equal(ex[0].label, 'Lion');
  assert.ok(search(data.search, 'ligon').some((r) => r.label === 'Lion'));
  assert.ok(search(data.search, 'big cat').some((r) => r.kind === 'taxon' && r.name === 'Panthera'));
  assert.ok(search(data.search, 'Felidae').some((r) => r.kind === 'taxon'));
});

test('date util', () => {
  assert.equal(puzzleNumber('2026-12-07'), 1);
  assert.equal(puzzleNumber('2027-01-01'), 26);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(weekdayMon0('2026-12-07'), 0);
  assert.equal(dateKey(new Date(2026, 11, 7, 23, 59)), '2026-12-07');
});

test('schedule: valid ids, covers 24 months, daily resolves', async () => {
  const files = readdirSync(root + '/data/schedule');
  assert.ok(files.length >= 24);
  const ids = new Set(data.animals.map((a) => a.id));
  for (const f of files) for (const id of Object.values(JSON.parse(readFileSync(root + '/data/schedule/' + f, 'utf8')))) assert.ok(ids.has(id));
  const d = await getDaily('2026-12-07', data, async (u) => JSON.parse(readFileSync(root + '/' + u, 'utf8')));
  assert.equal(d.offline, false); assert.ok(ids.has(d.targetId));
  const off = await getDaily('2026-12-07', data, async () => { throw new Error('offline'); });
  assert.equal(off.offline, true);
});
