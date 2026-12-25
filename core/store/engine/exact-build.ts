// A build code says what is taken and how often, not in which order: prices by formula, discounts, points that multiply and games with
// turns came back wrong. So the exact state goes with it, as one more entry of the code: `BREW-STATE/1#<rules>.<packed state>`. Other
// engines do not know such a card and pass it over. If the author has changed the rules since, the build is taken anew without it.
import { app, choiceMap, rowMap, scoreSet } from '../state/app.svelte';
import { appHooks } from '../state/app-hooks';
import { getSelectedObjectId } from '../text/labels';
import { isList, isObj, type Tree } from '../util/tree';
import { joinGroups } from '../editing/rows';
import { each, isCopy, isCopyId, LISTS, playNow, putPlay, restTree, takeCopies, type Play } from './kept-play';
import { loadActivated } from './load-build';
import { isPlayed, PLAIN } from './played-fields';

const MARK = 'BREW-STATE', HEAD = `${MARK}/1#`;

let rest: Tree;
/** The project has been loaded and nobody has played yet. */
export const rememberRest = () => { rest = restTree(); };
const unplayed = (): Tree => appHooks.unplayed ? appHooks.unplayed() : rest;

/** cyrb53: short and good enough to tell two texts apart. */
function hash(text: string) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        a = Math.imul(a ^ c, 2654435761);
        b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
    b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const SHOWN = /^(template|objectWidth|addonWidth|image|backgroundImage|\w*Color|\w*Removed)$/;
let known: { tree: Tree; rules: string } | undefined;
/** What decides about points and cards, as a short mark; texts, pictures and looks are not in it. */
function rulesOf(tree: Tree): string {
    if (known && known.tree === tree) return known.rules;
    const parts: string[] = [], overwritten = new Set<string>();
    each(tree, (name, fields, _, node) => {
        for (const key of fields) {
            overwritten.add(key);
            if (node[key] && !SHOWN.test(key)) parts.push(`${name} ${key} ${JSON.stringify(node[key])}`);
        }
    });
    // Without what is empty: a newer engine may add such fields.
    const see = (value: any): any => {
        if (isList(value)) return value.map(see);
        if (!isObj(value)) return value;
        const keys = Object.keys(value).filter((key) => value[key] && !(isList(value[key]) && !value[key].length) && !PLAIN.test(key) && !SHOWN.test(key) && !overwritten.has(key) && !isPlayed(value, key));
        return keys.sort().map((key) => [key, see(value[key])]);
    };
    for (const name of LISTS) parts.push(JSON.stringify(see(app[name].filter((row) => !isCopy(row)))));
    // Cards of copied rows join the groups while the game is played.
    const groups = app.groups.map((group) => ({ ...group, elements: group.elements?.filter((id) => !isCopyId(id)) }));
    parts.push(JSON.stringify([app.pointTypes, groups, app.globalRequirements, app.words, app.variables].map(see)));
    const rules = hash(parts.join('\n'));
    known = { tree, rules };
    return rules;
}

// Long texts of the state (pictures, above all) are in the project, too: a mark in their place finds them there.
const LONG = 200;
type Mark = { $: string };
const isMark = (value: any): value is Mark => isObj(value) && '$' in value;
const markOf = (text: string) => `${text.length}.${hash(text)}`;
function shorten(value: Tree): Tree {
    if (value === undefined) return { $: '' };
    if (typeof value === 'string') return value.length > LONG ? { $: markOf(value) } : value;
    if (isList(value)) return Array.from(value, (one) => one === undefined ? null : shorten(one));
    return isObj(value) ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, shorten(one)])) : value;
}
function lengthen(value: Tree): Tree {
    const wanted = new Set<string>(), found = new Map<string, string>();
    const look = (value: Tree) => { if (isMark(value)) wanted.add(value.$); else if (value && typeof value === 'object') Object.values(value).forEach(look); };
    look(value);
    wanted.delete('');
    const lengths = new Set([...wanted].map((mark) => parseInt(mark)));
    const search = (value: any): void => {
        if (typeof value === 'string') { if (value.length > LONG && lengths.has(value.length)) found.set(markOf(value), value); }
        else if (value && typeof value === 'object') for (const key in value) search(value[key]);
    };
    if (wanted.size) search(app);
    // cyoa.cafe keeps a player's own picture as a link: the card has it from the plain code by now (known-issues #50).
    const known = (card: any, id: string) => {
        const live = choiceMap.get(id)?.choice;
        if (isMark(card?.image) && card.image.$ && !found.has(card.image.$) && live) card.image = live.image || live.defaultImage || '';
    };
    for (const [name, card] of Object.entries(value.of ?? {})) if (name.startsWith('c ')) known(card, name.slice(2));
    for (const { row } of value.copies ?? []) for (const card of row.objects ?? []) for (const one of [card, ...card.addons ?? []]) known(one, one.id);
    const put = (value: Tree): Tree => {
        if (isMark(value)) {
            if (value.$ && !found.has(value.$)) throw new Error('A text of the build is not in the game.');
            return found.get(value.$);
        }
        return isList(value) ? value.map(put) : isObj(value) ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, put(one)])) : value;
    };
    return put(value);
}

