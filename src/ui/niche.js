import { esc } from './icons.js';

// Niche mode UI (built from the brief spec, not from Krillion). ctx.niche:
// { round:1..rounds, rounds:5, filter:{label, qualities:[..], size}, results:[{name, score, best?}], status:'playing'|'done', last:{name, score, matches:boolean} }
export function renderNiche(n) {
  if (!n) return '';
  const done = n.status === 'done';
  const pips = Array.from({ length: n.rounds }, (_, i) => `<span class="pip${i < n.results.length ? ' used' : ''}"></span>`).join('');
  const quals = (n.filter?.qualities || []).map((q) => `<span class="qual">${esc(q)}</span>`).join('');
  const total = n.results.reduce((s, r) => s + r.score, 0);
  const rows = n.results.map((r, i) => `<li><span>Round ${i + 1}: <b class="animal-name">${esc(r.name)}</b></span><span class="nbar" role="img" aria-label="Nicheness ${r.score} of 100"><i style="width:${r.score}%"></i></span><b>${r.score}</b></li>`).join('');
  const last = n.last ? `<p class="hintline" role="status">${n.last.matches ? `${esc(n.last.name)} scores ${n.last.score}/100 (higher = rarer).` : `${esc(n.last.name)} does not match the filter. Try another.`}</p>` : '';
  return `<section class="niche" aria-label="Niche mode">`
    + `<h2>Round ${Math.min(n.round, n.rounds)} of ${n.rounds}</h2><div class="pips" role="img" aria-label="${n.results.length} of ${n.rounds} rounds done">${pips}</div>`
    + (done ? '' : `<p class="tagline">Name any animal that matches. The rarer, the higher the score.</p><div class="quals" aria-label="Filter">${quals}</div>${n.filter?.size ? `<p class="hintline">${n.filter.size} animals match</p>` : ''}`)
    + last + `<ol class="nres">${rows}</ol>`
    + (done ? `<div class="endcard"><div class="rating">Niche score ${total} / ${n.rounds * 100}</div><div class="actions"><button class="btn" data-act="share">Share</button><button class="btn ghost" data-mode="practice">Practice</button></div></div>` : '')
    + `</section>`;
}
