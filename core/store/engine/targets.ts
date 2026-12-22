// The choices and rows that the lists of a mechanic name. Generators: a step may change what comes next.
import { type Addon, type Choice, type Row, type SelectableAddon } from '../types';
import { choiceMap, groupMap, rowMap } from '../state/app.svelte';

export type AnyChoice = Choice | SelectableAddon;
export interface Place { choice: AnyChoice; row: Row }

/** Selected several times over, each use with its own scores. */
export const isCounted = (c: AnyChoice) => !!(c.isSelectableMultiple && c.isMultipleUseVariable);

export function* inGroup(id: string): Generator<Place> {
    for (const element of groupMap.get(id)?.elements ?? []) {
        const place = choiceMap.get(element);
        if (place) yield place;
    }
}

/** A choice or the choices of a group. */
export function* named(id: string): Generator<Place> {
    const place = choiceMap.get(id);
    if (place) yield place;
    else yield* inGroup(id);
}

/** "id[/ON#uses],…" of the activate and deactivate lists. */
export function* listed(list: string): Generator<Place & { uses?: number }> {
    for (const item of list.split(',')) {
        const [id, n] = item.split('/ON#');
        const uses = n === undefined ? undefined : parseInt(n);
        for (const { choice, row } of named(id)) yield { choice, row, uses };
    }
}

/** The choices a discount is for; `again`: named one by one, but already met in one of the rows. */
export function* discountedBy(by: AnyChoice): Generator<{ choice: AnyChoice, again: boolean }> {
    if (!by.isDisChoices) {
        for (const id of by.discountGroups ?? []) for (const { choice } of inGroup(id)) yield { choice, again: false };
        return;
    }
    const met = new Set<string>();
    for (const id of by.discountRows ?? []) {
        for (const choice of rowMap.get(id)?.objects ?? []) {
            met.add(choice.id);
            yield { choice, again: false };
        }
    }
    for (const id of by.discountChoices ?? []) {
        const choice = choiceMap.get(id)?.choice;
        if (choice) yield { choice, again: met.has(id) };
    }
}

/** "Change template / width" lists: choices, rows, groups of both. */
export function* styledBy(list: string, withAddons = false): Generator<Row | Choice | Addon> {
    function* whole(choice: AnyChoice): Generator<Choice | Addon> {
        yield choice;
        if (withAddons) yield* (choice as Choice).addons ?? [];
    }
    for (const id of list.split(',')) {
        const choice = choiceMap.get(id)?.choice;
        const row = rowMap.get(id);
        if (choice) yield* whole(choice);
        else if (row) yield row;
        else {
            for (const rowId of groupMap.get(id)?.rowElements ?? []) {
                const inGroupRow = rowMap.get(rowId);
                if (inGroupRow) yield inGroupRow;
            }
            for (const { choice } of inGroup(id)) yield* whole(choice);
        }
    }
}
