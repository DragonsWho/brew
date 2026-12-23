// Plain data: it goes through postMessage.

/** A card of a build that somebody has thought up, and how often. */
export type Pick = { id: string; uses: number };
/** `row`: its section is not shown; `hand`: cannot be clicked; `needs`: its rules (`by`: "+id" is lacking, "-id" is in the way); `full`: the row allows no more;
 *  `dear`: costs `price`, `left` are there; `lost`: another card took it away again; `dead`: a click does nothing; `gone`: not in the game. */
export type Refused = { id: string; how: 'row' | 'hand' | 'needs' | 'full' | 'dear' | 'lost' | 'dead' | 'gone'; by?: string[]; point?: string; price?: number; left?: number };
/** `code`: a build code of what could be had; `left`: point type → what is left. */
export type Followed = { code: string; taken: string[]; refused: Refused[]; left: Record<string, number> };
