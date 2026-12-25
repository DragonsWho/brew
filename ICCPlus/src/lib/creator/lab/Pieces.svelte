<!-- Build it yourself: the pieces of a frame as a list; a click on one opens its knobs. The last one lies on top. -->
<ul>
    {#each pieces as piece, i (i)}
        <li class:open={madeOf.open === i}>
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div class="head" onpointerenter={(e) => { if (e.pointerType === 'mouse') madeOf.seen = i; }} onpointerleave={() => madeOf.seen = -1}>
                <button class="name" aria-expanded={madeOf.open === i} onclick={() => madeOf.open = madeOf.open === i ? -1 : i}><img alt="" src={picture(piece)} />{nameOf(piece)}{#if piece.on}<small>{[piece.on].flat().map((size) => t(size)).join(', ')}</small>{/if}</button>
                <button class="small" aria-label="Lower" title="Lower" disabled={!i} onclick={() => move(i, -1)}><Icon name="up" /></button>
                <button class="small" aria-label="Higher" title="Higher" disabled={i === pieces.length - 1} onclick={() => move(i, 1)}><Icon name="down" /></button>
                <button class="small" aria-label="One more like it" title="One more like it" onclick={() => { put(pieces.toSpliced(i + 1, 0, structuredClone($state.snapshot(piece)) as Piece)); madeOf.open = i + 1; }}>⧉</button>
                <button class="small" aria-label="Take it off" title="Take it off" onclick={() => { put(pieces.toSpliced(i, 1)); madeOf.open = madeOf.seen = -1; }}><Icon name="x" /></button>
            </div>
            {#if madeOf.open === i}
                <div class="knobs">
                    {#if piece.kind === 'line'}
                        {@render choice('Kind', piece.style, STYLES, (style) => set(i, { style, width: Math.max(LEAST[style] ?? 0, Math.min(MOST[style] ?? 40, piece.width)), ...(isHanging(style) ? { sides: undefined } : {}), second: style === 'stripe' ? piece.second ?? 'card' : undefined, third: undefined }), { barbed: 'Barbed wire' })}
                        {#if piece.style === 'beads'}<ArtPick value={piece.art ?? 'heart'} onpick={(art) => set(i, { art })} />{/if}
                        {@render slider(i, 'Width', piece.width, .5, 40, (width) => ({ width }), .5)}
                        {@render slider(i, 'Inwards', piece.at, -16, 30, (at) => ({ at }))}
                        {#if piece.style === 'stripe'}<Tints label="Colors" several most={2} value={[piece.color, ...(piece.third ? [piece.third] : [])]} onpick={([color, third]) => set(i, { color, third })} />
                        {:else if piece.style !== 'beads' || !isPainted(piece.art)}<Tints label="Color" value={[piece.color]} onpick={([color]) => set(i, { color })} />{/if}
                        {#if piece.style === 'stripe'}<Tints label="Between" value={[piece.second ?? 'card']} onpick={([second]) => set(i, { second })} />{/if}
                        <div class="line"><span>Sides</span><div class="places" role="group" aria-label="Sides">
                            {#each GRID as place, n (n)}
                                {@const side = SIDES.find((x) => x === place)}
                                {#if side && !(isHanging(piece.style) && /left|right/.test(side))}<button aria-label={t(side)} title={t(side)} aria-pressed={sidesOf(piece).includes(side)} onclick={() => turnSide(i, piece, side)}></button>{:else}<i></i>{/if}
                            {/each}
                        </div></div>
                        {#if !isHanging(piece.style)}
                            {@render slider(i, 'Shift ↔', piece.x ?? 0, -20, 20, (x) => ({ x: x || undefined }))}
                            {@render slider(i, 'Shift ↕', piece.y ?? 0, -20, 20, (y) => ({ y: y || undefined }))}
                        {/if}
                    {:else if piece.kind === 'sticker'}
                        <ArtPick value={piece.art} onpick={(art) => set(i, { art })} />
                        <div class="line"><span>Where</span><div class="places" role="group" aria-label="Where">
                            {#each GRID as at (at)}
                                {#if at}<button aria-label={t(at)} title={t(at)} aria-pressed={piece.at.includes(at)} onclick={() => { const next = piece.at.includes(at) ? piece.at.filter((x) => x !== at) : [...piece.at, at]; if (next.length) set(i, { at: next }); }}></button>{:else}<span></span>{/if}
                            {/each}
                        </div></div>
                        {@render slider(i, 'Size', piece.size, 5, 120, (size) => ({ size }))}
                        {@render slider(i, 'Turn', piece.turn ?? 0, -180, 180, (turn) => ({ turn }))}
                        {@render slider(i, 'Inwards ↔', piece.x ?? 0, -60, 60, (x) => ({ x }))}
                        {@render slider(i, 'Inwards ↕', piece.y ?? 0, -60, 60, (y) => ({ y }))}
                        {#if !isOwnPicture(piece.art)}{#if !isPainted(piece.art)}<Tints label="Color" value={[piece.color]} onpick={([color]) => set(i, { color })} />{/if}{/if}
                        {@render stuck(piece, i)}
                        <label class="check"><input type="checkbox" checked={!piece.isSame} onchange={(e) => set(i, { isSame: !e.currentTarget.checked })} /> Mirrored at the other side</label>
                    {:else if piece.kind === 'sprinkle'}
                        <ArtPick value={piece.arts} onpick={(art) => { const next = piece.arts.includes(art) ? piece.arts.filter((x) => x !== art) : [...piece.arts, art].slice(-8); if (next.length) set(i, { arts: next }); }} />
                        {@render slider(i, 'How many', piece.count, 1, 24, (count) => ({ count }))}
                        {@render slider(i, 'Size', piece.size, 5, 50, (size) => ({ size }))}
                        <Tints label="Colors" value={piece.colors} several onpick={(colors) => set(i, { colors })} />
                        {@render stuck(piece, i)}
                        <button class="wide" onclick={() => set(i, { seed: piece.seed % 9999 + 1 })}>Shake</button>
                    {:else}
                        <ArtPick value={piece.art} more={BLOCKS} onpick={(art) => set(i, { art })} />
                        {@render slider(i, 'Size', piece.size, 6, 120, (size) => ({ size }))}
                        {#if !(BLOCKS as readonly string[]).includes(piece.art)}{@render slider(i, 'Apart', piece.gap, 0, 80, (gap) => ({ gap }))}{/if}
                        {@render slider(i, 'Strength', piece.opacity, 1, 100, (opacity) => ({ opacity }))}
                        <Tints label="Color" value={[piece.color]} onpick={([color]) => set(i, { color })} />
                    {/if}
                    {#if piece.kind !== 'pattern'}<div class="line"><span>On cards</span><div class="sizes" role="group" aria-label="On cards">{#each SIZES as size (size)}<button aria-pressed={isOn(piece, size)} title={t({ usual: 'Usual ones', small: 'Small ones: a title alone', large: 'Large ones, a whole row' }[size])} onclick={() => turnSize(i, piece, size)}>{t(size[0].toUpperCase() + size.slice(1))}</button>{/each}</div></div>{/if}
                </div>
            {/if}
        </li>
    {/each}
</ul>
<div class="add" role="group" aria-label="Add a piece">
    {#each NEW as [label, piece] (label)}
        <button disabled={pieces.length > 15 || label === 'Pattern' && pieces.some((x) => x.kind === 'pattern')} onclick={() => { madeOf.open = pieces.length; put([...pieces, piece()]); }}>+ {t(label)}</button>
    {/each}
</div>

{#snippet slider(i: number, label: string, value: number, min: number, max: number, part: (n: number) => object, step = 1)}
    <label class="line"><span>{t(label)}</span><span class="amount"><input type="range" {min} {max} {step} {value} oninput={(e) => set(i, part(e.currentTarget.valueAsNumber))} /><output>{value}</output></span></label>
{/snippet}
{#snippet choice<T extends string>(label: string, value: T, options: readonly T[], pick: (value: T) => void, names: Record<string, string> = {})}
    <label class="line"><span>{t(label)}</span><select {value} onchange={(e) => pick(e.currentTarget.value as T)}>{#each options as option (option)}<option value={option}>{t(names[option] ?? option[0].toUpperCase() + option.slice(1))}</option>{/each}</select></label>
{/snippet}
{#snippet stuck(piece: Sticker | Sprinkle, i: number)}
    {@render slider(i, 'Edge', piece.edge ?? 0, 0, 6, (edge) => ({ edge, edgeColor: piece.edgeColor ?? '#ffffff' }), .5)}
    {#if piece.edge}<Tints label="Edge color" value={[piece.edgeColor ?? 'card']} onpick={([edgeColor]) => set(i, { edgeColor })} />{/if}
    {@render choice('Seen', piece.when ?? 'always', WHENS, (when) => set(i, { when }))}
    {@render choice('Moves', piece.dance ?? 'none', DANCES, (dance) => set(i, { dance }))}
{/snippet}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { readPalette } from '$lib/store/editor/palette';
    import { linesSvg, sidesOf } from '$lib/store/editor/lines';
    import { BLOCKS, DANCES, isOn, isOwnPicture, SIDES, SIZES, stickerSvg, STYLES, tint, type Line, type Piece, type Sprinkle, type Sticker } from '$lib/store/editor/pieces';
    import { linesOf, paintSvg, PLACES, WHENS, type Skin } from '$lib/store/editor/skin';
    import { ARTS } from '$lib/store/editor/stickers';
    import { madeOf } from './made-of.svelte';
    import ArtPick from './ArtPick.svelte';
    import Tints from './Tints.svelte';

    let { skin, pieces, onchange }: { skin: Skin; pieces: Piece[]; onchange: (pieces: Piece[]) => void } = $props();
    const palette = $derived(readPalette(app.styling)), lines = $derived(linesOf(palette, skin.lines));
    const GRID: ((typeof PLACES)[number] | '')[] = ['top left', 'top', 'top right', 'left', '', 'right', 'bottom left', 'bottom', 'bottom right'];
    const NEW: [string, () => Piece][] = [
        ['Line', () => ({ kind: 'line', style: 'solid', at: 6, width: 1.5, color: 'second' })],
        ['Sticker', () => ({ kind: 'sticker', art: 'star', at: ['top left', 'top right', 'bottom left', 'bottom right'], size: 26, color: 'glow', edge: 2 })],
        ['Sprinkle', () => ({ kind: 'sprinkle', arts: ['sparkle', 'star'], colors: ['line', 'glow'], count: 12, size: 16, seed: 1 })],
        ['Pattern', () => ({ kind: 'pattern', art: 'dots', size: 26, gap: 12, color: 'line', opacity: 12 })],
    ];
    /** A pattern needs some width to be seen, a plain line soon has too much. */
    const LEAST: Partial<Record<Line['style'], number>> = { beads: 8, double: 5, rope: 7, stripe: 7, zigzag: 6, wave: 6, barbed: 12, drips: 18, icicles: 18 }, MOST: Partial<Record<Line['style'], number>> = { solid: 8, dashes: 6, dots: 6, pencil: 4 };
    const isHanging = (style: string) => style === 'drips' || style === 'icicles';
    /** The last one stays on. */
    function turnSide(i: number, piece: Line, side: (typeof SIDES)[number]) {
        const now = sidesOf(piece), next = SIDES.filter((x) => (x === side) !== now.includes(x));
        if (next.length) set(i, { sides: next.length === (isHanging(piece.style) ? 0 : 4) ? undefined : next });
    }
    function turnSize(i: number, piece: Piece, size: (typeof SIZES)[number]) {
        const next = SIZES.filter((x) => (x === size) !== isOn(piece, x));
        if (next.length) set(i, { on: next.length === 3 ? undefined : next.length === 1 ? next[0] : next });
    }
    const put = (next: Piece[]) => onchange($state.snapshot(next) as Piece[]);
    const set = (i: number, part: object) => put(pieces.with(i, { ...pieces[i], ...part } as Piece));
    function move(i: number, by: number) {
        const next = [...pieces];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        put(next);
        madeOf.open = madeOf.open === i ? i + by : madeOf.open === i + by ? i : madeOf.open;
        madeOf.seen = -1;
    }
    const seen = (color: string) => (color.startsWith('#') ? color : paintSvg(tint(color), palette, lines));
    const asImage = (svg: string) => 'data:image/svg+xml,' + encodeURIComponent(paintSvg(svg, { ...palette, card: 'currentColor' }, { ...lines, usual: '#8f93a3', second: '#8f93a3' }));
    const box = (content: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 44 44">${content}</svg>`;
    function picture(piece: Piece) {
        if (piece.kind === 'line' && piece.style === 'beads') return isOwnPicture(piece.art ?? '') ? piece.art! : asImage(stickerSvg(piece.art ?? 'heart', seen(piece.color)));
        if (piece.kind === 'line') {
            // The line itself, on a card as small as the picture.
            const width = ({ solid: 3, dashes: 3, dots: 3, pencil: 1.5, double: 6, lace: 4, drips: 20, icicles: 20, barbed: 12 } as Record<string, number>)[piece.style] ?? 8, drawn = linesSvg([{ ...piece, color: seen(piece.color), second: piece.second && seen(piece.second), third: piece.third && seen(piece.third), x: 0, y: 0, width, at: isHanging(piece.style) ? 2 : width / 2 }], { shape: 'round', size: 6 });
            return asImage(drawn!.svg.replace('width="100%" height="100%"', 'width="44" height="44"'));
        }
        if (piece.kind === 'pattern' && !(piece.art in ARTS) && !piece.art.startsWith('text:') && !isOwnPicture(piece.art)) return asImage(box(`<path d="M0 0H20V20H0ZM20 20H40V40H20Z" fill="${seen(piece.color)}" opacity=".6"/>`));
        const [art, color] = piece.kind === 'sprinkle' ? [piece.arts[0], piece.colors[0]] : [piece.art, piece.color];
        return isOwnPicture(art) ? art : asImage(stickerSvg(art, seen(color)));
    }
    /** An emoji or a picture has colors of its own. */
    const isPainted = (art = '') => isOwnPicture(art) || art.startsWith('text:') && /\p{Emoji_Presentation}|\uFE0F/u.test(art);
    const nameOf = (piece: Piece) => {
        const art = (name: string) => (name.startsWith('text:') ? name.slice(5) : isOwnPicture(name) ? t('Own picture') : t(name[0].toUpperCase() + name.slice(1)));
        if (piece.kind === 'line') return ({ solid: t('Line'), beads: t('Row of {}s', art(piece.art ?? 'heart').toLowerCase()), pencil: t('Pencil line'), double: t('Double line'), barbed: t('Barbed wire') } as Record<string, string>)[piece.style] ?? art(piece.style);
        if (piece.kind === 'sprinkle') return t('Sprinkle');
        return piece.kind === 'pattern' ? t('Pattern: {}', piece.art.replace(/^text:|^data:.*/, '')) : art(piece.art);
    };
</script>

<style>
    ul { margin:0; padding:0; list-style:none; }
    li { margin-bottom:5px; border-radius:9px; background:#8882; }
    .head { display:flex; align-items:center; gap:2px; padding:3px; }
    button { border:0; border-radius:7px; background:none; color:inherit; font:inherit; }
    .name { flex:1; display:flex; align-items:center; gap:9px; min-width:0; height:34px; padding:0 6px; text-align:left; }
    .name img { width:26px; height:26px; }
    small { opacity:.7; }
    .small { width:27px; height:30px; padding:0; }
    button:hover:not(:disabled) { background:#8883; }
    :disabled { opacity:.35; }
    .knobs { padding:4px 10px 10px; }
    .line { display:grid; grid-template-columns:92px 1fr; align-items:center; gap:8px; padding:4px 0; }
    .amount { display:flex; align-items:center; gap:6px; }
    input[type=range] { flex:1; min-width:0; accent-color:var(--action); }
    output { width:30px; text-align:right; }
    select { width:100%; min-width:0; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    .wide { display:block; width:100%; height:32px; border-radius:7px; background:var(--input); }
    .places { display:grid; grid-template-columns:repeat(3, 26px); gap:4px; }
    .places button { height:20px; background:var(--input); }
    .places [aria-pressed=true] { background:var(--action); }
    .sizes { display:flex; gap:4px; }
    .sizes button { flex:1; height:28px; background:var(--input); font-size:13px; }
    .sizes [aria-pressed=true] { background:var(--action); color:#fff; }
    .check { display:flex; align-items:center; gap:8px; padding:5px 0; }
    .add { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:8px; }
    .add button { height:34px; background:var(--input); }
</style>
