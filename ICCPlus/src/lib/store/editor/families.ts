// A game and its copies, one line in the lists. A copy knows the first game it is from (`of`); the account keeps only names, there a copy
// is known by the way its note stands behind the name ("Game – its note", fullName in drafts.svelte.ts).
import type { Draft } from './drafts.svelte';

/** `games`: the first one, or if it is gone the last touched; behind it its copies, the last touched first. */
export type Family = { key: string; games: Draft[] };
const nameless = new Set(['', 'Untitled']);
/** `list`: the last touched first; so are the families, by the last touched of each. */
export function families(list: Draft[]): Family[] {
    const byId = new Map(list.map((game) => [game.id, game])), out = new Map<string, Draft[]>();
    const keyOf = (game: Draft) => {
        if (game.of) return game.of;
        const root = game.note === undefined && game.thumb === undefined ? list.find((one) => one !== game && !nameless.has(one.name) && game.name.startsWith(`${one.name} – `)) : undefined;
        return root ? root.of ?? root.id : game.id;
    };
    for (const game of list) {
        const key = keyOf(game);
        out.set(key, [...out.get(key) ?? [], game]);
    }
    return [...out].map(([key, games]) => {
        const first = byId.get(key) ?? games[0];
        return { key, games: [first, ...games.filter((game) => game !== first)] };
    });
}
/** What a copy is called below the game it is from. */
export const copyName = (game: Pick<Draft, 'name' | 'note'>, first: Pick<Draft, 'name'>) =>
    game.note?.trim() || (game.name.startsWith(`${first.name} – `) ? game.name.slice(first.name.length + 3) : game.name);
