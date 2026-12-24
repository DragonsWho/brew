<!-- The right click on the page, on Android a long press: the settings of the card or the row under it; on the empty page a small menu. What is being written keeps the
     menu of the browser (spelling), and so does everything with Shift. -->
<svelte:window oncontextmenu={open} onpointerdowncapture={(e) => { if (menu && !(e.target as Element).closest('.page-menu')) menu = undefined; }} onkeydown={(e) => { if (e.key === 'Escape') menu = undefined; }} onscrollcapture={() => menu = undefined} />
{#if menu}
    <div class="page-menu" role="menu" aria-label="Page" bind:clientWidth={width} bind:clientHeight={height} style:left={Math.min(menu.x, innerWidth - width - 8) + 'px'} style:top={Math.min(menu.y, innerHeight - height - 8) + 'px'}>
        <button role="menuitem" onclick={() => { insertRow(menu!.index); menu = undefined; }}>New row</button>
        {#if lab('shelf')}<button role="menuitem" disabled={!shelved} onclick={() => { putRow(shelved!, menu!.index); void showPlacement(menu!.index); menu = undefined; }}>The last section of the shelf</button>
        {:else}<button role="menuitem" disabled={!app.tmpRow?.length} onclick={() => { pasteRow(menu!.index); showPlacement(menu!.index); menu = undefined; }}>Paste the copied row</button>{/if}
    </div>
{/if}

<script lang="ts">
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { pasteRow } from '$lib/store/editor/rows';
    import { isCommon, putRow, thingsOn } from '$lib/store/editor/shelf.svelte';
    import { lab } from './flags.svelte';
    import { looseUnder } from './loose.svelte';
    import { isTouch } from './phone.svelte';
    import { showPlacement } from './placement-motion';
    import { cardEdit, rowEdit } from './price.svelte';

    let { canvas, insertRow }: { canvas: HTMLElement; insertRow: (index: number) => void } = $props();
    let menu = $state<{ x: number; y: number; index: number }>();
    const shelved = $derived(lab('shelf') ? thingsOn(isCommon()).find(({ kind }) => kind === 'row') : undefined);
    let width = $state(0), height = $state(0);

    function open(e: MouseEvent) {
        const hit = e.target as Element, to = looseUnder(hit, e.clientX, e.clientY) ?? hit;
        // A finger that rests on a handle is about to drag it.
        if (e.shiftKey || isTouch() && to.closest('button') || to.closest('.pointBar, .music-player, [contenteditable=true], input, textarea, select')) return;
        const isPage = to.contains(canvas);
        if (!isPage && !canvas.contains(to)) return;
        const section = to.closest<HTMLElement>('[data-place-row]'), under = section && app.rows[Number(section.dataset.placeRow)];
        if (under?.isEditModeOn || under?.isSimpleEditMode || to.closest('.studio-row-form')) return; // forms
        e.preventDefault();
        cardEdit.open = rowEdit.open = menu = undefined;
        const card = to.closest<HTMLElement>('[data-card], [data-card-tools]'), known = card && choiceMap.get(card.dataset.card ?? card.dataset.cardTools ?? '');
        if (card && known) {
            // A row that shows what was taken has copies: the settings are those of the card itself.
            const choice = known.choice as Choice, row = app.rows.find(({ objects }) => objects.includes(choice)) as Row | undefined;
            if (row) return void (cardEdit.open = { row, choice, at: card.closest<HTMLElement>('.position-relative:not([data-place-row])') ?? card });
        }
        const tools = section?.querySelector<HTMLElement>('.row-tools');
        if (under && tools) {
            const box = tools.getBoundingClientRect();
            rowEdit.open = { row: under, at: tools, by: { x: e.clientX - box.left, y: e.clientY - box.top } };
            return;
        }
        const first = canvas.querySelector('[data-place-row]')?.getBoundingClientRect();
        menu = { x: e.clientX, y: e.clientY, index: first && e.clientY < first.top ? 0 : app.rows.length };
    }
</script>

<style>
    .page-menu { position:fixed; z-index:60; display:grid; min-width:190px; padding:5px; border-radius:11px; color:var(--ink); background:var(--panel); border:1px solid #80838b66; box-shadow:0 8px 28px #0005; font:14px system-ui; }
    button { height:34px; padding:0 12px; border:0; border-radius:7px; background:transparent; color:inherit; font:inherit; text-align:left; }
    button:hover:not(:disabled) { background:#85889438; }
    button:disabled { opacity:.45; }
</style>
