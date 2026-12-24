<!-- The scene on the page while its panel is open: a click takes a layer, dragging moves it, the corner sizes it. -->
<svelte:window onpointerdowncapture={press} onpointermove={move} onpointerup={stop} onpointercancel={stop} onclickcapture={swallow} />
{#if box}
    <div class="frame" class:cover={layer?.isCover} style:left={box.x + 'px'} style:top={box.y + 'px'} style:width={box.w + 'px'} style:height={box.h + 'px'}>
        {#if !layer?.isCover}<button class="corner" aria-label="Size" title="Size" onpointerdown={(e) => begin(e, true)}></button>{/if}
    </div>
{/if}
{#each guides as [axis, at] (axis)}<i class={axis} style:left={axis === 'x' ? at + 'px' : 0} style:top={axis === 'y' ? at + 'px' : 0}></i>{/each}

<script lang="ts">
    import type { Layer, Scene } from '$core/store/layout/scene';
    import type { Choice, Row } from '$core/store/types';
    import { layerOn, stageOf } from './scene.svelte';

    let { row, choice, scene, at = $bindable() }: { row: Row; choice?: Choice; scene: Scene; at: number } = $props();
    const layer = $derived<Layer | undefined>(scene.layers[at]);
    let box = $state.raw<{ x: number; y: number; w: number; h: number }>();
    let guides = $state.raw<['x' | 'y', number][]>([]);
    let drag: { layer: Layer; x: number; y: number; from: Layer; stage: DOMRect; isSize: boolean; isMoving: boolean } | undefined;
    let wasDragged = false;

    // Scrolling, a picture that loads, another width of the page: the frame follows all of them.
    $effect(() => {
        let frame = 0;
        const look = () => {
            const stage = stageOf({ row, choice }), rect = stage && layerOn(stage, at)?.getBoundingClientRect();
            const next = rect && rect.width ? { x: rect.x, y: rect.y, w: rect.width, h: rect.height } : undefined;
            if (next?.x !== box?.x || next?.y !== box?.y || next?.w !== box?.w || next?.h !== box?.h) box = next;
            frame = requestAnimationFrame(look);
        };
        look();
        return () => cancelAnimationFrame(frame);
    });
    /** On the scene and not on something that has clicks of its own. */
    function onStage(e: Event) {
        const el = e.target, stage = stageOf({ row, choice });
        if (!(el instanceof Element) || !stage?.contains(el)) return;
        return choice || !el.closest('[data-card], button, a, input, .in-place-text, .row-tools, .card-tools') ? stage : undefined;
    }
    function press(e: PointerEvent) {
        wasDragged = false;
        const stage = e.button ? undefined : onStage(e);
        if (!stage) return;
        const hits = scene.layers.map((one, i) => ({ one, i, rect: layerOn(stage, i)?.getBoundingClientRect(), hidden: !!layerOn(stage, i)?.matches('.away') }))
            .filter(({ rect, hidden }) => !hidden && rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom);
        const order = ({ one, i }: { one: Layer; i: number }) => (one.isCover ? -1000 : 0) + (one.isFront ? 1000 : 0) + i;
        const top = hits.toSorted((a, b) => order(b) - order(a))[0];
        if (!top) return;
        // What is chosen already is dragged also from under another one.
        if (!hits.some(({ i }) => i === at) || layer?.isCover) at = top.i;
        e.preventDefault();
        e.stopPropagation();
        begin(e, false);
    }
    function begin(e: PointerEvent, isSize: boolean) {
        const stage = stageOf({ row, choice }), it = scene.layers[at];
        if (!stage || !it) return;
        if (isSize) { e.preventDefault(); e.stopPropagation(); }
        drag = { layer: it, x: e.clientX, y: e.clientY, from: { ...it }, stage: stage.getBoundingClientRect(), isSize, isMoving: isSize };
    }
    const round = (n: number) => Math.round(n * 10) / 10;
    function move(e: PointerEvent) {
        if (!drag) return;
        const { layer, from, stage, isSize } = drag, dx = (e.clientX - drag.x) / stage.width * 100, dy = (e.clientY - drag.y) / stage.height * 100;
        if (!drag.isMoving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
        drag.isMoving = wasDragged = true;
        e.preventDefault();
        if (isSize) return void (layer.w = round(Math.max(2, Math.min(400, from.w + dx * 2))));
        // A background is larger than its frame on one side: it is pulled along under it.
        const sign = from.isCover ? -1 : 1, fit = (n: number) => (from.isCover ? Math.max(0, Math.min(100, n)) : Math.max(-50, Math.min(150, n)));
        let [x, y] = [fit(from.x + sign * dx), fit(from.y + sign * dy)];
        guides = [];
        if (!from.isCover && !e.ctrlKey && Math.abs(x - 50) < 1.2) { x = 50; guides = [['x', stage.left + stage.width / 2]]; }
        [layer.x, layer.y] = [round(x), round(y)];
    }
    function stop() {
        drag = undefined;
        guides = [];
    }
    /** The click after a press on the scene must not take the card. */
    function swallow(e: MouseEvent) {
        if (!wasDragged && !onStage(e)) return;
        wasDragged = false;
        e.preventDefault();
        e.stopPropagation();
    }
</script>

<style>
    .frame { position:fixed; z-index:57; box-sizing:border-box; border:2px solid #4a90d9; border-radius:3px; pointer-events:none; }
    .cover { border-style:dashed; }
    .corner { position:absolute; right:-10px; bottom:-10px; width:20px; height:20px; padding:0; border:2px solid #fff; border-radius:50%; background:#4a90d9; box-shadow:0 1px 5px #0006; cursor:nwse-resize; pointer-events:auto; touch-action:none; }
    i { position:fixed; z-index:57; background:#4a90d9; pointer-events:none; }
    .x { width:1px; height:100vh; }
    .y { width:100vw; height:1px; }
    @media (pointer:coarse) { .corner { width:30px; height:30px; right:-15px; bottom:-15px; } }
</style>
