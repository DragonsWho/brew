<!-- The scene of a card or a row in a panel of its own: layers, their pictures and when each of them is there, how they come. -->
<!-- While a condition is chosen on the page the panel keeps its place, or the page would jump. -->
<div class:aside={!!rule.data} inert={!!rule.data}>
<SideDrawer title="Scene: {choice ? choiceName(choice) : rowName(row)}" label="Scene" about={() => (choice ? stageOf({ row, choice })?.closest('[data-card]') ?? document.querySelector(`[data-place-row] [data-card="${CSS.escape(choice.id)}"]`) : stageOf({ row }))} {onclose}>
    <div class="scene-panel">
        <div class="line">
            <label class="file">+ Background<input type="file" accept="image/*" multiple onchange={(e) => add(e, 'background')} /></label>
            <label class="file">+ Figure<input type="file" accept="image/*" multiple onchange={(e) => add(e, 'figure')} /></label>
            <button aria-expanded={isDrawing} aria-pressed={isDrawing} title="An SVG with its own motion, by an AI or from its code" onclick={() => isDrawing = !isDrawing}>+ Drawing</button>
        </div>
        {#if isDrawing}<SceneDraw height={scene?.height} ontake={(image, isCover, name) => { isDrawing = false; at = item.scene?.layers.length ?? 0; const layer = addLayer(item, isCover ? 'background' : 'figure', [keepPicture(image, name || 'drawing')], name); at = item.scene!.layers.indexOf(layer); }} />{/if}
        {#if !scene?.layers.length}
            <p>A background, and somebody on it who changes with the choices of the player. Several files at once become several pictures of one layer: faces, clothes, a room by day and by night.</p>
            {#if choice?.image}<button class="wide" onclick={fromCard}>Start with the picture of the card</button>{/if}
        {:else}
            {#if hadPicture}<p>The scene stands in place of the picture of this card.</p>{/if}
            <ol>
                {#each scene.layers.map((layer, i) => ({ layer, i })).reverse() as { layer, i } (layer)}
                    <li class:open={i === at}>
                        <div class="layer-head">
                            <button class="name" aria-expanded={i === at} onclick={() => { peek.layer = undefined; at = i === at ? -1 : i; }}>
                                <img src={imageOf(layer.pictures[Math.max(0, shownIn(layer))]?.picture ?? '')} alt="" />
                                <span>{layer.name || 'Layer'}</span>{#if shownIn(layer) < 0}<small>not there now</small>{/if}
                            </button>
                            <button class="icon" title="Nearer to the front" aria-label="Nearer to the front" disabled={i === scene.layers.length - 1} onclick={() => shift(i, 1)}><Icon name="up" /></button>
                            <button class="icon" title="Further to the back" aria-label="Further to the back" disabled={!i} onclick={() => shift(i, -1)}><Icon name="down" /></button>
                            <button class="icon" title="Remove" aria-label="Remove the layer" onclick={() => remove(i)}><Icon name="x" /></button>
                        </div>
                        {#if i === at}{@render settings(layer)}{/if}
                    </li>
                {/each}
            </ol>
            <details>
                <summary>The whole scene</summary>
                <label class="field">Height<input type="range" min="15" max="150" value={scene.height ?? (choice ? CARD_HEIGHT : 0)} oninput={(e) => scene.height = e.currentTarget.valueAsNumber} /><output>{scene.height ?? (choice ? CARD_HEIGHT : '–')}</output></label>
                <label class="field">Darker<input type="range" min="0" max="90" value={scene.shade ?? 0} oninput={(e) => { const n = e.currentTarget.valueAsNumber; if (n) scene.shade = n; else delete scene.shade; }} /><output>{scene.shade ?? 0}</output></label>
                <label class="field">Weather<select value={scene.weather?.[0]?.kind ?? ''} onchange={(e) => { const kind = e.currentTarget.value as Weather['kind'] | ''; if (kind) scene.weather = [{ kind, isFront: true }]; else delete scene.weather; }}>
                    <option value="">None</option>{#each WEATHERS as kind (kind)}<option value={kind}>{t(capital(kind))}</option>{/each}
                </select></label>
                {#if scene.weather?.length}<label class="field">How much<input type="range" min="1" max="3" step=".5" value={scene.weather[0].amount ?? 2} oninput={(e) => scene.weather![0].amount = e.currentTarget.valueAsNumber} /></label>{/if}
                <label class="field check"><input type="checkbox" checked={!!scene.isPixel} onchange={(e) => { if (e.currentTarget.checked) scene.isPixel = true; else delete scene.isPixel; }} />Pixel art: sharp, never made smaller</label>
            </details>
        {/if}
    </div>
</SideDrawer>
</div>
{#if scene && !rule.data}<SceneStage {row} {choice} {scene} bind:at />{/if}

{#snippet settings(layer: Layer)}
    <div class="settings">
        <h4>{layer.pictures.length > 1 ? 'Which picture' : 'Picture'}</h4>
        <ul>
            {#each layer.pictures as one, n (one)}
                <li class:now={n === shownIn(layer)} class:peeked={peek.layer === layer && peek.n === n}>
                    <button class="thumb" title={peek.layer === layer && peek.n === n ? 'Back to what the choices say' : 'Look at it on the page'} aria-label="Look at picture {n + 1}" aria-pressed={peek.layer === layer && peek.n === n} onclick={() => look(layer, n)}><img src={imageOf(one.picture)} alt="" /></button>
                    <button class="when" title="When it is there" onclick={() => { peek.layer = undefined; rule.data = one as never; }}>{one.requireds.length ? one.requireds.map((req) => reqSentence(req)).join(', ') : n ? 'When…' : layer.pictures.length > 1 ? 'Otherwise' : 'Always'}</button>
                    {#if layer.pictures.length > 1}<span class="order"><button title="Earlier" aria-label="Earlier" disabled={!n} onclick={() => order(layer, n, -1)}><Icon name="less" size={14} /></button><button title="Later: it hides those above it" aria-label="Later" disabled={n === layer.pictures.length - 1} onclick={() => order(layer, n, 1)}><Icon name="more" size={14} /></button></span>{/if}
                    {#if isDrawingOf(imageOf(one.picture))}<button class="icon" title="Change the drawing" aria-label="Change the drawing" aria-expanded={redrawn === one} onclick={() => redrawn = redrawn === one ? undefined : one}><Icon name="pencil" /></button>{/if}
                    <label class="icon" title="Replace the picture"><Icon name="again" /><input type="file" accept="image/*" onchange={(e) => replace(e, one)} /></label>
                    <button class="icon" title="Remove" aria-label="Remove the picture" onclick={() => drop(layer, n)}><Icon name="x" /></button>
                </li>
                {#if redrawn === one}{#key one.picture}<SceneDraw old={codeOf(imageOf(one.picture))} ontake={(image, _, name) => one.picture = keepPicture(image, name || nameOfPicture(one.picture))} />{/key}{/if}
            {/each}
        </ul>
        {#if layer.pictures.slice(1).some((one) => !one.requireds.length)}<p class="warn">A picture without a condition hides those above it. Set its “When…”.</p>{/if}
        <div class="line">
            <label class="file">+ Picture<input type="file" accept="image/*" multiple onchange={(e) => more(e, layer)} /></label>
            {#if others(layer).length}<button aria-pressed={isPicking} onclick={() => isPicking = !isPicking}>From this game</button>{/if}
        </div>
        {#if isPicking && others(layer).length}<div class="shelf">{#each others(layer) as one (one.id)}<button title={one.name} onclick={() => layer.pictures.push(...variants([one.id]))}><img src={one.image} alt={one.name} /></button>{/each}</div>{/if}

        <h4>How it comes</h4>
        <div class="line">
            <select aria-label="How it comes" value={layer.time === 0 ? 'cut' : layer.enter ?? 'fade'} onchange={(e) => comes(layer, e.currentTarget.value)}>
                {#each COMES as [value, name] (value)}<option {value}>{t(name)}</option>{/each}
            </select>
            <button title="Show it again" onclick={() => replay(layer)}><Icon name="play" size={15} /> Try</button>
        </div>
        {#if layer.time !== 0}<label class="field">Seconds<input type="range" aria-label="Seconds" min=".1" max="4" step=".1" value={layer.time ?? TIME} oninput={(e) => layer.time = e.currentTarget.valueAsNumber} /><output>{(layer.time ?? TIME).toFixed(1)}</output></label>{/if}
        <p>{layer.enter === 'flash' ? 'Seen for a moment each time another picture is on.' : 'The pictures of one layer change into each other in the same time.'}</p>

        <h4>It moves</h4>
        <select class="wide" aria-label="It moves" value={layer.sway ?? 'none'} onchange={(e) => { const sway = e.currentTarget.value as NonNullable<Layer['sway']>; if (sway === 'none') delete layer.sway; else layer.sway = sway; }}>{#each MOVES as [value, name] (value)}<option {value}>{t(name)}</option>{/each}</select>
        {#if layer.sway && layer.sway !== 'none'}
            <label class="field">Speed<input type="range" min="-2" max="2" step=".1" value={Math.log2(layer.pace ?? 1)} oninput={(e) => { layer.pace = +(2 ** e.currentTarget.valueAsNumber).toFixed(2); }} /><output>×{+(layer.pace ?? 1).toFixed(1)}</output></label>
            {#if layer.sway === 'own'}
                <label class="own">What should it do?<textarea rows="2" bind:value={wish} placeholder="It bows, then looks up"></textarea></label>
                <button class="wide" onclick={copyMove}>{#if isCopied}<Icon name="check" /> Copied{:else}Copy the task for an AI{/if}</button>
                <label class="own">Paste its answer here, or write CSS steps<textarea rows="4" spellcheck="false" value={layer.motion ?? ''} oninput={(e) => { const text = e.currentTarget.value, steps = readMotion(text); isStill = !!text.trim() && !steps; if (steps) layer.motion = steps; else delete layer.motion; }} placeholder={'50% { transform: translateY(-2%) rotate(2deg) }'}></textarea></label>
                {#if isStill}<p class="warn">There is no step in it that moves anything.</p>{/if}
            {:else if layer.sway !== 'spin'}<label class="field">Strength<input type="range" min=".2" max="4" step=".1" value={layer.reach ?? 1} oninput={(e) => layer.reach = e.currentTarget.valueAsNumber} /><output>×{+(layer.reach ?? 1).toFixed(1)}</output></label>{/if}
        {/if}

        <h4>Place</h4>
        <div class="line" role="group" aria-label="Place">
            <button aria-pressed={!!layer.isCover} onclick={() => Object.assign(layer, { isCover: true, x: 50, y: 50 })}>Fills the scene</button>
            <button aria-pressed={!layer.isCover} onclick={() => { delete layer.isCover; }}>Stands free</button>
        </div>
        {#if !layer.isCover}<label class="field">Size<input type="range" min="3" max="150" value={layer.w} oninput={(e) => layer.w = e.currentTarget.valueAsNumber} /><output>{Math.round(layer.w)}</output></label><p>Drag it on the page. The corner sizes it.</p>{/if}
        <label class="field check"><input type="checkbox" checked={!!layer.isFlipped} onchange={(e) => { if (e.currentTarget.checked) layer.isFlipped = true; else delete layer.isFlipped; }} />Mirrored</label>
        <details>
            <summary>More</summary>
            <label class="field">Name<input type="text" bind:value={layer.name} /></label>
            <label class="field">Opacity<input type="range" min="5" max="100" value={layer.opacity ?? 100} oninput={(e) => layer.opacity = e.currentTarget.valueAsNumber} /><output>{layer.opacity ?? 100}</output></label>
            <label class="field">Depth<input type="range" min="-100" max="100" step="5" value={layer.depth ?? 0} oninput={(e) => layer.depth = e.currentTarget.valueAsNumber} /><output>{layer.depth ?? 0}</output></label>
            <p>Depth: how far it shifts while the page scrolls. Left of the middle is far away.</p>
            {#if !choice}<label class="field check"><input type="checkbox" checked={!!layer.isFront} onchange={(e) => { if (e.currentTarget.checked) layer.isFront = true; else delete layer.isFront; }} />Over the cards</label>{/if}
        </details>
    </div>
{/snippet}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { onDestroy } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { CARD_HEIGHT, imageOf, shownIn, TIME, WEATHERS, type Layer, type Variant, type Weather } from '$core/store/layout/scene';
    import { peek } from '$core/store/layout/scene-peek.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { codeOf, isDrawing as isDrawingOf, moveTask } from '$lib/store/editor/scene-draw';
    import { addLayer, keepPicture, moveLayer, tidyScene, variants } from '$lib/store/editor/scenes';
    import { readMotion } from '$core/store/layout/motion';
    import { stageOf } from './scene.svelte';
    import SceneDraw from './SceneDraw.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';
    import SceneStage from './SceneStage.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { row, choice, onclose }: { row: Row; choice?: Choice; onclose: () => void } = $props();
    const COMES = [['fade', 'Fades in'], ['left', 'From the left'], ['right', 'From the right'], ['up', 'From below'], ['grow', 'Grows'], ['flash', 'Flashes and is gone'], ['cut', 'At once']];
    const MOVES = [['none', 'Stands still'], ['breathe', 'Breathes'], ['float', 'Floats'], ['sway', 'Sways'], ['swing', 'Swings, hung from the top'], ['drift', 'Drifts slowly'], ['tremble', 'Trembles'], ['flicker', 'Flickers like a flame'], ['pulse', 'Pulses'], ['spin', 'Turns round'], ['own', 'By steps of its own…']];
    // svelte-ignore state_referenced_locally
    const item = choice ?? row;
    const scene = $derived(item.scene), hadPicture = $derived(!!choice?.image);
    let at = $state((item.scene?.layers.length ?? 0) - 1), isPicking = $state(false);
    let isDrawing = $state(false), redrawn = $state<Variant>();
    let wish = $state(''), isCopied = $state(false), isStill = $state(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
    const others = (layer: Layer) => (app.pictures ?? []).filter((one) => !layer.pictures.some(({ picture }) => picture === one.id));

    const read = (file: File) => new Promise<string>((done, fail) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result as string);
        reader.onerror = () => fail(reader.error);
        reader.readAsDataURL(file);
    });
    /** The chosen files as pictures of the game. */
    async function files(e: Event) {
        const field = e.currentTarget as HTMLInputElement, list = [...field.files ?? []].filter((file) => file.type.startsWith('image/'));
        const images = await Promise.all(list.map(read));
        field.value = '';
        return images.map((image, i) => keepPicture(image, list[i].name));
    }
    async function add(e: Event, kind: 'background' | 'figure') {
        const ids = await files(e);
        if (!ids.length) return;
        const layer = addLayer(item, kind, ids);
        at = item.scene!.layers.indexOf(layer);
    }
    async function more(e: Event, layer: Layer) { layer.pictures.push(...variants(await files(e))); }
    async function replace(e: Event, one: Variant) { const [id] = await files(e); if (id) one.picture = id; }
    function fromCard() { at = item.scene?.layers.length ?? 0; addLayer(item, 'background', [keepPicture(choice!.image, choiceName(choice!))]); }
    function shift(i: number, by: 1 | -1) {
        const open = scene!.layers[at], to = moveLayer(scene!, i, by);
        at = open ? scene!.layers.indexOf(open) : to;
    }
    function remove(i: number) {
        const open = scene!.layers[at];
        peek.layer = undefined;
        scene!.layers.splice(i, 1);
        at = open ? scene!.layers.indexOf(open) : -1;
    }
    function order(layer: Layer, n: number, by: 1 | -1) {
        peek.layer = undefined;
        const [one] = layer.pictures.splice(n, 1);
        layer.pictures.splice(n + by, 0, one);
    }
    const nameOfPicture = (id: string) => app.pictures?.find((one) => one.id === id)?.name ?? '';
    async function copyMove() {
        await navigator.clipboard.writeText(moveTask(wish));
        isCopied = true;
        setTimeout(() => isCopied = false, 2000);
    }
    function drop(layer: Layer, n: number) {
        peek.layer = undefined;
        layer.pictures.splice(n, 1);
        if (!layer.pictures.length) remove(scene!.layers.indexOf(layer));
    }
    function look(layer: Layer, n: number) {
        clearTimeout(timer);
        if (peek.layer === layer && peek.n === n) peek.layer = undefined;
        else Object.assign(peek, { layer, n });
    }
    function comes(layer: Layer, how: string) {
        if (how === 'cut') { layer.time = 0; delete layer.enter; }
        else { layer.enter = how as Layer['enter']; if (!layer.time) layer.time = TIME; }
        replay(layer);
    }
    /** Away, and there again: the picture that is there now, or the first one. */
    function replay(layer: Layer) {
        clearTimeout(timer);
        const n = peek.layer === layer && peek.n >= 0 ? peek.n : Math.max(0, shownIn(layer));
        Object.assign(peek, { layer, n: -1 });
        const wait = (layer.time ?? TIME) * 1000;
        timer = setTimeout(() => { peek.n = n; timer = setTimeout(() => { peek.layer = undefined; }, wait + 600); }, layer.enter === 'flash' ? 60 : wait + 150);
    }
    onDestroy(() => {
        clearTimeout(timer);
        peek.layer = undefined;
        tidyScene(item);
    });
</script>

<style>
    * { box-sizing:border-box; }
    .aside { opacity:.35; }
    .scene-panel { padding:0 16px 40px; font:14px/1.4 system-ui; }
    button, .file, select, input[type=text] { min-height:36px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button:hover:not(:disabled), .file:hover { background:color-mix(in srgb, var(--input), currentColor 12%); }
    button:disabled { opacity:.3; }
    [aria-pressed=true], [aria-pressed=true]:hover:not(:disabled) { background:var(--action); color:#fff; }
    input[type=file] { display:none; }
    input { accent-color:var(--action); }
    select { appearance:auto; }
    input[type=range] { flex:1; min-width:0; }
    .line { display:flex; gap:6px; }
    .line > * { flex:1; min-width:0; padding:0 8px; }
    .file { display:grid; place-items:center; cursor:pointer; }
    .wide { width:100%; }
    p { margin:6px 0 10px; font-size:12.5px; opacity:.75; }
    .warn { opacity:1; padding:6px 9px; border-radius:7px; background:#d8901040; }
    ol, ul { margin:12px 0 0; padding:0; list-style:none; }
    ol > li { margin-bottom:6px; border-radius:10px; background:#8585851c; }
    ol > li.open { background:#8585852e; box-shadow:inset 0 0 0 1px #8886; }
    .layer-head { display:flex; align-items:center; gap:2px; padding:4px; }
    .name { flex:1; min-width:0; display:flex; align-items:center; gap:9px; padding:2px 4px; background:transparent; text-align:left; }
    .name span { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
    .name small { font-size:12px; opacity:.7; }
    img { width:46px; height:32px; object-fit:contain; border-radius:4px; background:repeating-conic-gradient(#8884 0 25%, transparent 0 50%) 0 0 / 10px 10px; }
    .icon { flex:0 0 30px; display:grid; place-items:center; min-height:32px; padding:0; border-radius:7px; background:transparent; cursor:pointer; }
    .settings { padding:0 12px 12px; }
    .order { flex:none; display:grid; }
    .order button { width:22px; min-height:16px; padding:0; border-radius:4px; background:transparent; font-size:12px; line-height:1; }
    .own { display:block; margin-top:6px; font-size:13px; }
    textarea { display:block; width:100%; margin:4px 0 8px; padding:7px 9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:13px/1.4 system-ui; resize:vertical; }
    h4 { margin:12px 0 6px; font:600 13px/1.4 system-ui; opacity:.85; }
    ul { margin:0 0 8px; }
    ul li { display:flex; align-items:center; gap:4px; margin-bottom:4px; padding:3px; border-radius:9px; }
    ul li.now { background:#4a90d92e; }
    .thumb { padding:2px; line-height:0; }
    .when { flex:1; min-width:0; overflow:hidden; padding:4px 9px; text-align:left; text-overflow:ellipsis; }
    .shelf { display:flex; flex-wrap:wrap; gap:5px; max-height:150px; margin-top:7px; overflow:auto; }
    .shelf button { padding:2px; line-height:0; }
    .field { display:flex; align-items:center; gap:10px; min-height:36px; }
    .field select, .field input[type=text] { flex:1; min-width:0; padding:0 8px; }
    output { flex:none; width:30px; text-align:right; opacity:.75; }
    .check { cursor:pointer; }
    summary { min-height:36px; padding-top:9px; font-weight:600; cursor:pointer; }
    .scene-panel > details { margin-top:12px; border-top:1px solid #8883; }
    @media (max-width:650px) { button, .file, select, input[type=text] { min-height:42px; font-size:16px; } .icon { flex-basis:38px; } }
</style>
