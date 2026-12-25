// The build of the player: as text for people and as cyoa.cafe keeps it.
import { activatedMap, app, choiceMap } from '../store/state/app.svelte';
import { checkPointEnable } from '../store/engine/requirements';
import { plainText } from '../store/text/html';
import { exactCode } from '../store/engine/exact-build';
import { replaceText } from '../store/text/words';
import type { Choice, PointType } from '../store/types';

const plain = (html: string) => replaceText(plainText(html)).replace(/\s+/g, ' ').trim();
const nameOf = (choice: { title: string; debugTitle?: string; showDebugTitle?: boolean }) => plain([choice.showDebugTitle && choice.debugTitle, choice.title].filter(Boolean).join(' '));

/** How many cards are taken; many games have cards that are only a picture, without a name. */
export const cardsOfBuild = () => [...activatedMap.keys()].filter((id) => choiceMap.has(id)).length;
export type Part = { row: string; cards: string[] };
/** What is taken, row by row, in the order of the game: what has a name. */
export function partsOfBuild(): Part[] {
    const taken = [...activatedMap.keys()].flatMap((id) => choiceMap.get(id) ?? []).filter(({ choice }) => !choice.isNotBuild);
    taken.sort((a, b) => a.row.index - b.row.index || a.choice.index - b.choice.index);
    const parts = new Map<string, Part>();
    for (const { row, choice } of taken) {
        const name = nameOf(choice);
        if (!name) continue;
        if (!parts.has(row.id)) parts.set(row.id, { row: plain(row.title || row.debugTitle || ''), cards: [] });
        parts.get(row.id)!.cards.push(choice.isSelectableMultiple ? `${name} ×${choice.multipleUseVariable}` : name);
    }
    return [...parts.values()];
}
const round = (point: PointType) => point.startingSum % 1 === 0 ? point.startingSum : parseFloat(point.startingSum.toFixed(point.decimalPlaces ?? 2));
export const pointsOfBuild = () => app.pointTypes.filter((point) => checkPointEnable(point))
    .map((point) => ({ name: plain(point.beforeText || point.afterText || point.name).replace(/\s*:$/, ''), value: round(point) }));

export function buildAsText() {
    const points = pointsOfBuild().map(({ name, value }) => `${name}: ${value}`).join(', ');
    return [...partsOfBuild().map(({ row, cards }) => `${row ? `**${row}**\n` : ''}${cards.join(', ')}`), points].filter(Boolean).join('\n\n');
}

/** As cheat_shim.js of the site writes it; `code` is the engine's own and has more: rows, switches, dialogs.
 *  The account holds 100 000 characters of it, a comment 30 000 with the names of the cards in it. `isApart`: the site
 *  shortens the code for the comment by itself, the account gets all of it. */
export async function buildForCafe(isPublic: boolean, isApart = false) {
    const rows: string[] = [], choices: Record<string, unknown>[] = [];
    for (const row of app.rows) {
        const from = choices.length;
        const each = (list: Choice[]) => {
            for (const choice of list) {
                if (choice.isActive) {
                    const random = (choice.isSelectableMultiple ? choice.activatedRandomMul?.flat(2) : choice.activatedRandom)?.filter(Boolean);
                    const rolled = choice.scores.flatMap((score, i) => score.isRandom && score.setValue ? [`${i}:${score.value}`] : []);
                    choices.push({
                        id: choice.id, title: nameOf(choice) || `Card ${choice.id}`, r: rows.length,
                        ...choice.isSelectableMultiple && choice.isMultipleUseVariable && choice.multipleUseVariable && { n: choice.multipleUseVariable },
                        ...choice.textfieldIsOn && choice.customTextfieldIsOn && choice.wordChangeSelect && { w: choice.wordChangeSelect },
                        ...choice.isImageUpload && choice.image && choice.image !== choice.defaultImage && { img: choice.image },
                        ...choice.isActivateRandom && random?.length && { rnd: random },
                        ...rolled.length && { rs: rolled },
                    });
                }
                const inner = (choice as unknown as { objects?: Choice[] }).objects;
                if (inner?.length) each(inner);
            }
        };
        each(row.objects);
        if (choices.length > from) rows.push(plain(row.title).slice(0, 80));
    }
    const summary = { count: choices.length, points: pointsOfBuild(), rows, choices };
    const names = () => JSON.stringify(summary, (key, value) => key === 'img' && String(value).startsWith('data:') ? ' '.repeat(120) : value).length;
    return { code: await exactCode(isPublic && !isApart ? 28000 - names() : 95000), summary };
}

/** A build code, as it is or packed ("Encode Choice IDs" of ICC Plus). */
export async function readCode(text: string): Promise<string> {
    const code = text.trim();
    if (!code.startsWith('H4sI')) return code;
    try {
        const bytes = Uint8Array.from(atob(code), (char) => char.charCodeAt(0));
        return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    } catch {
        return code;
    }
}
