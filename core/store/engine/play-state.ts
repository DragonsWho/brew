// Play writes some of its results into the project itself (a word's text, a variable, a row's limit or hidden parts).
// These helpers remember what was there before, so that a save can leave play out (compatibility mode).

type Kind = 'rows' | 'words' | 'variables';
interface Written { kind: Kind; id: string; key: string; before: unknown; last: unknown }
const written = new Map<string, Written>();

/** target[key] = value on behalf of play; undefined deletes the field. */
export function playSet(kind: Kind, target: any, key: string, value: unknown) {
    const at = `${kind}\n${target.id}\n${key}`;
    const rec = written.get(at);
    // Another value than play left there: the author has edited it since.
    if (rec && rec.last === target[key]) rec.last = value;
    else written.set(at, { kind, id: target.id, key, before: target[key], last: value });
    if (value === undefined) delete target[key];
    else target[key] = value;
}

/** The value the author has set, whatever play has made of it since. */
export function beforePlay(kind: Kind, target: any, key: string) {
    const rec = written.size ? written.get(`${kind}\n${target.id}\n${key}`) : undefined;
    return rec && rec.last === target[key] ? rec.before : target[key];
}

/** Puts the values from before play into a copy of the project (in place). */
export function undoPlay<T>(copy: T): T {
    for (const { kind, id, key, before, last } of written.values()) {
        const target = (copy as any)[kind]?.find((t: any) => t.id === id);
        if (!target || target[key] !== last) continue;
        if (before === undefined) delete target[key];
        else target[key] = before;
    }
    return copy;
}

export function forgetPlay() {
    written.clear();
}

/** The records themselves, for a state of play that is put back as it was (undo of the editor). */
export const playRecords = () => [...written].map(([at, rec]) => [at, { ...rec }] as const);
export function putPlayRecords(records: ReturnType<typeof playRecords>) {
    written.clear();
    for (const [at, rec] of records) written.set(at, { ...rec });
}
