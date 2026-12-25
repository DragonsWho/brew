// "5 coins, but 3 with the Elf": one price with other amounts for some cases. In the project these are plain prices with
// requirements that exclude each other, as authors build them by hand (238 of 1065 games), so every viewer knows them:
//     5  not Elf, not Dwarf        the common amount
//     3  Elf                       the first case that holds is the one that counts
//     2  Dwarf, not Elf
import { pointTypeMap } from '$core/store/state/app.svelte';
import { rounded } from '$core/store/engine/recalculate';
import { checkRequirements } from '$core/store/engine/requirements';
import { isCounted } from '$core/store/engine/targets';
import type { Choice, Requireds, Score } from '$core/store/types';
import { addPrice, removeScore, repriceScore } from './objects';
import { newRequirement } from './requirements';

export interface PriceCase { score: Score; /** One or several requirements that must all hold. */ when: Requireds[] }
export interface PriceSet { base: Score; cases: PriceCase[] }

const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));
/** What a requirement asks for, without the words the player reads. */
const core = (req: Requireds): unknown => [req.type, !!req.required, req.reqId ?? '', req.reqId1 ?? '', req.reqId2 ?? '', req.reqId3 ?? '', req.type === 'id' ? 0 : [req.reqPoints ?? 0, req.operator ?? '', req.cmpType ?? '', req.selGroups ?? [], req.selRows ?? [], req.selTargets ?? [], req.more ?? [], req.orRequired ?? []],
    req.type === 'or' ? [Number(req.orNum ?? 1), (req.orRequireds ?? []).map(core)] : 0, (req.requireds ?? []).map(core)];
const same = (a: Requireds[], b: Requireds[]) => a.length === b.length && JSON.stringify(a.map(core)) === JSON.stringify(b.map(core));

/** Holds when not all of these do. */
function not(when: Requireds[]): Requireds {
    const [only] = when;
    if (when.length === 1 && only.type === 'id' && !only.requireds?.length) return { ...plain(only), required: !only.required, showRequired: false };
    return newRequirement('or', { required: false, orNum: 1, orRequireds: plain(when), showRequired: false });
}
const guards = (cases: PriceCase[]) => cases.map(({ when }) => not(when));

/** The set this price belongs to. A price without cases is a set of its own; undefined: its requirements are of another kind. */
export function priceSet(choice: Choice, score: Score): PriceSet | undefined {
    const all = choice.scores.filter(({ id }) => id === score.id);
    for (const base of all) {
        const { length } = base.requireds ?? [];
        if (!length || length >= all.length) continue;
        const cases: PriceCase[] = [], left = all.filter((one) => one !== base && one.requireds?.length);
        // Every "not this" of the common amount has a price that asks for this.
        for (const guard of base.requireds) {
            const before = guards(cases), at = left.findIndex(({ requireds: all }) => {
                const when = all.slice(0, all.length - before.length);
                return when.length && same([not(when)], [guard]) && same(all.slice(when.length), before);
            });
            if (at < 0) break;
            const [found] = left.splice(at, 1);
            cases.push({ score: found, when: found.requireds.slice(0, found.requireds.length - before.length) });
        }
        // Made by hand both ways round are the same: the amount without the card is the common one.
        const isTurned = cases.length === 1 && cases[0].when.every((req) => !req.required) && base.requireds[0].required;
        if (cases.length === length && !isTurned && (base === score || cases.some((one) => one.score === score))) return { base, cases };
    }
    return score.requireds?.length ? undefined : { base: score, cases: [] };
}

/** Taken cards give back what they paid and pay what holds now. */
function payAgain(choice: Choice, id: string, change: () => void) {
    const move = (score: Score, sign: 1 | -1) => {
        const point = pointTypeMap.get(id);
        if (point) point.startingSum += sign * rounded(point, score.value);
        delete score.paid; // it is the price of now
        if (sign > 0) delete score.isActive;
        else score.isActive = true;
    };
    const isPaid = choice.isActive && !isCounted(choice);
    if (isPaid) for (const score of choice.scores) if (score.id === id && score.isActive) move(score, 1);
    change();
    if (isPaid) for (const score of choice.scores) if (score.id === id && checkRequirements(score.requireds)) move(score, -1);
}
/** Not for a taken card with uses: each use has paid by itself. Nor with a discount at work. */
export const canChangeCases = (choice: Choice, { base, cases }: PriceSet) => !choice.isActive || !isCounted(choice) && ![base, ...cases.map(({ score }) => score)].some((score) => score.discounts?.length || score.appliedDiscount);

function setCases(choice: Choice, base: Score, cases: PriceCase[]) {
    for (const [n, { score, when }] of cases.entries()) score.requireds = [...plain(when), ...guards(cases.slice(0, n))];
    base.requireds = guards(cases);
}
/** Another amount for a case; it starts with the common one. */
export function addCase(choice: Choice, { base, cases }: PriceSet, when: Requireds[]): Score {
    let score!: Score;
    payAgain(choice, base.id, () => {
        const { idx } = addPrice(choice, base.id, base.value);
        score = choice.scores.at(-1)!;
        const { isActive, isActiveMul, isActiveMulMinus, paid, ...same } = plain(base);
        Object.assign(score, same, { idx });
        // Beside the others, in the order they are asked.
        const last = cases.at(-1)?.score ?? base;
        choice.scores.splice(choice.scores.indexOf(last) + 1, 0, choice.scores.pop()!);
        score = choice.scores.find((one) => one.idx === idx)!;
        setCases(choice, base, [...cases, { score, when }]);
    });
    return score;
}
export function changeCase(choice: Choice, { base, cases }: PriceSet, score: Score, when: Requireds[]) {
    payAgain(choice, base.id, () => setCases(choice, base, cases.map((one) => (one.score === score ? { score, when } : one))));
}
export function dropCase(choice: Choice, { base, cases }: PriceSet, score: Score) {
    payAgain(choice, base.id, () => {
        setCases(choice, base, cases.filter((one) => one.score !== score));
        removeScore(choice, choice.scores.indexOf(score));
    });
}
/** Other points for the whole of it. */
export function moveSet(choice: Choice, { base, cases }: PriceSet, pointId: string) {
    for (const score of [base, ...cases.map(({ score }) => score)]) repriceScore(choice, score, score.value, pointId);
}
