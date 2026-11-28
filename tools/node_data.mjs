// Node-side data loader shared by tools and tests.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadData } from '../src/engine/data.js';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const readJson = async (u) => JSON.parse(readFileSync(join(root, u), 'utf8'));
export const load = () => loadData(readJson);
