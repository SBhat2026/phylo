const HINTS = [
  ['rank', '🌿', 'Next rank', 1], ['trait', '🔎', 'A trait', 1], ['photo', '📷', 'Blurred photo', 2], ['name', '🔤', 'Name shape', 2],
];

export function renderHints(state, avail = {}) {
  const over = state.status !== 'playing';
  const btns = HINTS.map(([k, ic, label, cost]) => {
    const off = over || avail[k] === false || state.movesLeft < cost;
    return `<button type="button" data-hint="${k}" ${off ? 'disabled' : ''} aria-label="${label}, costs ${cost} move${cost > 1 ? 's' : ''}">${ic} ${label}<span class="cost">−${cost}</span></button>`;
  }).join('');
  const give = over ? '' : '<button type="button" class="giveup" data-giveup>Reveal answer</button>';
  const lines = [];
  if (state.revealed?.nameShape) lines.push(`Name: ${state.revealed.nameShape.words} word${state.revealed.nameShape.words > 1 ? 's' : ''}, starts with “${state.revealed.nameShape.first}”`);
  return `<div class="hints" role="group" aria-label="Hints">${btns}${give}</div>${lines.map((l) => `<p class="hintline">${l}</p>`).join('')}`;
}

export function renderPips(state) {
  let s = '';
  for (let i = 0; i < state.maxMoves; i++) s += `<span class="pip${i < state.movesUsed ? ' used' : ''}"></span>`;
  return `<div class="pips" role="img" aria-label="${state.movesLeft} of ${state.maxMoves} moves left">${s}</div>`;
}
