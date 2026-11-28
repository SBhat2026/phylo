// Spoiler-free share card. buildShare -> {text, alt, imageBlob()}; share(payload) -> 'shared'|'copied'|'failed'.
// `game` is Game.state(); the class line needs `targetClass` (state does not expose it before the end).
import { MAX_MOVES } from './stats.js';

export const URL_LINE = 'https://playphylo.org';
const BAND_WORD = ['cold', 'far', 'same class', 'same order', 'same family', 'same genus', 'got it'];
// High-contrast set: distinct shapes/hues instead of the red/green ramp.
const HC = ['⬛', '⬜', '🟧', '🟦', '🟪', '🟫', '⭐'];
const BAND_RGB = ['#2b2b2b', '#c0392b', '#e67e22', '#e8c547', '#3f9d5b', '#2f7fd0', '#f5c518'];
const HC_RGB = ['#111111', '#f2f2f2', '#ff8c1a', '#1e6fd6', '#8e44ad', '#8b5a2b', '#ffd400'];
const CLASS_NOUN = {
  Mammalia: 'mammal', Aves: 'bird', Reptilia: 'reptile', Amphibia: 'amphibian', Actinopterygii: 'fish', Chondrichthyes: 'fish',
  Insecta: 'insect', Arachnida: 'spider day', Cephalopoda: 'sea creature', Gastropoda: 'mollusc', Bivalvia: 'mollusc', Malacostraca: 'crustacean',
};

const noun = (c) => CLASS_NOUN[c] || (c ? c.toLowerCase() : null);

export function glyphsFor(game, contrast = false) {
  return game.rows.map((r) => (r.kind === 'probe' ? '🔍' : (contrast ? HC : ['⬛', '🟥', '🟧', '🟨', '🟩', '🟦', '⭐'])[r.result.band]));
}

function prefix(mode, number) {
  if (mode === 'practice') return 'Phylo practice';
  if (mode === 'archive') return `Phylo archive #${number}`;
  if (mode === 'niche') return `Phylo Niche #${number}`;
  if (mode === 'closer') return `Phylo Closer #${number}`;
  return `Phylo #${number}`;
}

// Niche: game = {rounds:[{score:0..100}]}; Closer: game = {rounds:[{correct:boolean}]}.
function roundsShare(mode, number, streak, game, contrast) {
  const rs = game.rounds || [];
  const g = mode === 'niche'
    ? rs.map((r) => (contrast ? (r.score >= 80 ? '🟪' : r.score >= 60 ? '🟦' : r.score >= 40 ? '🟧' : '⬜') : (r.score >= 80 ? '🟩' : r.score >= 60 ? '🟨' : r.score >= 40 ? '🟧' : '🟥'))).join('')
    : rs.map((r) => (r.correct ? '✅' : '❌')).join('');
  const total = mode === 'niche' ? `${rs.reduce((n, r) => n + r.score, 0)}/${rs.length * 100}` : `${rs.filter((r) => r.correct).length}/${rs.length}`;
  const flame = streak?.count > 1 ? ` 🔥${streak.count}` : '';
  const text = [`${prefix(mode, number)} · ${total}${flame}`, g, URL_LINE].join('\n');
  const alt = `${prefix(mode, number)}, ${total}. ` + rs.map((r, i) => (mode === 'niche' ? `Round ${i + 1}: ${r.score}` : `Round ${i + 1}: ${r.correct ? 'right' : 'wrong'}`)).join('. ');
  return { text, alt, rounds: rs };
}

export function buildShare({ game, mode = 'daily', number, streak = null, settings = {}, targetClass = null }) {
  const contrast = !!settings.contrast;
  if (mode === 'niche' || mode === 'closer') {
    const p = roundsShare(mode, number, streak, game, contrast);
    return { ...p, imageBlob: () => renderImage({ title: prefix(mode, number), line: p.text.split('\n')[0].split(' · ')[1], glyphs: [], contrast }) };
  }
  const won = game.status === 'won';
  const max = game.maxMoves || MAX_MOVES;
  const flame = mode === 'daily' && streak?.count > 1 ? ` 🔥${streak.count}` : '';
  const head = `${prefix(mode, number)} · ${won ? game.movesUsed : 'X'}/${max}${flame}`;
  const glyphs = glyphsFor(game, contrast);
  const marks = [game.hintsUsed ? `💡${game.hintsUsed}` : '', settings.hard ? '🎯' : ''].filter(Boolean).join(' ');
  const n = noun(targetClass);
  const cls = won ? (n ? `A ${n} day` : null) : (n ? `Stumped by a ${n}` : null);
  const lines = [head, glyphs.join('') + (marks ? `  (${marks})` : '')];
  if (cls) lines.push(cls);
  lines.push(URL_LINE);
  const alt = `${head.replace(' · ', ', ')}. ` + game.rows.map((r, i) => (r.kind === 'probe'
    ? `${i + 1} 🔍 probe ${r.yes ? 'yes' : 'no'}`
    : `${i + 1} ${glyphsFor({ rows: [r] }, contrast)[0]} ${BAND_WORD[r.result.band]}`)).join(', ')
    + (game.hintsUsed ? `. ${game.hintsUsed} hint${game.hintsUsed > 1 ? 's' : ''} used.` : '.') + (settings.hard ? ' Hard mode.' : '');
  const text = lines.join('\n');
  return {
    text, alt,
    imageBlob: () => renderImage({ title: prefix(mode, number), line: `${won ? game.movesUsed : 'X'}/${max}${flame}`, glyphs: game.rows.map((r) => (r.kind === 'probe' ? -1 : r.result.band)), sub: cls, contrast }),
  };
}

