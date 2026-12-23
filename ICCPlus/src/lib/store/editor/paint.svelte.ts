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
    remember([item, ...also], Object.keys(values), `${scope} ${item?.id} ${Object.keys(values)}`);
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

/** Frames and effects for the whole game, or none. Changes with one `key` that follow each other are one step. */
export function wearSkin(skin: Skin | undefined, key?: string) {
    remember([], [], key && `skin ${key}`);
    if (skin) app.editorSkin = skin;
    else delete app.editorSkin;
}

/** Back to the look around it. With no fields: in everything. */
export function dropOwn(items: Holder[], fields?: string[]) {
    remember(items, []);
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

/** Before something is removed or added on the page: `back` undoes it. One Ctrl+Z for all of it. */
export function rememberEdit(back: () => void) {
    remember([], []);
    steps.at(-1)!.back = back;
}

type Before = { item?: Holder; values: Values };
const steps = $state<{ list: Before[]; palette: typeof app.editorPalette; skin: typeof app.editorSkin; game: Styling; key?: string; at: number; back?: () => void }[]>([]);
const FLAGS = ['isPrivateStyling', 'styling', 'image', 'imageLink', 'template', 'editorFree', ...Object.keys(PARTS)];
// Steps of a project that has been closed are not for this one.
export const canUndo = () => steps.at(-1)?.game === app.styling;
/** Before a picture is replaced. */
export const rememberPicture = (items: Holder[]) => remember(items, []);
/** Before a card is moved, sized or changed as one let loose (free.ts). */
export const rememberPlace = (items: Holder[], key?: string) => remember(items, [], key && `place ${items[0]?.id} ${key}`);
export const forgetSteps = () => { steps.length = 0; };

// Moving a slider is one step.
function remember(items: (Holder | undefined)[], fields: string[], key?: string) {
    const last = steps.at(-1), now = Date.now();
    if (key && last?.key === key && last.game === app.styling && now - last.at < 900) {
        last.at = now;
        return;
    }
    if (!canUndo()) steps.length = 0;
    steps.push({ game: app.styling, palette: $state.snapshot(app.editorPalette), skin: $state.snapshot(app.editorSkin), key, at: now, list: items.map((item) => ({ item, values: Object.fromEntries((item ? FLAGS : fields).map((name) => [name, $state.snapshot((item ?? app.styling)[name])])) })) });
    if (steps.length > 60) steps.shift();
}
/** The last step; `undoTo` takes back everything after it. */
export const mark = () => steps.at(-1);
export function undoTo(step: ReturnType<typeof mark>) {
    while (canUndo() && steps.at(-1) !== step) undo();
}
/** Everything after that step becomes one step. */
export function joinSteps(step: ReturnType<typeof mark>) {
    const at = step ? steps.indexOf(step) : -1;
    if (step && at < 0 || steps.length - at < 3) return;
    const [first, ...rest] = steps.splice(at + 1);
    steps.push({ ...first, key: undefined, list: [...rest.toReversed().flatMap((x) => x.list), ...first.list] }); // the oldest values win
}
export function undo() {
    if (!canUndo()) return;
    const { list, palette, skin, back } = steps.pop()!;
    if (back) return back();
    if (palette) app.editorPalette = palette;
    else delete app.editorPalette;
    if (skin) app.editorSkin = skin;
    else delete app.editorSkin;
    for (const { item, values } of list) {
        const at = (item ?? app.styling) as Values;
        for (const [name, value] of Object.entries(values)) {
            if (value === undefined) delete at[name];
            else at[name] = value;
        }
    }
}
