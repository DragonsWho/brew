<!-- The point bar while a game is made: drag points onto a card, double-click for their settings, + for new ones. -->
{#snippet barPoint(point: PointType, view: Snippet<[PointType]>)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div class="bar-point" class:unseen={!checkPointEnable(point)} class:open={pointEdit.open?.point === point} data-drag-tool="price" data-price-point={point.id} data-point={point.id}
        title={`Drag onto a card to set a price. Double-click for settings.${checkPointEnable(point) ? '' : ' The player does not see these points now.'}`}
        onclick={(e) => { if (isTouch()) pointEdit.open = { point, at: e.currentTarget.getBoundingClientRect() }; }}
        ondblclick={(e) => pointEdit.open = { point, at: e.currentTarget.getBoundingClientRect() }}>
        {@render view(point)}
    </div>
{/snippet}

{#snippet barEnd(iconStyle: string)}
    {@const pocket = app.pointTypes.filter((point) => point.editorHidden)}
    <div class="bar-end" style={iconStyle}>
        {#if pocket.length}
            <div class="pocket">
                <button aria-label="Rarely used points">{pocket.length}<i class="mdi mdi-chevron-up"></i></button>
                <div class="pocket-list">
                    {#each pocket as point (point.id)}{@render barPoint(point, name)}{/each}
                </div>
            </div>
        {/if}
        <button class="new" aria-label="New points" title="New points" onclick={(e) => { const at = e.currentTarget.getBoundingClientRect(); pointEdit.open = { point: addPoint(), at, isNew: true }; }}><i class="mdi mdi-plus"></i></button>
    </div>
{/snippet}
{#snippet name(point: PointType)}<span>{point.name || point.id}</span><b>{point.startingSum}</b>{/snippet}

<script module lang="ts">
    import type { Snippet } from 'svelte';
    import type { PointType } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import { checkPointEnable } from '$core/store/engine/requirements';
    import { addPoint } from '$lib/store/editor/objects';
    import { isTouch } from './phone.svelte';
    import { pointEdit } from './price.svelte';

    export { barPoint, barEnd };
    export const isOnBar = (point: PointType) => !point.editorHidden;
</script>

<style>
    .bar-point { position:relative; cursor:grab; touch-action:pan-x; user-select:none; border-radius:8px; transition:background-color .12s; }
    .bar-point:hover, .bar-point.open { background:#fff4; }
    .unseen { opacity:.45; }
    .bar-end { display:flex; align-items:center; gap:2px; font:15px/1 system-ui; }
    .bar-end button { min-width:36px; height:36px; border:0; border-radius:8px; background:transparent; color:inherit; font-size:15px; }
    .bar-end button > :global(.mdi) { font-size:24px; vertical-align:middle; }
    .bar-end button:hover { background:#fff4; }
    .pocket { position:relative; }
    .pocket-list {
        position:absolute; right:0; bottom:100%; min-width:170px; max-height:50vh; overflow:auto; padding:6px; border-radius:10px;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 4px 16px #0004;
        visibility:hidden; opacity:0; transform:translateY(8px); transition:opacity .15s, transform .15s, visibility .15s;
    }
    .pocket:hover .pocket-list, .pocket:focus-within .pocket-list { visibility:visible; opacity:1; transform:none; }
    .pocket-list .bar-point { display:flex; justify-content:space-between; gap:16px; padding:9px 10px; opacity:1; }
</style>
