import { buildIndex } from './taxonomy.js';
import { buildSearch } from './search.js';

// fetchJson(url) injectable so node tests can read from disk.
export async function loadData(fetchJson = (u) => fetch(u).then((r) => r.json()), base = '') {
  const [animals, taxons, poolRows] = await Promise.all([
    fetchJson(base + 'animals.json'), fetchJson(base + 'taxons.json'), fetchJson(base + 'data/pool.json'),
  ]);
  const index = buildIndex(animals);
  return { animals, byId: index.byId, taxons, pool: poolRows, poolIds: poolRows.map((p) => p.id), index, search: buildSearch(index) };
}
