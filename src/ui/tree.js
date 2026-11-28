import { esc } from './icons.js';

const W = 320, TOP = 28, STEP = 52, TX = 160;
const RANKS = ['kingdom', 'phylum', 'class', 'order', 'family', 'genus', 'species'];

// Gold trunk from the TreeModel; each guess peels off at divergeAt, coloured by band. `newId` = guess to animate.
export function renderTree(tree, state, newId = null) {
  const H = TOP + STEP * 6 + 52;
  const y = (d) => TOP + STEP * (d - 1);
  const revealed = tree.nodes.filter((n) => n.revealed).length;
  const trunkEnd = y(Math.max(1, revealed));
  let s = `<svg class="tree-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tree of life: ${esc(treeSummary(tree))}">`;
  s += `<line class="trunk" x1="${TX}" y1="${TOP}" x2="${TX}" y2="${trunkEnd}"/>`;
  s += `<line class="trunk" x1="${TX}" y1="${trunkEnd}" x2="${TX}" y2="${y(7)}" stroke-dasharray="2 10" opacity=".45"/>`;
  tree.nodes.forEach((n) => {
    s += `<circle class="node${n.revealed ? ' rev' : ''}" cx="${TX}" cy="${y(n.depth)}" r="7"/>`;
    s += `<text class="rk" x="8" y="${y(n.depth) + 4}">${n.rank}</text>`;
    s += `<text class="rkname${n.revealed && n.depth === revealed ? ' new' : ''}" x="${TX + 14}" y="${y(n.depth) + 4}" font-weight="${n.revealed ? 700 : 400}">${n.revealed ? esc(n.name) : '?'}</text>`;
  });
  const perDepth = {};
  tree.leaves.forEach((l) => {
    const d = l.divergeAt; const k = (perDepth[d] = (perDepth[d] || 0) + 1);
    const side = k % 2 ? -1 : 1; const reach = 42 + Math.floor((k - 1) / 2) * 26;
    const x1 = TX, y1 = y(d), x2 = TX + side * reach, y2 = y1 + 22;
    const anim = l.guessId === newId ? ' new' : '';
    s += `<path class="br${anim}" pathLength="1" d="M${x1} ${y1} C ${x1} ${y1 + 14}, ${x2} ${y1 + 6}, ${x2} ${y2}" stroke="var(--band-${l.band})"/>`;
    s += `<text class="lbl${anim}" x="${x2}" y="${y2 + 12}" text-anchor="${side < 0 ? 'end' : 'start'}" font-size="10">${esc(l.name || '')}</text>`;
  });
  if (state.status === 'won') s += `<text class="crown" x="${TX}" y="${y(7) + 36}" text-anchor="middle">⭐</text>`;
  else s += `<text x="${TX}" y="${y(7) + 36}" text-anchor="middle" font-size="22">❔</text>`;
  return s + '</svg>';
}

export function treeSummary(tree) {
  const known = tree.nodes.filter((n) => n.revealed).map((n) => `${n.rank} ${n.name}`).join(', ');
  return `${tree.leaves.length} guesses; revealed ${known || 'nothing yet'}`;
}

// Always-in-DOM text outline for screen readers.
export function renderOutline(tree) {
  const lin = tree.nodes.map((n) => `<li>${n.rank}: ${n.revealed ? esc(n.name) : 'not yet revealed'}</li>`).join('');
  const gs = tree.leaves.map((l) => `<li>${esc(l.name)}: branched off at ${RANKS[l.divergeAt - 1]} level (band ${l.band})</li>`).join('');
  return `<details class="tree-outline"><summary>Tree as text</summary><ul>${lin}</ul>${gs ? `<p>Your guesses:</p><ul>${gs}</ul>` : ''}</details>`;
}
