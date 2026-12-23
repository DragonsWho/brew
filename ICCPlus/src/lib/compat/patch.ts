// Compatibility save (docs/compat.md, 4.4d): the game's ORIGINAL project.json with only the author's edits applied.
// Loading rewrites an old project in many small ways (defaults, id lists, requirement shape) and its own viewer may
// read those differently, so whatever the author did not touch must leave the editor exactly as it came.
//
//   raw  = the file as downloaded, base = the project right after loading, cur = the project now
//
// Wherever cur equals base, raw is kept; otherwise the difference is applied to raw, field by field.

// Runtime state the engine keeps on project objects: never an edit.
export const PLAY = new Set(['isActive', 'activated', 'activatedFrom', 'forcedActivated', 'cancelForcedActivated', 'multipleUseVariable',
    'selectedThisManyTimesProp', 'currentChoices', 'isActiveMul', 'isActiveMulMinus', 'setValue', 'mulValue',
    'appliedDisChoices', 'discountIsOn', 'discountScore', 'appliedDiscount', 'discounts', 'discountTextA', 'discountTextB',
    'templateStack', 'defaultTemplate', 'widthStack', 'defaultWidth', 'defaultImage', 'activatedRandom', 'activatedRandomMul',
    'numDiscountChoices', 'isEditModeOn', 'isSimpleEditMode', 'version', 'index']);

// Fields whose name alone does not tell: what a discount leaves on a price is the author's own on a card; and more that play leaves on a card.
const OF_SCORE = new Set(['discountShow', 'tmpDiscount', 'tmpDisScore', 'dupTextA', 'dupTextB', 'discountedFrom', 'discountScoreCal', 'notStackableDiscount', 'discountBeforeText', 'discountAfterText', 'isChangeDiscount',
    'hideDisValue', 'hideDisIcon', 'discountNum', 'replaceText']);
const OF_CHOICE = new Set(['multiplyPointtypeIsOnCheck', 'dividePointtypeIsOnCheck', 'setPointtypeIsOnCheck', 'startingSumAtMultiply', 'startingSumAtDivide', 'startingSumAtSet', 'selectDelayTimer', 'deselectDelayTimer']);
const isScore = (o: object): boolean => 'idx' in o;
export const PLAYED = { score: new Set([...PLAY, ...OF_SCORE]), choice: new Set([...PLAY, ...OF_CHOICE]) };
/** Is this field of this object (a price, or anything else) only play's? */
export const isPlayed = (o: object, key: string) => PLAYED[isScore(o) ? 'score' : 'choice'].has(key);
/** Play writes here too, over what the author has set: a rolled price, uses a forcing card has added, the word of the player. */
const isOverwritten = (o: any, key: string) => key === 'value' && isScore(o) && (o.isRandom || o.useExpression) || key === 'numMultipleTimesPluss' && o.forcedActivated || key === 'wordChangeSelect' && o.customTextfieldIsOn && o.isActive;
/** Of the project itself: how many cards taken now show the backpack button, all addons. */
const OF_PROJECT = ['btnBackpackIsOn', 'showAllAddons'];

// Fields play changes that also have a stored start value: [changed in play, start value, only while this is set].
const RESET: [string, string, string?][] = [['startingSum', 'initValue'], ['numMultipleTimesMinus', 'initMultipleTimesMinus'],
    ['template', 'defaultTemplate', 'templateStack'], ['objectWidth', 'defaultWidth', 'widthStack'],
    ['addonWidth', 'defaultWidth', 'widthStack'], ['image', 'defaultImage', 'isImageUpload']];

// The same for the page's colours and background: [stack on app, start value on app, field of app.styling].
export const STYLE: [string, string, string][] = [['bgColorStack', 'defaultBgColor', 'backgroundColor'], ['bgImageStack', 'defaultBgImage', 'backgroundImage'],
    ['barBgColorStack', 'defaultBarBgColor', 'barBackgroundColor'], ['barTextColorStack', 'defaultBarTextColor', 'barTextColor'],
    ['barIconColorStack', 'defaultBarIconColor', 'barIconColor']];
for (const [stack, start] of STYLE) for (const set of [PLAY, PLAYED.choice]) set.add(stack).add(start);

/** Puts the start values back (in place), as cleanActivated does on the live project. */
export function resetPlay<T>(root: T): T {
    const p = root as any;
    for (const [stack, start, field] of STYLE) {
        if (p[stack] && p[start] !== undefined) p.styling[field] = p[start];
        delete p[stack];
        delete p[start];
    }
    const walk = (n: any) => {
        if (!n || typeof n !== 'object') return;
        if (!Array.isArray(n)) for (const [k, init, when] of RESET) {
            if (k in n && n[init] !== undefined && (!when || n[when])) n[k] = n[init];
        }
        for (const v of Object.values(n)) walk(v);
    };
    walk(root);
    return root;
}

type Obj = Record<string, any>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

export function same(a: any, b: any): boolean {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    if (!isObj(a) || !isObj(b)) return false;
    for (const k of Object.keys(a)) if (!isPlayed(a, k) && !isOverwritten(b, k) && !same(a[k], b[k])) return false;
    for (const k of Object.keys(b)) if (!isPlayed(b, k) && !(k in a) && b[k] !== undefined) return false;
    return true;
}