// 1200x630 canvas PNG, no deps. Resolves null where no canvas exists (Node, old browsers).
export async function renderImage({ title, line, glyphs = [], sub = null, contrast = false }, doc = globalThis.document) {
  let c;
  try {
    if (typeof OffscreenCanvas !== 'undefined') c = new OffscreenCanvas(1200, 630);
    else if (doc) { c = doc.createElement('canvas'); c.width = 1200; c.height = 630; } else return null;
  } catch { return null; }
  const x = c.getContext('2d'); if (!x) return null;
  const pal = contrast ? HC_RGB : BAND_RGB;
  x.fillStyle = '#0F1A14'; x.fillRect(0, 0, 1200, 630);
  // tree silhouette: gold trunk with a branch per guess, peeling off at its band's height
  x.strokeStyle = '#C9A227'; x.lineWidth = 10; x.lineCap = 'round';
  x.beginPath(); x.moveTo(1010, 600); x.lineTo(1010, 120); x.stroke();
  x.lineWidth = 5;
  glyphs.forEach((b, i) => {
    if (b < 0) return;
    const y = 600 - ((b + 1) / 7) * 480, dir = i % 2 ? 1 : -1;
    x.strokeStyle = pal[b]; x.beginPath(); x.moveTo(1010, y); x.quadraticCurveTo(1010 + dir * 60, y - 10, 1010 + dir * (90 + (i % 3) * 20), y - 50); x.stroke();
  });
  x.fillStyle = '#F6F1E4'; x.font = 'bold 84px Georgia, serif'; x.fillText(title, 70, 150);
  x.fillStyle = '#C9A227'; x.font = 'bold 64px Georgia, serif'; x.fillText(line || '', 70, 240);
  const size = 54, gap = 10, perRow = 12;
  glyphs.slice(0, 36).forEach((b, i) => {
    const gx = 70 + (i % perRow) * (size + gap), gy = 300 + Math.floor(i / perRow) * (size + gap);
    if (b < 0) { x.fillStyle = '#F6F1E4'; x.font = '40px sans-serif'; x.fillText('?', gx + 14, gy + 42); return; }
    x.fillStyle = pal[b]; x.fillRect(gx, gy, size, size);
    x.fillStyle = b === 0 || b === 1 && !contrast ? '#fff' : '#111'; x.font = 'bold 28px sans-serif'; x.fillText(String(b), gx + 18, gy + 38); // digit keeps it non-color-only
  });
  if (sub) { x.fillStyle = '#F6F1E4'; x.font = '40px Georgia, serif'; x.fillText(sub, 70, 560); }
  x.fillStyle = '#9aa89e'; x.font = '32px sans-serif'; x.fillText('playphylo.org', 70, 600);
  if (c.convertToBlob) return c.convertToBlob({ type: 'image/png' });
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

// Web Share when available (with the PNG if files are supported), else clipboard. Never window.prompt.
export async function share(payload, env = globalThis) {
  const nav = env.navigator || {};
  try {
    if (nav.share) {
      const data = { text: payload.text };
      try {
        const blob = payload.imageBlob ? await payload.imageBlob() : null;
        if (blob && env.File) { const f = new env.File([blob], 'phylo.png', { type: 'image/png' }); if (nav.canShare?.({ files: [f] })) data.files = [f]; }
      } catch { /* text only */ }
      await nav.share(data);
      return 'shared';
    }
  } catch (e) { if (e && e.name === 'AbortError') return 'failed'; }
  try { await nav.clipboard.writeText(payload.text); return 'copied'; } catch { return 'failed'; }
}
