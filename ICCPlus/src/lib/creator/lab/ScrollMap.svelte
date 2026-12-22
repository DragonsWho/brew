<!-- The scroll bar as a map: every row a colored piece as long as the row, the light frame is what is on the screen. -->
<svelte:window onscroll={follow} onresize={measure} />
{#if pieces.length > 1}
    <svelte:element this={'style'}>{'@media(pointer:fine){html{scrollbar-width:none}html::-webkit-scrollbar{display:none}body .studio-main{padding-right:14px}}'}</svelte:element>
    <div bind:this={node} class="map" class:dragged class:dense={isDense} role="scrollbar" aria-label="Rows" aria-controls="app" aria-valuenow={Math.round(view.top * 100)} tabindex="-1"
        onpointerdown={(e) => { if (e.button) return; e.preventDefault(); node.setPointerCapture(e.pointerId); dragged = true; go(e); }}
        onpointermove={(e) => { if (dragged) go(e); else at = pieceAt(e); }} onpointerup={() => dragged = false} onpointercancel={() => dragged = false} onpointerleave={() => at = -1}>
        {#each pieces as piece, i (piece.row)}
            <div class="piece" class:here={i === current} style:top={piece.top * 100 + '%'} style:height={piece.size * 100 + '%'} class:tiny={piece.size * room < 15} style:--hue={isDense ? i / pieces.length * 720 % 360 : i * 137.5 % 360}>
                <span class:first={i === at}>{piece.name}</span>
            </div>
        {/each}
        <i style:top={view.top * 100 + '%'} style:height={view.size * 100 + '%'}></i>
    </div>
{/if}

<script lang="ts">
    import { onMount } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Row } from '$core/store/types';

    let { canvas }: { canvas: HTMLElement } = $props();
    let node = $state<HTMLElement>() as HTMLElement;
    let pieces = $state.raw<{ row: Row; name: string; top: number; size: number }[]>([]);
    let view = $state({ top: 0, size: 1 });
    let dragged = $state(false);
    let at = $state(-1);
    let room = $state(innerHeight);
    // With very many rows the colors flow: a region has its color, not each row.
    const isDense = $derived(pieces.length * 9 > room);
    const current = $derived(pieces.findLastIndex((piece) => piece.top <= view.top + view.size / 3));

    let waiting = 0;
    function measure() {
        waiting ||= requestAnimationFrame(() => {
            waiting = 0;
            const all = document.documentElement.scrollHeight;
            pieces = [...canvas.querySelectorAll<HTMLElement>('[data-place-row]')].flatMap((el) => {
                const row = app.rows[Number(el.dataset.placeRow)];
                if (!row) return [];
                const { top, height } = el.getBoundingClientRect();
                return [{ row, name: plainText(row.title) || `Row ${Number(el.dataset.placeRow) + 1}`, top: (top + scrollY) / all, size: height / all }];
            });
            room = innerHeight - 56;
            follow();
        });
    }
    function follow() {
        const all = document.documentElement.scrollHeight;
        view = { top: scrollY / all, size: innerHeight / all };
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

    const share = (e: PointerEvent) => { const { top, height } = node.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientY - top) / height)); };
    const pieceAt = (e: PointerEvent) => { const y = share(e); return pieces.findLastIndex((piece) => piece.top <= y); };
    function go(e: PointerEvent) {
        scrollTo({ top: (share(e) - view.size / 2) * document.documentElement.scrollHeight, behavior: 'instant' });
        at = pieceAt(e);
    }
</script>

<style>
    .map { position:fixed; z-index:57; top:0; right:0; bottom:56px; width:14px; background:#1d2029; touch-action:none; cursor:pointer; user-select:none; transition:width .16s ease-out; }
    .map:hover, .dragged { width:168px; z-index:63; transition-delay:.08s; }
    .piece { position:absolute; left:0; right:0; min-height:2px; background:hsl(var(--hue) 27% 46%); border-top:1px solid #1d2029; overflow:hidden; }
    .piece:hover, .here { background:hsl(var(--hue) 42% 55%); }
    span { display:block; padding:1px 9px; color:#fff; font:500 12px/16px system-ui; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; opacity:0; text-shadow:0 1px 2px #0009; transition:opacity .12s; }
    .map:hover span, .dragged span { opacity:1; }
    .dense .piece { border:0; min-height:1px; }
    .map .tiny span:not(.first) { opacity:0; }
    /* The name of a short row stands over its neighbours. */
    .piece:has(.first) { overflow:visible; z-index:2; }
    .first { position:absolute; left:0; right:0; top:50%; translate:0 -50%; background:hsl(var(--hue) 42% 34%); border-radius:0 4px 4px 0; }
    i { position:absolute; z-index:3; left:0; right:0; min-height:14px; pointer-events:none; border-radius:4px; background:#fff3; box-shadow:inset 0 0 0 2px #fff; }
    @media (pointer:coarse) { .map { display:none; } }
    @media (prefers-reduced-motion:reduce) { .map, span { transition:none; } }
</style>
