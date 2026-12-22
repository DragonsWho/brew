<!-- A picture in its frame, at its place on the page: drag, wheel, turn, where it stands and how wide; Done cuts it. -->
<svelte:window onkeydowncapture={keys} />
<div class="scrim">
    {#if picture}
        <div class="stage" role="application" aria-label="Move the picture" style:left={rect.x + 'px'} style:top={rect.y + 'px'} style:width={rect.width + 'px'} style:height={rect.height + 'px'}
            onpointerdown={grab} onpointermove={pull} onpointerup={() => hand = undefined} onpointercancel={() => hand = undefined} onwheel={(e) => { e.preventDefault(); set({ zoom: view.zoom * Math.exp(-e.deltaY / 600) }); }}>
            <img class="around" src={picture.src} alt="" draggable="false" style={laid} />
            <div class="window"><img src={picture.src} alt="" draggable="false" style={laid} /></div>
            <i></i>
        </div>
    {/if}
    <div class="bar" role="dialog" aria-label="Fit the picture" bind:this={bar} style:left={place.x + 'px'} style:top={place.y + 'px'}>
        {#if error}
            <p>{error}</p>
            <button class="done" onclick={cancel}>Close</button>
        {:else if picture}
            <div class="shapes" role="group" aria-label="Shape">
                {#each shapes as [name, value] (name)}
                    <button aria-pressed={Math.abs(ratio / value - 1) < .01} title={name} onclick={() => reshape(value)}>
                        <span style:width={Math.min(26, 20 * Math.sqrt(value)) + 'px'} style:aspect-ratio={Math.max(value, .5)}></span>{name}
                    </button>
                {/each}
            </div>
            {#if !isButton}<PicturePlace {kind} template={item.template} onpick={(template) => { remember(); item.template = template; }} />{/if}
            <label><span>Picture</span> <input type="range" aria-label="Width of the picture" min="10" max={isBeside ? 90 : 100} value={pictureWidth(sized)} oninput={(e) => setPictureWidth(sized, e.currentTarget.valueAsNumber)} /><output>{pictureWidth(sized)}%</output></label>
            {#if kind === 'row' && !isBeside}<label><span>Text</span> <input type="range" aria-label="Width of the text" min="20" max="100" value={textWidth(sized)} oninput={(e) => setTextWidth(sized, e.currentTarget.valueAsNumber)} /><output>{textWidth(sized)}%</output></label>{/if}
            <label><span>Zoom</span> <input type="range" min="0" max="100" value={Math.log(view.zoom) / Math.log(8) * 100} oninput={(e) => set({ zoom: 8 ** (e.currentTarget.valueAsNumber / 100) })} /></label>
            <label><span>Turn</span> <input type="range" min="-45" max="45" step=".5" value={tilt} oninput={(e) => set({ angle: quarter * 90 + e.currentTarget.valueAsNumber })} ondblclick={() => set({ angle: quarter * 90 })} />
                <button aria-label="Turn by 90°" title="Turn by 90°" onclick={() => set({ angle: ((quarter + 1) % 4) * 90 + tilt })}>90°</button></label>
            <div class="foot">
                {#if alike.length}<label class="check"><input type="checkbox" bind:checked={isForAll} /> The same for {alike.length === 1 ? 'the other picture' : `all ${alike.length + 1} pictures`} of the row</label>{/if}
                <button class="other" title="Or drop a file here" onclick={() => file.click()}>Another…</button>
                <input type="file" accept="image/*" hidden bind:this={file} onchange={() => { if (file.files?.[0]) onreplace(file.files[0]); }} />
                <button onclick={cancel}>Cancel</button>
                <button class="done" disabled={isBusy} onclick={done}>{isBusy ? 'Cutting…' : 'Done'}</button>
            </div>
        {:else}
            <p>Opening the picture…</p>
        {/if}
    </div>
</div>

<script lang="ts">
    import { onMount, tick } from 'svelte';
    import { snackbarVariables } from '$core/store/state/ui.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { clampView, cut, frameIn, keepWhole, moveView, openPicture, WHOLE, wholeOf, type View } from '$lib/store/editor/crop';
    import { joinSteps, mark, rememberPicture, undoTo } from '$lib/store/editor/paint.svelte';
    import { pictureWidth, setPictureWidth, setTextWidth, textWidth } from '$lib/store/editor/picture-size';
    import PicturePlace from './PicturePlace.svelte';

    let { item, row, img, ratio: wanted, from, find, onreplace, onclose }: { item: Row | Choice; row: Row; img: HTMLImageElement; ratio?: number; /** The step before the picture came; Cancel goes back to it. */ from?: { step: ReturnType<typeof mark> }; /** Another place, another element. */ find: () => HTMLImageElement | undefined; onreplace: (file: File) => void; onclose: () => void } = $props();
    // svelte-ignore state_referenced_locally
    const known = wholeOf(item.image), src = known?.src ?? item.image;
    let picture = $state.raw<{ src: string; image: HTMLImageElement; width: number; height: number }>();
    let error = $state('');
    let ratio = $state(1);
    let view = $state<View>({ ...WHOLE });
    let rect = $state.raw(new DOMRect());
    let bar = $state<HTMLElement>();
    let place = $state({ x: 0, y: 0 });
    let isForAll = $state(false);
    let isBusy = $state(false);
    let file = $state<HTMLInputElement>()!;
    // svelte-ignore state_referenced_locally
    let at = img;
    // svelte-ignore state_referenced_locally
    const back = from ? from.step : mark();
    // svelte-ignore state_referenced_locally
    let isRemembered = !!from;
    function remember() {
        if (!isRemembered) rememberPicture([item, ...alike]);
        isRemembered = true;
    }
    const kind = $derived('objects' in item ? 'row' : 'choice');
    const isButton = $derived('objects' in item && item.isButtonRow);
    const isBeside = $derived(item.template === 2 || item.template === 3);
    const sized = $derived({ item, row, isBeside });

    const shape = $derived({ picture: picture ?? { width: 1, height: 1 }, ratio });
    const shapes = $derived([['Whole', picture ? picture.width / picture.height : 1], ['1:1', 1], ['4:3', 4 / 3], ['3:4', 3 / 4], ['16:9', 16 / 9], ['3:1', 3]] as [string, number][]);
    const quarter = $derived(((Math.round(view.angle / 90) % 4) + 4) % 4);
    const tilt = $derived(((view.angle - quarter * 90 + 180) % 360 + 360) % 360 - 180);
    const alike = $derived('objects' in item ? [] : row.objects.filter((other) => other !== item && other.image));
    // The whole picture, laid so that the frame shows the chosen part.
    const laid = $derived.by(() => {
        if (!picture) return '';
        const scale = rect.width / frameIn(shape, view).width, w = picture.width * scale, h = picture.height * scale;
        return `width:${w}px;height:${h}px;left:${rect.width / 2 - w * view.x}px;top:${rect.height / 2 - h * view.y}px;transform-origin:${view.x * 100}% ${view.y * 100}%;transform:rotate(${view.angle}deg)`;
    });

    onMount(() => {
        const wasRatio = at.naturalWidth / at.naturalHeight;
        openPicture(src).then((image) => {
            picture = { src, image, width: image.naturalWidth, height: image.naturalHeight };
            // A new picture above a heading would push the whole game off the screen: it starts as a band.
            ratio = wanted ?? (from && kind === 'row' && !isBeside && at.getBoundingClientRect().height > innerHeight * .6 && wasRatio < 2.8 ? 3 : wasRatio);
            view = clampView(shape, known?.view ?? WHOLE);
            show();
        }).catch((e: Error) => error = e.message);
        // The page makes room for the new shape at once; the frame stays on the picture.
        let frame = requestAnimationFrame(function follow() {
            if (!at.isConnected) at = find() ?? at;
            if (picture) Object.assign(at.style, { aspectRatio: String(ratio), objectFit: 'cover', height: 'auto', visibility: 'hidden' });
            const next = at.getBoundingClientRect();
            if (next.x !== rect.x || next.y !== rect.y || next.width !== rect.width || next.height !== rect.height) rect = next;
            if (bar) {
                const { width, height } = bar.getBoundingClientRect();
                const x = Math.min(innerWidth - width - 8, Math.max(8, next.left + next.width / 2 - width / 2));
                const below = next.bottom + 12, y = below + height < innerHeight - 8 ? below : next.top - height - 12 > 8 ? next.top - height - 12 : innerHeight - height - 12;
                if (x !== place.x || y !== place.y) place = { x, y };
            }
            frame = requestAnimationFrame(follow);
        });
        return () => {
            cancelAnimationFrame(frame);
            Object.assign(at.style, { aspectRatio: '', objectFit: '', height: '', visibility: '' });
        };
    });

    function set(next: Partial<View>) {
        view = clampView(shape, { ...view, ...next });
    }
    const show = () => setTimeout(() => { const { top, bottom } = at.getBoundingClientRect(); if (top < 0 || bottom > innerHeight) at.scrollIntoView({ block: bottom - top > innerHeight ? 'start' : 'center', behavior: 'smooth' }); }, 60);
    async function reshape(next: number) {
        ratio = next;
        await tick();
        set(next === shapes[0][1] ? WHOLE : {});
        show();
    }
    let hand = $state<{ x: number; y: number }>();
    function grab(e: PointerEvent) {
        if (e.button) return;
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
        hand = { x: e.clientX, y: e.clientY };
    }
    function pull(e: PointerEvent) {
        if (!hand) return;
        view = moveView(shape, view, e.clientX - hand.x, e.clientY - hand.y, rect.width);
        hand = { x: e.clientX, y: e.clientY };
    }

    function cancel() {
        undoTo(back);
        onclose();
    }
    async function done() {
        isBusy = true;
        await tick();
        const isWhole = Math.abs(ratio / shapes[0][1] - 1) < .005 && view.zoom === 1 && !view.angle;
        const result = isWhole ? src : cut(picture!.image, shape, $state.snapshot(view));
        if (!isWhole) keepWhole(result, src, $state.snapshot(view));
        const others: [Choice, string][] = [];
        let left = 0;
        if (isForAll) for (const other of alike) {
            const whole = wholeOf(other.image);
            try {
                const image = await openPicture(whole?.src ?? other.image);
                const its = { picture: { width: image.naturalWidth, height: image.naturalHeight }, ratio };
                if (!whole && Math.abs(image.naturalWidth / image.naturalHeight / ratio - 1) < .01) continue;
                const at = clampView(its, whole?.view ?? WHOLE), cutting = cut(image, its, at);
                keepWhole(cutting, whole?.src ?? other.image, at);
                others.push([other, cutting]);
            } catch {
                left++;
            }
        }
        remember();
        for (const [to, image] of [[item, result] as const, ...others]) {
            to.image = image;
            if (isForAll) to.template = item.template;
            delete (to as { imageLink?: string }).imageLink;
        }
        joinSteps(back);
        if (left) {
            snackbarVariables.labelText = `${left} ${left === 1 ? 'picture' : 'pictures'} could not be cut: moving, or on another site.`;
            snackbarVariables.isOpen = true;
        }
        onclose();
    }
    function keys(e: KeyboardEvent) {
        if (e.key === 'Escape') { e.stopPropagation(); cancel(); }
        else if (e.key === 'Enter' && picture && !isBusy && !(e.target as Element).closest('.bar button')) { e.preventDefault(); done(); }
    }
</script>

<style>
    .scrim { position:fixed; z-index:70; inset:0; background:#0b0d1299; }
    .stage { position:absolute; cursor:grab; touch-action:none; }
    .stage:active { cursor:grabbing; }
    .stage img { position:absolute; max-width:none; user-select:none; }
    .around { opacity:.3; }
    .window { position:absolute; inset:0; overflow:hidden; }
    i { position:absolute; inset:0; pointer-events:none; outline:2px solid #fff; box-shadow:0 0 0 3px #0006;
        background:linear-gradient(90deg, #0000 33.2%, #fff6 33.2% 33.5%, #0000 33.5% 66.5%, #fff6 66.5% 66.8%, #0000 66.8%), linear-gradient(#0000 33.2%, #fff6 33.2% 33.5%, #0000 33.5% 66.5%, #fff6 66.5% 66.8%, #0000 66.8%); opacity:0; transition:opacity .15s; }
    .stage:active i { background-color:transparent; }
    .stage i { opacity:1; }
    .bar { position:absolute; display:grid; gap:9px; width:min(430px, calc(100vw - 16px)); padding:13px; border-radius:12px; color:var(--ink); background:var(--panel); box-shadow:0 6px 24px #0007; font:14px/1.4 system-ui; }
    .bar p { margin:0; }
    button { padding:6px 10px; border:0; border-radius:7px; background:transparent; color:inherit; font:inherit; }
    button:hover:not(:disabled) { background:#85889438; }
    .shapes { display:flex; justify-content:space-between; }
    .shapes button { display:grid; justify-items:center; align-content:end; gap:4px; min-width:52px; padding:4px 8px; font-size:12px; }
    .shapes span { display:block; border:1.5px solid currentColor; border-radius:2px; }
    .shapes [aria-pressed=true] { background:var(--action); color:#fff; }
    label { display:flex; align-items:center; gap:10px; }
    input[type=range] { flex:1; min-width:0; accent-color:var(--action); }
    .foot { display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end; gap:6px; }
    label > span { width:46px; }
    output { width:38px; text-align:right; font-variant-numeric:tabular-nums; }
    .other { margin-right:auto; }
    .check { flex:1 0 100%; font-size:13px; gap:7px; }
    .check input { width:16px; height:16px; accent-color:var(--action); }
    .done, .done:hover:not(:disabled) { background:var(--action); color:#fff; padding:6px 16px; }
    @media (prefers-reduced-motion:no-preference) { .scrim { animation:dim .18s ease-out; } @keyframes dim { from { opacity:0; } } }
</style>