const idOf = (v: any): string => (isObj(v) ? String(v.id || v.idx || '') : '');

// Which element of base each element of cur was: by id where there is one, else the first equal one, else (same
// length only) the one at the same place.
function matchElements(base: any[], cur: any[]): number[] {
    const used = new Set<number>();
    const take = (i: number) => { used.add(i); return i; };
    const byId = new Map<string, number>();
    base.forEach((b, i) => { const id = idOf(b); if (id && !byId.has(id)) byId.set(id, i); });
    const res = cur.map((c) => {
        const i = byId.get(idOf(c));
        return i !== undefined && !used.has(i) ? take(i) : -1;
    });
    cur.forEach((c, k) => {
        if (res[k] >= 0 || idOf(c)) return;
        const i = !used.has(k) && k < base.length && same(base[k], c) ? k : base.findIndex((b, j) => !used.has(j) && same(b, c));
        if (i >= 0) res[k] = take(i);
    });
    if (base.length === cur.length) cur.forEach((c, k) => { if (res[k] < 0 && !used.has(k) && isObj(c) && isObj(base[k])) res[k] = take(k); });
    return res;
}

interface Origin { raw: Obj; base: Obj }
type Origins = Map<string, Origin>;

const isEmpty = (v: any) => v === null || (typeof v === 'object' && Object.keys(v).length === 0);

function patch(raw: any, base: any, cur: any, moved: Origins): any {
    if (same(base, cur)) return raw;
    if (Array.isArray(cur) && Array.isArray(base) && Array.isArray(raw)) {
        // Before 2.1 lists of ids were lists of {id}; keep the shape the game uses.
        if (raw.length && isObj(raw[0]) && cur.every((c) => typeof c === 'string')) {
            const old = new Map(raw.map((r) => [idOf(r), r]));
            return cur.map((c) => old.get(c) ?? { id: c });
        }
        // Loading drops empty elements and otherwise keeps order and number; if not, nothing can be matched.
        if (raw.length !== base.length) raw = raw.filter((r) => !isEmpty(r));
        if (raw.length !== base.length) return cur;
        const from = matchElements(base, cur);
        const order = from.length !== base.length || from.some((i, k) => i !== k);
        return cur.map((c, k) => {
            const o = from[k] >= 0 ? { raw: raw[from[k]], base: base[from[k]] } : moved.get(idOf(c));
            const out = o ? patch(o.raw, o.base, c, moved) : c;
            return order && isObj(out) && typeof out.index === 'number' ? { ...out, index: k } : out;
        });
    }
    if (isObj(cur) && isObj(base) && isObj(raw)) {
        const out: Obj = { ...raw };
        for (const k of new Set([...Object.keys(base), ...Object.keys(cur)])) {
            if (isPlayed(cur, k) || k in base && isOverwritten(cur, k) || same(base[k], cur[k])) continue;
            if (cur[k] === undefined) delete out[k];
            else out[k] = k in raw && base[k] !== undefined ? patch(raw[k], base[k], cur[k], moved) : cur[k];
        }
        return out;
    }
    // Colours were objects ({hexa, ...}) in 1.x.
    if (isObj(raw) && typeof raw.hexa === 'string' && typeof cur === 'string') return { hexa: cur };
    return cur;
}

// Every choice, for one that moved to another row; and ids the loader renamed because the file had them twice.
function origins(raw: any, base: any): { moved: Origins; renamed: Map<string, string> } {
    const moved: Origins = new Map(), renamed = new Map<string, string>();
    (base?.rows ?? []).forEach((row: any, i: number) => (row.objects ?? []).forEach((c: any, j: number) => {
        const r = raw?.rows?.[i]?.objects?.[j];
        if (!isObj(r) || raw.rows.length !== base.rows.length || raw.rows[i].objects.length !== row.objects.length) return;
        moved.set(c.id, { raw: r, base: c });
        if (r.id !== c.id) renamed.set(c.id, String(r.id));
    }));
    return { moved, renamed };
}

/** The project to write for the game's own engine. raw is not changed; base and cur are (play state reset). */
export function patchProject(raw: any, base: any, cur: any): any {
    resetPlay(base); resetPlay(cur);
    for (const key of OF_PROJECT) for (const p of [base, cur]) delete p[key];
    const { moved, renamed } = origins(raw, base);
    const out = structuredClone(patch(raw, base, cur, moved));
    if (renamed.size) {
        // The author's edits speak of the new id: then the choice must really have it.
        const text = JSON.stringify(out);
        for (const [now, was] of renamed) {
            if (!text.includes(`"${now}"`)) continue;
            const at = findChoice(cur, now);
            const c = at && out.rows?.[at[0]]?.objects?.[at[1]];
            if (c && c.id === was) c.id = now;
        }
    }
    return out;
}

function findChoice(p: any, id: string): [number, number] | null {
    for (let i = 0; i < p.rows.length; i++) {
        const j = (p.rows[i].objects ?? []).findIndex((c: any) => c.id === id);
        if (j >= 0) return [i, j];
    }
    return null;
}
