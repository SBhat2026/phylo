// Calibration: greedy bot (par) and naive human bot over the pool. Writes par into data/pool.json.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, root } from './node_data.mjs';
import { depthBetween } from '../src/engine/taxonomy.js';
import { candidateIds } from '../src/engine/candidates.js';
import { mulberry32, shuffle } from '../src/engine/rng.js';

const data = await load();
const { index } = data;
const rand = mulberry32(42);

const keysByDepth = [...index.members.keys()].filter((k) => { const d = +k.split('|')[0]; return d >= 2 && d <= 6; });
function play(targetId, strategy, max = 15) {
  const cons = [];
  const guessed = new Set();
  for (let n = 1; n <= max; n++) {
    const cands = candidateIds(index, cons).filter((i) => !guessed.has(i));
    if (!cands.length) return max + 1;
    const pr = strategy.probe?.(cands, cons);
    if (pr) {
      const inside = index.memberSets?.get(pr) ?? new Set(index.members.get(pr));
      cons.push({ type: 'probe', key: pr, yes: inside.has(targetId) });
      continue;
    }
    const g = strategy(cands);
    guessed.add(g);
    const d = depthBetween(index, g, targetId);
    if (g === targetId) return n;
    cons.push({ type: 'guess', id: g, depth: d });
  }
  return max + 1;
}

const naive = (c) => c[Math.floor(rand() * c.length)];
// bisecting probe: pick the clade whose in-candidate share is closest to half; only worthwhile while many candidates remain
const bisect = (cands, cons) => {
  if (cands.length <= 6) return null;
  const cs = new Set(cands); const used = new Set(cons.filter((c) => c.type === 'probe').map((c) => c.key));
  let best = null, bestGap = Infinity;
  for (const k of keysByDepth) {
    if (used.has(k)) continue;
    const m = index.members.get(k); let n = 0; for (const id of m) if (cs.has(id)) n++;
    if (!n || n === cands.length) continue;
    const gap = Math.abs(n - cands.length / 2);
    if (gap < bestGap) { bestGap = gap; best = k; }
  }
  return best;
};
naive.probe = null;
const greedy = (c) => {
  const trial = c.length > 60 ? shuffle(c, rand).slice(0, 60) : c;
  const sample = c.length > 300 ? shuffle(c, rand).slice(0, 300) : c;
  let best = trial[0], bestScore = Infinity;
  for (const g of trial) {
    const buckets = new Map();
    for (const s of sample) { const d = g === s ? 7 : depthBetween(index, g, s); buckets.set(d, (buckets.get(d) || 0) + 1); }
    let score = 0; for (const v of buckets.values()) score += v * v;
    if (score < bestScore) { bestScore = score; best = g; }
  }
  return best;
};

greedy.probe = null;
const naiveProbe = Object.assign((c) => naive(c), { probe: (cands, cons) => (cands.length > 40 && cons.filter((x) => x.type === 'probe').length < 3 ? bisect(cands, cons) : null) });
const pool = data.pool.slice(0, +(process.env.LIMIT || 1e9));
let naiveWins = 0, parSum = 0;
for (const p of pool) {
  p.par = +(((play(p.id, greedy) + play(p.id, greedy)) / 2).toFixed(1));
  parSum += p.par;
  if (play(p.id, naiveProbe) <= 15) naiveWins++;
}
console.log(`pool ${pool.length} avg par ${(parSum / pool.length).toFixed(2)} naive win rate ${(100 * naiveWins / pool.length).toFixed(1)}% par>8: ${pool.filter((p) => p.par > 8).length}`);
if (!process.env.LIMIT) writeFileSync(join(root, 'data/pool.json'), JSON.stringify(pool));
