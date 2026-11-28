import { hash } from './rng.js';

export const EPOCH = '2026-12-07'; // puzzle #1 (launch Monday)
export const SALT = 'phylo-v1';
export const DAY_LABELS = ['Familiar day', 'Familiar day', 'Familiar day', 'Familiar day', 'Known day', 'Known day', 'Weird day']; // Mon..Sun

const pad = (n) => String(n).padStart(2, '0');
export function dateKey(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function utcDay(key) { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; }
export function puzzleNumber(key) { return utcDay(key) - utcDay(EPOCH) + 1; }
export function weekdayMon0(key) { const [y, m, d] = key.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; }
export function addDays(key, n) { const t = new Date((utcDay(key) + n) * 86400000); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; }

// fetchJson injectable. Schedule is append-only in data/schedule/YYYY-MM.json.
export async function getDaily(key, data, fetchJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))), base = '') {
  const dayLabel = DAY_LABELS[weekdayMon0(key)];
  try {
    const sched = await fetchJson(`${base}data/schedule/${key.slice(0, 7)}.json`);
    if (sched[key]) return { puzzleId: key, targetId: sched[key], dayLabel, number: puzzleNumber(key), offline: false };
  } catch (e) { /* fall through */ }
  const pool = data.poolIds;
  const targetId = pool[hash(SALT + key) % pool.length];
  return { puzzleId: key, targetId, dayLabel, number: puzzleNumber(key), offline: true };
}

export function pickPractice(filters, data, rand = Math.random) {
  const f = { fame: 2, classes: null, continents: null, ...filters };
  let ids = data.animals.filter((a) => a.fame <= f.fame && (!f.classes || f.classes.includes(a.class)) &&
    (!f.continents || a.continents.some((c) => f.continents.includes(c)))).map((a) => a.id);
  if (!ids.length) ids = data.animals.map((a) => a.id);
  const targetId = ids[Math.floor(rand() * ids.length)];
  return { puzzleId: 'practice-' + Math.floor(rand() * 1e9).toString(36), targetId };
}
