<!-- One color or several: chips, and under the one clicked the colors of the palette and all others. -->
<div class="line"><span>{t(label)}</span><div class="tints">
    {#each value as color, n (n)}
        <button class="chip" style:background={seen(color)} aria-label="{t(label)}: {color}" title={color} aria-expanded={picking === n} onclick={() => picking = picking === n ? -1 : n}></button>
    {/each}
    {#if several && value.length < most}<button class="chip" aria-label="One more color" onclick={() => { picking = value.length; onpick([...value, value.at(-1) ?? first]); }}>+</button>{/if}
</div></div>
{#if value[picking] !== undefined}
    {@const color = value[picking]}
    <div class="follow">
        {#if !isPlain}{#each COLORS as name (name)}<button class="chip" style:background={seen(name)} aria-label={t(name)} title="{name}: follows the palette" aria-pressed={color === name} onclick={() => onpick(value.with(picking, name))}></button>{/each}{/if}
        {#if several && value.length > least}<button class="off" onclick={() => { const n = picking; picking = -1; onpick(value.toSpliced(n, 1)); }}>Take it off</button>{/if}
    </div>
    <ColorPick value={seen(color)} {label} {hues} onpick={(next) => onpick(value.with(picking, next.slice(0, 7)))} />
{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { huesOf, readPalette, recipe } from '$lib/store/editor/palette';
    import { COLORS, tint } from '$lib/store/editor/pieces';
    import { linesOf, paintSvg, type Skin } from '$lib/store/editor/skin';
    import ColorPick from './ColorPick.svelte';

    let { label, value, several = false, least = 1, most = 7, isPlain = false, first = '#ff5fa8', onpick }: { label: string; value: string[]; several?: boolean; least?: number; most?: number; /** Only colors, none that follows the palette. */ isPlain?: boolean; first?: string; onpick: (colors: string[]) => void } = $props();
    let picking = $state(-1);
    const palette = $derived(readPalette(app.styling)), lines = $derived(linesOf(palette, (app.editorSkin as Skin | undefined)?.lines)), hues = $derived(huesOf(recipe()));
    const seen = (color: string) => (color.startsWith('#') ? color : paintSvg(tint(color), palette, lines));
</script>

<style>
    .line { display:grid; grid-template-columns:92px 1fr; align-items:center; gap:8px; padding:4px 0; }
    .tints, .follow { display:flex; flex-wrap:wrap; gap:6px; }
    .follow { margin:4px 0 8px; }
    .chip { width:28px; height:26px; border:0; border-radius:7px; background:var(--input); color:inherit; box-shadow:inset 0 0 0 1px #8889; }
    [aria-expanded=true], [aria-pressed=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .off { height:26px; padding:0 10px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
</style>
