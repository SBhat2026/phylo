// dateKey(date=new Date()): 'YYYY-MM-DD' from LOCAL calendar parts
// puzzleNumber(dateKey): daysBetween(EPOCH, dateKey) + 1 via Date.UTC on parsed parts
// getDaily(dateKey): Promise<{puzzleId, targetId, dayLabel, offline}>
// pickPractice(filters, data): {puzzleId, targetId}   (crypto.getRandomValues)
export const EPOCH = '2026-12-07'; // puzzle #1
export function dateKey(date = new Date()) { throw new Error('TODO dateKey'); }
export function puzzleNumber(key) { throw new Error('TODO puzzleNumber'); }
export async function getDaily(key) { throw new Error('TODO getDaily'); }
export function pickPractice(filters, data) { throw new Error('TODO pickPractice'); }