const through = async (data: BlobPart, stream: CompressionStream | DecompressionStream) => new Response(new Blob([data]).stream().pipeThrough(stream as ReadableWritablePair<Uint8Array, BufferSource>)).arrayBuffer();
async function pack(text: string) {
    let bytes = '';
    for (const byte of new Uint8Array(await through(text, new CompressionStream('gzip')))) bytes += String.fromCharCode(byte);
    return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const unpack = async (text: string) => new TextDecoder().decode(await through(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0)), new DecompressionStream('gzip')));

/** Pictures of the player do not count: cyoa.cafe puts links in their place before it keeps a build. */
export const lengthOf = (code: string) => code.replace(/\/IMG#data:[^,]*/g, `/IMG#${' '.repeat(120)}`).length;
/** The code of what is taken now, with the exact state if that fits into `limit` characters. */
export async function exactCode(limit = Infinity): Promise<string> {
    const code = getSelectedObjectId(), tree = unplayed();
    if (!code || !tree || typeof CompressionStream === 'undefined') return code;
    try {
        const text = JSON.stringify(shorten(playNow(tree))), whole = `${code},${HEAD}${rulesOf(tree)}.${await pack(text)}`;
        return lengthOf(whole) <= limit ? whole : code;
    } catch (error) {
        console.error(error); // the build itself is more than nothing
        return code;
    }
}

const entriesOf = (code: string) => code.split(',').filter(Boolean);
/** The code as every ICC Plus knows it. */
export const plainCode = (code: string) => entriesOf(code).filter((entry) => !entry.startsWith(MARK)).join(',');

async function stateIn(code: string): Promise<Tree> {
    const [rules, packed] = entriesOf(code).find((entry) => entry.startsWith(HEAD))?.slice(HEAD.length).split('.') ?? [], tree = unplayed();
    return packed && tree && rules === rulesOf(tree) ? JSON.parse(await unpack(packed)) : undefined;
}
/** How many cards ask for the backpack button; copied ones ask, too. */
const askingCopies = () => [...app.rows, ...app.backpack].filter(isCopy).flatMap(({ objects }) => objects).filter((card) => card.backpackBtnRequirement).length;
/** Puts a build in the place of what is taken: exactly as it was saved if it says so and the game is still the same. */
export async function loadBuild(code: string): Promise<void> {
    const plain = plainCode(code), state = await stateIn(code).catch(console.error);
    if (!state) return loadActivated(plain);
    // The usual way first, for all that is not in the project (music, for one). Each card once is enough then, not each of its uses.
    await loadActivated(state.copies.length ? plain : plain.replace(/\/ON#(-?)\d+/g, '/ON#$11'));
    let play: Play;
    try { play = lengthen(state); } catch (error) {
        console.error(error);
        return loadActivated(plain);
    }
    const asking = app.hideBackpackBtn === undefined ? undefined : app.hideBackpackBtn - askingCopies();
    const old = takeCopies().map(({ row }) => row);
    putPlay(play, unplayed());
    if (old.length || play.copies.length) index(old.map(({ id }) => id), play.copies);
    if (asking !== undefined) app.hideBackpackBtn = asking + askingCopies();
}
/** Rows that play has copied stand in the maps like all others, in the order they came. */
function index(old: string[], copies: Play['copies']) {
    for (const id of old) rowMap.delete(id);
    for (const [id, { row }] of [...choiceMap]) if (isCopy(row)) choiceMap.delete(id);
    for (const list of [app.rows, app.backpack]) list.forEach((row, i) => {
        row.index = i;
    });
    for (const list of [...app.groups, ...app.objectDesignGroups]) if (list.elements?.some(isCopyId)) list.elements = list.elements.filter((id) => !isCopyId(id));
    for (const { list, row: { id } } of copies.toSorted((a, b) => (a.at ?? 0) - (b.at ?? 0))) {
        const row = app[list].find((one) => one.id === id)!;
        rowMap.set(id, row);
        // Not the parts of the cards: they have the ids of the original ones.
        for (const choice of row.objects) {
            choiceMap.set(choice.id, { choice, row });
            for (const score of choice.scores) scoreSet.add(score.idx);
        }
        joinGroups(row);
    }
}
