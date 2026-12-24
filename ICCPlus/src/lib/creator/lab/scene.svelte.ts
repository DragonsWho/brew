// The scene of a card or a row that is open in its own panel (ScenePanel.svelte), and where it stands on the page.
import { app } from '$core/store/state/app.svelte';
import type { Variant } from '$core/store/layout/scene';
import type { Choice, Row } from '$core/store/types';
import { bar, isOwn } from './bar.svelte';
import { lab } from './flags.svelte';

export const sceneEdit = $state<{ open?: { row: Row; choice?: Choice } }>({});
/** In the small windows only for those who use it: there is a scene, or its tool is on the toolbar. All settings always have it. */
export const showsScene = (item: Row | Choice) => lab('scenes') && (!isShort() || !!item.scene || isOwn() && bar.tools.includes('scene'));
/** The windows of a card and a row have what is of use every day, the rest is in All settings (lab short-window). */
export const isShort = () => lab('short-window') && lab('all-settings');
export const isVariant = (data: unknown): boolean => typeof (data as Variant | undefined)?.picture === 'string' && !!(data as Variant).requireds;

/** What the scene fills: the place of the picture in a card, or the row. */
export function stageOf({ row, choice }: { row: Row; choice?: Choice }) {
    return choice ? document.querySelector<HTMLElement>(`[data-place-row] [data-card="${CSS.escape(choice.id)}"] .card-scene`) : document.querySelector<HTMLElement>(`[data-place-row] .row-bg-${CSS.escape(row.id)}`);
}
export const layerOn = (stage: HTMLElement, at: number) => stage.querySelector<HTMLElement>(`:scope > .scene > [data-layer="${at}"]`);
/** Undo may take away what is open. */
export function closeGoneScene() {
    const it = sceneEdit.open;
    if (it && !(app.rows.includes(it.row) && (!it.choice || it.row.objects.includes(it.choice)))) sceneEdit.open = undefined;
}
