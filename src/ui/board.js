import { renderCards } from './guesscard.js';
import { renderPips, renderHints } from './hints.js';
import { renderEndCard } from './endcard.js';
import { renderCallouts } from './onboarding.js';
import { renderNiche } from './niche.js';

export const MODES = [['daily', 'Daily'], ['archive', 'Archive'], ['practice', 'Practice'], ['niche', 'Niche'], ['closer', 'Closer?']];

// modes: optional allow-list (e.g. ['daily','archive','practice']); default shows all.
export const renderModes = (mode, modes) => `<nav class="modes" aria-label="Game mode">${MODES.filter(([k]) => !modes || modes.includes(k)).map(([k, l]) => `<button type="button" data-mode="${k}" aria-pressed="${k === mode}">${l}</button>`).join('')}</nav>`;

export function renderHeader(ctx) {
  const num = ctx.number == null ? '' : ` #${ctx.number}`;
  const tag = ctx.mode === 'daily' ? `Phylo${num}` : ctx.mode === 'archive' ? `Archive${num}` : 'Phylo';
  return `<h1>Phylo<span class="sub">${tag}${ctx.dayLabel ? ` · <span class="dayline">${ctx.dayLabel}</span>` : ''}</span></h1>`
    + `<button type="button" class="iconbtn" data-open="stats" aria-label="Stats">📊</button>`
    + `<button type="button" class="iconbtn" data-open="howto" aria-label="How to play">?</button>`
    + `<button type="button" class="iconbtn" data-open="settings" aria-label="Settings">⚙</button>`;
}

// Everything below the search box. `showCallouts`: first-guess annotations not yet dismissed.
export function renderBoard(state, ctx, showCallouts) {
  if (ctx.mode === 'niche') return renderNiche(ctx.niche);
  const counter = state.rows.length ? `<p class="counter" role="status"><b>${state.candidates.toLocaleString()}</b> animal${state.candidates === 1 ? '' : 's'} could still be it.</p>` : '';
  return renderPips(state) + counter + (showCallouts ? renderCallouts(state) : '')
    + renderHints(state, ctx.hintAvail) + renderEndCard(state, ctx.end || {})
    + renderCards(state.rows, ctx.classOf);
}
