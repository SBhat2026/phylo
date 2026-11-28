// Archive list: puzzle #1 (EPOCH) .. yesterday, ascending. Daily completions are read from the daily
// history; archive replays are tracked separately so they never touch the streak.
import * as store from './storage.js';
import { EPOCH, addDays, puzzleNumber } from '../engine/daily.js';

// -> [{dateKey, number, status:'won'|'lost'|'new', movesUsed, via:'daily'|'archive'|null}]
export function listPast(today) {
  const daily = store.get('hist.daily', {});
  const arch = store.get('hist.archive', {});
  const out = [];
  for (let k = EPOCH; k < today; k = addDays(k, 1)) {
    const e = daily[k] || arch[k];
    out.push({
      dateKey: k, number: puzzleNumber(k), status: e ? (e.won ? 'won' : 'lost') : 'new',
      movesUsed: e ? e.moves : null, via: daily[k] ? 'daily' : arch[k] ? 'archive' : null,
    });
  }
  return out;
}
