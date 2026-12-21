// The game a project was opened from, for as long as it is open (docs/compat.md, plan 4.4). While it is set, every
// save writes the game's original file with the author's edits (patch.ts), so its own old engine plays it as before.
import { app } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { undoPlay } from '$core/store/engine/play-state';
import { initializeApp } from '$core/store/format/load';
import { removeNulls, AppSchema } from '$core/store/format/schema';
import type { Detected } from './detect';
import { absolutizePaths, compatPaths, exportCopy } from './paths';
import { newerBaseline, type NewerBaseline } from './newer-fields';
import { patchProject, resetPlay } from './patch';
import fieldVersions from './field-versions.json';

export interface CompatSource extends Detected { title: string; link: string; newerBase?: NewerBaseline }
export interface CompatSlot { raw: any; source: CompatSource }

// null: a normal project.
export const compatSource = $state<{ value: CompatSource | null }>({ value: null });
// raw = the game's file, base = the same project right after loading. Not in $state: large and never shown.
let original: { raw: any; base: any } | null = null;

export function engineName(src: CompatSource): string {
    return src.engine?.line === '2' ? `ICC Plus ${src.engine.version}`
        : src.engine?.line === '1' ? 'classic ICC / ICC Plus 1.x' : 'an unknown engine';
}

/** Any other project is being loaded (editor hook onProjectReset). */
export function closeCompat() {
    compatSource.value = null;
    compatPaths.value = null;
    original = null;
}

async function load(project: any) {
    const parsed = AppSchema.safeParse(removeNulls(project));
    if (!parsed.success) throw new Error('The project.json of this game could not be read.');
    await initializeApp(parsed.data);
}

/** Opens a game's own project.json in compatibility mode. */
export async function openCompat(raw: any, source: CompatSource): Promise<CompatSource> {
    const v = source.engine?.line === '2' ? source.engine.version : '';
    await load(raw);
    compatPaths.value = absolutizePaths(app, source.base); // display only, see paths.ts
    const base = exportCopy(app);
    const newerBase = v ? { raw: newerBaseline(raw, {}, v, fieldVersions).raw, loaded: newerBaseline({}, base, v, fieldVersions).loaded } : undefined;
    original = { raw, base };
    compatSource.value = { ...source, newerBase };
    return compatSource.value;
}

/** The project as a file: normal projects get the current version, a compatibility one stays its engine's. */
export function projectToSave(): any {
    const src = compatSource.value;
    if (!original || !src) {
        const copy = exportCopy(app);
        copy.version = appVersion;
        return copy;
    }
    const out = patchProject(original.raw, original.base, undoPlay(exportCopy(app)));
    // Lets the editor recognise the file when it is opened again; engines ignore unknown fields.
    const { base, engine, stamp, projectUrl, title, link } = src;
    out.cafeicc = $state.snapshot({ base, engine, stamp, projectUrl, title, link });
    return out;
}

/** The mark written by projectToSave, or null. */
export function compatMark(raw: any): CompatSource | null {
    const m = raw?.cafeicc;
    return m && typeof m.base === 'string' && /^https?:/.test(m.base) ? m : null;
}

/** The project for a browser slot. In compatibility mode without what play wrote: loading selects the choices again. */
export function projectForSlot(): any {
    const copy = exportCopy(app);
    return original ? resetPlay(undoPlay(copy)) : copy;
}

/** For browser slots and autosave: what is needed to go on in compatibility mode after loading them. */
export function compatSlot(): CompatSlot | undefined {
    const src = compatSource.value;
    if (!original || !src) return undefined;
    const { newerBase: _, ...source } = src;
    return { raw: original.raw, source: $state.snapshot(source) as CompatSource };
}

/** Loads a project kept in a slot together with compatSlot(). */
export async function resumeCompat(project: any, slot: CompatSlot) {
    await openCompat(slot.raw, slot.source);
    const src = compatSource.value, orig = original;
    await load(project);
    compatPaths.value = absolutizePaths(app, slot.source.base);
    compatSource.value = src;
    original = orig;
}
