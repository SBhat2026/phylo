// A owns. Only module importing engine + ui + meta. Skeleton: boots and prints "Phylo".
import * as engine from './engine/index.js';
const el = document.getElementById('app');
if (el) el.textContent = 'Phylo';
window.__phylo = { engine };
