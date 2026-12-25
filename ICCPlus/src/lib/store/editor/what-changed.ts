// What differs between two states of the project (tree.ts), in a few words, and where on the page it is.
import { many, t } from './words.svelte';
import { choiceName, rowName } from './labels';
import { plainText } from '$core/store/text/html';
import { equal, type Tree } from './tree';

type Kind = 'added' | 'deleted' | 'moved' | string;
type Change = { kind: Kind; row?: Tree; card?: Tree };

const CARD: [RegExp, string][] = [
    [/^(title|text|titleText|textRules|debugTitle)$/, 'text'], [/^talk$/, 'dialogue'], [/^image/, 'picture'], [/^scene$/, 'scene'], [/^scores$/, 'price'], [/^requireds$/, 'requirement'],
    [/^addons$/, 'parts'], [/^editor(Free|Lift)$/, 'place'], [/^(styling|isPrivateStyling|private\w+|template|objectWidth|\w*esignGroups|\w*IsOn)$/, 'look'],
];
const GAME: [RegExp, string][] = [
    [/^(styling|editorPalette|editorSkin|editorMySkins|customCSS|textStyles|googleFonts|customFonts|\w*DesignGroups)$/, 'look of the game'], [/^pointTypes$/, 'points'], [/^groups$/, 'groups'],
    [/^(scene|pictures)$/, 'scene'], [/^words$/, 'words'], [/^variables$/, 'variables'], [/^globalRequirements$/, 'shared requirements'], [/^soundEffects$/, 'sounds'],
];
const nameOf = (list: [RegExp, string][], key: string) => list.find(([test]) => test.test(key))?.[1] ?? 'settings';
function keysOf(a: Tree, b: Tree, but: string[]) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((key) => !but.includes(key) && !equal(a[key], b[key]));
}

type Place = { row: Tree; card: Tree; at: number };
const cardsOf = (tree: Tree) => new Map<string, Place>([...tree.rows, ...tree.backpack].flatMap((row: Tree) => row.objects.map((card: Tree, at: number) => [card.id, { row, card, at }] as const)));

function changes(a: Tree, b: Tree): Change[] {
    const out: Change[] = [];
    if (a.rows !== b.rows || a.backpack !== b.backpack) {
        const rowsA = [...a.rows, ...a.backpack], rowsB = [...b.rows, ...b.backpack], was = new Map(rowsA.map((x) => [x.id, x])), is = new Map(rowsB.map((x) => [x.id, x]));
        // Another id in the same place is a new name, not another thing.
        const isRenamed = (x: Tree, i: number, others: Tree[], theirs: { has: (id: string) => boolean }, mine: { has: (id: string) => boolean }) => { const y = others[i]; return !!y && y.title === x.title && !theirs.has(x.id) && !mine.has(y.id); };
        rowsB.forEach((row, i) => { if (!was.has(row.id)) out.push(isRenamed(row, i, rowsA, was, is) ? { kind: 'id', row } : { kind: 'added', row }); });
        rowsA.forEach((row, i) => { if (!is.has(row.id) && !isRenamed(row, i, rowsB, is, was)) out.push({ kind: 'deleted', row }); });
        const cardsA = cardsOf(a), cardsB = cardsOf(b);
        for (const { row, card, at } of cardsB.values()) {
            const old = cardsA.get(card.id);
            if (!old) {
                if (!was.has(row.id)) continue; // came with its row
                out.push(isRenamed(card, at, was.get(row.id).objects, cardsA, cardsB) ? { kind: 'id', card, row } : { kind: 'added', card, row });
            }
            else if (old.row.id !== row.id && was.has(row.id) && is.has(old.row.id)) out.push({ kind: 'moved', card, row });
            else if (old.card !== card) for (const key of keysOf(old.card, card, ['id'])) out.push({ kind: nameOf(CARD, key), card, row });
        }
        for (const { row, card, at } of cardsA.values()) if (!cardsB.has(card.id) && is.has(row.id) && !isRenamed(card, at, is.get(row.id).objects, cardsB, cardsA)) out.push({ kind: 'deleted', card, row });
        for (const row of rowsB) {
            const old = was.get(row.id);
            if (!old || old === row) continue;
            for (const key of keysOf(old, row, ['id', 'objects'])) out.push({ kind: nameOf(CARD, key), row });
            const both = (list: Tree[], other: Tree[]) => list.map((x) => x.id).filter((id) => other.some((x) => x.id === id));
            const [from, to] = [both(old.objects, row.objects), both(row.objects, old.objects)], first = from.findIndex((id, i) => id !== to[i]);
            // The one that was carried: without it the others stand as before.
            if (first >= 0) out.push({ kind: 'moved', row, card: cardsB.get(from[first + 1] === to[first] ? from[first] : to[first])!.card });
        }
        const [from, to] = [rowsA.filter((x) => is.has(x.id)).map((x) => x.id), rowsB.filter((x) => was.has(x.id)).map((x) => x.id)], first = from.findIndex((id, i) => id !== to[i]);
        if (first >= 0) out.push({ kind: 'moved', row: is.get(from[first + 1] === to[first] ? from[first] : to[first]) });
    }
    for (const key of keysOf(a, b, ['rows', 'backpack'])) out.push({ kind: nameOf(GAME, key) });
    return out;
}

