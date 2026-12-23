/** The list "Made of" of a frame: which version is shown, which of its pieces is open, and which is pointed at and lit up on the page. */
export const madeOf = $state({ version: 0, open: -1, seen: -1 });
export function showPiece(version: number, open: number) { Object.assign(madeOf, { version, open, seen: -1 }); }
