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

export function newerFields(project: unknown, engineVersion: string, table: Record<string, string>): NewerField[] {
    const counts = new Map<string, number>();
    const stack: unknown[] = [project];
    while (stack.length) {
        const node = stack.pop();
        if (Array.isArray(node)) { for (const v of node) if (v && typeof v === 'object') stack.push(v); continue; }
        if (!node || typeof node !== 'object') continue;
        for (const [k, v] of Object.entries(node)) {
            if (Object.hasOwn(table, k) && inUse(v)) counts.set(k, (counts.get(k) ?? 0) + 1);
            if (v && typeof v === 'object') stack.push(v);
        }
    }
    const out: NewerField[] = [];
    for (const [field, count] of counts) {
        const since = table[field];
        if (compareVersions(since, engineVersion) > 0) out.push({ field, since, count });
    }
    return out.sort((a, b) => compareVersions(a.since, b.since) || a.field.localeCompare(b.field));
}
