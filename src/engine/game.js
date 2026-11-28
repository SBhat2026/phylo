import { RANKS, cladeKey } from './taxonomy.js';
import { evaluateGuess } from './feedback.js';
import { candidateIds } from './candidates.js';
import { buildTree } from './tree.js';
import { HINT_COST, traitHintOrder, nameShape, hintAvailable } from './hints.js';

// Game state is a pure function of {mode, puzzleId, targetId, moves}.
// move: {type:'guess', id} | {type:'probe', key, name} | {type:'hint', kind} | {type:'giveup'}
export function createGame({ mode, puzzleId, targetId, maxMoves = 15, hard = false }, data) {
  const { index } = data;
  const target = index.byId.get(targetId);
  if (!target) throw new Error('unknown target ' + targetId);
  let moves = [];
  let cache = null;

  function compute() {
    if (cache) return cache;
    const st = {
      puzzleId, mode, moves: moves.slice(), movesUsed: 0, rows: [], constraints: [], revealedDepth: 1,
      revealedTraits: [], photoSteps: 0, nameShown: false, status: 'playing', hintsUsed: 0, probes: 0,
    };
    let giveUp = false;
    for (const m of moves) {
      if (m.type === 'guess') {
        const g = index.byId.get(m.id);
        const result = evaluateGuess(g, target, index);
        st.movesUsed += 1;
        st.rows.push({ kind: 'guess', id: g.id, name: g.common_name, sci: g.scientific_name, result });
        st.constraints.push({ type: 'guess', id: g.id, depth: result.depth });
        st.revealedDepth = Math.max(st.revealedDepth, Math.min(result.depth, 7));
        if (result.win) st.status = 'won';
      } else if (m.type === 'probe') {
        const depth = +m.key.split('|')[0];
        const yes = cladeKey(index, targetId, depth) === m.key;
        st.movesUsed += 1; st.probes++;
        st.rows.push({ kind: 'probe', key: m.key, name: m.name, yes });
        st.constraints.push({ type: 'probe', key: m.key, yes });
        if (yes) st.revealedDepth = Math.max(st.revealedDepth, depth);
      } else if (m.type === 'hint') {
        st.movesUsed += HINT_COST[m.kind]; st.hintsUsed++;
        if (m.kind === 'rank') {
          st.revealedDepth = Math.min(st.revealedDepth + 1, 7);
          st.constraints.push({ type: 'rank', depth: st.revealedDepth, name: target[RANKS[st.revealedDepth - 1]] });
        } else if (m.kind === 'trait') {
          st.revealedTraits.push(traitHintOrder(puzzleId, target)[st.revealedTraits.length]);
        } else if (m.kind === 'photo') st.photoSteps++;
        else if (m.kind === 'name') st.nameShown = true;
      } else if (m.type === 'giveup') giveUp = true;
    }
    if (st.status !== 'won' && (giveUp || st.movesUsed >= maxMoves)) st.status = 'lost';
    st.movesLeft = Math.max(0, maxMoves - st.movesUsed);
    st.maxMoves = maxMoves;
    st.candidateIds = candidateIds(index, st.constraints);
    st.candidates = st.candidateIds.length;
    st.revealed = {
      ranks: RANKS.slice(0, Math.min(st.revealedDepth, 7)).map((r) => ({ rank: r, name: target[r] })),
      traits: st.revealedTraits,
      nameShape: st.nameShown ? nameShape(target) : null,
    };
    st.tree = buildTree(index, targetId, st.rows, Math.min(st.revealedDepth, 7));
    if (st.status !== 'playing') st.answer = { id: target.id, name: target.common_name, sci: target.scientific_name, lineage: RANKS.map((r) => target[r]) };
    cache = st;
    return st;
  }

  return {
    state: compute,
    apply(move) {
      const st = compute();
      if (st.status !== 'playing') return { ok: false, error: 'Round is over' };
      if (move.type === 'guess') {
        if (!index.byId.has(move.id)) return { ok: false, error: 'Unknown animal' };
        if (st.rows.some((r) => r.kind === 'guess' && r.id === move.id)) return { ok: false, error: 'Already guessed' };
        if (hard && !st.candidateIds.includes(move.id) && move.id !== targetId) return { ok: false, error: 'Hard mode: guess inside the revealed clade' };
      } else if (move.type === 'probe') {
        if (!index.members.has(move.key)) return { ok: false, error: 'Unknown group' };
        if (st.rows.some((r) => r.kind === 'probe' && r.key === move.key)) return { ok: false, error: 'Already asked' };
      } else if (move.type === 'hint') {
        if (!(move.kind in HINT_COST)) return { ok: false, error: 'Unknown hint' };
        if (!hintAvailable(move.kind, st, target)) return { ok: false, error: 'Hint unavailable' };
        if (st.movesUsed + HINT_COST[move.kind] > maxMoves) return { ok: false, error: 'Not enough moves' };
      } else if (move.type !== 'giveup') return { ok: false, error: 'Unknown move' };
      moves.push(move); cache = null;
      const next = compute();
      return { ok: true, result: next.rows[next.rows.length - 1], state: next };
    },
    serialize() { return JSON.stringify({ mode, puzzleId, targetId, maxMoves, hard, moves }); },
    restore(blob) { const b = typeof blob === 'string' ? JSON.parse(blob) : blob; moves = b.moves || []; cache = null; },
  };
}
