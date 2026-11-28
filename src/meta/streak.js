// Streak = consecutive local dates with a WIN. One grace day (miss one day, or take one loss)
// regenerates 14 days after use. State is a pure replay of the per-mode history, so it is testable
// and cannot drift. history: { 'YYYY-MM-DD': {won:boolean, ...} }; seed: {count,max,lastDate} from migration.
import { addDays } from '../engine/daily.js';

export const GRACE_REGEN_DAYS = 14;
const dayNum = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const gap = (a, b) => dayNum(b) - dayNum(a);

function graceAvailable(st, key) { return st.graceUsed == null || gap(st.graceUsed, key) >= GRACE_REGEN_DAYS; }

export function replay(history, seed = null) {
  const st = { count: seed?.count || 0, max: seed?.max || 0, last: seed?.lastDate || null, graceUsed: seed?.graceUsed || null };
  for (const key of Object.keys(history).sort()) {
    if (st.last) {
      const missed = gap(st.last, key) - 1;
      if (missed >= 1) {
        if (missed === 1 && st.count > 0 && graceAvailable(st, addDays(key, -1))) st.graceUsed = addDays(key, -1);
        else st.count = 0;
      }
    }
    if (history[key].won) st.count++;
    else if (st.count > 0 && graceAvailable(st, key)) st.graceUsed = key;
    else st.count = 0;
    st.max = Math.max(st.max, st.count);
    st.last = key;
  }
  return st;
}

// -> {count, max, graceReady, atRisk}. `today` is the player's local dateKey.
export function currentStreak(history, today, seed = null) {
  const st = replay(history, seed);
  let count = st.count;
  let atRisk = false;
  if (st.last && count > 0) {
    const sinceLast = gap(st.last, today);
    if (sinceLast > 2) count = 0;
    else if (sinceLast === 2) {
      if (graceAvailable(st, addDays(today, -1))) atRisk = true; else count = 0;
    }
  }
  const graceReady = graceAvailable(st, today);
  return { count, max: Math.max(st.max, count), graceReady, atRisk, label: `Streak ${count} · ${graceReady ? 'grace day ready' : 'grace day used'}` };
}
