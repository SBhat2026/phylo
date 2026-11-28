import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../../src/meta/storage.js';
import { currentStreak, replay } from '../../src/meta/streak.js';
import * as stats from '../../src/meta/stats.js';
import { listPast } from '../../src/meta/archive.js';
import { buildShare, share } from '../../src/meta/share.js';
import { exportCode, importCode } from '../../src/meta/export.js';
import * as settings from '../../src/meta/settings.js';

function fakeLS(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; } };
}
const fresh = (init) => { store.setBackend(fakeLS(init)); settings.reload(); };
const W = { won: true, moves: 5, hints: 0 }, L = { won: false, moves: 15, hints: 0 };

test('streak: consecutive wins', () => {
  const h = { '2026-12-07': W, '2026-12-08': W, '2026-12-09': W };
  assert.equal(currentStreak(h, '2026-12-09').count, 3);
  assert.equal(currentStreak(h, '2026-12-10').count, 3); // today not played yet
});
test('streak: one missed day uses grace, two reset', () => {
  const h = { '2026-12-07': W, '2026-12-08': W, '2026-12-10': W };
  const s = currentStreak(h, '2026-12-10'); assert.equal(s.count, 3); assert.equal(s.graceReady, false);
  const h2 = { '2026-12-07': W, '2026-12-08': W, '2026-12-11': W };
  assert.equal(currentStreak(h2, '2026-12-11').count, 1);
});
test('streak: loss keeps streak once, second loss within 14d resets, grace regenerates', () => {
  const h = { '2026-12-07': W, '2026-12-08': L, '2026-12-09': W };
  assert.equal(currentStreak(h, '2026-12-09').count, 2);
  h['2026-12-10'] = L; assert.equal(currentStreak(h, '2026-12-10').count, 0);
  const g = { '2026-12-01': W, '2026-12-02': L, '2026-12-16': W, '2026-12-17': L };
  assert.equal(replay(g).count, 1); // grace regenerated after 14 days: second loss kept the streak
});
test('streak: miss yesterday, not yet played today = at risk, 2+ missed = 0', () => {
  const h = { '2026-12-07': W, '2026-12-08': W };
  const s = currentStreak(h, '2026-12-10'); assert.equal(s.count, 2); assert.equal(s.atRisk, true);
  assert.equal(currentStreak(h, '2026-12-11').count, 0);
});
test('streak: year change and DST-safe (pure date keys)', () => {
  const h = { '2026-12-30': W, '2026-12-31': W, '2027-01-01': W };
  assert.equal(currentStreak(h, '2027-01-01').count, 3);
  const dst = { '2027-03-13': W, '2027-03-14': W, '2027-03-15': W };
  assert.equal(currentStreak(dst, '2027-03-15').count, 3);
});
test('streak: traveling across timezones just changes the local key; same-day replay is ignored', () => {
  fresh();
  assert.equal(stats.recordResult({ dateKey: '2026-12-07', won: true, movesUsed: 4 }).recorded, true);
  assert.equal(stats.recordResult({ dateKey: '2026-12-07', won: false, movesUsed: 15 }).recorded, false);
  assert.equal(stats.getStats('daily', '2026-12-07').won, 1);
});
test('stats: distribution, avg, hint-free, practice/archive separate', () => {
  fresh();
  stats.recordResult({ dateKey: '2026-12-07', won: true, movesUsed: 4, hintsUsed: 1 });
  stats.recordResult({ dateKey: '2026-12-08', won: true, movesUsed: 6, firstGuessClass: true });
  stats.recordResult({ dateKey: '2026-12-09', won: false, movesUsed: 15 });
  stats.recordResult({ mode: 'practice', won: true, movesUsed: 3 });
  stats.recordResult({ mode: 'archive', dateKey: '2026-12-07', won: false, movesUsed: 15 });
  const s = stats.getStats('daily', '2026-12-09');
  assert.deepEqual([s.played, s.won, s.winPct, s.avgMoves, s.hintFreeWins, s.firstTryClass, s.dist[4], s.dist[6], s.lost], [3, 2, 67, 5, 1, 1, 1, 1, 1]);
  assert.equal(stats.getStats('practice').played, 1);
  assert.equal(stats.getStats('archive').played, 1);
  assert.equal(s.current, 2); // grace kept streak through the loss
});
test('migration: old phylo_stats_* folded (max maxStreak, summed counts, latest currentStreak)', () => {
  fresh({
    phylo_stats_easy: JSON.stringify({ played: 10, won: 8, currentStreak: 3, maxStreak: 5, lastDate: '2026-11-20', dist: { 4: 2 } }),
    phylo_stats_hard: JSON.stringify({ played: 4, won: 1, currentStreak: 1, maxStreak: 9, lastDate: '2026-11-27', dist: { 4: 1 } }),
  });
  const s = stats.getStats('daily', '2026-12-07');
  assert.equal(s.played, 14); assert.equal(s.won, 9); assert.equal(s.max, 9); assert.equal(s.dist[4], 3);
  assert.equal(store.legacy('phylo_stats_easy').played, 10); // old keys kept
});
test('archive: lists #1..yesterday; daily completion shows, nothing before launch', () => {
  fresh();
  assert.equal(listPast('2026-12-07').length, 0);
  stats.recordResult({ dateKey: '2026-12-07', won: true, movesUsed: 5 });
  const l = listPast('2026-12-09'); assert.equal(l.length, 2);
  assert.deepEqual([l[0].number, l[0].status, l[1].status], [1, 'won', 'new']);
});
test('storage: falls back to memory when localStorage throws', () => {
  store.setBackend({ getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() {}, key: () => null, length: 0 });
  store.set('a', { n: 1 }); assert.deepEqual(store.get('a'), { n: 1 });
});
test('export/import round trip + garbage rejected', () => {
  fresh();
  stats.recordResult({ dateKey: '2026-12-07', won: true, movesUsed: 5 }); settings.set('theme', 'dark');
  const code = exportCode();
  fresh();
  assert.equal(stats.getStats('daily', '2026-12-07').played, 0);
  assert.equal(importCode(code).ok, true);
  assert.equal(stats.getStats('daily', '2026-12-07').won, 1); assert.equal(settings.get('theme'), 'dark');
  assert.equal(importCode('!!notbase64').ok, false); assert.equal(importCode(btoa('{"a":1}')).ok, false);
});
test('settings: defaults, persistence, subscribe, html attrs', () => {
  fresh(); const root = { dataset: {} }; const seen = [];
  const un = settings.subscribe((k, v) => seen.push([k, v]));
  settings.set('contrast', true); settings.set('motion', 'reduce'); settings.apply(root);
  assert.deepEqual([root.dataset.theme, root.dataset.contrast, root.dataset.motion], ['auto', 'high', 'reduce']);
  assert.deepEqual(seen, [['contrast', true], ['motion', 'reduce']]); un();
  assert.equal(settings.set('bogus', 1), false);
});

