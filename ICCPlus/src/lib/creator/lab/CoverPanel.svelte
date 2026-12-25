<!-- The cover: a photo of the game, one of its pictures or a file, moved in the frame the cards of cyoa.cafe have. -->
<SideDrawer title="Cover" isOver onback={onclose} {onclose}>
    <div class="all">
        <div class="frame" class:held={!!hand} role="application" aria-label="Move the picture" bind:clientWidth={width}
            onpointerdown={(e) => { if (!picture || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); hand = { x: e.clientX, y: e.clientY }; }}
            onpointermove={(e) => { if (!hand) return; view = moveView(shape, view, e.clientX - hand.x, e.clientY - hand.y, width); hand = { x: e.clientX, y: e.clientY }; }}
            onpointerup={() => hand = undefined} onpointercancel={() => hand = undefined}
            onwheel={(e) => { if (!picture) return; e.preventDefault(); zoom(view.zoom * Math.exp(-e.deltaY / 600)); }}>
            {#if picture}<img src={picture.src} alt="" draggable="false" style={laid} />
            {:else if app.editorCover}<img class="whole" src={app.editorCover} alt="The cover" />
            {:else}<span>{isBusy ? '' : 'No cover yet'}</span>{/if}
            {#if isBusy}<span class="busy">Taking the photo…</span>{/if}
        </div>
        {#if picture}
            <label class="zoom"><span>Zoom</span><input type="range" min="0" max="100" value={Math.log(view.zoom) / Math.log(8) * 100} oninput={(e) => zoom(8 ** (e.currentTarget.valueAsNumber / 100))} /></label>
            <div class="two"><button class="go" onclick={done}>Use as the cover</button><button onclick={let_go}>Cancel</button></div>
        {:else if app.editorCover}
            <div class="two"><button onclick={save}>Save as a file</button><button onclick={() => void setCover('')}>Remove</button></div>
        {/if}
        {#if error}<p class="error" role="alert">{error}</p>{/if}
        <p>It goes to the card of your game on cyoa.cafe, 960 × 1280. There the title lies over the top and the description over the lower half.</p>

        <h4>Make it of</h4>
        <div class="two"><button disabled={isBusy} onclick={photo}>A photo of the game</button><label class="file">A file…<input type="file" accept="image/*" onchange={(e) => { const file = e.currentTarget.files?.[0]; if (file) void take(URL.createObjectURL(file)); e.currentTarget.value = ''; }} /></label></div>
        {#if pictures.length}
            <div class="pictures" role="group" aria-label="Pictures of the game">
                {#each pictures.slice(0, shown) as src (src)}<button disabled={isBusy} aria-label="This picture" onclick={() => take(src)}><img {src} alt="" loading="lazy" /></button>{/each}
            </div>
            {#if pictures.length > shown}<button class="wide" onclick={() => shown += 60}>More pictures</button>{/if}
        {/if}
    </div>
</SideDrawer>

<script lang="ts">
    import { onDestroy } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { saveFile } from '$core/store/util/save-file';
    import { coverFile, cutCover, picturesOfGame, RATIO, setCover } from '$lib/store/editor/cover';
    import { clampView, frameIn, moveView, openPicture, WHOLE, type View } from '$lib/store/editor/crop';
    import { gameName } from '$lib/store/editor/drafts.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { photoOfGame } from './CoverPage.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
    let picture = $state.raw<{ src: string; image: HTMLImageElement; width: number; height: number }>();
    let view = $state<View>({ ...WHOLE }), width = $state(300), hand = $state<{ x: number; y: number }>();
    let isBusy = $state(false), error = $state(''), shown = $state(30);
    const pictures = picturesOfGame();
    const shape = $derived({ picture: picture ?? { width: 1, height: 1 }, ratio: RATIO });
    const laid = $derived.by(() => {
        if (!picture) return '';
        const scale = width / frameIn(shape, view).width, w = picture.width * scale, h = picture.height * scale;
        return `width:${w}px;height:${h}px;left:${width / 2 - w * view.x}px;top:${width / RATIO / 2 - h * view.y}px`;
    });
    const zoom = (next: number) => { view = clampView(shape, { ...view, zoom: next }); };
    function let_go() {
        if (picture?.src.startsWith('blob:')) URL.revokeObjectURL(picture.src);
        picture = undefined;
    }
    onDestroy(let_go);
    async function take(src: string) {
        error = '';
        let_go();
        try {
            const image = await openPicture(src);
            picture = { src, image, width: image.naturalWidth, height: image.naturalHeight };
            view = clampView(shape, { ...WHOLE, y: 0 }); // the upper part: there the faces and the titles are
        } catch (e) { error = (e as Error).message; }
    }
    async function photo() {
        error = '';
        let_go();
        isBusy = true;
        try { await take(await photoOfGame()); }
        catch (e) { console.error(e); error = t('The browser could not draw the picture.'); }
        finally { isBusy = false; }
    }
    async function done() {
        const made = cutCover(picture!.image, shape, $state.snapshot(view));
        let_go();
        await setCover(made);
    }
    async function save() {
        const file = (await coverFile())!;
        saveFile(file, `${gameName().replace(/[\\/:*?"<>|\n]+/g, ' ').trim() || 'cover'}.${file.type.split('/')[1]}`);
    }
</script>

<style>
    .all { padding:0 20px 34px; font:14px/1.45 system-ui; }
    .frame { position:relative; display:grid; place-items:center; width:min(100%, 300px); aspect-ratio:3/4; margin:0 auto; overflow:hidden; border-radius:10px; background:#85889430; touch-action:none; }
    .frame:has(img:not(.whole)) { cursor:grab; }
    .held { cursor:grabbing !important; }
    .frame img { position:absolute; max-width:none; user-select:none; }
    .frame .whole { inset:0; width:100%; height:100%; object-fit:cover; }
    .busy { position:absolute; inset:0; display:grid; place-items:center; background:#0009; color:#fff; }
    .zoom { display:flex; align-items:center; gap:10px; margin-top:12px; }
    .zoom input { flex:1; min-width:0; accent-color:var(--action); }
    .two { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; }
    button, .file { box-sizing:border-box; min-height:38px; padding:4px 10px; border:0; border-radius:9px; background:#85889430; color:inherit; font:inherit; text-align:center; cursor:pointer; }
    .file { line-height:30px; }
    .file input { display:none; }
    button:hover:not(:disabled), .file:hover { background:#85889450; }
    button:disabled { opacity:.6; }
    .go, .go:hover { background:var(--action) !important; color:#fff; }
    h4 { margin:22px 0 0; font:600 15px system-ui; }
    p { margin:12px 0; font-size:13px; opacity:.8; }
    .error { padding:8px 11px; border-radius:8px; background:#a3263a28; opacity:1; }
    .pictures { display:grid; grid-template-columns:repeat(auto-fill, minmax(76px, 1fr)); gap:6px; margin-top:12px; }
    .pictures button { padding:0; aspect-ratio:3/4; overflow:hidden; border-radius:7px; }
    .pictures button:hover:not(:disabled), .pictures button:focus-visible { outline:2px solid var(--action); outline-offset:1px; }
    .pictures img { display:block; width:100%; height:100%; object-fit:cover; }
    .wide { width:100%; margin-top:8px; }
</style>
