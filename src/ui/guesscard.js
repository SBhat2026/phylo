import { esc, classIcon } from './icons.js';
import { renderTraits } from './traits.js';

export const BAND_WORDS = ['Cold', 'Far', 'Same class', 'Same order', 'Same family', 'Same genus', 'You got it'];
export const BAND_GLYPHS = ['⬛', '🟥', '🟧', '🟨', '🟩', '🟦', '⭐'];
const RANK_GLOSS = { kingdom: 'animals', phylum: 'a major body plan', class: 'a broad group like mammals', order: 'a group of families', family: 'a group of related genera', genus: 'closest relatives', species: 'the same animal' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function sharedSentence(r) {
  if (r.win) return 'You found it!';
  return `You share <b>${cap(r.sharedRank)} ${esc(r.sharedClade)}</b> <span class="gloss">(${RANK_GLOSS[r.sharedRank] || ''})</span>`;
}

export function renderGuessCard(row, taxonClass) {
  if (row.kind === 'probe') {
    const y = row.yes;
    return `<li class="gcard probe ${y ? 'yes' : 'no'}"><div class="top"><span class="glyph band-${y ? 4 : 0}" aria-hidden="true">🔍</span>`
      + `<div class="nm"><span class="animal-name">${esc(row.name)}</span></div><span class="word">${y ? 'Yes, it is inside' : 'No, not inside'}</span></div></li>`;
  }
  const r = row.result;
  return `<li class="gcard" data-id="${esc(row.id)}"><div class="top">${classIcon(taxonClass)}`
    + `<div class="nm"><span class="animal-name">${esc(row.name)}</span><i>${esc(row.sci)}</i></div>`
    + `<div style="text-align:right"><span class="word">${BAND_WORDS[r.band]}</span><br><span class="close">${r.closeness}% close</span></div>`
    + `<span class="glyph band-${r.band}" aria-hidden="true">${BAND_GLYPHS[r.band]}</span></div>`
    + `<p class="shared">${sharedSentence(r)}</p>${renderTraits(r.traits)}</li>`;
}

export const renderCards = (rows, classOf) => `<ol class="cards" aria-label="Your moves">${rows.slice().reverse().map((r) => renderGuessCard(r, r.kind === 'guess' ? classOf?.(r.id) : null)).join('')}</ol>`;

// Text for the polite live region.
export function announceText(row, state) {
  if (!row) return '';
  if (row.kind === 'probe') return `${row.name}: ${row.yes ? 'yes' : 'no'}. ${state.candidates} animals remain.`;
  const r = row.result;
  return r.win ? `${row.name}. You got it.` : `${row.name}. Shared ${r.sharedRank} ${r.sharedClade}, closeness ${r.closeness}. ${state.candidates} animals remain.`;
}
