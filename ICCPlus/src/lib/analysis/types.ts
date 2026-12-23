// Automatic players: what `play` takes and gives. Everything in here is plain data: it goes through postMessage and can be kept.

/** How a player chooses. All go from the first row to the last and then look once more at what has opened since.
 *  random: takes at random what is open. spender: takes until nothing more can be paid. saver: little, and only what is cheap for it.
 *  dear: the most expensive first. drawbacks: first everything that gives points, then it spends them. theme: what goes with the cards it already has. */
export const STYLES = ['random', 'spender', 'saver', 'dear', 'drawbacks', 'theme'] as const;
export type Style = typeof STYLES[number];

export type PlayOptions = {
    /** 300 if not given. They are shared out evenly between the styles. */
    runs?: number;
    styles?: readonly Style[];
    /** The same seed, project, runs and styles give the same result (unless stopped or out of time). */
    seed?: number;
    /** After this long the players stop and what they have is returned; 20 000 if not given. */
    maxMs?: number;
    onProgress?: (done: number, runs: number) => void;
    /** Rejects with an AbortError. */
    signal?: AbortSignal;
};

/** Quartiles over the plays. */
export type Spread = { q1: number; median: number; q3: number };

/** What has kept a card closed: `needs` this and did not have it, or is `against` this and had it. `id`: a card, a point type, a row, a
 *  group, a shared requirement; '' for a condition that names none. `against` its own row: the row was full. */
export type Closer = { id: string; how: 'needs' | 'against'; n: number };

/** A card or a selectable addon. Numbers are plays. there = open + dear + closed + given. */
export type CardStats = {
    id: string;
    row: string;
    /** The card an addon stands on. */
    parent?: string;
    /** Its row was shown (an addon: its card was taken). */
    there: number;
    /** The player could take it at some moment. */
    open: number;
    /** Its rules were met, the points never were enough. */
    dear: number;
    /** Its rules were never met. */
    closed: number;
    /** Another card took it before the player could. */
    given: number;
    /** The player has it in the end, however it came. */
    taken: number;
    /** Clicks that looked possible, and those of them that changed nothing at all. */
    clicks: number;
    dead: number;
    /** What closed it, the most frequent first, at most 5. */
    by: Closer[];
    /** When it was too dear: the points that were short, its price and what the player had. */
    short?: { point: string; price: number; left: number; n: number };
    /** Index into Stats.examples: a play in which it could not be taken. Only for cards that hardly ever can. */
    example?: number;
};

export type RowStats = {
    id: string;
    /** Plays in which it was shown. */
    there: number;
    /** …and nothing in it was taken. */
    none: number;
    /** …and nothing in it could be taken. */
    shut: number;
    /** …and as much was taken as the row allows (0 for a row without a limit). */
    full: number;
    /** …and exactly one card could be taken, of several that stand there. */
    single: number;
    /** Cards taken in it, and the most any player took. */
    taken: Spread;
    most: number;
};

/** Points when a player leaves a row for the first time. */
export type SectionStats = {
    row: string;
    /** Plays that came here. */
    n: number;
    left: Spread;
    /** Plays with nothing left (0 or less). */
    empty: number;
    /** Median of each kind of player. */
    styles: Partial<Record<Style, number>>;
};
export type PointStats = {
    id: string;
    /** Something to pay with, that a player keeps above zero; false: a counter, like strength. See prices.ts. */
    isMoney: boolean;
    start: number;
    /** In the order of the page. */
    sections: SectionStats[];
    /** When the play is over. */
    end: Omit<SectionStats, 'row'>;
    /** The most any player collected. */
    most: number;
    gained: Spread;
    spent: Spread;
    /** Plays in which some card could not be paid. */
    short: number;
    /** Plays in which it never changed. */
    untouched: number;
    /** Index into Stats.examples: a play in which nothing was left the earliest. */
    example?: number;
};

/** A finished play. `code`: a build code, as loadActivated of the engine takes it. The same style and seed play it again (playOn). */
export type Example = { style: Style; seed: number; code: string };

export type Stats = {
    /** Plays that count. */
    runs: number;
    styles: Partial<Record<Style, number>>;
    seed: number;
    ms: number;
    /** Out of time before all were played. */
    isCut: boolean;
    /** Plays the engine did not finish: they do not count. */
    broken: number;
    /** The last section most players reached, when a large part of the game lies behind it, and how many went on. */
    lost?: { row: string; n: number };
    cards: CardStats[];
    rows: RowStats[];
    points: PointStats[];
    /** First a typical play of each kind of player; then plays that show what `example` of a card or a point type is about. */
    examples: Example[];
};

/** A hint for the author. `ids`: rows, cards or point types it is about, the main one first. */
export type Finding = { kind: FindingKind; /** 0–100, the list is sorted by it. */ weight: number; ids: string[]; text: string; why: string; /** Index into Stats.examples: a play that shows it. */ example?: number };
export type FindingKind =
    /** A card nobody can pay. */ 'unpaid'
    /** A card nobody ever got. */ | 'unreached'
    /** Clicking a card does nothing. */ | 'dead-click'
    /** The points are gone while many sections still ask for them. */ | 'gone-early'
    /** The points never force a decision. */ | 'never-short'
    /** Cards that give points bring far more than the start. */ | 'free-lunch'
    /** On the point bar, but never moves. */ | 'unused-points'
    /** The game lets a player spend more than there is. */ | 'no-floor'
    /** A price far from all others of its row. */ | 'price'
    /** A section where most players can take nothing. */ | 'skipped-row'
    /** Fewer cards can be taken than the row allows. */ | 'row-limit'
    /** Several cards, one of them open. */ | 'no-choice'
    /** Two things a card needs are never taken together. */ | 'never-together'
    /** The only card without a price in its row. */ | 'free-card'
    /** A card that shuts much of the game. */ | 'closer';

/** A card of a build that somebody has thought up, and how often. */
export type Pick = { id: string; uses: number };
/** `row`: its section is not shown; `hand`: cannot be clicked; `needs`: its rules (`by`: "+id" is lacking, "-id" is in the way); `full`: the row allows no more;
 *  `dear`: costs `price`, `left` are there; `lost`: another card took it away again; `dead`: a click does nothing; `gone`: not in the game. */
export type Refused = { id: string; how: 'row' | 'hand' | 'needs' | 'full' | 'dear' | 'lost' | 'dead' | 'gone'; by?: string[]; point?: string; price?: number; left?: number };
/** `code`: a build code of what could be had; `left`: point type → what is left. */
export type Followed = { code: string; taken: string[]; refused: Refused[]; left: Record<string, number> };
