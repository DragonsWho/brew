<!-- What the player sees before the game: the loading screen (core/loader), the tab of the browser, and how the page is packed. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && isWhole) { e.preventDefault(); isWhole = false; } }} />
<svelte:element this={'style'}>{LOADER_BASE + LOADERS.map(({ css }) => css).join('\n')}</svelte:element>
<div class="all">
    <div class="stage"><div class="far"><LoaderStage loader={now} {part} /></div><button title="See it on the whole page" aria-label="See it on the whole page" onclick={() => play(true)}></button></div>
    <div class="under"><button onclick={() => play()}>Again</button><button onclick={() => play(true)}>On the whole page</button></div>

    <div class="styles" role="group" aria-label="Loading screens">
        {#each LOADERS as loader (loader.id)}
            <button aria-pressed={now.loader?.id === loader.id} title={t(loader.what)} onclick={() => take(loader)}>
                <span class="thumb" aria-hidden="true" class:big={!loader.art} style="{loaderVars(loader)}"><span class={loaderClass(loader, 'ind0')} style="--part:.68">{@html loaderHtml(loader, loader.art ? '' : 'Aa')}</span></span>{t(loader.name)}
            </button>
            {#if loader.id === 'title'}<button aria-pressed={isOwn} title={t(OWN.what)} onclick={() => take(OWN)}><span class="thumb code" aria-hidden="true">&lt;/&gt;</span>Your own</button>{/if}
        {/each}
    </div>

    {#if isOwn}
        <h4>Your drawing</h4>
        <div class="under"><label class="file">Picture or SVG…<input type="file" accept="image/*,.svg" onchange={(e) => { void takeArt(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>{#if config.loadingArtImage || config.loadingArt}<button onclick={() => write({ loadingArtImage: undefined, loadingArt: undefined })}>Begin again</button>{/if}</div>
        {#if config.loadingArtImage}<Fields of={config} fields={FILLS} flat />
        {:else}
            <textarea rows="9" spellcheck="false" aria-label="SVG" value={config.loadingArt || OWN.art} oninput={(e) => later('loadingArt', e.currentTarget.value)}></textarea>
            <p>SVG or HTML with its own styles. <code>--part</code> goes from 0 to 1 while the game loads.</p>
        {/if}
    {/if}

    {#if now.loader?.id === 'wheel'}
        <h4>The wheel</h4>
        <Fields of={wheel} fields={WHEEL_FIELDS} flat write={writeWheel} />
    {/if}

    <h4>Words</h4>
    <Fields of={shown} fields={WORDS} flat {write} />

    <h4>Background</h4>
    <div class="backs" role="group" aria-label="Background">
        {#each BACKS as { id, name, css } (id)}<button aria-pressed={now.back === id} title={t(name)} aria-label={t(name)} style="--bg:{now.colors.bg}; --bg2:{now.second}; background:{css}; background-color:var(--bg)" onclick={() => write({ loadingBack: id })}></button>{/each}
        <button class="photo" aria-pressed={now.back === PICTURE} title={t('Picture')} aria-label={t('Picture')} style:background-image={now.image ? `url("${now.image}")` : undefined} onclick={() => write({ loadingBack: PICTURE })}>{#if !now.image}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5H20V19H4ZM4 16l5-5 4 4 3-3 4 4M15 9h.01"/></svg>{/if}</button>
    </div>
    {#if now.back === PICTURE}
        <div class="under"><label class="file">{now.image ? t('Another picture…') : t('Choose a picture…')}<input type="file" accept="image/*" onchange={(e) => { void takeBack(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>{#if ofGame && ofGame !== now.image}<button onclick={() => write({ loadingBgImage: ofGame })}>First one of the game</button>{/if}</div>
    {/if}
    <Fields of={shown} fields={GROUND} flat {write} />

    <h4>Colors and place</h4>
    <div class="under"><button onclick={likeGame}>Colors of the game</button>{#if now.loader}<button onclick={() => write(colorsOf(isCat() ? { ...now.loader!, colors: CAT_COLORS } : now.loader!))}>Colors of the style</button>{/if}</div>
    <Fields of={shown} fields={LOOK} flat {write} />

    <details>
        <summary>CSS{#if config.loadingCss}<b title="Set here">1</b>{/if}</summary>
        <textarea rows="7" spellcheck="false" aria-label="CSS" placeholder={PLACEHOLDER} value={config.loadingCss ?? ''} oninput={(e) => later('loadingCss', e.currentTarget.value)}></textarea>
        <p>It counts over every style. Colors: <code>--circle --track --color --shadow --bg --bg2</code>, what is loaded: <code>--part</code>.</p>
        {#if now.loader?.art && !isOwn}<button class="wide" onclick={asCode}>Change this drawing as code</button>{/if}
        <button class="wide" onclick={copyTask}>{isCopied ? '✓ Copied' : 'Copy a task for your AI'}</button>
        <p>It explains the rules; add what you want to see and paste the answer here.</p>
    </details>

    <h4>Tab of the browser</h4>
    <label class="name">Title<input value={hasOwnTitle(config.title) ? config.title : ''} placeholder={tabTitle()} oninput={(e) => config.title = e.currentTarget.value.trim() ? e.currentTarget.value : STOCK_TITLE} /></label>
    <p>Search engines show it, too. Left empty, it is the first heading of the game.</p>
    <Fields of={config} fields={ICON} flat />

    <details>
        <summary>How the page is packed</summary>
        <Fields of={config} fields={PACKING} flat />
    </details>
</div>
{#if isWhole}<div class="whole veil"><LoaderStage loader={now} {part} /><button aria-label="Close" onclick={() => isWhole = false}></button></div>{/if}

<script lang="ts">
    import { onDestroy } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { safeLoader } from '$core/loader/art';
    import { fieldsOf, hasOwnTitle, STOCK_TITLE, wheelIn } from '$core/loader/config';
    import { BACKS, CAT_COLORS, LIMITS, LOADER_BASE, loaderClass, loaderHtml, LOADERS, loaderVars, OWN, PICTURE, type Loader, type LoaderColors } from '$core/loader/styles';
    import { readable } from '$lib/store/editor/color';
    import { tabTitle } from '$lib/store/editor/drafts.svelte';
    import { readPalette } from '$lib/store/editor/palette';
    import { textFonts } from '$lib/store/editor/state.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import Fields from './Fields.svelte';
    import type { Field, Item } from './fields';
    import LoaderStage from './LoaderStage.svelte';
    import { shrink } from './shrink';

    const config = $derived(app.viewerConfig);
    const now = $derived(safeLoader(config, tabTitle()));
    const isOwn = $derived(now.loader?.id === OWN.id);
    /** The fields as they count: a game nobody has touched holds those of ICC and shows ours. */
    const filled = $derived<Item>({
        loadingStyle: now.loader?.id, loadingType: now.type, loadingWords: now.words, loadingBgImage: now.image, loadingBgColor: now.colors.bg, loadingTrackColor: now.colors.track,
        loadingCircleColor: now.colors.circle, loadingTextColor: now.colors.color, loadingTextShadow: now.colors.shadow, loadingTextFont: now.font,
    });
    const shown = $derived<Item>({
        ...filled, loadingText: config.loadingText, loadingBack: now.back, loadingBgColor2: now.second, loadingBgDim: now.dim, loadingBgBlur: now.blur,
        loadingPlace: config.loadingPlace ?? 'middle', loadingSize: config.loadingSize ?? 100,
    });
    const write = (values: Item) => Object.assign(app.viewerConfig, filled, values);
    /** What is typed as code counts when the typing stops. */
    const waiting: Record<string, ReturnType<typeof setTimeout>> = {}, unsaved: Item = {};
    const flush = () => { for (const key in unsaved) { clearTimeout(waiting[key]); write({ [key]: unsaved[key] || undefined }); delete unsaved[key]; } };
    function later(key: string, value: string) {
        clearTimeout(waiting[key]);
        unsaved[key] = value;
        waiting[key] = setTimeout(flush, 350);
    }

    const GROUP = 'Loading screen', isDrawn = () => !!now.loader;
    const WORDS: Field[] = [
        { key: 'loadingWords', name: 'Says', group: GROUP, kind: 'select', options: () => [{ value: 'none', text: 'Nothing' }, { value: 'title', text: 'Name of the game' }, { value: 'own', text: 'My own words' }] },
        { key: 'loadingText', name: 'Words', group: GROUP, kind: 'text', when: (it) => it.loadingWords === 'own' },
        { key: 'loadingType', name: 'Shows', group: GROUP, kind: 'select', options: () => [{ value: 'ind2', text: 'Percent' }, { value: 'ind1', text: 'Megabytes' }, { value: 'ind3', text: 'Megabytes of all' }, ...now.loader ? [{ value: 'ind0', text: 'No number' }] : []] },
        { key: 'loadingTextFont', name: 'Font', group: GROUP, kind: 'select', options: () => textFonts.map((font) => ({ value: font, text: font })) },
    ];
    const GROUND: Field[] = [
        { key: 'loadingBgDim', name: 'Covered with the color', group: GROUP, kind: 'range', min: 0, max: 100, unit: '%', when: (it) => it.loadingBack === PICTURE },
        { key: 'loadingBgBlur', name: 'Blurred', group: GROUP, kind: 'range', min: 0, max: 30, unit: 'px', when: (it) => it.loadingBack === PICTURE },
        { key: 'loadingBgColor', name: 'Background', group: GROUP, kind: 'color' },
        { key: 'loadingBgColor2', name: 'Second color', group: GROUP, kind: 'color', when: (it) => !!it.loadingBack && !['plain', PICTURE].includes(it.loadingBack) },
    ];
    const LOOK: Field[] = [
        { key: 'loadingCircleColor', name: 'What is loaded', group: GROUP, kind: 'color' },
        { key: 'loadingTrackColor', name: 'What is not yet', group: GROUP, kind: 'color' },
        { key: 'loadingTextColor', name: 'Color of the words', group: GROUP, kind: 'color' },
        { key: 'loadingTextShadow', name: 'Glow', group: GROUP, kind: 'color' },
        { key: 'loadingPlace', name: 'Stands', group: GROUP, kind: 'select', when: isDrawn, options: () => [{ value: 'middle', text: 'In the middle' }, { value: 'low', text: 'At the bottom' }] },
        { key: 'loadingSize', name: 'Size', group: GROUP, kind: 'range', min: 40, max: 250, unit: '%', when: isDrawn },
    ];
    const range = (key: keyof typeof LIMITS, name: string, more: Partial<Field> = {}): Field => ({ key, name, group: GROUP, kind: 'range', min: LIMITS[key][0], max: LIMITS[key][1], ...more });
    const isMade = (it: Item) => it.shape !== 'cat';
    const WHEEL_FIELDS: Field[] = [
        { key: 'shape', name: 'Made of', group: GROUP, kind: 'select', options: () => [{ value: 'petals', text: 'Petals' }, { value: 'strokes', text: 'Strokes' }, { value: 'dots', text: 'Dots' }, { value: 'cat', text: 'Cat' }] },
        range('count', 'How many', { when: isMade }),
        range('width', 'Thickness', { unit: '%', when: isMade }),
        range('length', 'Length', { unit: '%', when: (it) => isMade(it) && it.shape !== 'dots' }),
        range('tail', 'Trail', { unit: '%', when: (it) => isMade(it) && !it.isFilling }),
        range('speed', 'One turn', { unit: 'sec', step: .1, when: (it) => !isMade(it) || !it.isFilling }),
        { key: 'isFilling', name: 'It fills up while the game loads', group: GROUP },
    ];
    const wheel = $derived<Item>(wheelIn(config));
    /** The cat comes with its fur, unless the author has chosen colors. */
    function writeWheel(values: Item) {
        const next = { ...wheel, ...values }, plain = LOADERS.find(({ id }) => id === 'wheel')!.colors;
        const [before, after] = [wheel.shape, next.shape].map((shape) => shape === 'cat' ? CAT_COLORS : plain);
        const isUntouched = before !== after && (Object.keys(before) as (keyof LoaderColors)[]).every((key) => now.colors[key] === before[key]);
        write({ ...isUntouched ? colorsOf({ ...now.loader!, colors: after }) : {}, loadingWheel: next });
    }
    const FILLS: Field[] = [{ key: 'loadingArtFills', name: 'It fills up while the game loads', group: GROUP }];
    const ICON: Field[] = [{ key: 'favicon', name: 'Icon', group: GROUP, kind: 'picture', help: 'Square, 32 × 32 is enough.' }];
    const PACKING: Field[] = [
        { key: 'useSeparateImages', name: 'Pictures as files of their own', group: GROUP, help: 'The game opens much sooner.', also: (isOn) => isOn ? { useLocalViewer: false } : {} },
        { key: 'useLocalViewer', name: 'Opens without the internet', group: GROUP, help: 'The game is inside the page: it can be played from a folder.', also: (isOn) => isOn ? { useSeparateImages: false } : {} },
    ];

    /** What the author has chosen stays; what came with the style before goes with it. Colors only all together. */
    function take(loader: Loader) {
        flush();
        const before: Item = now.loader ? { ...fieldsOf(now.loader), ...isCat() ? colorsOf({ ...now.loader, colors: CAT_COLORS }) : {} } : {}, next: Item = fieldsOf(loader);
        const isColor = (key: string) => /Color$|Shadow$/.test(key), hasColors = Object.keys(before).some((key) => isColor(key) && filled[key] !== before[key]);
        const values: Item = {};
        for (const key in next) if (key === 'loadingStyle' || (isColor(key) ? !hasColors : !now.loader || filled[key] === before[key])) values[key] = next[key];
        write(values);
        play();
    }
    const isCat = () => now.loader?.id === 'wheel' && wheel.shape === 'cat';
    const colorsOf = (loader: Loader): Item => ({ ...Object.fromEntries(Object.entries(fieldsOf(loader)).filter(([key]) => /Color$|Shadow$/.test(key))), loadingBgColor2: undefined });
    function likeGame() {
        const { page, accent, border, title, rowTitle } = readPalette(app.styling);
        write({ loadingBgColor: page, loadingBgColor2: undefined, loadingCircleColor: readable(accent, [page], 3), loadingTrackColor: readable(border, [page], 1.4), loadingTextColor: readable(rowTitle ?? title, [page]), loadingTextShadow: accent });
    }

    const asURL = (file: Blob) => new Promise<string>((done, fail) => { const reader = new FileReader(); reader.onload = () => done(reader.result as string); reader.onerror = () => fail(reader.error); reader.readAsDataURL(file); });
    /** The screen has to be there before the game: large photos get smaller, what moves or is drawn stays as it is. */
    const light = (file: File, most: number) => /gif|svg|webp|apng|avif/.test(file.type) ? asURL(file) : shrink(file, most).catch(() => asURL(file));
    async function takeBack(file?: File) { if (file) write({ loadingBack: PICTURE, loadingBgImage: await light(file, 1920) }); }
    async function takeArt(file?: File) {
        if (!file) return;
        flush();
        if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) write({ loadingArt: await file.text(), loadingArtImage: undefined });
        else write({ loadingArtImage: await light(file, 1000), loadingArt: undefined });
        play();
    }
    const ofGame = $derived(app.rows.map((row) => row.image || row.objects.find(({ image }) => image)?.image).find(Boolean));

    function asCode() {
        flush();
        const { id, art, css } = now.loader!, rename = (code: string) => code.split(`.loader-${id}`).join('.loader-own');
        write({ loadingStyle: OWN.id, loadingArtImage: undefined, loadingArt: art.replace(/></g, '>\n<'), loadingCss: [rename(css), config.loadingCss].filter(Boolean).join('\n') });
    }
    const PLACEHOLDER = '.loader-text { letter-spacing:.1em; }\n.loader-count { display:none; }';
    const TASK = `Make a loading screen for my interactive story. Answer with one code block: an <svg viewBox="0 0 200 200"> followed by a <style>. Nothing else.
Rules:
- No scripts, no links to other sites; animation only with CSS @keyframes, transform and opacity where possible.
- The CSS variable --part goes from 0 to 1 while the game loads. Something in the drawing has to follow it, for example stroke-dashoffset:calc(1 - var(--part)) on a path with pathLength="1", or transform:scaleX(var(--part)).
- Colors come from variables: --circle (what is loaded), --track (what is not yet), --color (words), --shadow (glow), --bg (page).
- The words and the number stand under the drawing by themselves: leave them out.
- Give your classes and keyframes names that begin with "my-".
What I want to see: `;
    let isCopied = $state(false);
    async function copyTask() {
        await navigator.clipboard.writeText(`${TASK}\nThe game is called “${tabTitle()}”.`);
        isCopied = true;
        setTimeout(() => isCopied = false, 2000);
    }

    // A game that comes in three seconds.
    const LONG = 3000;
    let part = $state(1), isWhole = $state(false), frame = 0;
    function play(whole = false) {
        isWhole = whole;
        cancelAnimationFrame(frame);
        const start = performance.now(), step = (time: number) => {
            part = Math.min(1, Math.max(0, (time - start) / LONG));
            if (part < 1) frame = requestAnimationFrame(step);
            else if (isWhole) setTimeout(() => isWhole = false, 900);
        };
        frame = requestAnimationFrame(step);
    }
    play();
    onDestroy(() => { cancelAnimationFrame(frame); flush(); });
</script>

<style>
    * { box-sizing:border-box; }
    .all { padding:0 16px 40px; font:14px/1.4 system-ui; }
    button { border:0; color:inherit; font:inherit; cursor:pointer; }
    .stage { position:relative; height:216px; border-radius:10px; overflow:hidden; background:#151515; }
    .far { width:150%; height:150%; transform:scale(.6667); transform-origin:0 0; }
    :is(.stage, .whole) > button { position:absolute; inset:0; width:100%; height:100%; background:transparent; }
    .whole { position:fixed; z-index:200; inset:0; background:#151515; }
    .under { display:flex; gap:8px; margin:8px 0 14px; }
    .under > * { flex:1; min-height:36px; padding:0 8px; border-radius:8px; background:#85889430; }
    :is(.under > *, .wide):hover { background:#85889450; }
    .file { display:grid; place-items:center; text-align:center; cursor:pointer; }
    .file input { display:none; }
    .wide { width:100%; min-height:38px; margin-top:8px; border-radius:9px; background:#85889430; }
    .styles { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; }
    .styles button { padding:4px 4px 6px; border-radius:10px; background:transparent; font-size:13px; }
    .styles button:hover { background:#85889430; }
    .styles button[aria-pressed=true] { background:var(--action); color:#fff; }
    .thumb { position:relative; display:block; height:82px; margin-bottom:5px; border-radius:7px; overflow:hidden; background:var(--bg); }
    .thumb :global(.loader) { --size:64px; --title:38px; }
    .thumb :global(.loader-dots) { --size:124px; }
    .thumb :global(.loader > :not(.loader-art, .loader-text:not(:empty))) { display:none; }
    .thumb:not(.big) :global(.loader-text) { display:none; }
    .thumb.big :global(.loader-text) { margin:0; }
    .thumb :global(.loader *) { animation-play-state:paused !important; }
    .styles button:is(:hover, :focus-visible) .thumb :global(.loader *) { animation-play-state:running !important; }
    .code { display:grid; place-items:center; background:var(--input); color:var(--ink); font:600 22px ui-monospace, monospace; }
    .backs { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:10px; }
    .backs button { height:46px; border-radius:8px; box-shadow:inset 0 0 0 1px #8886; }
    .backs button[aria-pressed=true] { outline:3px solid var(--action); outline-offset:1px; }
    .photo { display:grid; place-items:center; background:var(--input) center / cover; }
    svg { width:22px; height:22px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    h4 { margin:24px 0 8px; font:600 15px system-ui; }
    p { margin:6px 0 10px; font-size:12.5px; opacity:.75; }
    code { font-size:12px; color:inherit; }
    textarea { width:100%; padding:9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:12.5px/1.5 ui-monospace, monospace; tab-size:2; }
    .name { display:grid; grid-template-columns:128px minmax(0, 1fr); align-items:center; gap:10px; }
    .name input { width:100%; min-height:34px; padding:0 9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .name input::placeholder { color:inherit; opacity:.6; }
    summary { padding:12px 0; font-weight:600; cursor:pointer; }
    summary b { margin-left:8px; padding:0 8px; border-radius:10px; background:var(--action); color:#fff; font-size:12px; }
    details { margin-top:14px; border-top:1px solid #8883; }
    @media (min-width:651px) and (min-height:700px) { .stage { position:sticky; z-index:1; top:0; box-shadow:0 6px 14px -6px #0006; } }
    @media (max-width:650px) { .name input { min-height:42px; font-size:16px; } textarea { font-size:16px; } .under > * { min-height:42px; } }
</style>
