// Shared helpers + six class-silhouette icons (self-made, 24x24 viewBox).
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const P = {
  mammal: 'M3 15c0-4 3-7 7-7h4l3-3 1 3c2 1 3 3 3 5v6h-3v-4H9v4H6v-4c-2 0-3-1-3-0z',
  bird: 'M4 14c4-1 6-5 9-7 3-2 6-1 7 1l-3 1c0 5-4 9-9 9l2-4-6 0z',
  reptile: 'M2 16c3 0 3-4 6-4s3 4 6 4 3-3 5-3l3 1v2c-2 0-3 3-6 3s-3-4-6-4-3 4-6 4z',
  fish: 'M2 12c4-6 11-6 15 0-4 6-11 6-15 0zm15 0l5-4v8z',
  bug: 'M12 6a3 3 0 013 3v8a3 3 0 01-6 0V9a3 3 0 013-3zM3 8l6 3M21 8l-6 3M3 16l6-3M21 16l-6-3M9 4l1 2M15 4l-1 2',
  sea: 'M12 3c-4 0-7 3-7 7 0 3 2 4 2 7h10c0-3 2-4 2-7 0-4-3-7-7-7zM8 19v2M12 19v3M16 19v2',
};
const CLASS_ICON = { Mammalia: 'mammal', Aves: 'bird', Reptilia: 'reptile', Amphibia: 'reptile', Actinopterygii: 'fish', Chondrichthyes: 'fish', Insecta: 'bug', Arachnida: 'bug', Malacostraca: 'sea' };

export function classIcon(cls) {
  const k = CLASS_ICON[cls] || 'sea';
  return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1"><path d="${P[k]}"/></svg>`;
}
