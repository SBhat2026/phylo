// Boot + wiring. Only module that imports engine, meta and ui. Uses ui/ (B) and meta/ (C); the minimal
// fallback renderer keeps the game playable if ui/ fails to load.
import { loadData, createGame, search, getDaily, dateKey, puzzleNumber, pickPractice, BANDS, RANKS, HINT_COST } from './engine/index.js';
import { hintAvailable } from './engine/hints.js';
import { renderFallback } from './fallback_ui.js';

const KEY = 'phylo.v2.games';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

async function boot() {
  const root = document.getElementById('app');
  const data = await loadData();
  const app = { data, mode: 'daily', game: null, meta: null, root, ui: null, error: '' };
  try {
    app.meta = await import('./meta/index.js');
    app.meta.settings.apply();
    app.meta.pwa.register();
  } catch (e) { console.warn('meta layer unavailable', e); }
  try { app.ui = await import('./ui/index.js'); } catch (e) { console.warn('ui unavailable, using fallback', e); }
  const S = () => app.meta?.settings;

  async function start(mode, archiveKey) {
    app.mode = mode; app.error = '';
    let puzzle;
    if (mode === 'daily' || mode === 'archive') {
      const key = archiveKey || dateKey();
      puzzle = await getDaily(key, data);
    } else puzzle = { ...pickPractice({ fame: 2 }, data), number: null, dayLabel: 'Practice' };
    puzzle.mode = mode; puzzle.dateKey = archiveKey || dateKey();
    app.puzzle = puzzle;
    const gid = mode === 'archive' ? 'archive-' + puzzle.puzzleId : puzzle.puzzleId;
    app.gid = gid;
    app.game = createGame({ mode, puzzleId: puzzle.puzzleId, targetId: puzzle.targetId, hard: !!S()?.get('hard') }, data);
    const saved = mode !== 'practice' ? store.get(KEY, {})[gid] : null;
    if (saved) app.game.restore(saved);
    render();
  }
  function persist() { if (app.mode !== 'practice') { const all = store.get(KEY, {}); all[app.gid] = app.game.serialize(); store.set(KEY, all); } }
  const act = (r) => { app.error = r && !r.ok ? r.error : ''; persist(); render(); return r; };

  const handlers = {
    onGuess: (id) => act(app.game.apply({ type: 'guess', id })),
    onProbe: ({ key, name }) => act(app.game.apply({ type: 'probe', key, name })),
    onHint: (kind) => act(app.game.apply({ type: 'hint', kind })),
    onGiveUp: () => act(app.game.apply({ type: 'giveup' })),
    onMode: (m) => (m === 'archive' ? app.mounted?.openModal('archive') : start(m === 'daily' ? 'daily' : 'practice')), // niche/closer: no engine support yet
    onArchivePick: (key) => start('archive', key),
    onSearch: (q) => {
      const st = app.game.state();
      const allowed = S()?.get('onlyPossible') && st.rows.length ? new Set(st.candidateIds) : null;
      return search(data.search, q, { exclude: new Set(st.rows.filter((r) => r.kind === 'guess').map((r) => r.id)), allowed });
    },
    onSetting: (k, v) => {
      const val = k === 'contrast' ? v === 'high' || v === true : k === 'motion' ? (v === 'reduce' || v === true ? 'reduce' : 'auto') : v;
      S()?.set(k, val); if (k === 'hard') app.game && start(app.mode); else render();
    },
    onAnnounce: (t) => app.meta?.a11y.announce(t),
    onOnboarded: () => store.set('phylo.v2.onboarded', true),
    onAction: async (a) => {
      if (a === 'share') {
        const p = shareFor(app.game.state()); if (!p) return;
        const r = await app.meta.share.share(p); app.meta.a11y.announce('Result ' + r);
      } else if (a === 'export') window.prompt?.('Your stats code:', app.meta.exporter.exportCode());
      else if (a === 'import') { const c = window.prompt?.('Paste stats code:'); if (c) { const r = app.meta.exporter.importCode(c); app.error = r.ok ? '' : r.error; render(); } }
    },
  };
  handlers.onShare = () => handlers.onAction('share');

  function shareFor(st) {
    const m = app.meta; if (!m) return null;
    const tp = data.byId.get(app.puzzle.targetId);
    return m.share.buildShare({
      game: st, mode: app.mode, number: app.puzzle.number, streak: { count: m.stats.getStats('daily', dateKey()).current },
      settings: { contrast: !!S().get('contrast'), hard: !!S().get('hard') }, targetClass: tp.class,
    });
  }
  function finish(st) {
    const m = app.meta; if (!m || app.recorded === app.game) return;
    app.recorded = app.game;
    const first = st.rows.find((r) => r.kind === 'guess');
    m.stats.recordResult({ mode: app.mode, dateKey: app.puzzle.dateKey, won: st.status === 'won', movesUsed: st.movesUsed, hintsUsed: st.hintsUsed, firstGuessClass: first ? first.result.depth >= 3 : false });
  }
  function ctxFor(st) {
    const m = app.meta, s = S()?.getAll() || {}, today = dateKey();
    const target = data.byId.get(app.puzzle.targetId);
    const gs = m?.stats.getStats(app.mode === 'daily' ? 'daily' : app.mode, today) || {};
    return {
      modes: ['daily', 'archive', 'practice'], mode: app.mode, number: app.puzzle.number >= 1 ? app.puzzle.number : null, dayLabel: app.puzzle.dayLabel,
      settings: { theme: s.theme, contrast: s.contrast ? 'high' : 'normal', motion: s.motion === 'reduce' ? 'reduce' : 'full', sound: s.sound, hard: s.hard, onlyPossible: s.onlyPossible },
      onboarded: store.get('phylo.v2.onboarded', false), error: app.error,
      classOf: (id) => data.byId.get(id)?.class,
      hintAvail: Object.fromEntries(Object.keys(HINT_COST).map((k) => [k, hintAvailable(k, st, target)])),
      end: { image: target.image || null, fact: target.fact || (target.notes ? { text: target.notes, src: 'Wikipedia' } : null), yesterday: null, relatives: [] },
      archive: m ? m.archive.listPast(today) : [],
      stats: { played: gs.played, won: gs.won, streak: gs.current, maxStreak: gs.max, ...gs },
    };
  }
  function render() {
    const st = app.game.state();
    if (st.status !== 'playing') finish(st);
    if (app.ui?.mount) {
      app.mounted ||= app.ui.mount(root, handlers);
      app.mounted.renderState(st, ctxFor(st));
    } else {
      const gs = app.meta?.stats.getStats(app.mode === 'daily' ? 'daily' : 'practice', dateKey());
      renderFallback(root, st, { puzzle: app.puzzle, mode: app.mode, handlers, BANDS, RANKS, HINT_COST,
        statsLine: gs ? `Played ${gs.played} · Won ${gs.won} (${gs.winPct}%) · Streak ${gs.current}` : '',
        shareText: st.status !== 'playing' ? shareFor(st)?.text : '' });
    }
  }
  window.__phylo = app;
  await start('daily');
}
boot().catch((e) => { document.getElementById('app').textContent = 'Failed to load: ' + e.message; console.error(e); });
