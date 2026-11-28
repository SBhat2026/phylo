import { esc } from './icons.js';

export const START_CHIPS = ['Lion', 'Eagle', 'Salmon', 'Frog'];

export const renderStartChips = () => `<p class="tagline">Find the mystery animal by guessing its relatives.</p><div class="chips-start" role="group" aria-label="Try one of these">${START_CHIPS.map((n) => `<button type="button" data-chip="${n}">${n}</button>`).join('')}</div>`;

// Inline annotations shown once after the first guess, on the real board.
export function renderCallouts(state) {
  const r = state.rows.find((x) => x.kind === 'guess')?.result;
  if (!r) return '';
  return `<div class="callouts" role="note"><b>How to read this</b><ol>`
    + `<li>You and the mystery animal share <b>${esc(r.sharedRank)} ${esc(r.sharedClade)}</b>; that is where your branch leaves the gold trunk.</li>`
    + `<li>Closeness is ${r.closeness}%: the smaller the shared group, the higher it is.</li>`
    + `<li>${state.candidates.toLocaleString()} animals could still be it; even a miss shrinks the list.</li>`
    + `<li>Chips compare traits: ✓ same, ~ close, ✕ different, ? unknown. ↑↓ say if the mystery is bigger or smaller.</li></ol>`
    + `<button type="button" class="btn ghost" data-act="callouts-done">Got it</button></div>`;
}

export function renderHowTo() {
  const row = (g, w, t) => `<div class="ex-row"><span class="glyph band-${g}" style="width:28px;height:28px;display:grid;place-items:center;border-radius:6px" aria-hidden="true">${['⬛', '🟥', '🟧', '🟨', '🟩', '🟦', '⭐'][g]}</span><span><b>${w}</b> ${t}</span></div>`;
  return `<div class="howto"><p>Guess the mystery animal. Each guess shows how closely related it is, by the tree of life.</p>`
    + `<div class="ex" aria-label="Example: a miss">${row(1, 'Far', '– Snail: only the phylum differs. Big group ruled out.')}</div>`
    + `<div class="ex" aria-label="Example: a hit">${row(2, 'Same class', '– Lion vs Eagle: both animals with a backbone, not both mammals.')}${row(4, 'Same family', '– Lion vs Tiger: cats.')}</div>`
    + `<div class="ex" aria-label="Example: a win">${row(6, 'You got it', '– Name the animal. You have 15 moves; hints cost moves.')}</div>`
    + `<p>You can also type a group like <i>Felidae</i> or <i>birds</i> to ask “is it inside?”. That costs a move.</p>`
    + `<p class="hintline">Phylo uses the classic ranks; modern science nests birds inside reptiles.</p></div>`;
}
