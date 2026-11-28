// Boot + wiring. Only module that imports engine, meta and ui. B's ui/ and C's meta/ are used when present;
// otherwise the minimal fallback below keeps the game playable.
import { loadData, createGame, search, getDaily, dateKey, pickPractice, BANDS, RANKS, HINT_COST } from './engine/index.js';
import { renderFallback } from './fallback_ui.js';

const KEY = 'phylo.v2.games';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

async function boot() {
  const root = document.getElementById('app');
  const data = await loadData();
  const app = { data, mode: 'daily', game: null, meta: null, root };
  try { app.meta = await import('./meta/index.js'); } catch { /* meta layer not present yet */ }
  try { app.ui = await import('./ui/index.js'); } catch { app.ui = null; }

  async function start(mode) {
    app.mode = mode;
    let puzzle;
    if (mode === 'daily') puzzle = await getDaily(dateKey(), data);
    else puzzle = { ...pickPractice({ fame: 2 }, data), number: null };
    puzzle.mode = mode;
    app.puzzle = puzzle;
    app.game = createGame({ mode, puzzleId: puzzle.puzzleId, targetId: puzzle.targetId, hard: !!store.get('phylo.v2.hard', false) }, data);
    const saved = mode === 'daily' ? store.get(KEY, {})[puzzle.puzzleId] : null;
    if (saved) app.game.restore(saved);
    render();
  }
  function persist() { if (app.mode === 'daily') { const all = store.get(KEY, {}); all[app.puzzle.puzzleId] = app.game.serialize(); store.set(KEY, all); } }
  const handlers = {
    onGuess: (id) => { const r = app.game.apply({ type: 'guess', id }); persist(); render(); return r; },
    onProbe: ({ key, name }) => { const r = app.game.apply({ type: 'probe', key, name }); persist(); render(); return r; },
    onHint: (kind) => { const r = app.game.apply({ type: 'hint', kind }); persist(); render(); return r; },
    onGiveUp: () => { app.game.apply({ type: 'giveup' }); persist(); render(); },
    onMode: (m) => start(m),
    onSearch: (q) => search(data.search, q, { exclude: new Set(app.game.state().rows.filter((r) => r.kind === 'guess').map((r) => r.id)) }),
  };
  function render() {
    const st = app.game.state();
    if (app.ui?.mount) { app.mounted ||= app.ui.mount(root, handlers); app.mounted.renderState(st, { puzzle: app.puzzle, mode: app.mode }); }
    else renderFallback(root, st, { puzzle: app.puzzle, mode: app.mode, handlers, BANDS, RANKS, HINT_COST });
  }
  window.__phylo = app; // debugging/test hook
  await start('daily');
}
boot().catch((e) => { document.getElementById('app').textContent = 'Failed to load: ' + e.message; console.error(e); });
