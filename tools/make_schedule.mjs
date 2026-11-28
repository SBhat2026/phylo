// Append-only daily schedule: writes data/schedule/YYYY-MM.json for months not yet present.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { load, root } from './node_data.mjs';
import { EPOCH, SALT, addDays, weekdayMon0 } from '../src/engine/daily.js';
import { hash, mulberry32, shuffle } from '../src/engine/rng.js';

const MONTHS = +(process.argv[2] || 24);
const data = await load();
const pool = data.pool;
const byId = data.byId;
const dir = join(root, 'data/schedule');
mkdirSync(dir, { recursive: true });

// load already-scheduled history so past days never change
const sched = {};
for (const m of new Set(Array.from({ length: MONTHS + 1 }, (_, i) => addDays(EPOCH, i * 31).slice(0, 7)))) {
  const f = join(dir, m + '.json');
  if (existsSync(f)) Object.assign(sched, JSON.parse(readFileSync(f, 'utf8')));
}
const rand = mulberry32(hash(SALT));
const isolated = pool.filter((p) => p.isolation <= 15);
const fam1 = pool.filter((p) => p.fame === 1);
const lastUsed = new Map(), lastOrder = [];
for (const [k, id] of Object.entries(sched)) lastUsed.set(id, k);
let prevClass = '';
const days = MONTHS * 31;
for (let i = 0; i < days; i++) {
  const key = addDays(EPOCH, i);
  if (sched[key]) { prevClass = byId.get(sched[key]).class; continue; }
  const wd = weekdayMon0(key);
  const base = wd <= 3 ? fam1 : wd <= 5 ? pool : isolated;
  const cand = shuffle(base, rand);
  const ok = (p) => {
    const lu = lastUsed.get(p.id);
    if (lu && lu > addDays(key, -365)) return false;
    return p.cls !== prevClass && !lastOrder.slice(-14).includes(p.order);
  };
  const pick = cand.find(ok) || cand.find((p) => p.cls !== prevClass) || cand[0];
  sched[key] = pick.id; lastUsed.set(pick.id, key); lastOrder.push(pick.order); prevClass = pick.cls;
}
const byMonth = {};
for (const [k, id] of Object.entries(sched)) (byMonth[k.slice(0, 7)] ||= {})[k] = id;
for (const [m, v] of Object.entries(byMonth)) {
  const f = join(dir, m + '.json');
  if (existsSync(f)) continue; // append-only
  writeFileSync(f, JSON.stringify(v, null, 0));
}
console.log('months', Object.keys(byMonth).length, 'days', Object.keys(sched).length);
