// "Only one of these": a group of cards from anywhere of which the player can take one. A third of the games write it by hand,
// "not with" on every card for every other. Here each card of the group holds one requirement, none of the others, and it is
// written again when the group changes. To a viewer it is a requirement like any other.
import { app, choiceMap, groupMap } from '$core/store/state/app.svelte';
import type { Choice, Group, Requireds } from '$core/store/types';
import { isWritten, nameGroups, newRequirement } from './requirements';

const ruleOf = (choice: Choice, group: string) => choice.requireds?.find((req) => req.editorGroup === group);
const named = (req: Requireds) => (req.orRequireds ?? []).map(({ reqId }) => reqId).join();

/** Brings the requirements in line with the groups; writes nothing where they are. */
export function syncOnlyOnes() {
    const groups = app.groups.filter((group) => group.editorOnlyOne), isOf = new Map(groups.map(({ id, elements }) => [id, new Set(elements)]));
    for (const [id, { choice }] of choiceMap) {
        for (let i = (choice.requireds?.length ?? 0) - 1; i >= 0; i--) {
            const { editorGroup } = choice.requireds[i];
            if (editorGroup && !isOf.get(editorGroup)?.has(id)) choice.requireds.splice(i, 1);
        }
    }
    for (const group of groups) {
        const members = group.elements.filter((id) => choiceMap.has(id));
        for (const id of members) {
            const choice = choiceMap.get(id)!.choice as Choice, others = members.filter((one) => one !== id), old = ruleOf(choice, group.id);
            if (old && named(old) === others.join()) continue;
            if (old) choice.requireds.splice(choice.requireds.indexOf(old), 1);
            if (!others.length) continue;
            const req = newRequirement('or', { required: false, orNum: others.length, editorGroup: group.id, showRequired: old?.showRequired ?? (choice.requireds.length ? choice.requireds.some((one) => one.showRequired) : isWritten()),
                orRequireds: others.map((reqId) => newRequirement('id', { reqId, showRequired: false })) });
            choice.requireds.push(Object.assign(req, { editorText: true }));
            nameGroups([choice.requireds.at(-1)!]);
        }
    }
}
/** What the sets hang on, for an effect. */
export const onlyOneKey = () => app.groups.filter((group) => group.editorOnlyOne).map(({ id, elements }) => `${id}:${elements.join()}`).join('|');
export function setOnlyOne(id: string, isOn: boolean) {
    const group = groupMap.get(id) as Group | undefined;
    if (!group) return;
    if (isOn) group.editorOnlyOne = true;
    else delete group.editorOnlyOne;
}