const rows = (bands) => bands.map((b) => (b === 'p' ? { kind: 'probe', yes: true } : { kind: 'guess', result: { band: b } }));
test('share: golden daily win with hints, streak, hard', () => {
  const g = { rows: rows([0, 1, 2, 'p', 3, 6]), status: 'won', movesUsed: 6, hintsUsed: 2, maxMoves: 15 };
  const s = buildShare({ game: g, mode: 'daily', number: 37, streak: { count: 12 }, settings: { hard: true }, targetClass: 'Mammalia' });
  assert.equal(s.text, 'Phylo #37 · 6/15 🔥12\n⬛🟥🟧🔍🟨⭐  (💡2 🎯)\nA mammal day\nhttps://playphylo.org');
  assert.match(s.alt, /^Phylo #37, 6\/15 🔥12\. 1 ⬛ cold, 2 🟥 far, 3 🟧 same class, 4 🔍 probe yes, 5 🟨 same order, 6 ⭐ got it\. 2 hints used\. Hard mode\.$/);
  assert.equal(s.text.split('\n')[1].includes('http'), false);
});
test('share: loss, practice and archive prefixes, high contrast shapes, no class spoiler on win beyond class', () => {
  const g = { rows: rows([1, 2]), status: 'lost', movesUsed: 15, hintsUsed: 0, maxMoves: 15 };
  assert.equal(buildShare({ game: g, number: 3, targetClass: 'Aves' }).text, 'Phylo #3 · X/15\n🟥🟧\nStumped by a bird\nhttps://playphylo.org');
  assert.ok(buildShare({ game: g, mode: 'practice', number: 0 }).text.startsWith('Phylo practice · X/15'));
  assert.ok(buildShare({ game: g, mode: 'archive', number: 9 }).text.startsWith('Phylo archive #9'));
  assert.ok(buildShare({ game: g, number: 3, settings: { contrast: true } }).text.includes('⬜🟧'));
});
test('share: niche + closer lines; share() clipboard fallback and Web Share', async () => {
  const n = buildShare({ mode: 'niche', number: 5, streak: { count: 3 }, game: { rounds: [{ score: 90 }, { score: 65 }, { score: 45 }, { score: 10 }, { score: 100 }] } });
  assert.equal(n.text, 'Phylo Niche #5 · 310/500 🔥3\n🟩🟨🟧🟥🟩\nhttps://playphylo.org');
  const c = buildShare({ mode: 'closer', number: 5, game: { rounds: [{ correct: true }, { correct: false }] } });
  assert.equal(c.text.split('\n')[1], '✅❌');
  let copied; assert.equal(await share({ text: 'x' }, { navigator: { clipboard: { writeText: async (t) => { copied = t; } } } }), 'copied'); assert.equal(copied, 'x');
  assert.equal(await share({ text: 'x' }, { navigator: { share: async () => {} } }), 'shared');
  assert.equal(await share({ text: 'x' }, { navigator: {} }), 'failed');
  assert.equal(await n.imageBlob(), null); // no canvas in Node
});
