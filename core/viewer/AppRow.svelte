<!-- A row as the player sees it. The editor wraps it (creator/AppRow.svelte) and adds its own parts through the snippets. -->
<div class="row-bg row-{row.id}-bg row-bg-{row.id} text-center{rowBodyBgColor && rowBodyBgColor.isBackgroundOverlay ? ' bg-overlay' : ''}{!head && !open && !isEnabled ? ' hidden' : ''} {rowClass}" class:has-scene={!!scene} style={rowBody} style:min-height={scene?.height ? `${scene.height}cqw` : undefined} {@attach measure}>
    {#if scene}<SceneLayers {scene} /><SceneLayers {scene} front />{/if}
    {#if head}
        {@render head()}
    {:else}
        {@render tools?.()}
        <ViewRow row={row} windowWidth={windowWidth} preloadImages={preloadImages} {open} {edit} />
    {/if}
    {#if open || isEnabled}
        <div class="row gx-0 m-0 p-0{rowJustify}">
            {#if row.isResultRow}
                {#each resultRow as val, i (val.choice)}
                    {@render object(val.choice as Choice, i, false)}
                {/each}
            {:else if row.isGroupRow}
                {#each groupRow as val, i (val.choice)}
                    {@render object(val.choice as Choice, i, isBackpack)}
                {/each}
            {:else}
                {#each row.objects as choice, i (choice)}
                    {@render object(choice, i, isBackpack)}
                {/each}
            {/if}
            {@render tail?.()}
        </div>
    {/if}
</div>
{#snippet object(choice: Choice, index: number, isBackpack: boolean)}
    {#if card}
        {@render card(choice, index, isBackpack)}
    {:else}
        <AppObject row={row} choice={choice} windowWidth={windowWidth} preloadImages={preloadImages} isBackpack={isBackpack} mainDiv={mainDiv} />
    {/if}
{/snippet}
<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { Attachment } from 'svelte/attachments';
    import AppObject from './AppObject.svelte';
    import SceneLayers from '../shared/SceneLayers.svelte';
    import { isAlive } from '../store/layout/scene';
    import ViewRow, { type RowEdit } from '../shared/ViewRow.svelte';
    import { app, groupMap, rowDesignMap, globalReqMap, choiceMap, activatedMap } from '../store/state/app.svelte';
    import { getStyling, hexToRgba } from '../store/styling/styling';
    import { checkRequirements, checkActivated } from '../store/engine/requirements';
    import type { Choice, SelectableAddon, Row } from '../store/types';

    const { row, windowWidth, preloadImages = false, isBackpack = false, mainDiv, open = false, rowClass = '', measure, head, tools, tail, card, edit }: {
        row: Row; windowWidth: number; preloadImages?: boolean; isBackpack?: boolean; mainDiv?: HTMLDivElement;
        /** Editor only: shown with narrow margins even when its requirements are not met. */
        open?: boolean;
        rowClass?: string;
        measure?: Attachment<HTMLDivElement>;
        /** Instead of the title and text. */
        head?: Snippet;
        tools?: Snippet;
        tail?: Snippet;
        edit?: RowEdit;
        /** Instead of AppObject. */
        card?: Snippet<[Choice, number, boolean]>;
    } = $props();

    let rowStyle = $derived(getStyling('privateRowIsOn', row));

    let scene = $derived(isAlive(row.scene) && !isBackpack ? row.scene : undefined);
    let isEnabled = $derived(checkRequirements(row.requireds));
    let rowJustify = $derived(row.rowJustify ? ` justify-${row.rowJustify}` : '');

    let resultRow = $derived.by(() => {
        const result = [];
        if (typeof row.resultGroupId === 'undefined' || row.resultGroupId === '' || !row.resultGroupId) {
            for (const [key] of activatedMap) {
                const cMap = choiceMap.get(key);

                if (typeof cMap !== 'undefined') {
                    const aChoice = cMap.choice;
                    const aRow = cMap.row;

                    if (!aChoice.isNotResult && typeof aChoice.parentId === 'undefined') {
                        result.push({choice: aChoice, row: aRow});
                    }
                }
            }
        } else {
            for (const [key] of activatedMap) {
                const cMap = choiceMap.get(key);

                if (typeof cMap !== 'undefined') {
                    const aChoice = cMap.choice;
                    const aRow = cMap.row;

                    if (!aChoice.isNotResult && typeof aChoice.parentId === 'undefined') {
                        if (row.resultGroupId === aRow.resultGroupId) {
                            result.push({choice: aChoice, row: aRow});
                        } else {
                            if (typeof aChoice.groups !== 'undefined') {
                                for (let i = 0; i < aChoice.groups.length; i++) {
                                    if (aChoice.groups[i] === row.resultGroupId) {
                                        result.push({choice: aChoice, row: aRow});
                                        break;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        result.sort((a, b) => {
            if (a.row.index !== b.row.index) return a.row.index - b.row.index;
            return a.choice.index - b.choice.index;
        });

        return result;
    });

    let groupRow = $derived.by(() => {
        const groupSet = new Set<{choice: Choice | SelectableAddon, row: Row}>();
        if (typeof row.resultGroupId !== 'undefined') {
            const group = groupMap.get(row.resultGroupId);

            if (typeof group !== 'undefined') {
                for (let i = 0; i < group.elements.length; i++) {
                    const cMap = choiceMap.get(group.elements[i]);
                    
                    if (typeof cMap !== 'undefined') {
                        const gChoice = cMap.choice;
                        const gRow = cMap.row;
                        const gSet = {choice: gChoice, row: gRow};

                        if (typeof gChoice.parentId !== 'undefined') {
                            const pMap = choiceMap.get(gChoice.parentId);

                            if (typeof pMap !== 'undefined') {
                                const pChoice = pMap.choice;
                                const pRow = pMap.row;
                                const pSet = {choice: pChoice, row: pRow};

                                groupSet.add(pSet);
                            }
                        } else {
                            groupSet.add(gSet);
                        }
                    }
                }
            }
        }

        const result = [...groupSet];

        result.sort((a, b) => {
            if (a.row.index !== b.row.index) return a.row.index - b.row.index;
            return a.choice.index - b.choice.index;
        });

        return result;
    });

    let rowBodyBgImage = $derived.by(() => {
        if (typeof row.styling !== 'undefined' && row.isPrivateStyling && row.privateBackgroundIsOn && row.styling.backgroundImage) return row.styling;
        if (typeof app.rowDesignGroups !== 'undefined' && row.rowDesignGroups) {
            for (let i = 0; i < row.rowDesignGroups.length; i++) {
                let rowDesignGroup = rowDesignMap.get(row.rowDesignGroups[i]);
                if (typeof rowDesignGroup !== 'undefined') {
                    if (rowDesignGroup.privateBackgroundIsOn && rowDesignGroup.styling.backgroundImage) {
                        let id = rowDesignGroup.activatedId;
                        let globalReq = globalReqMap.get(id);
                        if (id === '' || checkActivated(rowDesignGroup.activatedId)) {
                            return rowDesignGroup.styling;
                        } else if (typeof app.globalRequirements !== 'undefined' && typeof globalReq !== 'undefined') {
                            if (checkRequirements(globalReq.requireds)) return rowDesignGroup.styling;
                        }
                    }
                }
            }
        }
        return false;
    });

    let rowBodyBgColor = $derived.by(() => {
        if (typeof row.styling !== 'undefined' && row.isPrivateStyling && row.privateBackgroundIsOn && row.styling.bgColorIsOn && row.styling.backgroundColor) return row.styling;
        if (typeof app.rowDesignGroups !== 'undefined' && row.rowDesignGroups) {
            for (let i = 0; i < row.rowDesignGroups.length; i++) {
                let rowDesignGroup = rowDesignMap.get(row.rowDesignGroups[i]);
                if (typeof rowDesignGroup !== 'undefined') {
                    if (rowDesignGroup.privateBackgroundIsOn && rowDesignGroup.styling.bgColorIsOn && rowDesignGroup.styling.backgroundColor) {
                        let id = rowDesignGroup.activatedId;
                        let globalReq = globalReqMap.get(id);
                        if (id === '' || checkActivated(rowDesignGroup.activatedId)) {
                            return rowDesignGroup.styling;
                        } else if (typeof app.globalRequirements !== 'undefined' && typeof globalReq !== 'undefined') {
                            if (checkRequirements(globalReq.requireds)) return rowDesignGroup.styling;
                        }
                    }
                }
            }
        }
        return false;
    });

    let rowBody = $derived.by(() => {
        const styles: string[] = [];

        if (open) styles.push('margin: 1%;');
        else styles.push(`margin: ${rowStyle.rowBodyMarginTop}px ${rowStyle.rowBodyMarginSides}% ${rowStyle.rowBodyMarginBottom}px ${rowStyle.rowBodyMarginSides}%;`);
        if (rowBodyBgImage) {
            styles.push(`background-image: url('${rowBodyBgImage.backgroundImage}'); ${rowBodyBgImage.isBackgroundRepeat ? 'background-repeat: repeat;' : (rowBodyBgImage.isBackgroundFitIn ? 'background-size: 100% 100%;' : 'background-size: cover;')}`);
        }
        if (rowBodyBgColor) {
            styles.push(`background-color: ${hexToRgba(rowBodyBgColor.backgroundColor)};`);
        }
        return styles.join(' ');
    });
</script>

<style>
    .has-scene { position:relative; isolation:isolate; }
</style>
