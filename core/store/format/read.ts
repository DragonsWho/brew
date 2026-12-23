// A project file as the editor takes it: one broken number in an old file must not keep the whole game shut.
import { AppSchema, removeNulls } from './schema';
import { plainText } from '../text/html';

export class NotAProject extends Error {}

const isObject = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Where it is, in words: the title of the card or the row. */
function placeOf(project: any, path: PropertyKey[]): string {
    let at = project, name = '';
    for (const key of path) {
        at = at?.[key];
        const title = isObject(at) && typeof at.title === 'string' ? plainText(at.title).trim() : '';
        if (title) name = title;
    }
    return name ? `"${name.length > 40 ? name.slice(0, 39) + '…' : name}"` : String(path[0]);
}

/** Puts right what the schema refuses at `path`; says what it was. */
function mend(project: any, path: PropertyKey[], expected: string): string {
    const key = path.at(-1)! as any, parent = path.slice(0, -1).reduce((at: any, k: any) => at[k], project), was = parent[key], where = placeOf(project, path);
    const shown = typeof was === 'string' ? ` "${was.slice(0, 40)}"` : '';
    if (Array.isArray(parent)) {
        parent.splice(key, 1);
        return `${where}: an unreadable entry of "${String(path.at(-2))}" left out`;
    }
    if (expected === 'number') {
        const number = parseFloat(was); // "12px"
        if (Number.isFinite(number)) parent[key] = number;
        else if (key === 'value' || key === 'reqPoints') parent[key] = 0;
        else delete parent[key];
        return `${where}: ${key}${shown} is not a number, ${key in parent ? `now ${parent[key]}` : 'left out'}`;
    }
    if (expected === 'string' && typeof was !== 'object') parent[key] = String(was);
    else if (expected === 'boolean' && typeof was !== 'object') parent[key] = was === 'true' || was === 1 || was === '1';
    else if (expected === 'array') parent[key] = [];
    else delete parent[key];
    return `${where}: ${key}${shown} could not be read`;
}

/** `raw` stays as it is. Throws NotAProject, before anything of the open game is touched. */
export function readProject(raw: any): { project: any; mended: string[] } {
    const project = removeNulls(raw), mended: string[] = [];
    if (!isObject(project) || !Array.isArray(project.rows) || project.rows.length && !project.rows.some((row: any) => Array.isArray(row?.objects))) {
        throw new NotAProject('This file is not a project of ICC, ICC Plus or CYOA Brew.');
    }
    for (const row of [...project.rows, ...(Array.isArray(project.backpack) ? project.backpack : [])]) if (isObject(row)) row.objects ??= [];
    // Again after each round: what was mended may hide something inside it.
    for (let round = 0; ; round++) {
        const parsed = AppSchema.safeParse(project);
        if (parsed.success) return { project: parsed.data, mended };
        if (round === 10) throw parsed.error;
        // From the end, so that places in a list stay right while entries go.
        for (const issue of [...parsed.error.issues].reverse()) mended.unshift(mend(project, issue.path, (issue as any).expected));
    }
}
