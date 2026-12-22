// The named things of a project (groups, words, variables, shared requirements, sounds): add, rename, remove, count the uses.
// Points: objects.ts.
import { app, choiceMap, globalReqMap, groupMap, rowMap, sfxMap, variableMap, wordMap } from '$core/store/state/app.svelte';
import { audioBuffers, loadSfx } from '$core/store/media/sfx';
import { checkDupId, generateId } from '$core/store/text/labels';
import type { GlobalRequirement, Group, SoundEffect, Variable, Word } from '$core/store/types';
import { drop } from './objects';
import { renameRefs, type Kind } from './refs';

const last = <T>(list: T[]) => list[list.length - 1];

/** A taken id gets a suffix, an empty one changes nothing; what names it follows. Returns the id. */
export function rename<T extends { id: string }>(item: T, map: any, kind: Kind, to: string): string {
    const from = item.id;
    if (!to || to === from) return from;
    item.id = checkDupId(to, map);
    map.set(item.id, item);
    map.delete(from);
    renameRefs(app, { [kind]: new Map([[from, item.id]]) });
    return item.id;
}

// ---- words ----
/** Every text of the game in which a word can stand. */
function* texts(): Generator<[Record<string, any>, string]> {
    for (const row of [...app.rows, ...app.backpack]) {
        yield [row, 'title'];
        yield [row, 'titleText'];
        for (const choice of row.objects) for (const item of [choice, ...choice.addons ?? []]) {
            yield [item, 'title'];
            yield [item, 'text'];
        }
    }
}
export function addWord(): Word {
    let n = 1;
    while (wordMap.has(n > 1 ? `[word ${n}]` : '[word]')) n++;
    app.words.push({ id: n > 1 ? `[word ${n}]` : '[word]', replaceText: '' });
    wordMap.set(last(app.words).id, last(app.words));
    return last(app.words);
}
/** In [brackets] it can be nothing but the word: the texts follow too. */
export function renameWord(word: Word, to: string) {
    const from = word.id, id = rename(word, wordMap, 'word', to.trim());
    if (id !== from && /^\[.+\]$/.test(from)) for (const [item, key] of texts()) if (item[key]?.includes(from)) item[key] = item[key].replaceAll(from, id);
}
export function removeWord(word: Word) {
    app.words.splice(app.words.indexOf(word), 1);
    wordMap.delete(word.id);
}
/** In how many texts each word stands. */
export function wordUses() {
    const uses = new Map(app.words.map(({ id }) => [id, 0]));
    for (const [item, key] of texts()) {
        const text = item[key];
        if (text) for (const [id, n] of uses) if (text.includes(id)) uses.set(id, n + 1);
    }
    return uses;
}

// ---- groups ----
export function removeGroup(group: Group) {
    for (const id of group.rowElements) drop(rowMap.get(id)?.groups, group.id);
    for (const id of group.elements) drop(choiceMap.get(id)?.choice.groups, group.id);
    app.soundEffects.forEach((sfx) => drop(sfx.groups, group.id));
    app.groups.splice(app.groups.indexOf(group), 1);
    groupMap.delete(group.id);
}

// ---- variables ----
export function addVariable(): Variable {
    let n = 1;
    while (variableMap.has(`switch-${n}`)) n++;
    app.variables.push({ id: `switch-${n}`, isTrue: false });
    variableMap.set(`switch-${n}`, last(app.variables));
    return last(app.variables);
}
export function removeVariable(variable: Variable) {
    app.variables.splice(app.variables.indexOf(variable), 1);
    variableMap.delete(variable.id);
}

// ---- shared requirements ----
export function addShared(): GlobalRequirement {
    const list = app.globalRequirements ??= [], id = generateId(0, 4, 'req');
    list.push({ id, name: '', requireds: [] });
    globalReqMap.set(id, last(app.globalRequirements!));
    return last(app.globalRequirements!);
}
export function removeShared(shared: GlobalRequirement) {
    app.globalRequirements!.splice(app.globalRequirements!.indexOf(shared), 1);
    globalReqMap.delete(shared.id);
}

/** How many times something is named anywhere in the game: by requirements, results, discounts… */
export function usesOf(ids: Set<string>) {
    const uses = new Map([...ids].map((id) => [id, 0]));
    const see = (id: unknown) => { if (typeof id === 'string' && uses.has(id)) uses.set(id, uses.get(id)! + 1); };
    const walk = (node: any) => {
        for (const key in node) {
            const value = node[key];
            if (key === 'id' || key === 'groups' || !value) continue;
            if (typeof value === 'string') see(value);
            else if (typeof value === 'object') { if (Array.isArray(value)) value.forEach(see); walk(value); }
        }
    };
    for (const row of [...app.rows, ...app.backpack]) walk(row);
    return uses;
}

// ---- sounds ----
export async function addSound(file: File): Promise<SoundEffect> {
    const audio = await new Promise<string>((done, fail) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result as string);
        reader.onerror = () => fail(reader.error);
        reader.readAsDataURL(file);
    });
    const id = generateId(0, 4, 'sfx');
    app.soundEffects.push({ id, name: file.name.replace(/\.[^/.]+$/, ''), audio, volume: 1, pitch: 0, isDefault: false, onSelected: false, onDeselected: false, requireds: [], groups: [] });
    sfxMap.set(id, last(app.soundEffects));
    void loadSfx(id, audio);
    return last(app.soundEffects);
}
export function removeSound(sound: SoundEffect) {
    app.soundEffects.splice(app.soundEffects.indexOf(sound), 1);
    sfxMap.delete(sound.id);
    audioBuffers.delete(sound.id);
}