const FIRST = ['deleted', 'added', 'moved', 'id', 'points', 'words', 'variables', 'shared requirements', 'text', 'dialogue', 'picture', 'price', 'requirement', 'parts', 'place', 'look', 'settings'];
const orderOf = ({ kind, card }: Change) => { const at = FIRST.indexOf(kind); return (at < 0 ? 20 : at) + (card ? 0 : .5); };
const short = (text: string) => text.length > 30 ? text.slice(0, 28).trimEnd() + '…' : text;
/** “Mage” deleted; text of “Mage”; price of 5 cards; points. `most`: how many of such parts. */
export function tell(a: Tree, b: Tree, most = 1): string {
    const parts = new Map<string, Change[]>();
    const all = changes(a, b).sort((x, y) => orderOf(x) - orderOf(y));
    for (const change of all) {
        const key = `${change.kind} ${change.card ? 'card' : change.row ? 'row' : ''}`;
        parts.set(key, [...parts.get(key) ?? [], change]);
    }
    const words = [...parts.values()].map((list) => {
        const [{ kind, card, row }] = list, n = new Set(list.map((x) => (x.card ?? x.row)?.id)).size;
        if (!card && !row) return t(kind);
        const name = n > 1 ? `${n} ${card ? many(n, 'card', 'cards') : many(n, 'row', 'rows')}` : card ? `“${short(choiceName(card))}”` : t('row “{}”', short(rowName(row)));
        return kind === 'added' ? t('{} added', name) : kind === 'deleted' ? t('{} deleted', name) : kind === 'moved' ? t('{} moved', name) : t('{1} of {2}', t(kind), name);
    });
    if (words.length > most) return most === 1 ? words[0] : t('{} and more', words.slice(0, most).join(', '));
    return words.join(', ') || t('a small thing');
}

/** One card, row or part of the settings that is not the same in two games. `id`: of the card or the row; `what`: the kinds of changes. */
export type Difference = { id?: string; isRow: boolean; name: string; kind: 'added' | 'deleted' | 'changed'; what: string[]; /** Its texts, before and after. */ texts: [string, string][] };
const TEXTS = ['title', 'titleText', 'text'];
/** From `a` to `b`. `isLighter`: the pictures of one of them were packed anew, so that they differ says nothing. */
export function differences(a: Tree, b: Tree, isLighter = false): Difference[] {
    const out = new Map<unknown, Difference>(), cardsA = cardsOf(a), rowsA = new Map([...a.rows, ...a.backpack].map((row: Tree) => [row.id, row]));
    const all = changes(a, b).filter(({ kind }) => !isLighter || kind !== 'picture');
    for (const { kind, card, row } of all.sort((x, y) => orderOf(x) - orderOf(y))) {
        const it = card ?? row, isWhole = kind === 'added' || kind === 'deleted', key = it?.id ?? 'game';
        const known: Difference = out.get(key) ?? { id: it?.id, isRow: !card, name: !it ? '' : card ? choiceName(card) : rowName(row), kind: isWhole ? kind : 'changed', what: [], texts: [] };
        out.set(key, known);
        if (!isWhole && !known.what.includes(kind)) known.what.push(kind);
        if (kind === 'text' && !known.texts.length) {
            const was = card ? cardsA.get(card.id)?.card : rowsA.get(row.id);
            for (const field of TEXTS) {
                const [from, to] = [plainText(was?.[field] ?? '').trim(), plainText(it[field] ?? '').trim()];
                if (from !== to) known.texts.push([from, to]);
            }
        }
    }
    return [...out.values()];
}

/** Scrolls to the first thing that differs and is there in `now`. */
export function whereIs(a: Tree, b: Tree, now: Tree) {
    const cards = cardsOf(now);
    for (const { card, row } of changes(a, b).sort((x, y) => orderOf(x) - orderOf(y))) {
        const at = now.rows.findIndex((x: Tree) => x.id === row?.id);
        const isThere = card && cards.has(card.id);
        const find = () => isThere && document.querySelector(`[data-place-row] [data-card="${CSS.escape(card.id)}"]`) || (at >= 0 ? document.querySelector(`[data-place-row="${at}"]`) : null);
        if (!isThere && at < 0) continue;
        return void requestAnimationFrame(() => {
            const el = find(), rect = el?.getBoundingClientRect();
            if (rect && (rect.bottom < 60 || rect.top > innerHeight - 60)) el!.scrollIntoView({ block: rect.height > innerHeight * .8 ? 'start' : 'center', behavior: 'smooth' });
        });
    }
}
