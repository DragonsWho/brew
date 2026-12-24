<!-- The layers of a scene (store/layout/scene.ts), under or over what stands on it. All motion is transform and opacity, and it rests
     while the scene is out of sight. -->
{#if scene.layers.some((layer) => !!layer.isFront === front) || weather.length || (!front && scene.shade)}
    <div class="scene" class:pixel={scene.isPixel} class:front class:page={isPage} aria-hidden="true" {@attach rest}>
        {#each scene.layers as layer, i (i)}
            {#if !!layer.isFront === front}<SceneLayer {layer} index={i} only={peek.layer === layer ? peek.n : undefined} />{/if}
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
    import SceneLayer from './SceneLayer.svelte';
    import { peek } from '../store/layout/scene-peek.svelte';
    import { tiles, tileUrl, type Scene } from '../store/layout/scene';

    let { scene, front = false, isPage = false }: { scene: Scene; front?: boolean; /** Behind the whole page, still while it scrolls. */ isPage?: boolean } = $props();
    const weather = $derived((scene.weather ?? []).filter((one) => !!one.isFront === front));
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
    .pixel { image-rendering:pixelated; }
    .shade { position:absolute; inset:0; background:#000; }
    .weather { position:absolute; }
    .weather > div { position:absolute; inset:0; background-repeat:repeat; /* the reset of the page says no-repeat */ }
    @media (prefers-reduced-motion:no-preference) {
        .weather > div { animation:fall var(--time) linear infinite; }
        .weather > .twinkling { animation:fall var(--time) linear infinite, twinkle 4s ease-in-out infinite; }
        .weather:nth-child(even) > .twinkling { animation-delay:0s, -2s; }
        .swaying { animation:aside 9s ease-in-out infinite; }
        :global(.resting), :global(.resting *) { animation-play-state:paused; }
        @supports (animation-timeline:view()) {
            /* The nearer, the faster: against the scroll for what is far, with it for what is near. A cover reaches as far beyond the scene. */
            .scene:not(.page) :global(.layer) { animation:shift linear both; animation-timeline:--scene; }
            .scene:not(.page) :global(.cover) { inset:calc(-1 * max(var(--depth), -1 * var(--depth)) * 300px) 0; }
        }
        @keyframes shift { from { transform:translateY(calc(var(--depth) * 300px)); } to { transform:translateY(calc(var(--depth) * -300px)); } }
        @keyframes fall { to { transform:translate(var(--x), var(--y)); } }
        @keyframes twinkle { 50% { opacity:.25; } }
        @keyframes aside { 0%, 100% { transform:translateX(-14px); } 50% { transform:translateX(14px); } }
    }
</style>
