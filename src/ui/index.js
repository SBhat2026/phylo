import { renderModes, renderHeader, renderBoard } from './board.js';
import { renderTree, renderOutline } from './tree.js';
import { renderStartChips } from './onboarding.js';
import { announceText } from './guesscard.js';
import { createSearch } from './search.js';
import { openSheet } from './modals.js';
import { play } from './audio.js';

// mount(rootEl, handlers) -> {renderState(state, ctx), destroy()}
// handlers: onGuess(id) onProbe({key,name}) onHint(kind) onGiveUp() onMode(mode) onSearch(q)->results
//   optional: onSetting(k,v) onArchivePick(dateKey) onAction('share'|'export'|'import') onOnboarded() onAnnounce(text)
// ctx: {mode, number, dayLabel, settings:{theme,contrast,motion,sound,hard,onlyPossible}, onboarded, error,
//   classOf(id)->class, hintAvail:{rank,trait,photo,name}, end:{image,fact,yesterday,relatives}, archive:[...], stats, niche}
export function mount(rootEl, handlers) {
  rootEl.innerHTML = `<div class="phylo-ui"><header class="hdr"></header><div class="modesw"></div>`
    + `<div class="layout"><main class="play-panel"><div class="start"></div><div class="searchhost"></div><div class="board"></div></main>`
    + `<aside class="tree-panel" aria-label="Tree of life"><h2>Tree of life</h2><div class="treehost"></div><div class="outline"></div></aside></div>`
    + `<div class="sheets"></div><div class="sr-only" aria-live="polite" data-live></div></div>`;
  const $ = (s) => rootEl.querySelector(s);
  let last = { state: null, ctx: {} }, calloutsDone = false, seenRows = 0, seenDepth = 1;

  const search = createSearch($('.searchhost'), {
    onSearch: (q) => handlers.onSearch(q),
    onPick: (r) => { if (r.kind === 'taxon') handlers.onProbe({ key: r.key, name: r.name }); else if (last.ctx.mode === 'niche' && handlers.onNicheGuess) handlers.onNicheGuess(r.id); else handlers.onGuess(r.id); },
    onToggleOnly: (v) => handlers.onSetting?.('onlyPossible', v),
  });

  function sheet(name) {
    return openSheet($('.sheets'), name, last.ctx, {
      onSetting: (k, v) => handlers.onSetting?.(k, v),
      onArchivePick: (d) => handlers.onArchivePick?.(d),
      onAction: (a) => handlers.onAction?.(a),
    });
  }

  rootEl.addEventListener('click', (e) => {
    const t = e.target;
    const mode = t.closest('[data-mode]'); if (mode) return handlers.onMode(mode.dataset.mode);
    const open = t.closest('[data-open]'); if (open) return sheet(open.dataset.open);
    const hint = t.closest('[data-hint]'); if (hint && !hint.disabled) { play('swoosh', last.ctx.settings?.sound); return handlers.onHint(hint.dataset.hint); }
    if (t.closest('[data-giveup]')) return handlers.onGiveUp();
    const chip = t.closest('[data-chip]');
    if (chip) { Promise.resolve(handlers.onSearch(chip.dataset.chip)).then((r) => { const a = (r || []).find((x) => x.kind === 'animal'); if (a) handlers.onGuess(a.id); }); return; }
    const act = t.closest('[data-act]');
    if (act) { if (act.dataset.act === 'callouts-done') { calloutsDone = true; handlers.onOnboarded?.(); if (last.state) renderState(last.state, last.ctx); } else handlers.onAction?.(act.dataset.act); }
  });

  function renderState(state, ctx = {}) {
    last = { state, ctx };
    document.documentElement.dataset.ui = '1';
    $('.hdr').innerHTML = renderHeader(ctx);
    $('.modesw').innerHTML = renderModes(ctx.mode, ctx.modes);
    const empty = !state.rows.length && ctx.mode !== 'niche';
    $('.start').innerHTML = empty && state.status === 'playing' ? renderStartChips() : '';
    const over = state.status !== 'playing';
    search.set({ disabled: over && ctx.mode !== 'niche', error: ctx.error, onlyPossible: ctx.settings?.onlyPossible });
    $('.searchhost').hidden = over && ctx.mode !== 'niche';
    const showCallouts = !ctx.onboarded && !calloutsDone && state.rows.some((r) => r.kind === 'guess') && state.status === 'playing';
    $('.board').innerHTML = renderBoard(state, ctx, showCallouts);
    $('.tree-panel').hidden = ctx.mode === 'niche';
    const newest = state.rows[state.rows.length - 1];
    const fresh = state.rows.length > seenRows ? newest : null;
    $('.treehost').innerHTML = renderTree(state.tree, state, fresh?.kind === 'guess' ? fresh.id : null);
    $('.outline').innerHTML = renderOutline(state.tree);
    if (fresh) {
      const snd = ctx.settings?.sound;
      if (state.status === 'won') play('win', snd); else if (fresh.kind === 'guess') { play('swoosh', snd); if (state.revealed.ranks.length > seenDepth) play('tick', snd, fresh.result.depth); } else play('tick', snd, 3);
      const text = announceText(fresh, state);
      handlers.onAnnounce ? handlers.onAnnounce(text) : ($('[data-live]').textContent = text);
    }
    seenRows = state.rows.length; seenDepth = state.revealed.ranks.length;
    if (!over) search.focus();
  }

  return { renderState, openModal: sheet, destroy() { rootEl.innerHTML = ''; } };
}
