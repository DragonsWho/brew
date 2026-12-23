// The paint mode's changes to the look: of all cards, of one row, of one card. ICC keeps the design in parts (text, background,
// filters…); a row or a card that differs carries its own copy of a whole part. Here the copy is made when it is first needed.
import { app } from '$core/store/state/app.svelte';
import { addonImageStyling, addonStyling, backgroundStyling, filterStyling, multiChoiceStyling, objectImageStyling, objectStyling, rowImageStyling, rowStyling, textStyling } from '$core/store/state/styling-defaults';
import { getStyling } from '$core/store/styling/styling';
import type { Choice, Row, Styling } from '$core/store/types';
import type { Skin } from './skin';

export type Scope = 'all' | 'row' | 'one';
export type Place = { row?: Row; choice?: Choice };
export type Values = Record<string, unknown>;

const PARTS: Record<string, object> = {
    privateFilterIsOn: filterStyling, privateTextIsOn: textStyling, privateObjectImageIsOn: objectImageStyling, privateObjectIsOn: objectStyling,
    privateRowImageIsOn: rowImageStyling, privateRowIsOn: rowStyling, privateAddonImageIsOn: addonImageStyling, privateAddonIsOn: addonStyling,
    privateBackgroundIsOn: backgroundStyling, privateMultiChoiceIsOn: multiChoiceStyling,
};
const ROW_ONLY = ['privateRowImageIsOn', 'privateRowIsOn'];
const partOf = new Map(Object.entries(PARTS).flatMap(([flag, fields]) => Object.keys(fields).map((field) => [field, flag] as const)));

type Holder = Row | Choice;
const isOwn = (item: Holder, flag: string) => !!(item.isPrivateStyling && item.styling && item[flag]);
const holderOf = (scope: Scope, { row, choice }: Place) => (scope === 'one' ? choice : scope === 'row' ? row : undefined);

/** The design in force for a field, seen from this scope. */
export function styleFor(field: string, scope: Scope, { row, choice }: Place): Styling {
    const flag = partOf.get(field);
    return scope === 'all' || !flag ? app.styling : getStyling(flag, row, scope === 'one' ? choice : undefined);
}
/** Whose design a card or a row shows here. */
export function scopeOf(field: string, place: Place): Scope {
    const flag = partOf.get(field);
    const used = flag ? getStyling(flag, place.row, place.choice) : app.styling;
    if (used === app.styling) return 'all';
    return place.choice && used !== getStyling(flag!, place.row) ? 'one' : 'row';
}

/** Rows and cards inside the scope that have their own copy of the part, so a change passes them by. */
export function exceptions(fields: string[], scope: Scope, { row }: Place): Holder[] {
    const flags = new Set(fields.map((field) => partOf.get(field)).filter(Boolean) as string[]);
    const items: Holder[] = scope === 'all' ? app.rows.flatMap((r) => [r, ...r.objects]) : scope === 'row' && row ? row.objects : [];
    return items.filter((item) => [...flags].some((flag) => isOwn(item, flag)));
}

function own(item: Holder, flag: string, { row }: Place) {
    if (isOwn(item, flag)) return;
    const isCard = item !== row;
    const used = $state.snapshot(getStyling(flag, row, isCard ? item as Choice : undefined)) as Values;
    const copy: Values = {};
    for (const [key, value] of Object.entries(PARTS[flag])) copy[key] = used[key] ?? value;
    // The page's own color and picture would be drawn once more behind the row.
    if (flag === 'privateBackgroundIsOn') Object.assign(copy, { bgColorIsOn: false, backgroundImage: '' });
    item.styling = { ...item.styling, ...copy } as Styling;
    item.isPrivateStyling = true;
    (item as Values)[flag] = true;
}

export function paintOver(scope: Scope, place: Place, values: Values, also: Holder[] = []) {
    const item = holderOf(scope, place);
    if (!item) Object.assign(app.styling, values);
    else {
        for (const [field, value] of Object.entries(values)) {
            const flag = partOf.get(field);
            if (!flag || scope === 'one' && ROW_ONLY.includes(flag)) continue;
            own(item, flag, place);
            item.styling![field] = value;
        }
    }
    for (const other of also) for (const [field, value] of Object.entries(values)) if (isOwn(other, partOf.get(field) ?? '')) other.styling![field] = value;
}

/** Frames and effects for the whole game, or none. */
export function wearSkin(skin: Skin | undefined) {
    if (skin) app.editorSkin = skin;
    else delete app.editorSkin;
}

/** Back to the look around it. With no fields: in everything. */
export function dropOwn(items: Holder[], fields?: string[]) {
    const flags = fields ? new Set(fields.map((field) => partOf.get(field)!)) : Object.keys(PARTS);
    for (const item of items) {
        for (const flag of flags) {
            if (!isOwn(item, flag)) continue;
            for (const key of Object.keys(PARTS[flag])) delete item.styling![key];
            (item as Values)[flag] = false;
        }
        if (!Object.keys(PARTS).some((flag) => item[flag])) item.isPrivateStyling = false;
    }
}
