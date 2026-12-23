<!-- Build it yourself: the pieces of a frame as a list; a click on one opens its knobs. The last one lies on top. -->
<ul>
    {#each pieces as piece, i (i)}
        <li class:open={open === i}>
            <div class="head">
                <button class="name" aria-expanded={open === i} onclick={() => open = open === i ? -1 : i}><img alt="" src={picture(piece)} />{nameOf(piece)}</button>
                <button class="small" aria-label="Lower" title="Lower" disabled={!i} onclick={() => move(i, -1)}>↑</button>
                <button class="small" aria-label="Higher" title="Higher" disabled={i === pieces.length - 1} onclick={() => move(i, 1)}>↓</button>
                <button class="small" aria-label="One more like it" title="One more like it" onclick={() => { put(pieces.toSpliced(i + 1, 0, structuredClone($state.snapshot(piece)) as Piece)); open = i + 1; }}>⧉</button>
                <button class="small" aria-label="Take it off" title="Take it off" onclick={() => { put(pieces.toSpliced(i, 1)); open = -1; }}>✕</button>
            </div>
            {#if open === i}
                <div class="knobs">
                    {#if piece.kind === 'line'}
                        {@render choice('Kind', piece.style, STYLES, (style) => set(i, { style, ...(style === 'beads' ? { width: Math.max(8, piece.width) } : {}) }))}
                        {#if piece.style === 'beads'}{@render arts(piece.art ?? 'heart', (art) => set(i, { art }))}{/if}
                        {@render slider(i, 'Width', piece.width, .5, 20, (width) => ({ width }), .5)}
                        {@render slider(i, 'Inwards', piece.at, -16, 30, (at) => ({ at }))}
                        {@render tints('Color', [piece.color], ([color]) => set(i, { color }))}
                    {:else if piece.kind === 'sticker'}
                        {@render arts(piece.art, (art) => set(i, { art }), true)}
                        <div class="line"><span>Where</span><div class="places" role="group" aria-label="Where">
                            {#each GRID as at (at)}
                                {#if at}<button aria-label={at} title={at} aria-pressed={piece.at.includes(at)} onclick={() => { const next = piece.at.includes(at) ? piece.at.filter((x) => x !== at) : [...piece.at, at]; if (next.length) set(i, { at: next }); }}></button>{:else}<span></span>{/if}
                            {/each}
                        </div></div>
                        {@render slider(i, 'Size', piece.size, 5, 120, (size) => ({ size }))}
                        {@render slider(i, 'Turn', piece.turn ?? 0, -180, 180, (turn) => ({ turn }))}
                        {@render slider(i, 'Inwards ↔', piece.x ?? 0, -60, 60, (x) => ({ x }))}
                        {@render slider(i, 'Inwards ↕', piece.y ?? 0, -60, 60, (y) => ({ y }))}
                        {#if !isOwnPicture(piece.art)}{@render tints('Color', [piece.color], ([color]) => set(i, { color }))}{/if}
                        {@render stuck(piece, i)}
                        <label class="check"><input type="checkbox" checked={!piece.isSame} onchange={(e) => set(i, { isSame: !e.currentTarget.checked })} /> Mirrored at the other side</label>
                    {:else if piece.kind === 'sprinkle'}
                        {@render arts(piece.arts, (art) => { const next = piece.arts.includes(art) ? piece.arts.filter((x) => x !== art) : [...piece.arts, art].slice(-8); if (next.length) set(i, { arts: next }); })}
                        {@render slider(i, 'How many', piece.count, 1, 24, (count) => ({ count }))}
                        {@render slider(i, 'Size', piece.size, 5, 50, (size) => ({ size }))}
                        {@render tints('Colors', piece.colors, (colors) => set(i, { colors }), true)}
                        {@render stuck(piece, i)}
                        <button class="wide" onclick={() => set(i, { seed: piece.seed % 9999 + 1 })}>Shake</button>
                    {:else}
                        {@render arts(piece.art, (art) => set(i, { art }), true, BLOCKS)}
                        {@render slider(i, 'Size', piece.size, 6, 120, (size) => ({ size }))}
                        {#if !(BLOCKS as readonly string[]).includes(piece.art)}{@render slider(i, 'Apart', piece.gap, 0, 80, (gap) => ({ gap }))}{/if}
                        {@render slider(i, 'Strength', piece.opacity, 1, 100, (opacity) => ({ opacity }))}
                        {@render tints('Color', [piece.color], ([color]) => set(i, { color }))}
                    {/if}
                </div>
            {/if}
        </li>
    {/each}
</ul>
<div class="add" role="group" aria-label="Add a piece">
    {#each NEW as [label, piece] (label)}
        <button disabled={pieces.length > 15 || label === 'Pattern' && pieces.some((x) => x.kind === 'pattern')} onclick={() => { open = pieces.length; put([...pieces, piece()]); }}>+ {label}</button>
    {/each}
</div>

{#snippet slider(i: number, label: string, value: number, min: number, max: number, part: (n: number) => object, step = 1)}
    <label class="line"><span>{label}</span><span class="amount"><input type="range" {min} {max} {step} {value} oninput={(e) => set(i, part(e.currentTarget.valueAsNumber), `${i} ${label}`)} /><output>{value}</output></span></label>
{/snippet}
{#snippet choice<T extends string>(label: string, value: T, options: readonly T[], pick: (value: T) => void)}
    <label class="line"><span>{label}</span><select {value} onchange={(e) => pick(e.currentTarget.value as T)}>{#each options as option (option)}<option value={option}>{option[0].toUpperCase() + option.slice(1)}</option>{/each}</select></label>
{/snippet}
{#snippet stuck(piece: Sticker | Sprinkle, i: number)}
    {@render slider(i, 'White edge', piece.edge ?? 0, 0, 6, (edge) => ({ edge, edgeColor: piece.edgeColor ?? '#ffffff' }), .5)}
    {#if piece.edge}{@render tints('Edge color', [piece.edgeColor ?? 'card'], ([edgeColor]) => set(i, { edgeColor }))}{/if}
    {@render choice('Seen', piece.when ?? 'always', WHENS, (when) => set(i, { when }))}
    {@render choice('Moves', piece.dance ?? 'none', DANCES, (dance) => set(i, { dance }))}
{/snippet}
{#snippet tints(label: string, value: string[], pick: (colors: string[]) => void, isMany = false)}
    <div class="line"><span>{label}</span><div class="tints">
        {#each value as color, n (n)}
            <button class="chip" style:background={seen(color)} aria-label={`${label}: ${color}`} title={color} aria-expanded={picking === label + n} onclick={() => picking = picking === label + n ? '' : label + n}></button>
        {/each}
        {#if isMany && value.length < 6}<button class="chip plus" aria-label="One more color" onclick={() => { pick([...value, '#ff5fa8']); picking = label + value.length; }}>+</button>{/if}
    </div></div>
    {#each value as color, n (n)}{#if picking === label + n}
        <div class="picker">
            <div class="follow">{#each COLORS as name (name)}<button class="chip" style:background={seen(name)} aria-label={name} title={`${name}: follows the palette`} aria-pressed={color === name} onclick={() => pick(value.with(n, name))}></button>{/each}
                {#if isMany && value.length > 1}<button class="small" aria-label="Take this color off" onclick={() => { pick(value.toSpliced(n, 1)); picking = ''; }}>✕</button>{/if}</div>
            <ColorPick value={seen(color)} label={label} {hues} onpick={(next) => pick(value.with(n, next.slice(0, 7)))} />
        </div>
    {/if}{/each}
{/snippet}
{#snippet arts(value: string | string[], pick: (art: string) => void, isOwn = false, more: readonly string[] = [])}
    <div class="arts" role="group" aria-label="Drawings">
        {#each [...more, ...Object.keys(ARTS)] as name (name)}
            <button aria-label={name} title={name} aria-pressed={[value].flat().includes(name)} onclick={() => pick(name)}>{#if name in ARTS}<img alt="" src={sheet[name]} />{:else}{name}{/if}</button>
        {/each}
    </div>
    {#if isOwn}
        <div class="line own"><input type="text" maxlength="8" aria-label="A sign or an emoji" placeholder="Or type: ★ 💖 Aa" value={typeof value === 'string' && value.startsWith('text:') ? value.slice(5) : ''} onchange={(e) => { const text = plain(e.currentTarget.value); if (text) pick('text:' + text); }} />
            <label class="wide">Own picture<input type="file" accept="image/*" onchange={async (e) => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (file) pick(await shrink(file)); }} /></label></div>
    {/if}
{/snippet}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { huesOf, readPalette, recipe } from '$lib/store/editor/palette';
    import { artOf, BLOCKS, COLORS, DANCES, isOwnPicture, stickerSvg, STYLES, tint, type Piece, type Sprinkle, type Sticker } from '$lib/store/editor/pieces';
    import { linesOf, paintSvg, PLACES, WHENS, type Skin } from '$lib/store/editor/skin';
    import { ARTS } from '$lib/store/editor/stickers';
    import ColorPick from './ColorPick.svelte';

    let { skin, onchange }: { skin: Skin; onchange: (pieces: Piece[], key?: string) => void } = $props();
    const pieces = $derived(skin.pieces ?? []);
    const palette = $derived(readPalette(app.styling)), lines = $derived(linesOf(palette, skin.lines)), hues = $derived(huesOf(recipe()));
    let open = $state(-1), picking = $state('');
    const GRID: ((typeof PLACES)[number] | '')[] = ['top left', 'top', 'top right', 'left', '', 'right', 'bottom left', 'bottom', 'bottom right'];
    const NEW: [string, () => Piece][] = [
        ['Line', () => ({ kind: 'line', style: 'solid', at: 6, width: 1.5, color: 'second' })],
        ['Sticker', () => ({ kind: 'sticker', art: 'star', at: ['top left', 'top right', 'bottom left', 'bottom right'], size: 26, color: 'glow', edge: 2 })],
        ['Sprinkle', () => ({ kind: 'sprinkle', arts: ['sparkle', 'star'], colors: ['line', 'glow'], count: 12, size: 16, seed: 1 })],
        ['Pattern', () => ({ kind: 'pattern', art: 'dots', size: 26, gap: 12, color: 'line', opacity: 12 })],
    ];
    const put = (next: Piece[], key?: string) => onchange($state.snapshot(next) as Piece[], key);
    const set = (i: number, part: object, key?: string) => put(pieces.with(i, { ...pieces[i], ...part } as Piece), key && 'piece ' + key);
    function move(i: number, by: number) {
        const next = [...pieces];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        put(next);
        open = open === i ? i + by : open === i + by ? i : open;
    }
    const seen = (color: string) => (color.startsWith('#') ? color : paintSvg(tint(color), palette, lines));
    const asImage = (svg: string) => 'data:image/svg+xml,' + encodeURIComponent(paintSvg(svg, { ...palette, card: 'currentColor' }, { ...lines, usual: '#8f93a3', second: '#8f93a3' }));
    const box = (content: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 44 44">${content}</svg>`;
    const sheet = Object.fromEntries(Object.keys(ARTS).map((name) => [name, 'data:image/svg+xml,' + encodeURIComponent(box(artOf(name, '#9aa0b4')))]));
    function picture(piece: Piece) {
        if (piece.kind === 'line') return asImage(box(`<path d="M2 38V14Q2 2 14 2H38" fill="none" stroke="${seen(piece.color)}" stroke-width="5"${{ dashes: ' stroke-dasharray="9 6"', dots: ' stroke-dasharray=".1 8" stroke-linecap="round"', lace: ' stroke-dasharray=".1 6" stroke-width="8" stroke-linecap="round"' }[piece.style as string] ?? ''}/>`));
        if (piece.kind === 'pattern' && !(piece.art in ARTS) && !piece.art.startsWith('text:') && !isOwnPicture(piece.art)) return asImage(box(`<path d="M0 0H20V20H0ZM20 20H40V40H20Z" fill="${seen(piece.color)}" opacity=".6"/>`));
        const [art, color] = piece.kind === 'sprinkle' ? [piece.arts[0], piece.colors[0]] : [piece.art, piece.color];
        return isOwnPicture(art) ? art : asImage(stickerSvg(art, seen(color)));
    }
    const nameOf = (piece: Piece) => {
        const art = (name: string) => (name.startsWith('text:') ? name.slice(5) : isOwnPicture(name) ? 'Own picture' : name[0].toUpperCase() + name.slice(1));
        if (piece.kind === 'line') return { solid: 'Line', dashes: 'Dashes', dots: 'Dots', lace: 'Lace', beads: 'Row of ' + art(piece.art ?? 'heart').toLowerCase() + 's', pencil: 'Pencil line' }[piece.style];
        if (piece.kind === 'sprinkle') return 'Sprinkle';
        return piece.kind === 'pattern' ? 'Pattern: ' + piece.art.replace(/^text:|^data:.*/, '') : art(piece.art);
    };
    const plain = (text: string) => text.replace(/[<>&"]/g, '').trim();
    /** A sticker is small, and stands in the project once: 160 px are enough. */
    async function shrink(file: File) {
        const from = await createImageBitmap(file), share = Math.min(1, 160 / Math.max(from.width, from.height)), size = Math.round(Math.max(from.width, from.height) * share);
        const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }), [w, h] = [from.width * share, from.height * share];
        canvas.getContext('2d')!.drawImage(from, (size - w) / 2, (size - h) / 2, w, h);
        return canvas.toDataURL('image/webp', .9);
    }
</script>

<style>
    ul { margin:0; padding:0; list-style:none; }
    li { margin-bottom:5px; border-radius:9px; background:#8882; }
    .head { display:flex; align-items:center; gap:2px; padding:3px; }
    button { border:0; border-radius:7px; background:none; color:inherit; font:inherit; }
    .name { flex:1; display:flex; align-items:center; gap:9px; min-width:0; height:34px; padding:0 6px; text-align:left; }
    .name img { width:26px; height:26px; }
    .small { width:27px; height:30px; padding:0; }
    button:hover:not(:disabled) { background:#8883; }
    :disabled { opacity:.35; }
    .knobs { padding:4px 10px 10px; }
    .line { display:grid; grid-template-columns:92px 1fr; align-items:center; gap:8px; padding:4px 0; }
    .amount { display:flex; align-items:center; gap:6px; }
    input[type=range] { flex:1; min-width:0; accent-color:var(--action); }
    output { width:30px; text-align:right; }
    select, input[type=text] { width:100%; min-width:0; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    .arts { display:grid; grid-template-columns:repeat(8, 1fr); gap:3px; max-height:172px; margin:4px 0; overflow:auto; }
    .arts button { height:34px; padding:3px; background:var(--input); font-size:10px; overflow:hidden; }
    .arts img { width:100%; height:100%; }
    [aria-pressed=true], .arts [aria-pressed=true]:hover { outline:2px solid var(--action); outline-offset:-1px; background:color-mix(in srgb, var(--action), transparent 70%); }
    .own { grid-template-columns:1fr 1fr; }
    .wide { display:block; width:100%; height:32px; border-radius:7px; background:var(--input); line-height:32px; text-align:center; cursor:pointer; }
    .wide input { display:none; }
    .places { display:grid; grid-template-columns:repeat(3, 26px); gap:4px; }
    .places button { height:20px; background:var(--input); }
    .places [aria-pressed=true] { background:var(--action); }
    .tints, .follow { display:flex; flex-wrap:wrap; gap:6px; }
    .follow { margin:4px 0 8px; }
    .chip { width:28px; height:26px; box-shadow:inset 0 0 0 1px #8889; }
    .chip[aria-expanded=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .check { display:flex; align-items:center; gap:8px; padding:5px 0; }
    .add { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:8px; }
    .add button { height:34px; background:var(--input); }
</style>
