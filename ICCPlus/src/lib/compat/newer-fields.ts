// Fields a project uses that are newer than its engine – an old viewer ignores them (docs/compat.md, 4.4d).
// table = field-versions.json: field -> first upstream release (tools/fieldver/field_versions_json.py).

export interface NewerField { field: string; since: string; count: number }

/** '2.0.0-beta-0.9' -> [2,0,0]; missing parts are 0. */
export function parseVersion(v: string): number[] {
    const core = String(v).replace(/^v/, '').split('-')[0];
    const p = core.split('.').map((x) => parseInt(x, 10) || 0);
    while (p.length < 3) p.push(0);
    return p.slice(0, 3);
}

export function compareVersions(a: string, b: string): number {
    const x = parseVersion(a), y = parseVersion(b);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
}

function inUse(v: unknown): boolean {
    if (v === true) return true;
    if (typeof v === 'string') return v !== '';
    if (typeof v === 'number') return v !== 0;
    if (Array.isArray(v)) return v.length > 0;
    if (v && typeof v === 'object') return Object.keys(v).length > 0;
    return false;
}

// Calls fn(key, value) for every key in the project tree (deterministic order).
function walk(project: unknown, fn: (k: string, v: unknown) => void) {
    const stack: unknown[] = [project];
    while (stack.length) {
        const node = stack.pop();
        if (Array.isArray(node)) { for (const v of node) if (v && typeof v === 'object') stack.push(v); continue; }
        if (!node || typeof node !== 'object') continue;
        for (const [k, v] of Object.entries(node)) {
            fn(k, v);
            if (v && typeof v === 'object') stack.push(v);
        }
    }
}

export function newerFields(project: unknown, engineVersion: string, table: Record<string, string>): NewerField[] {
    const counts = new Map<string, number>();
    walk(project, (k, v) => { if (Object.hasOwn(table, k) && inUse(v)) counts.set(k, (counts.get(k) ?? 0) + 1); });
    const out: NewerField[] = [];
    for (const [field, count] of counts) {
        const since = table[field];
        if (compareVersions(since, engineVersion) > 0) out.push({ field, since, count });
    }
    return out.sort((a, b) => compareVersions(a.since, b.since) || a.field.localeCompare(b.field));
}

/** Every value of the given fields, serialised in walk order: a fingerprint to see whether the author changed them. */
export function fieldValues(project: unknown, fields: Iterable<string>): Map<string, string> {
    const want = new Set(fields), vals = new Map<string, unknown[]>();
    walk(project, (k, v) => { if (want.has(k)) { if (!vals.has(k)) vals.set(k, []); vals.get(k)!.push(v); } });
    return new Map([...want].map((f) => [f, JSON.stringify(vals.get(f) ?? [])]));
}

// Loading fills in defaults of newer fields (e.g. defaultRowWidth on a 2.7.6 game): those are not the author's use.
export interface NewerBaseline { raw: Set<string>; loaded: Map<string, string> }

/** Baseline at open time: newer fields already in the game's own file, and the values right after loading. */
export function newerBaseline(raw: unknown, loaded: unknown, engineVersion: string, table: Record<string, string>): NewerBaseline {
    return {
        raw: new Set(newerFields(raw, engineVersion, table).map((f) => f.field)),
        loaded: fieldValues(loaded, newerFields(loaded, engineVersion, table).map((f) => f.field)),
    };
}

/** Newer fields the author's project uses: in the game's own file, or changed since it was opened. */
export function authorNewerFields(current: unknown, base: NewerBaseline, engineVersion: string, table: Record<string, string>): NewerField[] {
    const all = newerFields(current, engineVersion, table);
    const now = fieldValues(current, all.map((f) => f.field));
    return all.filter((f) => base.raw.has(f.field) || !base.loaded.has(f.field) || base.loaded.get(f.field) !== now.get(f.field));
}
