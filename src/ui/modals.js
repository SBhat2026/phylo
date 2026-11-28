import { esc } from './icons.js';
import { renderHowTo } from './onboarding.js';

const TOGGLES = [['sound', 'Sound'], ['hard', 'Hard mode (stay inside revealed group)'], ['onlyPossible', 'Only show possible animals'], ['contrast', 'High contrast', 'high', 'normal'], ['motion', 'Reduce motion', 'reduce', 'full']];
const THEMES = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];

export function modalHtml(name, ctx = {}) {
  const s = ctx.settings || {};
  let title = '', body = '';
  if (name === 'howto') { title = 'How to play'; body = renderHowTo(); }
  else if (name === 'settings') {
    title = 'Settings';
    body = `<div class="setting"><label for="set-theme">Theme</label><select id="set-theme" data-set="theme">${THEMES.map(([v, l]) => `<option value="${v}"${(s.theme || 'auto') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`
      + TOGGLES.map(([k, l, on, off]) => {
        const checked = on ? s[k] === on : !!s[k];
        return `<div class="setting"><label for="set-${k}">${l}</label><input id="set-${k}" type="checkbox" data-set="${k}"${on ? ` data-on="${on}" data-off="${off}"` : ''}${checked ? ' checked' : ''}></div>`;
      }).join('')
      + `<div class="setting"><span>Stats</span><span><button type="button" class="btn ghost" data-act="export">Export code</button> <button type="button" class="btn ghost" data-act="import">Import</button></span></div>`;
  } else if (name === 'archive') {
    title = 'Archive';
    const list = ctx.archive || [];
    body = list.length ? `<div class="cal">${list.map((d) => `<button type="button" class="${d.status === 'won' ? 'won' : d.status === 'lost' ? 'lost' : ''}" data-archive="${esc(d.dateKey)}" aria-label="Puzzle ${d.number}${d.status ? ', ' + d.status : ''}">#${d.number}${d.status === 'won' ? ' ✓' : d.status === 'lost' ? ' ✕' : ''}</button>`).join('')}</div>` : '<p>No past puzzles yet. The first daily is #1.</p>';
  } else if (name === 'stats') {
    title = 'Stats'; const st = ctx.stats || {};
    body = `<p>Played ${st.played ?? 0} · Won ${st.won ?? 0} · Streak ${st.streak ?? 0} · Max ${st.maxStreak ?? 0}</p>`;
  }
  return `<div class="sheet-bg" data-sheet><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-h"><button type="button" class="iconbtn close" data-close aria-label="Close">✕</button><h2 id="sheet-h">${title}</h2>${body}</div></div>`;
}

// Opens a sheet with focus trap + Esc; returns close().
export function openSheet(host, name, ctx, on) {
  const wrap = document.createElement('div'); wrap.innerHTML = modalHtml(name, ctx);
  const el = wrap.firstElementChild; const prev = document.activeElement;
  const close = () => { el.remove(); document.removeEventListener('keydown', key, true); prev?.focus?.(); };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll('button,select,input,[href]')].filter((x) => !x.disabled);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-close]')) return close();
    const a = e.target.closest('[data-archive]'); if (a) { close(); on.onArchivePick?.(a.dataset.archive); }
    const act = e.target.closest('[data-act]'); if (act) on.onAction?.(act.dataset.act);
  });
  el.addEventListener('change', (e) => {
    const t = e.target.closest('[data-set]'); if (!t) return;
    const v = t.type === 'checkbox' ? (t.dataset.on ? (t.checked ? t.dataset.on : t.dataset.off) : t.checked) : t.value;
    on.onSetting?.(t.dataset.set, v);
  });
  document.addEventListener('keydown', key, true);
  host.appendChild(el); (el.querySelector('[data-close]'))?.focus();
  return close;
}
