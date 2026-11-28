// Per-mode stats. 'daily' (and 'niche'/'closer') keep a dated history and streak; 'practice'/'archive'
// keep small tallies only and never touch the daily streak.
import * as store from './storage.js';
import { currentStreak } from './streak.js';

export const MAX_MOVES = 15;
const STREAK_MODES = ['daily', 'niche', 'closer'];
const hkey = (m) => 'hist.' + m;

function migrate() {
  if (store.get('migrated')) return;
  const old = ['easy', 'medium', 'hard'].map((d) => store.legacy('phylo_stats_' + d)).filter(Boolean);
  if (old.length) {
    const latest = old.reduce((a, b) => ((b.lastDate || '') > (a.lastDate || '') ? b : a));
    store.set('seed.daily', {
      count: latest.currentStreak || 0, lastDate: latest.lastDate || null,
      max: Math.max(...old.map((o) => o.maxStreak || 0)),
      played: old.reduce((n, o) => n + (o.played || 0), 0), won: old.reduce((n, o) => n + (o.won || 0), 0),
      dist: old.reduce((d, o) => { for (const [k, v] of Object.entries(o.dist || {})) d[k] = (d[k] || 0) + v; return d; }, {}),
    });
  }
  store.set('migrated', 1);
}

// Idempotent per (mode, dateKey) for streak modes: the first completed result for a date wins.
export function recordResult({ mode = 'daily', dateKey, won, movesUsed, hintsUsed = 0, firstGuessClass = false }) {
  migrate();
  const entry = { won: !!won, moves: movesUsed, hints: hintsUsed, fc: firstGuessClass ? 1 : 0 };
  if (STREAK_MODES.includes(mode)) {
    const h = store.get(hkey(mode), {});
    if (h[dateKey]) return { recorded: false, stats: getStats(mode, dateKey) };
    h[dateKey] = entry; store.set(hkey(mode), h);
  } else if (mode === 'archive') {
    const h = store.get(hkey('archive'), {});
    h[dateKey] = entry; store.set(hkey('archive'), h);   // replays overwrite; tally is derived
  } else {
    const t = store.get('tally.' + mode, { played: 0, won: 0, moves: 0 });
    t.played++; if (won) { t.won++; t.moves += movesUsed; }
    store.set('tally.' + mode, t);
  }
  return { recorded: true, stats: getStats(mode, dateKey) };
}

export function hasPlayed(mode, dateKey) { return !!store.get(hkey(mode), {})[dateKey]; }

export function getStats(mode = 'daily', today = null) {
  migrate();
  if (STREAK_MODES.includes(mode)) {
    const h = store.get(hkey(mode), {});
    const seed = mode === 'daily' ? store.get('seed.daily') : null;
    const es = Object.values(h);
    const wins = es.filter((e) => e.won);
    const dist = Object.fromEntries(Array.from({ length: MAX_MOVES }, (_, i) => [i + 1, 0]));
    for (const e of wins) dist[Math.min(MAX_MOVES, Math.max(1, e.moves))]++;
    for (const [k, v] of Object.entries(seed?.dist || {})) if (dist[k] != null) dist[k] += v;
    const played = es.length + (seed?.played || 0), won = wins.length + (seed?.won || 0);
    const st = today ? currentStreak(h, today, seed) : { count: 0, max: 0, graceReady: true, atRisk: false, label: '' };
    const sumMoves = wins.reduce((n, e) => n + e.moves, 0);
    return {
      played, won, winPct: played ? Math.round((100 * won) / played) : 0,
      current: st.count, max: st.max, graceReady: st.graceReady, atRisk: st.atRisk, streakLabel: st.label,
      dist, lost: played - won, avgMoves: wins.length ? +(sumMoves / wins.length).toFixed(1) : 0,
      hintFreeWins: wins.filter((e) => !e.hints).length, firstTryClass: es.filter((e) => e.fc).length,
    };
  }
  if (mode === 'archive') {
    const es = Object.values(store.get(hkey('archive'), {}));
    const won = es.filter((e) => e.won);
    return { played: es.length, won: won.length, winPct: es.length ? Math.round((100 * won.length) / es.length) : 0, avgMoves: won.length ? +(won.reduce((n, e) => n + e.moves, 0) / won.length).toFixed(1) : 0 };
  }
  const t = store.get('tally.' + mode, { played: 0, won: 0, moves: 0 });
  return { played: t.played, won: t.won, winPct: t.played ? Math.round((100 * t.won) / t.played) : 0, avgMoves: t.won ? +(t.moves / t.won).toFixed(1) : 0 };
}
