// Minimal, accessible fallback renderer (used until ui/ from implementer B lands). Rebuilds on every state change.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let lastQuery = '', sel = -1, results = [];

export function renderFallback(root, st, { puzzle, mode, statsLine, shareText, handlers, BANDS, RANKS, HINT_COST }) {
  const focused = document.activeElement?.id === 'q';
  const over = st.status !== 'playing';
  const trunk = st.revealed.ranks.map((r, i) => `${'  '.repeat(i)}└ ${r.rank}: ${r.name}`).join('\n');
  const rows = st.rows.slice().reverse().map((r) => {
    if (r.kind === 'probe') return `<div class="card">🔍 Is it in <b>${esc(r.name)}</b>? <b>${r.yes ? 'Yes' : 'No'}</b></div>`;
    const x = r.result, b = BANDS[x.band];
    const chips = x.traits.map((t) => `<span class="chip ${t.status}" title="${esc(t.key)}">${{ exact: '✓', partial: '~', miss: '✕', unknown: '?' }[t.status]} ${esc(t.key)}${t.dir ? (t.dir === 'up' ? ' ↑' : ' ↓') : ''}: ${esc(t.label)}</span>`).join('');
    return `<div class="card"><b>${b.glyph} ${esc(r.name)}</b> <span class="muted">${esc(r.sci)}</span><br>${x.win ? 'You got it!' : `${b.word} — shared ${x.sharedRank} <b>${esc(x.sharedClade)}</b> · closeness ${x.closeness}`}<div class="chips">${chips}</div></div>`;
  }).join('');
  const pips = Array.from({ length: st.maxMoves }, (_, i) => `<span class="pip ${i < st.movesUsed ? 'on' : ''}"></span>`).join('');
  const hintBtn = (k, label) => `<button data-hint="${k}" ${over || st.movesLeft < HINT_COST[k] ? 'disabled' : ''}>${label} (${HINT_COST[k]})</button>`;
  const end = over ? `<div class="card"><div class="big">${st.status === 'won' ? `Solved in ${st.movesUsed}!` : 'Stumped'}</div><b>${esc(st.answer.name)}</b> <i>${esc(st.answer.sci)}</i><br>${esc(st.answer.lineage.join(' › '))}${statsLine ? `<p class="muted">${esc(statsLine)}</p>` : ''}${shareText ? `<pre class="trunk" style="color:inherit">${esc(shareText)}</pre><button data-share>Share result</button> <span id="shared" role="status"></span>` : ''}</div>` : '';
  root.innerHTML = `
  <h1>Phylo<small>${mode === 'daily' ? `${puzzle.number >= 1 ? '#' + puzzle.number : 'Preview'} ·${esc(puzzle.dayLabel)}${puzzle.offline ? ' · offline puzzle' : ''}` : 'Practice'}</small></h1>
  <nav aria-label="Mode"><button data-mode="daily" aria-pressed="${mode === 'daily'}">Daily</button><button data-mode="practice" aria-pressed="${mode === 'practice'}">Practice</button></nav>
  <div class="pips" role="img" aria-label="${st.movesUsed} of ${st.maxMoves} moves used">${pips}</div>
  <p aria-live="polite"><b id="cand">${st.candidates.toLocaleString()}</b> animals could still be it.</p>
  <div class="trunk" aria-label="Revealed lineage">${esc(trunk)}</div>
  ${over ? '' : `<label class="muted" for="q">Guess an animal or a group (e.g. Felidae)</label>
  <input id="q" role="combobox" aria-expanded="${results.length > 0}" aria-controls="sug" autocomplete="off" placeholder="Search…" value="${esc(lastQuery)}">
  <ul class="sug" id="sug" role="listbox" ${results.length ? '' : 'hidden'}>${results.map((r, i) => `<li role="option" aria-selected="${i === sel}" data-i="${i}">${esc(r.label)} <span class="muted">${esc(r.why)}</span></li>`).join('')}</ul>`}
  <div class="row">${hintBtn('rank', 'Reveal next rank')}${hintBtn('trait', 'Reveal a trait')}${hintBtn('name', 'Name shape')}<button data-giveup ${over ? 'disabled' : ''}>Give up</button></div>
  ${st.revealed.nameShape ? `<p>${st.revealed.nameShape.words} word(s), starts with “${esc(st.revealed.nameShape.first)}”</p>` : ''}
  ${end}${rows}`;
  root.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { lastQuery = ''; results = []; handlers.onMode(b.dataset.mode); });
  root.querySelectorAll('[data-hint]').forEach((b) => b.onclick = () => handlers.onHint(b.dataset.hint));
  const sh = root.querySelector('[data-share]'); if (sh) sh.onclick = async () => { const r = await handlers.onShare(); root.querySelector('#shared').textContent = r === 'copied' ? 'Copied!' : r === 'shared' ? 'Shared' : 'Could not share'; };
  const gu = root.querySelector('[data-giveup]'); if (gu) gu.onclick = () => handlers.onGiveUp();
  const pick = (r) => { lastQuery = ''; results = []; sel = -1; r.kind === 'taxon' ? handlers.onProbe({ key: r.key, name: r.name }) : handlers.onGuess(r.id); };
  const q = root.querySelector('#q');
  if (q) {
    q.oninput = () => { lastQuery = q.value; results = handlers.onSearch(q.value); sel = results.length ? 0 : -1; renderFallback(root, st, { puzzle, mode, statsLine, shareText, handlers, BANDS, RANKS, HINT_COST }); };
    q.onkeydown = (e) => {
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, results.length - 1); e.preventDefault(); renderFallback(root, st, { puzzle, mode, statsLine, shareText, handlers, BANDS, RANKS, HINT_COST }); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); e.preventDefault(); renderFallback(root, st, { puzzle, mode, statsLine, shareText, handlers, BANDS, RANKS, HINT_COST }); }
      else if (e.key === 'Enter' && results[sel]) pick(results[sel]);
    };
    root.querySelectorAll('#sug li').forEach((li) => li.onclick = () => pick(results[+li.dataset.i]));
    if (focused) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }
}
