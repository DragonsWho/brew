<!-- The layers of a scene (store/layout/scene.ts), under or over what stands on it. All motion is transform and opacity, and it rests
     while the scene is out of sight. -->
{#if layers.length || weather.length || (!front && scene.shade)}
    <div class="scene" class:front class:page={isPage} aria-hidden="true" {@attach rest}>
        {#each layers as layer, i (i)}
            <div class="layer" class:cover={layer.isCover} class:away={!checkRequirements(layer.requireds)} style:--depth="{(layer.depth ?? 0) / 100}" style:left={layer.isCover ? undefined : layer.x + '%'} style:top={layer.isCover ? undefined : layer.y + '%'} style:width={layer.isCover ? undefined : layer.w + '%'} style:mix-blend-mode={layer.blend} style:--opacity={(layer.opacity ?? 100) / 100}>
                {#if layer.image}<img class={layer.sway} src={layer.image} alt="" draggable="false" data-layer={i} style:scale={layer.isFlipped ? '-1 1' : undefined} style:object-position="{layer.x}% {layer.y}%" />{/if}
            </div>
        {/each}
        {#if !front && scene.shade}<div class="shade" style:opacity={scene.shade / 100}></div>{/if}
        {#each weather as one, i (i)}
            {#each tiles(one) as tile, n (n)}
                <div class="weather" class:swaying={tile.isSwaying} style:inset="{-tile.size}px" style:--time="{tile.seconds}s" style:opacity={tile.opacity}>
                    <div class:twinkling={tile.isTwinkling} style:--x="{tile.by[0] * tile.size}px" style:--y="{tile.by[1] * tile.size}px" style:background-image={tileUrl(tile.svg)} style:background-size="{tile.size}px"></div>
                </div>
            {/each}
        {/each}
    </div>
{/if}

<script lang="ts">
    import { checkRequirements } from '../store/engine/requirements';
    import { tiles, tileUrl, type Scene } from '../store/layout/scene';

    let { scene, front = false, isPage = false }: { scene: Scene; front?: boolean; /** Behind the whole page, still while it scrolls. */ isPage?: boolean } = $props();
    const layers = $derived(scene.layers.filter((layer) => !!layer.isFront === front)), weather = $derived((scene.weather ?? []).filter((one) => !!one.isFront === front));
    function rest(node: HTMLElement) {
        if (typeof IntersectionObserver === 'undefined') return;
        const eye = new IntersectionObserver(([seen]) => node.classList.toggle('resting', !seen.isIntersecting), { rootMargin: '200px' });
        eye.observe(node);
        return () => eye.disconnect();
    }
</script>

<style>
    .scene { position:absolute; inset:0; z-index:-1; overflow:clip; pointer-events:none; view-timeline:--scene block; }
    .front { z-index:3; }
    .page { position:fixed; z-index:-1; }
    .layer { position:absolute; opacity:var(--opacity); transition:opacity .9s, visibility .9s; translate:-50% -50%; }
    .cover { inset:0; translate:none; }
    .away { opacity:0; visibility:hidden; }
    img { display:block; width:100%; }
    .cover img { height:100%; object-fit:cover; }
    .shade { position:absolute; inset:0; background:#000; }
    .weather { position:absolute; }
    .weather > div { position:absolute; inset:0; }
    @media (prefers-reduced-motion:no-preference) {
        .float { animation:float 6s ease-in-out infinite; }
        .sway { animation:sway 7s ease-in-out infinite; transform-origin:50% 100%; }
        .breathe { animation:breathe 7s ease-in-out infinite; }
        .drift { animation:drift 40s ease-in-out infinite; }
        .weather > div { animation:fall var(--time) linear infinite; }
        .weather > .twinkling { animation:fall var(--time) linear infinite, twinkle 4s ease-in-out infinite; }
        .weather:nth-child(even) > .twinkling { animation-delay:0s, -2s; }
        .swaying { animation:aside 9s ease-in-out infinite; }
        .resting, .resting * { animation-play-state:paused; }
        @supports (animation-timeline:view()) {
            /* The nearer, the faster: against the scroll for what is far, with it for what is near. A cover reaches as far beyond the scene. */
            .scene:not(.page) .layer { animation:shift linear both; animation-timeline:--scene; }
            .scene:not(.page) .cover { inset:calc(-1 * max(var(--depth), -1 * var(--depth)) * 300px) 0; }
        }
        @keyframes shift { from { transform:translateY(calc(var(--depth) * 300px)); } to { transform:translateY(calc(var(--depth) * -300px)); } }
        @keyframes float { 50% { transform:translateY(-12px); } }
        @keyframes sway { 0%, 100% { transform:rotate(-1.500deg); } 50% { transform:rotate(1.500deg); } }
        @keyframes breathe { 50% { transform:scale(1.025); } }
        @keyframes drift { 0%, 100% { transform:translateX(-4%); } 50% { transform:translateX(4%); } }
        @keyframes fall { to { transform:translate(var(--x), var(--y)); } }
        @keyframes twinkle { 50% { opacity:.25; } }
        @keyframes aside { 0%, 100% { transform:translateX(-14px); } 50% { transform:translateX(14px); } }
    }
</style>
