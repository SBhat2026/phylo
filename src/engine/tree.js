import { RANKS } from './taxonomy.js';

// TreeModel consumed by ui/tree.js: trunk = target lineage; leaves = guesses diverging from it.
// revealedDepth: how many ranks of the target lineage are visible to the player.
export function buildTree(index, targetId, rows, revealedDepth) {
  const tp = index.paths.get(targetId);
  const t = index.byId.get(targetId);
  const nodes = RANKS.map((rank, i) => ({
    id: `${rank}:${tp.slice(0, i + 1).join('>')}`, rank, name: i < revealedDepth ? t[rank] : null,
    depth: i + 1, onTrunk: true, revealed: i < revealedDepth,
  }));
  const leaves = rows.filter((r) => r.kind === 'guess').map((r) => ({
    guessId: r.id, name: r.name, divergeAt: Math.min(r.result.depth, 6), band: r.result.band,
  }));
  return { root: nodes[0]?.id, nodes, leaves };
}
