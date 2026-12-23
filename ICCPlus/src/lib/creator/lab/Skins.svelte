<!-- Frames and effects of the cards: ready ones, and everything they are made of. Every knob is a field of the skin (store/editor/skin.ts). -->
<svelte:element this={'style'}>{tiles}</svelte:element>
<div class="first">
    <button aria-pressed={!skin} onclick={() => { keepMine(); wearSkin(undefined); }}>None</button>
    <button aria-pressed={skin?.name === EMPTY.name} onclick={() => { if (skin?.name === EMPTY.name) return; keepMine(); version = 0; wearSkin(structuredClone(EMPTY)); }}>+ Build your own</button>
</div>
<details bind:open={isListed}>
    <summary>Ready frames{#if skin}<small>{skin.name}</small>{/if}</summary>
    <div class="groups" role="group" aria-label="Kind">{#each ['All', ...(mine.length ? ['Mine'] : []), ...GROUPS] as name (name)}<button aria-pressed={group === name} onclick={() => group = name}>{name}</button>{/each}</div>
    <label class="check"><input type="checkbox" bind:checked={withColors} /> With their own colors and fonts</label>
    <div class="skins">
        {#each all as one, i (one.name + i)}
            {#if group === 'All' || one.group === group}
                {@const colors = withColors && one.palette ? { ...palette, ...one.palette } : palette}
                <button class="tile" aria-label={one.name} aria-pressed={skin?.name === one.name} style:background={colors.page} onclick={() => wear(one)}>
                    <span class="room"><div class="d-flex"><span class="sample choice-enabled skin-tile-{i}" style:background-color={colors.card} style:color={colors.title}>{one.name}</span></div></span>
                </button>
            {/if}
        {/each}
    </div>
</details>

{#if skin}
    {#if colors.length}
        <h4>Colors</h4>
        <div class="tints">
            {#each colors as color (color)}<button class="dot" style:background={seen(color)} aria-label="Color {color}" title={color.startsWith('#') ? color : `${color}: follows the palette`} aria-expanded={swapping === color} onclick={() => swapping = swapping === color ? '' : color}></button>{/each}
        </div>
        {#if swapping && colors.includes(swapping)}
            <div class="tints">{#each COLORS as name (name)}<button class="dot little" style:background={seen(name)} aria-label={name} title="{name}: follows the palette" onclick={() => swap(name)}></button>{/each}</div>
            <ColorPick value={seen(swapping)} label="This color everywhere" {hues} onpick={(color) => swap(color.slice(0, 7))} />
        {/if}
    {/if}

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
    <div class="tabs" role="group" aria-label="Versions">
        {#each sets as _, n (n)}<button aria-pressed={at === n} title="Version {n + 1}" onclick={() => version = n}>{n + 1}</button>{/each}
        {#if sets.length < 10}<button title="One more version: the cards of a row take turns" aria-label="One more version" onclick={addVersion}>+</button>{/if}
        {#if sets.length > 1}<button class="off" onclick={dropVersion}>Take this version off</button>{:else}<small>Add a version, and the cards of a row take turns</small>{/if}
    </div>
    {#key at}<Pieces {skin} pieces={sets[at]} onchange={(pieces, key) => putVersion(pieces, key && `${at} ${key}`)} />{/key}

    <details>
        <summary>Cards in a row</summary>
        {@render slider('Between', Number(app.styling.objectMargin) || 0, 0, 40, (n) => { paintOver('all', {}, { objectMargin: n }); return undefined; })}
        {@render slider('Lean, °', skin.tilt ?? 0, 0, 6, (tilt) => ({ tilt: tilt || undefined }), .5)}
        <label class="check"><input type="checkbox" checked={!!skin.isVaried} onchange={(e) => change({ isVaried: e.currentTarget.checked || undefined })} /> Stickers lie differently from card to card</label>
    </details>

    <details>
        <summary>Around the cards</summary>
        <Strips {skin} onchange={(strips, key) => change({ strips, ...(strips?.title ? { divider: undefined } : {}), ...(strips?.bar ? { bar: undefined } : {}) }, key)} />
        {#if skin.divider && !skin.strips?.title}<label class="check"><input type="checkbox" checked onchange={() => change({ divider: undefined })} /> The line drawn under the titles</label>{/if}
        {#if skin.bar && !skin.strips?.bar}<label class="check"><input type="checkbox" checked onchange={() => change({ bar: undefined })} /> The edge drawn on the points bar</label>{/if}
    </details>

    <details>
        <summary>Under the mouse, taken, locked</summary>
        {@render list('Under the mouse', skin.effects?.hover ?? 'none', HOVERS, (hover) => ({ effects: { ...skin.effects, hover } }))}
        {@render list('Taken', skin.effects?.taken ?? 'none', TAKENS, (taken) => ({ effects: { ...skin.effects, taken } }))}
        {@render list('Locked', skin.effects?.locked ?? 'none', LOCKEDS, (locked) => ({ effects: { ...skin.effects, locked } }))}
        {#if ['glow', 'pulse', 'shine'].includes(skin.effects?.taken ?? '') || skin.effects?.hover === 'glow'}{@render slider('Glow', skin.effects?.glow ?? 10, 0, 40, (glow) => ({ effects: { ...skin.effects, glow } }))}{/if}
        <h5>Fill of taken cards, in turns</h5>
        <Tints label="Colors" several least={0} isPlain first={palette.taken} value={fills.filter((fill) => fill.startsWith('#'))} onpick={(colors) => putFills([...colors, ...fills.filter((fill) => !fill.startsWith('#'))])} />
        <div class="line"><span>Pictures</span><div class="tints">
            {#each fills as fill, n (n)}{#if !fill.startsWith('#')}<button class="shot" title="Take it off" aria-label="Take the picture off" style:background-image="url({fill})" onclick={() => putFills(fills.toSpliced(n, 1))}></button>{/if}{/each}
            {#if fills.length < 7}<label class="shot plus" title="Pictures from your computer">+<input type="file" accept="image/*" multiple onchange={async (e) => { const files = [...e.currentTarget.files ?? []].slice(0, 7 - fills.length); e.currentTarget.value = ''; putFills([...fills, ...await Promise.all(files.map((file) => shrink(file, 700)))]); }} /></label>{/if}
        </div></div>
        <h5>Colors of the lines then</h5>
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
    </details>

    <details>
        <summary>Pictures in the cards</summary>
        {@render list('Form', skin.picture?.shape ?? 'none', PICTURES, (shape) => ({ picture: { amount: 20, ...skin.picture, shape } }))}
        {#if usesAmount(skin.picture?.shape)}{@render slider('How much', skin.picture?.amount ?? 20, 0, 60, (amount) => ({ picture: { ...skin.picture!, amount } }))}{/if}
    </details>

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

{#snippet slider(label: string, value: number, min: number, max: number, set: (n: number) => Partial<Skin> | undefined, step = 1)}
    <label class="line"><span>{label}</span><span class="amount"><input type="range" {min} {max} {step} {value} oninput={(e) => { const part = set(e.currentTarget.valueAsNumber); if (part) change(part, label); }} /><output>{value}</output></span></label>
{/snippet}
{#snippet list<T extends string>(label: string, value: T, options: readonly T[], set: (value: T) => Partial<Skin>)}
    <label class="line"><span>{label}</span>
        <select {value} onchange={(e) => change(set(e.currentTarget.value as T))}>{#each options as option (option)}<option value={option}>{option[0].toUpperCase() + option.slice(1)}</option>{/each}</select></label>
{/snippet}

<script module lang="ts">
    // Kept while the author looks elsewhere in Design.
    let view = $state({ isListed: true, group: 'All', withColors: true });
</script>
<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { joinSteps, mark, paintOver, wearSkin, type Values } from '$lib/store/editor/paint.svelte';
    import { huesOf, paletteStyle, readPalette, recipe } from '$lib/store/editor/palette';
    import { useFonts } from '$lib/store/editor/fonts';
    import { reachOf, sidesOf } from '$lib/store/editor/lines';
    import { COLORS, isOn, tint, type Piece } from '$lib/store/editor/pieces';
    import { colorsOf, recolor } from '$lib/store/editor/recolor';
    import { HOVERS, linesOf, LOCKEDS, paintSvg, PICTURES, SHAPES, skinCss, TAKENS, usesAmount, type Lines, type Skin } from '$lib/store/editor/skin';
    import { readCss, readSvg } from '$lib/store/editor/skin-read';
    import ColorPick from './ColorPick.svelte';
    import Pieces from './Pieces.svelte';
    import { shrink } from './shrink';
    import { EMPTY, GROUPS, SKINS, type Preset } from './skins';
    import Strips from './Strips.svelte';
    import Tints from './Tints.svelte';

    const skin = $derived(app.editorSkin as Skin | undefined);
    const palette = $derived(readPalette(app.styling)), lines = $derived(linesOf(palette, skin?.lines)), hues = $derived(huesOf(recipe()));
    const mine = $derived(((app.editorMySkins ?? []) as Omit<Preset, 'group'>[]).map((one) => ({ ...one, group: 'Mine' }) as unknown as Preset)), all = $derived([...mine, ...SKINS]);
    const tiles = $derived(all.map((one, i) => skinCss(one, withColors && one.palette ? { ...palette, ...one.palette } : palette, { card: `.skin-tile-${i}`, isPart: true })).join('\n'));
    let picking = $state<keyof Lines>();
    let errors = $state<Record<string, string>>({});

    const ICON: Record<(typeof SHAPES)[number], string> = { round: 'M3 21V10Q3 3 10 3H27', cut: 'M3 21V11L11 3H27', step: 'M3 21V13H8V8H13V3H27', scoop: 'M3 21V12Q12 12 12 3H27', ticket: 'M3 21V17A5 5 0 0 0 3 7V3H27', fold: 'M3 21V3H19L27 11V21ZM19 3V11H27', tab: 'M3 21V3H12L15 8H27V21Z', arch: 'M3 21V14Q3 3 15 3Q27 3 27 14V21Z' };
    const LINES: [keyof Lines, string][] = [['usual', 'Usual'], ['second', 'Second'], ['hover', 'Mouse'], ['taken', 'Taken'], ['locked', 'Locked']];
    const SOURCES: [string, string][] = [['frame.svg', 'Frame'], ['frame.taken', 'Frame of a taken card, if it differs'], ['head.svg', 'Frame of the headings'], ['ornaments.0.svg', 'Ornament 1'], ['ornaments.1.svg', 'Ornament 2'], ['ornaments.2.svg', 'Ornament 3'],
        ['texture.svg', 'Pattern on the cards'], ['divider.svg', 'Under the titles'], ['bar.svg', 'Edge of the points bar'], ['css', 'CSS for cards (.choice), rows (.row-header) and .pointBar']];

    let isListed = $derived(view.isListed), group = $derived(view.group), withColors = $derived(view.withColors);
    $effect(() => { Object.assign(view, { isListed, group, withColors }); });
    const colors = $derived(skin ? colorsOf($state.snapshot(skin) as Skin) : []), sets = $derived([skin?.pieces ?? [], ...skin?.variants ?? []]), fills = $derived(skin?.fills ?? []);
    let version = $state(0), swapping = $state('');
    const at = $derived(Math.min(version, sets.length - 1));
    const seen = (color: string) => (color.startsWith('#') ? color : paintSvg(tint(color), palette, lines));

    function change(part: Partial<Skin>, key?: string) {
        const next = { ...$state.snapshot(skin!), ...part } as Skin;
        for (const [name, value] of Object.entries(part)) if (value === undefined) delete next[name as keyof Skin];
        wearSkin(next, key);
    }
    /** One color everywhere it is used. Following drags of the color field are one step. */
    function swap(to: string) {
        const from = swapping;
        swapping = to;
        wearSkin(recolor($state.snapshot(skin!) as Skin, from, to), 'swap');
    }
    function putVersion(pieces: Piece[], key?: string) {
        if (!at) change({ pieces }, key);
        else change({ variants: ($state.snapshot(skin!.variants!) as Piece[][]).with(at - 1, pieces) }, key);
    }
    function addVersion() {
        change({ variants: [...$state.snapshot(skin!.variants ?? []) as Piece[][], $state.snapshot(sets[at]) as Piece[]] });
        version = sets.length - 1;
    }
    function dropVersion() {
        const [first, ...rest] = ($state.snapshot(sets) as Piece[][]).toSpliced(at, 1);
        change({ pieces: first, variants: rest.length ? rest : undefined });
        version = Math.max(0, at - 1);
    }
    const putFills = (next: string[]) => change({ fills: next.length ? next : undefined });
    /** Half of what the two cards beside each other put over their edges, 10 px at least where anything does. */
    function roomFor(frame: Skin): number {
        const outs = [frame.pieces, ...frame.variants ?? []].flat().flatMap((piece) => {
            if (piece?.kind === 'line') return [sidesOf(piece).some((side) => side === 'left' || side === 'right') ? reachOf(piece) - piece.at : 0];
            if (piece?.kind === 'sprinkle') return [piece.size / 2];
            return piece?.kind === 'sticker' && isOn(piece, 'usual') && piece.at.some((at) => /left|right/.test(at)) ? [piece.size / 2 - (piece.x ?? 0)] : [];
        }), out = Math.max(frame.frame?.out ?? 0, ...outs, ...(frame.ornaments ?? []).map((one) => (/left|right/.test(one.at) ? one.size / 2 - (one.x ?? 0) : 0)));
        return out > 1 ? Math.round(Math.min(18, Math.max(10, out * .75))) : 0;
    }
    /** A frame the author has changed is kept before another takes its place. */
    function keepMine() {
        if (!skin || skin.name === EMPTY.name && !skin.variants && skin.pieces?.length === EMPTY.pieces?.length) return;
        const now = JSON.stringify($state.snapshot(skin));
        if (all.some(({ group: _, palette: _p, fonts: _f, ...one }) => JSON.stringify(one) === now)) return;
        const kept = $state.snapshot(app.editorMySkins ?? []) as Omit<Preset, 'group'>[], name = skin.name.replace(/ \d+$/, '');
        let n = 1;
        while (kept.some((one) => one.name === `${name} ${n}`)) n++;
        app.editorMySkins = [{ ...$state.snapshot(skin) as Skin, name: `${name} ${n}`, palette, fonts: { title: app.styling.objectTitle, text: app.styling.objectText } }, ...kept].slice(0, 12);
    }
    function wear({ group: _, palette: own, fonts, ...frame }: Preset) {
        keepMine();
        const before = mark(), needed = roomFor(frame as Skin);
        version = 0;
        swapping = '';
        // What stands out over the edge needs room, or the cards of a row grow into one.
        if (Number(app.styling.objectMargin) < needed) paintOver('all', {}, { objectMargin: needed });
        if (withColors && (own || fonts)) {
            const values: Values = own ? paletteStyle({ ...palette, rowTitle: undefined, ...own }, app.styling) : {};
            useFonts([fonts?.title, fonts?.text].filter(Boolean) as string[]);
            if (fonts?.title) Object.assign(values, { rowTitle: fonts.title, objectTitle: fonts.title, addonTitle: fonts.title });
            if (fonts?.text) Object.assign(values, { rowText: fonts.text, objectText: fonts.text, addonText: fonts.text, scoreText: fonts.text, barTextFont: fonts.text });
            paintOver('all', {}, values);
            if (own) delete app.editorPalette; // these colors were not made on the wheel
        }
        wearSkin(structuredClone(frame) as Skin);
        joinSteps(before);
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
    .skins { display:grid; grid-template-columns:1fr 1fr; gap:10px; max-height:345px; margin-top:8px; padding:3px 3px 26px; overflow-y:auto; mask-image:linear-gradient(#000 calc(100% - 30px), #0002); }
    .tile { height:92px; padding:0; border:0; border-radius:10px; overflow:hidden; box-shadow:0 1px 4px #0004; }
    .tile[aria-pressed=true] { outline:3px solid var(--action); outline-offset:2px; }
    .first { display:grid; grid-template-columns:1fr 2fr; gap:8px; }
    .first button { height:38px; border:2px dashed #6d717c; border-radius:9px; background:none; color:inherit; font:500 14px system-ui; }
    .first [aria-pressed=true] { border:2px solid var(--action); }
    .groups, .tabs { display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin:8px 0; }
    .groups button, .tabs button { height:28px; padding:0 10px; border:0; border-radius:14px; background:var(--input); color:inherit; font:13px system-ui; }
    .tabs button { min-width:32px; border-radius:7px; }
    .groups [aria-pressed=true], .tabs [aria-pressed=true] { background:var(--action); color:#fff; }
    .tabs .off { margin-left:auto; }
    .check { display:flex !important; align-items:center; gap:8px; margin:6px 0 !important; font-size:inherit !important; }
    .check input { flex:none; }
    small { margin-left:8px; font-weight:400; font-size:12.5px; opacity:.75; }
    h5 { margin:12px 0 4px; font:600 13px system-ui; opacity:.85; }
    .tints { display:flex; flex-wrap:wrap; gap:7px; margin:4px 0; }
    .dot { width:34px; height:30px; border:0; border-radius:8px; box-shadow:inset 0 0 0 1px #8889; }
    .dot[aria-expanded=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .little { width:26px; height:22px; }
    .shot { display:grid !important; place-items:center; width:46px; height:34px; margin:0 !important; border:0; border-radius:7px; background:var(--input) center / cover; color:inherit; cursor:pointer; }
    .plus { font-size:18px !important; }
    .plus input { display:none; }
    .room { display:block; padding:15px 18px; }
    .sample { box-sizing:border-box; display:grid; place-items:center; width:100%; height:62px; font:500 13px/1.15 system-ui; text-align:center; overflow-wrap:normal; }
    h4 { margin:18px 0 6px; font:600 14px system-ui; }
    .shapes { display:flex; gap:4px; margin-bottom:6px; }
    .shapes button { flex:1; min-width:0; height:34px; padding:2px; border:0; border-radius:7px; background:var(--input); color:inherit; }
    .shapes [aria-pressed=true] { background:var(--action); color:#fff; }
    svg { width:100%; max-width:30px; height:24px; fill:none; stroke:currentColor; stroke-width:2; }
    .line { display:grid; grid-template-columns:112px 1fr; align-items:center; gap:8px; padding:4px 0; }
    .amount { display:flex; align-items:center; gap:6px; }
    input { flex:1; min-width:0; accent-color:var(--action); }
    output { width:28px; text-align:right; }
    select { box-sizing:border-box; width:100%; min-width:0; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    .chips { display:grid; grid-template-columns:repeat(5, 1fr); gap:8px; margin-bottom:8px; text-align:center; font-size:12px; }
    .chip { display:block; width:100%; height:30px; border:0; border-radius:8px; box-shadow:inset 0 0 0 1px #8889, 0 1px 3px #0003; }
    .chip[aria-expanded=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .note { margin:4px 0; font-size:12.5px; opacity:.8; }
    .link { border:0; background:none; color:inherit; font-size:13px; text-decoration:underline; }
    details { margin-top:14px; padding-top:12px; border-top:1px solid #8883; }
    summary { cursor:pointer; font-weight:600; }
    summary + * { margin-top:8px; }
    details p, details label { display:block; margin:8px 0; font-size:13px; line-height:1.45; }
    textarea { display:block; width:100%; margin-top:4px; padding:8px; border:0; border-radius:8px; background:var(--input); color:inherit; font:12px/1.4 ui-monospace, monospace; resize:vertical; }
    .error { color:#a11327; }
    :global(.studio-dark) .error { color:#ff8f9b; }
</style>
