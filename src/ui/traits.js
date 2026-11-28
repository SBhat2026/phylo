import { esc } from './icons.js';

const NAMES = { size: 'Size', diet: 'Diet', habitat: 'Habitat', range: 'Range', activity: 'Activity', status: 'Status' };
const MARK = { exact: '✓', partial: '~', miss: '✕', unknown: '?' };
const WORD = { exact: 'match', partial: 'partly', miss: 'different', unknown: 'unknown' };

// One chip: icon + text, never colour alone. dir: target is bigger/higher (up) or smaller/lower (down).
export function renderChip(t) {
  const arrow = t.dir === 'up' ? ' ↑' : t.dir === 'down' ? ' ↓' : '';
  const val = t.status === 'unknown' ? '<span class="sr-only">unknown</span>' : esc(t.label);
  return `<div class="chip ${t.status}" role="listitem" aria-label="${NAMES[t.key] || t.key}: ${esc(t.label || 'unknown')}, ${WORD[t.status]}${t.dir ? ', target is ' + (t.dir === 'up' ? 'higher' : 'lower') : ''}">`
    + `<span class="k">${NAMES[t.key] || esc(t.key)}</span><span class="v"><span class="ic" aria-hidden="true">${MARK[t.status]}</span><span>${val}${arrow}</span></span></div>`;
}
export const renderTraits = (traits) => `<div class="traits" role="list">${traits.map(renderChip).join('')}</div>`;
