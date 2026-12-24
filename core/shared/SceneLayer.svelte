<!-- One layer of a scene (store/layout/scene.ts). All its pictures are there from the start, so none has to load when its turn comes. -->
<div class="layer {layer.enter ?? 'fade'}" class:cover={layer.isCover} class:away={now < 0} data-layer={index} style:--time="{layer.time ?? TIME}s" style:--depth={(layer.depth ?? 0) / 100} style:--opacity={(layer.opacity ?? 100) / 100}
    style:left={layer.isCover ? undefined : layer.x + '%'} style:top={layer.isCover ? undefined : layer.y + '%'} style:width={layer.isCover ? undefined : layer.w + '%'} style:mix-blend-mode={layer.blend}>
    {#if steps}<svelte:element this={'style'}>{`@media (prefers-reduced-motion:no-preference) { .${name} { animation:${name} calc(5s / var(--pace)) ease-in-out infinite } @keyframes ${name} {${steps}} }`}</svelte:element>{/if}
    <div class="body {steps ? name : layer.sway ?? ''}" style:--pace={layer.pace ?? 1} style:--reach={layer.reach ?? 1}>
        {#each layer.pictures as one, i (i)}
            {@const image = imageOf(one.picture)}
            {#if image}<img class:on={i === (layer.enter === 'flash' ? now : last)} src={image} alt="" draggable="false" decoding="sync" style:scale={layer.isFlipped ? '-1 1' : undefined} style:object-position="{layer.x}% {layer.y}%" />{/if}
        {/each}
    </div>
</div>

<script lang="ts">
    import { imageOf, shownIn, TIME, type Layer } from '../store/layout/scene';

    import { nameOfSteps, readMotion } from '../store/layout/motion';

    let { layer, index, only }: { layer: Layer; index: number; /** The editor looks at this one. */ only?: number } = $props();
    const steps = $derived(layer.sway === 'own' ? readMotion(layer.motion ?? '') : undefined), name = $derived(steps && nameOfSteps(steps));
    const now = $derived(only ?? shownIn(layer));
    // What was there stays the picture of a layer that goes away, or it would go away empty.
    let before = 0;
    const last = $derived.by(() => { if (now >= 0) before = now; return before; });
</script>

<style>
    .layer { --ax:-50%; --ay:-50%; --dx:0%; --dy:0%; position:absolute; opacity:var(--opacity); translate:calc(var(--ax) + var(--dx)) calc(var(--ay) + var(--dy)); transition:opacity var(--time), translate var(--time) ease-out, scale var(--time) ease-out, visibility 0s; }
    .cover { --ax:0%; --ay:0%; inset:0; }
    .away { opacity:0; visibility:hidden; transition:opacity var(--time), translate var(--time) ease-in, scale var(--time) ease-in, visibility 0s var(--time); }
    .body { display:grid; align-items:end; }
    /* What goes stays until half of the next one is there: no hole between two faces of one person. */
    img { grid-area:1 / 1; display:block; width:100%; opacity:0; visibility:hidden; transition:opacity calc(var(--time) / 2) calc(var(--time) / 2), visibility 0s var(--time); }
    img.on { opacity:1; visibility:inherit; transition:opacity var(--time), visibility 0s; }
    .cover .body { height:100%; }
    .cover img { height:100%; min-height:0; object-fit:cover; }
    @starting-style { .layer:not(.away) { opacity:0; } }
    .flash img { transition:none; }
    .flash img.on { animation:flash var(--time) ease-out both; }
    @keyframes flash { from { opacity:1; } to { opacity:0; visibility:hidden; } }
    @media (prefers-reduced-motion:reduce) { .flash img.on { animation:none; opacity:0; } }
    @media (prefers-reduced-motion:no-preference) {
        .left.away { --dx:-60%; }
        .right.away { --dx:60%; }
        .up.away { --dy:40%; }
        .grow.away { scale:.7; }
        @starting-style {
            .left:not(.away) { translate:calc(var(--ax) - 60%) var(--ay); }
            .right:not(.away) { translate:calc(var(--ax) + 60%) var(--ay); }
            .up:not(.away) { translate:var(--ax) calc(var(--ay) + 40%); }
            .grow:not(.away) { scale:.7; }
        }
        .float { animation:float calc(6s / var(--pace)) ease-in-out infinite; }
        .sway { animation:sway calc(7s / var(--pace)) ease-in-out infinite; transform-origin:50% 100%; }
        .swing { animation:sway calc(5s / var(--pace)) ease-in-out infinite; transform-origin:50% 0; }
        .breathe { animation:breathe calc(7s / var(--pace)) ease-in-out infinite; transform-origin:50% 100%; }
        .drift { animation:drift calc(40s / var(--pace)) ease-in-out infinite; }
        .tremble { animation:tremble calc(.4s / var(--pace)) linear infinite; }
        .flicker { animation:flicker calc(3s / var(--pace)) linear infinite; }
        .pulse { animation:pulse calc(3s / var(--pace)) ease-in-out infinite; }
        .spin { animation:spin calc(40s / var(--pace)) linear infinite; }
        @keyframes float { 50% { transform:translateY(calc(-12px * var(--reach))); } }
        @keyframes sway { 0%, 100% { transform:rotate(calc(-1.500deg * var(--reach))); } 50% { transform:rotate(calc(1.500deg * var(--reach))); } }
        @keyframes breathe { 50% { transform:scale(calc(1 + .025 * var(--reach))); } }
        @keyframes drift { 0%, 100% { transform:translateX(calc(-4% * var(--reach))); } 50% { transform:translateX(calc(4% * var(--reach))); } }
        @keyframes tremble { 20% { transform:translate(calc(1px * var(--reach)), calc(-1px * var(--reach))); } 40% { transform:translate(calc(-1px * var(--reach)), 0); } 60% { transform:translate(calc(1px * var(--reach)), calc(1px * var(--reach))); } 80% { transform:translate(0, calc(-1px * var(--reach))); } }
        @keyframes flicker { 0%, 100%, 32%, 64% { opacity:1; } 28%, 71% { opacity:calc(1 - .22 * var(--reach)); } 36%, 82% { opacity:calc(1 - .1 * var(--reach)); } 50% { opacity:calc(1 - .3 * var(--reach)); } }
        @keyframes pulse { 50% { opacity:calc(1 - .35 * var(--reach)); } }
        @keyframes spin { to { transform:rotate(360deg); } }
    }
</style>
