import { esc } from './icons.js';
import { BAND_WORDS } from './guesscard.js';

const RATINGS = [[4, 'Phylogenius'], [7, 'Naturalist'], [11, 'Field biologist'], [15, 'Trainee']];
export const rating = (state) => (state.status === 'won' ? RATINGS.find(([n]) => state.movesUsed <= n)?.[1] || 'Trainee' : 'Next time');
const PLAIN = ['Animal', 'Phylum', 'Class', 'Order', 'Family', 'Genus', 'Species'];

// ctx.fact {text,src}, ctx.image {file,author,license,source,credit}, ctx.yesterday, ctx.relatives [{name,image}], ctx.shareLabel
export function renderEndCard(state, ctx = {}) {
  if (state.status === 'playing' || !state.answer) return '';
  const a = state.answer, won = state.status === 'won';
  const closest = state.rows.filter((r) => r.kind === 'guess' && !r.result.win).sort((x, y) => y.result.depth - x.result.depth || y.result.closeness - x.result.closeness)[0];
  const lineage = a.lineage.map((n, i) => `<span title="${PLAIN[i]}">${esc(n)}</span>`).join(' › ');
  const why = closest ? `<p>Your closest guess was <b>${esc(closest.name)}</b>: you shared <b>${esc(closest.result.sharedRank)} ${esc(closest.result.sharedClade)}</b> (${BAND_WORDS[closest.result.band]}), then diverged at the next rank.</p>` : '<p>No close guesses this round.</p>';
  const img = ctx.image ? `<img src="${esc(ctx.image.file)}" alt="${esc(a.name)}" width="${ctx.image.w || 480}" height="${ctx.image.h || 320}"><div class="credit">${esc(ctx.image.credit || `${ctx.image.author || ''} · ${ctx.image.license || ''}`)}</div>` : '';
  const fact = ctx.fact ? `<p><b>Fact:</b> ${esc(ctx.fact.text)} <small>(${esc(ctx.fact.src || '')})</small></p>` : '';
  const rel = (ctx.relatives || []).length ? `<div class="rels">${ctx.relatives.slice(0, 6).map((r) => `<span>${esc(r.name)}</span>`).join(' · ')}</div>` : '';
  const yest = ctx.yesterday ? `<p class="hintline">Yesterday: ${esc(ctx.yesterday)}</p>` : '';
  return `<section class="endcard" aria-labelledby="endh"><div class="rating">${won ? `Solved in ${state.movesUsed} · ` : ''}${rating(state)}</div>`
    + `<h2 id="endh" class="animal-name">${esc(a.name)}</h2><div class="sci">${esc(a.sci)}</div>${img}`
    + `<p class="lineage">${lineage}</p>${why}${fact}${rel}${yest}`
    + `<div class="actions"><button class="btn" data-act="share">Share</button><button class="btn ghost" data-mode="practice">Practice</button><button class="btn ghost" data-mode="archive">Archive</button></div></section>`;
}
