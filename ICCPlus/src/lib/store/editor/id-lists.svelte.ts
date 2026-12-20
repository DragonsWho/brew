import { app } from '$core/store/state/app.svelte';

let optimizedRows = $derived(app.rows.map(({id}) => id));
let optimizedChoices = $derived(app.rows.flatMap(row => row.objects).map(({ id }) => id));
let optimizedBackpackRows = $derived(app.backpack.map(({id}) => id));
let optimizedBackpackChoices = $derived(app.backpack.flatMap(row => row.objects).map(({ id }) => id));
let optimizedGroups = $derived(app.groups.map(({id}) => id));
let optimizedPointTypes = $derived(app.pointTypes.map(({id}) => id));
let optimizedVariables = $derived(app.variables.map(({id}) => id));
let optimizedWords = $derived(app.words.map(({id}) => id));
let optimizedGlobalRequirement = $derived(app.globalRequirements ? app.globalRequirements.map(({id}) => id) : []);
let optimizedDesignGroups = $derived(app.objectDesignGroups.map(({id}) => id));
let optimizedAddons = $derived(app.rows.flatMap(row => row.objects).flatMap(obj => obj.addons ?? []).filter(addon => addon.isSelectable).map(({ id }) => id));
let optimizedBackpackAddons = $derived(app.backpack.flatMap(row => row.objects).flatMap(obj => obj.addons ?? []).filter(addon => addon.isSelectable).map(({ id }) => id));
let optimizedSelectables = $derived([...optimizedChoices, ...optimizedAddons]);
let optimizedChoicesAndVariables = $derived([...optimizedSelectables, ...optimizedVariables]);
let optimizedBackpackSelectables = $derived([...optimizedBackpackChoices, ...optimizedBackpackAddons]);
let optimizedSoundEffects = $derived(app.soundEffects.map(({id}) => id));
export function getRows() {
    return optimizedRows;
}
export function getChoices() {
    return optimizedChoices;
}
export function getBackpackRows() {
    return optimizedBackpackRows;
}
export function getBackpackChoices() {
    return optimizedBackpackChoices;
}
export function getGroups() {
    return optimizedGroups;
}
export function getPointTypes() {
    return optimizedPointTypes;
}
export function getVariables() {
    return optimizedVariables;
}
export function getWords() {
    return optimizedWords;
}
export function getGlobalRequirement() {
    return optimizedGlobalRequirement;
}
export function getDesignGroups() {
    return optimizedDesignGroups;
}
export function getSelectables() {
    return optimizedSelectables;
}
export function getBackpackSelectables() {
    return optimizedBackpackSelectables;
}
export function getChoicesAndVariables() {
    return optimizedChoicesAndVariables;
}
export function getSoundEffects() {
    return optimizedSoundEffects;
}
