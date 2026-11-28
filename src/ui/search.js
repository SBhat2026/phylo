import { esc } from './icons.js';

// ARIA 1.2 combobox. Persists across renders so focus is never lost. onSearch(query) -> results|Promise.
export function createSearch(host, { onSearch, onPick, onToggleOnly }) {
  host.innerHTML = `<div class="search"><label class="sr-only" for="q">Guess an animal or group</label>`
    + `<input id="q" type="text" role="combobox" aria-expanded="false" aria-controls="q-list" aria-autocomplete="list" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Name an animal, or a group like “cats”…">`
    + `<ul id="q-list" role="listbox" hidden></ul><p class="err" role="alert" hidden></p>`
    + `<label class="toggle"><input type="checkbox" data-only> Only show possible animals</label></div>`;
  const input = host.querySelector('input[type=text]'), list = host.querySelector('ul'), err = host.querySelector('.err'), only = host.querySelector('[data-only]');
  let results = [], active = -1, seq = 0;
  const open = (v) => { list.hidden = !v; input.setAttribute('aria-expanded', String(v)); if (!v) input.removeAttribute('aria-activedescendant'); };
  function paint() {
    list.innerHTML = results.map((r, i) => `<li role="option" id="opt-${i}" aria-selected="${i === active}" data-i="${i}"><span class="kind">${r.kind === 'taxon' ? 'Group · costs 1 move' : 'Animal'}</span>${esc(r.label)}${r.why ? `<small>${esc(r.why)}</small>` : ''}</li>`).join('');
    open(results.length > 0);
    if (active >= 0) input.setAttribute('aria-activedescendant', 'opt-' + active);
  }
  async function run() {
    const q = input.value.trim(); const my = ++seq;
    if (!q) { results = []; active = -1; return open(false); }
    const r = await onSearch(q); if (my !== seq) return;
    results = (r || []).slice(0, 8); active = results.length ? 0 : -1; paint();
  }
  function pick(i) {
    const r = results[i]; if (!r) return;
    input.value = ''; results = []; open(false); onPick(r);
  }
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (results.length) { active = (active + 1) % results.length; paint(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (results.length) { active = (active - 1 + results.length) % results.length; paint(); } }
    else if (e.key === 'Enter') { e.preventDefault(); pick(Math.max(active, 0)); }
    else if (e.key === 'Escape') { results = []; open(false); }
  });
  list.addEventListener('mousedown', (e) => { e.preventDefault(); const li = e.target.closest('li'); if (li) pick(+li.dataset.i); });
  input.addEventListener('blur', () => setTimeout(() => open(false), 100));
  only.addEventListener('change', () => onToggleOnly?.(only.checked));
  return {
    focus: () => input.focus(),
    set({ disabled, error, onlyPossible }) {
      input.disabled = !!disabled; err.hidden = !error; err.textContent = error || '';
      if (typeof onlyPossible === 'boolean') only.checked = onlyPossible;
    },
    ask: () => run(),
  };
}
