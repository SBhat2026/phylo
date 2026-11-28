// Hint ladder (brief 4.4): rank (1 move), trait (1), photo (2, 3 steps), nameShape (2)
export const HINTS = {
  rank: { cost: 1 }, trait: { cost: 1 }, photo: { cost: 2, max: 3 }, nameShape: { cost: 2, max: 1 },
};
export function applyHint(kind, game) { throw new Error('TODO applyHint'); }
