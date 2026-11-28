// createGame({mode, puzzleId, targetId, maxMoves:15}, data) -> Game
// Game.apply(move) -> {ok, error?, result?}   move = {type:'guess'|'probe'|'hint', id|taxon|kind}
// Game.state() -> {moves, status:'playing'|'won'|'lost', movesUsed, movesLeft,
//   revealed:{ranks:[], traits:[]}, candidates:number, rows:[...evaluated], tree: TreeModel}
// Game.serialize() / Game.restore(blob)
// TreeModel: {root, nodes:[{id, rank, name, depth, onTrunk, revealed, children}], leaves:[{guessId, divergeAt, band}]}
export function createGame(opts, data) { throw new Error('TODO createGame'); }
