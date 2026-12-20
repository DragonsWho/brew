import { app, rowMap } from '../state/app.svelte';

let optimizedSearchables = $derived([...app.rows.flatMap(row => row.objects).filter(choice => !choice.isNotSelectable && !choice.isNotSearchable).map(({ id }) => id), ...app.rows.flatMap(row => row.objects).flatMap(obj => obj.addons ?? []).filter(addon => addon.isSelectable && !addon.isNotSelectable && !addon.isNotSearchable).map(({ id }) => id)]);
rowMap.set(app.backpack[0].id, app.backpack[0]);
export function getSearchables() {
    return optimizedSearchables;
}
