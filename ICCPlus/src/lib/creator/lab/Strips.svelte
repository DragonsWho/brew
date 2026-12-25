<!-- Decorations as wide as their place: under the titles, between the rows, on the edge of the points bar. -->
{#each PLACES as [place, label] (place)}
    {@const one = strips[place]}
    <div class="place">
        <label class="check"><input type="checkbox" checked={!!one} onchange={(e) => put(place, e.currentTarget.checked ? first(place) : undefined)} /> {t(label)}</label>
        {#if one}
            <button class="look" aria-label="{t(label)}: how it looks" onclick={() => open = open === place ? '' : place} style:background="{svgUrl(paintSvg(stripSvg({ ...one, size: 24 }), palette, lines))} center / 100% 24px no-repeat"></button>
            <button class="small" aria-expanded={open === place} aria-label="Change: {t(label)}" onclick={() => open = open === place ? '' : place}><Icon name={open === place ? 'less' : 'more'} /></button>
        {/if}
    </div>
    {#if one && open === place}
        <div class="knobs">
            <label class="line"><span>Line</span><select value={one.line} onchange={(e) => set(place, { line: e.currentTarget.value as Strip['line'] })}>{#each STRIPS as name (name)}<option value={name}>{t(name[0].toUpperCase() + name.slice(1))}</option>{/each}</select></label>
            {#if one.line === 'beads'}<ArtPick label="Beads" value={one.bead ?? 'heart'} onpick={(bead) => set(place, { bead })} />{/if}
            <label class="line"><span>Height</span><span class="amount"><input type="range" min="6" max="70" value={one.size} oninput={(e) => set(place, { size: e.currentTarget.valueAsNumber })} /><output>{one.size}</output></span></label>
            <label class="line"><span>Width, %</span><span class="amount"><input type="range" min="10" max="100" value={one.width} oninput={(e) => set(place, { width: e.currentTarget.valueAsNumber })} /><output>{one.width}</output></span></label>
            <Tints label="Drawings" value={[one.color]} onpick={([color]) => set(place, { color })} />
            <Tints label="Line" value={[one.second ?? one.color]} onpick={([second]) => set(place, { second })} />
            <details><summary>In the middle</summary><ArtPick label="In the middle" none value={one.middle} onpick={(middle) => set(place, { middle: middle || undefined })} /></details>
            <details><summary>At the ends</summary><ArtPick label="At the ends" none value={one.ends} onpick={(ends) => set(place, { ends: ends || undefined })} /></details>
        </div>
    {/if}
{/each}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { readPalette } from '$lib/store/editor/palette';
    import { STRIPS, stripSvg, type Strip } from '$lib/store/editor/pieces';
    import { linesOf, paintSvg, svgUrl, type Skin } from '$lib/store/editor/skin';
    import { colorsOf } from '$lib/store/editor/recolor';
    import ArtPick from './ArtPick.svelte';
    import Tints from './Tints.svelte';

    type Place = 'title' | 'between' | 'bar';
    let { skin, onchange }: { skin: Skin; onchange: (strips: Skin['strips']) => void } = $props();
    const strips = $derived(skin.strips ?? {}), palette = $derived(readPalette(app.styling)), lines = $derived(linesOf(palette, skin.lines));
    let open = $state('');
    const PLACES: [Place, string][] = [['title', 'Under the titles'], ['between', 'Between the rows'], ['bar', 'On the points bar']];
    const FIRST: Record<Place, Strip> = {
        title: { line: 'fade', middle: 'gem', color: 'line', size: 20, width: 40 }, between: { line: 'fade', middle: 'sparkle', color: 'line', size: 26, width: 70 }, bar: { line: 'lace', color: 'line', size: 14, width: 100 },
    };
    /** A new one takes the main colors of the frame. */
    function first(place: Place): Strip {
        const [color = 'line', second = color] = colorsOf($state.snapshot(skin) as Skin);
        return { ...FIRST[place], color, second };
    }
    function put(place: Place, strip?: Strip) {
        const next = { ...$state.snapshot(strips) } as NonNullable<Skin['strips']>;
        if (strip) next[place] = strip;
        else delete next[place];
        open = strip ? place : '';
        onchange(Object.keys(next).length ? next : undefined);
    }
    const set = (place: Place, part: Partial<Strip>) => put(place, { ...$state.snapshot(strips[place]!), ...part } as Strip);
</script>

<style>
    .place { display:flex; align-items:center; gap:10px; min-height:36px; }
    .check { display:flex; align-items:center; gap:8px; flex:none; width:150px; }
    .look { flex:1; height:30px; border:0; border-radius:7px; }
    .small { width:27px; height:30px; padding:0; border:0; border-radius:7px; background:none; color:inherit; }
    .small:hover { background:#8883; }
    .knobs { margin-bottom:8px; padding:4px 10px 10px; border-radius:9px; background:#8882; }
    .line { display:grid; grid-template-columns:92px 1fr; align-items:center; gap:8px; padding:4px 0; }
    .amount { display:flex; align-items:center; gap:6px; }
    input[type=range] { flex:1; min-width:0; }
    input { accent-color:var(--action); }
    output { width:30px; text-align:right; }
    select { box-sizing:border-box; width:100%; min-width:0; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    summary { padding:5px 0; cursor:pointer; }
</style>
