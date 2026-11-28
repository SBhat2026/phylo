import test from 'node:test';
import assert from 'node:assert/strict';
import { renderChip } from '../../src/ui/traits.js';
import { renderTree } from '../../src/ui/tree.js';
import { renderEndCard, rating } from '../../src/ui/endcard.js';
import { renderHints, renderPips } from '../../src/ui/hints.js';
import { renderGuessCard } from '../../src/ui/guesscard.js';
import { modalHtml } from '../../src/ui/modals.js';

const tree = { root: 'k', nodes: ['kingdom', 'phylum', 'class', 'order', 'family', 'genus', 'species'].map((rank, i) => ({ id: rank, rank, name: i < 3 ? 'X' + i : null, depth: i + 1, onTrunk: true, revealed: i < 3 })), leaves: [{ guessId: 'a', name: 'Lion<b>', divergeAt: 3, band: 2 }] };
const state = { status: 'playing', movesUsed: 2, movesLeft: 13, maxMoves: 15, candidates: 10, rows: [], revealed: { ranks: [], traits: [], nameShape: null }, tree };

test('chips never rely on colour alone and show unknown as ?', () => {
  assert.match(renderChip({ key: 'diet', status: 'exact', label: 'carnivore', dir: null }), /✓/);
  assert.match(renderChip({ key: 'size', status: 'partial', label: 'large', dir: 'up' }), /↑/);
  assert.match(renderChip({ key: 'status', status: 'unknown', label: '' }), /\?/);
});
test('tree escapes names, has role=img and text outline', () => {
  const s = renderTree(tree, state, 'a');
  assert.match(s, /role="img"/); assert.ok(!s.includes('Lion<b>')); assert.match(s, /class="br new"/);
});
test('pips/hints', () => {
  assert.equal((renderPips(state).match(/class="pip( used)?"/g) || []).length, 15);
  assert.match(renderHints(state), /costs 2 moves/);
  assert.match(renderHints({ ...state, movesLeft: 1 }), /data-hint="photo" disabled/);
});
test('end card + rating', () => {
  const won = { ...state, status: 'won', movesUsed: 4, answer: { id: 't', name: 'Tiger', sci: 'Panthera tigris', lineage: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] } };
  assert.equal(rating(won), 'Phylogenius'); assert.match(renderEndCard(won), /Tiger/); assert.equal(renderEndCard(state), '');
});
test('probe card + modal', () => {
  assert.match(renderGuessCard({ kind: 'probe', name: 'Felidae', yes: true }), /Yes, it is inside/);
  assert.match(modalHtml('settings', { settings: { sound: true } }), /role="dialog"/);
});

import { renderModes, renderHeader } from '../../src/ui/board.js';
test('modes allow-list and header number', () => {
  const m = renderModes('daily', ['daily', 'archive', 'practice']);
  assert.ok(!m.includes('niche') && m.includes('practice'));
  assert.ok(!renderHeader({ mode: 'daily', number: null }).includes('#'));
  assert.match(renderHeader({ mode: 'daily', number: 3 }), /Phylo #3/);
});
