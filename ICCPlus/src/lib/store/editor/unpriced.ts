// A sale changes prices that are there; a target without one stays as it is and the engine says nothing.
import { choiceMap, groupMap, pointTypeMap, rowMap } from '$core/store/state/app.svelte';
import { inGroup, type AnyChoice } from '$core/store/engine/targets';
import { choiceName, rowName } from './labels';
import type { Choice } from '$core/store/types';

/** Names of the targets of the sale of `by` with no price in its points; a row or a group only if none of its cards has one. */
export function unpriced(by: AnyChoice): string[] {
    if (!by.discountOther) return [];
    const types = by.discountPointTypes;
    const fits = (card: AnyChoice) => !!card.scores?.some(({ id }) => pointTypeMap.has(id) && (!types?.length || types.includes(id)));
    const none = (cards: AnyChoice[]) => cards.length > 0 && !cards.some(fits);
    const quoted = (name: string) => `“${name}”`;
    if (!by.isDisChoices) return (by.discountGroups ?? []).filter((id) => none([...inGroup(id)].map(({ choice }) => choice))).map((id) => quoted(groupMap.get(id)?.name || id));
    const inRows = new Set<string>();
    const rows = (by.discountRows ?? []).flatMap((id) => {
        const row = rowMap.get(id);
        if (!row) return [];
        for (const card of row.objects) inRows.add(card.id);
        return none(row.objects) ? [quoted(rowName(row))] : [];
    });
    const cards = (by.discountChoices ?? []).flatMap((id) => {
        const card = choiceMap.get(id)?.choice;
        return card && !inRows.has(id) && !fits(card) ? [quoted(choiceName(card as Choice))] : [];
    });
    return [...rows, ...cards];
}
