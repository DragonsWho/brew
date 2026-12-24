<!-- The scroll bar with the rows on it: a colored piece as long as each row, and an ordinary thumb. -->
<svelte:window onscroll={follow} onresize={measure} />
{#if isLong}
    <svelte:element this={'style'}>{'@media(pointer:fine){html{scrollbar-width:none}html::-webkit-scrollbar{display:none}body .studio-main{padding-right:14px}}'}</svelte:element>
    <div bind:this={node} class="map" class:dense={isDense} role="scrollbar" aria-label="Rows" aria-controls="app" aria-valuenow={Math.round(share * 100)} tabindex="-1"
        onpointerdown={press} onpointermove={(e) => { if (grip !== undefined) go(e.clientY - grip); }} onpointerup={() => grip = undefined} onpointercancel={() => grip = undefined}>
        {#each pieces as piece, i (piece.row)}
            <div class="piece" title={piece.name} style:top={piece.top * 100 + '%'} style:height={piece.size * 100 + '%'} style:--hue={isDense ? i / pieces.length * 720 % 360 : i * 137.5 % 360}></div>
        {/each}
        <i class:held={grip !== undefined} style:top={share * (room - thumb) + 'px'} style:height={thumb + 'px'}></i>
    </div>
{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { onMount } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Row } from '$core/store/types';

    let { canvas }: { canvas: HTMLElement } = $props();
    let node = $state<HTMLElement>() as HTMLElement;
    let pieces = $state.raw<{ row: Row; name: string; top: number; size: number }[]>([]);
    let page = $state(1), screen = $state(1);
    /** 0 … 1 of the way down. */
    let share = $state(0);
    /** Where the pointer holds the thumb, from its top. */
    let grip = $state<number>();
    // It takes 14 px of the page, and pictures shrink with it: a page only just too long would fit then, lose the bar, be too long…
    let isLong = $state(false);
    const room = $derived(screen - 56); // the bar with points
    const thumb = $derived(Math.max(36, screen / page * room));
    // With very many rows the colors flow: a region has its color, not each row.
    const isDense = $derived(pieces.length * 9 > room);

    let waiting = 0;
    function measure() {
        waiting ||= requestAnimationFrame(() => {
            waiting = 0;
            page = document.documentElement.scrollHeight;
            screen = innerHeight;
            isLong = page > screen + (isLong ? 2 : 48);
            pieces = [...canvas.querySelectorAll<HTMLElement>('[data-place-row]')].flatMap((el) => {
                const row = app.rows[Number(el.dataset.placeRow)];
                if (!row) return [];
                const { top, height } = el.getBoundingClientRect();
                return [{ row, name: plainText(row.title) || t('Row {}', Number(el.dataset.placeRow) + 1), top: (top + scrollY) / page, size: height / page }];
            });
            follow();
        });
    }
    function follow() {
        share = Math.min(1, Math.max(0, scrollY / Math.max(1, page - screen)));
    }
    onMount(() => {
        const observer = new ResizeObserver(measure); // of the page: rows that open, pictures that arrive
        observer.observe(canvas);
        return () => { observer.disconnect(); cancelAnimationFrame(waiting); };
    });
    $effect(() => {
        for (const row of app.rows) void row.title;
        measure();
    });

    // The thumb is taken where it is; elsewhere the page goes to that place.
    function press(e: PointerEvent) {
        if (e.button) return;
        e.preventDefault();
        node.setPointerCapture(e.pointerId);
        const inThumb = e.clientY - share * (room - thumb);
        grip = inThumb >= 0 && inThumb <= thumb ? inThumb : thumb / 2;
        go(e.clientY - grip);
    }
    function go(top: number) {
        scrollTo({ top: top / Math.max(1, room - thumb) * (page - screen), behavior: 'instant' });
    }
</script>

<style>
    .map { position:fixed; z-index:57; top:var(--bar, 0px); right:0; bottom:56px; width:14px; background:#1d2029; touch-action:none; user-select:none; }
    .piece { position:absolute; left:0; right:0; min-height:2px; background:hsl(var(--hue) 30% 48%); border-top:1px solid #1d2029; }
    .dense .piece { border:0; min-height:1px; }
    i { position:absolute; left:2px; right:2px; border-radius:5px; background:#f4f5f8d9; box-shadow:0 0 0 1px #0009, 0 1px 4px #0008; pointer-events:none; }
    .map:hover i { background:#fff; }
    i.held { background:#fff; left:1px; right:1px; }
    @media (pointer:coarse) { .map { display:none; } }
</style>
