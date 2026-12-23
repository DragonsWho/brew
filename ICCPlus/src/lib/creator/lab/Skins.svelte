<!-- Frames and effects of the cards: ready ones, their knobs, the SVG itself. Everything is a field of the skin (store/editor/skin.ts). -->
<svelte:element this={'style'}>{tiles}</svelte:element>
<div class="skins">
    <button class="tile none" aria-pressed={!skin} onclick={() => wearSkin(undefined)}>None</button>
    <button class="tile none" aria-pressed={skin?.name === EMPTY.name} onclick={() => wearSkin(structuredClone(EMPTY))}>+ Build your own</button>
    {#each SKINS as one, i (one.name)}
        <button class="tile" aria-label={one.name} aria-pressed={skin?.name === one.name} style:background={app.styling.backgroundColor} onclick={() => wearSkin(structuredClone(one))}>
            <span class="room"><div class="d-flex"><span class="sample choice-enabled skin-tile-{i}" class:choice-selected={skin?.name === one.name} style:background-color={skin?.name === one.name ? palette.taken : palette.card} style:color={palette.title} style:font-family={app.styling.objectTitle}>{one.name}</span></div></span>
        </button>
    {/each}
</div>

{#if skin}
    <h4>Shape</h4>
    <div class="shapes" role="group" aria-label="Corners of the cards">
        {#each SHAPES as shape (shape)}
            <button aria-label={shape} title={shape} aria-pressed={skin.corner?.shape === shape} onclick={() => change({ corner: { size: 14, ...skin.corner, shape } })}><svg viewBox="0 0 30 24" aria-hidden="true"><path d={ICON[shape]}/></svg></button>
        {/each}
    </div>
    {#if skin.corner}{@render slider('Corners', skin.corner.size, 0, 60, (size) => ({ corner: { ...skin.corner!, size } }))}{/if}
    {#if skin.frame && skin.corner}<p class="note">This frame is a drawing: a shape cuts only the card under it. Lines you add follow the shape.</p>{/if}
    {#if skin.frame}
        {@render slider('Frame', skin.frame.width, 6, 120, (width) => ({ frame: { ...skin.frame!, width } }))}
        {@render slider('Stands out', skin.frame.out ?? 0, 0, 40, (out) => ({ frame: { ...skin.frame!, out } }))}
    {/if}
    {@render slider('Inside', skin.inside ?? 0, 0, 40, (inside) => ({ inside }))}

    <h4>Made of</h4>
    <Pieces {skin} onchange={(pieces, key) => change({ pieces }, key)} />

    <h4>Line colors</h4>
    <div class="chips">
        {#each LINES as [name, label] (name)}
            <span><button class="chip" style:background={lines[name]} aria-label={label} aria-expanded={picking === name} onclick={() => picking = picking === name ? undefined : name}></button>{label}</span>
        {/each}
    </div>
    {#if picking}
        {@const name = picking}
        <ColorPick value={lines[name]} label={name} {hues} onpick={(color) => change({ lines: { ...skin.lines, [name]: color.slice(0, 7) } }, 'lines ' + name)} />
        {#if skin.lines?.[name]}<button class="link" onclick={() => { const { [name]: _, ...rest } = skin.lines!; change({ lines: rest }); }}>Follow the palette</button>{/if}
    {/if}

    <h4>What happens</h4>
    {@render list('Under the mouse', skin.effects?.hover ?? 'none', HOVERS, (hover) => ({ effects: { ...skin.effects, hover } }))}
    {@render list('Taken', skin.effects?.taken ?? 'none', TAKENS, (taken) => ({ effects: { ...skin.effects, taken } }))}
    {@render list('Locked', skin.effects?.locked ?? 'none', LOCKEDS, (locked) => ({ effects: { ...skin.effects, locked } }))}
    {#if ['glow', 'pulse', 'shine'].includes(skin.effects?.taken ?? '') || skin.effects?.hover === 'glow'}{@render slider('Glow', skin.effects?.glow ?? 10, 0, 40, (glow) => ({ effects: { ...skin.effects, glow } }))}{/if}

    <h4>Pictures</h4>
    {@render list('Form', skin.picture?.shape ?? 'none', PICTURES, (shape) => ({ picture: { amount: 20, ...skin.picture, shape } }))}
    {#if usesAmount(skin.picture?.shape)}{@render slider('How much', skin.picture?.amount ?? 20, 0, 60, (amount) => ({ picture: { ...skin.picture!, amount } }))}{/if}

    <h4>Around the cards</h4>
    {#each PARTS as [part, label] (part)}
        <label class="line"><span>{label}</span>
            <select value={partFrom(part)} onchange={(e) => takePart(part, e.currentTarget.value)}>
                <option value="">None</option>
                {#if partFrom(part) === OWN}<option value={OWN}>Its own</option>{/if}
                {#each SKINS.filter((one) => one[part]) as one (one.name)}<option value={one.name}>{one.name}</option>{/each}
            </select></label>
    {/each}

    <details>
        <summary>SVG and CSS</summary>
        <p>Colors in braces follow the palette: {'{line} {line2} {glow} {card} {page} {accent}'}. A frame is 300 × 300; its corners of 100 keep their size, what is between them stretches.</p>
        {#each SOURCES as [name, label] (name)}
            {#if name === 'css' || name === 'frame.taken' ? skin.frame || name === 'css' : read(name) !== undefined}
                <label>{label}<textarea rows="4" spellcheck="false" value={read(name) ?? ''} onchange={(e) => write(name, e.currentTarget.value)}></textarea></label>
                {#if errors[name]}<p class="error" role="alert">{errors[name]}</p>{/if}
            {/if}
        {/each}
    </details>
{/if}

{#snippet slider(label: string, value: number, min: number, max: number, set: (n: number) => Partial<Skin>)}
    <label class="line"><span>{label}</span><span class="amount"><input type="range" {min} {max} {value} oninput={(e) => change(set(e.currentTarget.valueAsNumber), label)} /><output>{value}</output></span></label>
{/snippet}
{#snippet list<T extends string>(label: string, value: T, options: readonly T[], set: (value: T) => Partial<Skin>)}
    <label class="line"><span>{label}</span>
        <select {value} onchange={(e) => change(set(e.currentTarget.value as T))}>{#each options as option (option)}<option value={option}>{option[0].toUpperCase() + option.slice(1)}</option>{/each}</select></label>
{/snippet}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { wearSkin } from '$lib/store/editor/paint.svelte';
    import { huesOf, readPalette, recipe } from '$lib/store/editor/palette';
    import { HOVERS, linesOf, LOCKEDS, PICTURES, SHAPES, skinCss, TAKENS, usesAmount, type Lines, type Skin } from '$lib/store/editor/skin';
    import { readCss, readSvg } from '$lib/store/editor/skin-read';
    import ColorPick from './ColorPick.svelte';
    import Pieces from './Pieces.svelte';
    import { EMPTY, SKINS } from './skins';

    const skin = $derived(app.editorSkin as Skin | undefined);
    const palette = $derived(readPalette(app.styling)), lines = $derived(linesOf(palette, skin?.lines)), hues = $derived(huesOf(recipe()));
    const tiles = $derived(SKINS.map((one, i) => skinCss(one, palette, { card: `.skin-tile-${i}`, isPart: true })).join('\n'));
    let picking = $state<keyof Lines>();
    let errors = $state<Record<string, string>>({});

    const ICON: Record<(typeof SHAPES)[number], string> = { round: 'M3 21V10Q3 3 10 3H27', cut: 'M3 21V11L11 3H27', step: 'M3 21V13H8V8H13V3H27', scoop: 'M3 21V12Q12 12 12 3H27', ticket: 'M3 21V17A5 5 0 0 0 3 7V3H27' };
    const LINES: [keyof Lines, string][] = [['usual', 'Usual'], ['second', 'Second'], ['hover', 'Mouse'], ['taken', 'Taken'], ['locked', 'Locked']];
    const PARTS = [['divider', 'Under titles'], ['bar', 'Points bar']] as const;
    type Part = (typeof PARTS)[number][0];
    const OWN = '*';
    const SOURCES: [string, string][] = [['frame.svg', 'Frame'], ['frame.taken', 'Frame of a taken card, if it differs'], ['head.svg', 'Frame of the headings'], ['ornaments.0.svg', 'Ornament 1'], ['ornaments.1.svg', 'Ornament 2'], ['ornaments.2.svg', 'Ornament 3'],
        ['texture.svg', 'Pattern on the cards'], ['divider.svg', 'Under the titles'], ['bar.svg', 'Edge of the points bar'], ['css', 'CSS for cards (.choice), rows (.row-header) and .pointBar']];

    const change = (part: Partial<Skin>, key?: string) => wearSkin({ ...$state.snapshot(skin!), ...part } as Skin, key);
    const partFrom = (part: Part) => (skin?.[part] ? SKINS.find((one) => one[part] && svgOf(one[part]) === svgOf(skin[part]))?.name ?? OWN : '');
    const svgOf = (part: unknown) => JSON.stringify([part].flat().map((x) => (x as { svg?: string })?.svg));
    function takePart(part: Part, name: string) {
        if (name === OWN) return;
        const next = { ...$state.snapshot(skin!) } as Skin, from = SKINS.find((one) => one.name === name);
        if (from) Object.assign(next, { [part]: structuredClone(from[part]) });
        else delete next[part];
        wearSkin(next);
    }
    const read = (path: string) => path.split('.').reduce<any>((at, key) => at?.[key], skin) as string | undefined;
    function write(path: string, text: string) {
        errors[path] = '';
        try {
            const next = $state.snapshot(skin!) as any, keys = path.split('.'), last = keys.pop()!, at = keys.reduce((x, key) => x[key], next);
            if (!text.trim() && (path === 'css' || path === 'frame.taken')) delete at[last];
            else at[last] = path === 'css' ? readCss(text) : readSvg(text, 'This SVG', /^(frame|head)/.test(path));
            wearSkin(next);
        } catch (e) { errors[path] = (e as Error).message; }
    }
</script>

<style>
    .skins { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    .tile { height:92px; padding:0; border:0; border-radius:10px; overflow:hidden; box-shadow:0 1px 4px #0004; }
    .tile[aria-pressed=true] { outline:3px solid var(--action); outline-offset:2px; }
    .none { border:2px dashed #6d717c; box-shadow:none; background:none; color:inherit; font:500 15px system-ui; }
    .room { display:block; padding:15px 18px; }
    .sample { box-sizing:border-box; display:grid; place-items:center; width:100%; height:62px; font-size:16px; }
    h4 { margin:18px 0 6px; font:600 14px system-ui; }
    .shapes { display:flex; gap:6px; margin-bottom:6px; }
    .shapes button { flex:1; height:34px; border:0; border-radius:7px; background:var(--input); color:inherit; }
    .shapes [aria-pressed=true] { background:var(--action); color:#fff; }
    svg { width:30px; height:24px; fill:none; stroke:currentColor; stroke-width:2; }
    .line { display:grid; grid-template-columns:112px 1fr; align-items:center; gap:8px; padding:4px 0; }
    .amount { display:flex; align-items:center; gap:6px; }
    input { flex:1; min-width:0; accent-color:var(--action); }
    output { width:28px; text-align:right; }
    select { width:100%; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    .chips { display:grid; grid-template-columns:repeat(5, 1fr); gap:8px; margin-bottom:8px; text-align:center; font-size:12px; }
    .chip { display:block; width:100%; height:30px; border:0; border-radius:8px; box-shadow:inset 0 0 0 1px #8889, 0 1px 3px #0003; }
    .chip[aria-expanded=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .note { margin:4px 0; font-size:12.5px; opacity:.8; }
    .link { border:0; background:none; color:inherit; font-size:13px; text-decoration:underline; }
    details { margin-top:18px; }
    summary { cursor:pointer; font-weight:600; }
    details p, details label { display:block; margin:8px 0; font-size:13px; line-height:1.45; }
    textarea { display:block; width:100%; margin-top:4px; padding:8px; border:0; border-radius:8px; background:var(--input); color:inherit; font:12px/1.4 ui-monospace, monospace; resize:vertical; }
    .error { color:#a11327; }
    :global(.studio-dark) .error { color:#ff8f9b; }
</style>
