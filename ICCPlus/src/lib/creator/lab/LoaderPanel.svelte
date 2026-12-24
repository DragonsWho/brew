<!-- What the player sees before the game: the loading screen (core/loader), the tab of the browser, and how the page is packed. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && isWhole) { e.preventDefault(); isWhole = false; } }} />
<svelte:element this={'style'}>{LOADER_BASE + LOADERS.map(({ css }) => css).join('\n')}</svelte:element>
<SideDrawer title="Loading screen and tab" isOver width={384} onback={onclose} {onclose}>
    <div class="all">
        <button class="stage" title="See it on the whole page" aria-label="See it on the whole page" style="{loaderVars(now)}{image}" onclick={() => play(true)}>{@render screen(now)}</button>
        <div class="under"><button onclick={() => play()}>Again</button><button onclick={() => play(true)}>On the whole page</button></div>

        <div class="styles" role="group" aria-label="Loading screens">
            {#each LOADERS as loader (loader.id)}
                <button aria-pressed={now.loader?.id === loader.id} title={t(loader.what)} onclick={() => take(loader)}>
                    <span class="thumb" aria-hidden="true" class:big={!loader.art} style="{loaderVars(loader)}"><span class={loaderClass(loader, 'ind0')} style="--part:.68">{@html loaderHtml(loader, loader.art ? '' : 'Aa')}</span></span>{t(loader.name)}
                </button>
            {/each}
            <button aria-pressed={!now.loader} title={t('The one of ICC Plus 2')} onclick={() => take()}><span class="thumb" aria-hidden="true" style:--bg={STOCK_RING.loadingBgColor}><i class="ring" style:--track={STOCK_RING.loadingTrackColor} style:--circle={STOCK_RING.loadingCircleColor}></i></span>Ring</button>
        </div>

        <div class="under"><button onclick={likeGame}>Colors of the game</button>{#if now.loader}<button onclick={() => write({ ...fieldsOf(now.loader!), loadingBgImage: '' })}>Colors of the style</button>{/if}</div>
        <Fields of={shown} fields={FIELDS} flat {write} />

        <h4>Tab of the browser</h4>
        <label class="name">Title<input value={hasOwnTitle(app.viewerConfig.title) ? app.viewerConfig.title : ''} placeholder={tabTitle()} oninput={(e) => app.viewerConfig.title = e.currentTarget.value.trim() ? e.currentTarget.value : STOCK_TITLE} /></label>
        <p>Search engines show it, too. Left empty, it is the first heading of the game.</p>
        <Fields of={app.viewerConfig} fields={ICON} flat />

        <details>
            <summary>How the page is packed</summary>
            <Fields of={app.viewerConfig} fields={PACKING} flat />
        </details>
    </div>
</SideDrawer>
{#if isWhole}
    <button class="whole veil" aria-label="Close" style="{loaderVars(now)}{image}" onclick={() => isWhole = false}>{@render screen(now)}</button>
{/if}

{#snippet screen({ loader, text, type }: GameLoader)}
    {#if loader}<span class={loaderClass(loader, type)} style:--part={part}>{@html loaderHtml(loader, DOMPurify.sanitize(text), counted(type))}</span>
    {:else}<span class="ring"><b></b>{text}<br />{counted(type)}</span>{/if}
{/snippet}

<script lang="ts">
    import { onDestroy } from 'svelte';
    import DOMPurify from 'dompurify';
    import { app } from '$core/store/state/app.svelte';
    import { fieldsOf, hasOwnTitle, loaderOf, STOCK_RING, STOCK_TITLE, type GameLoader } from '$core/loader/config';
    import { loadedText } from '$core/loader/progress';
    import { LOADER_BASE, loaderClass, loaderHtml, LOADERS, loaderVars, RING, type Loader } from '$core/loader/styles';
    import { readable } from '$lib/store/editor/color';
    import { tabTitle } from '$lib/store/editor/drafts.svelte';
    import { readPalette } from '$lib/store/editor/palette';
    import { textFonts } from '$lib/store/editor/state.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import Fields from './Fields.svelte';
    import type { Field, Item } from './fields';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
    const now = $derived(loaderOf(app.viewerConfig, tabTitle()));
    const image = $derived(now.image ? `background-image:url("${now.image}");` : '');
    /** The fields as they count: a game nobody has touched holds those of ICC and shows ours. */
    const filled = $derived<Item>({
        loadingStyle: now.loader?.id ?? RING, loadingType: now.type, loadingBgImage: now.image, loadingBgColor: now.colors.bg, loadingTrackColor: now.colors.track,
        loadingCircleColor: now.colors.circle, loadingTextColor: now.colors.color, loadingTextShadow: now.colors.shadow, loadingTextFont: now.font,
    });
    const shown = $derived<Item>({ ...filled, loadingText: app.viewerConfig.loadingText });
    const write = (values: Item) => Object.assign(app.viewerConfig, filled, values);

    const GROUP = 'Loading screen';
    const FIELDS: Field[] = [
        { key: 'loadingText', name: 'Words', group: GROUP, kind: 'text' },
        { key: 'loadingType', name: 'Shows', group: GROUP, kind: 'select', options: () => [{ value: 'ind2', text: 'Percent' }, { value: 'ind1', text: 'Megabytes' }, { value: 'ind3', text: 'Megabytes of all' }, ...now.loader ? [{ value: 'ind0', text: 'No number' }] : []] },
        { key: 'loadingTextFont', name: 'Font', group: GROUP, kind: 'select', options: () => textFonts.map((font) => ({ value: font, text: font })) },
        { key: 'loadingBgColor', name: 'Background', group: GROUP, kind: 'color' },
        { key: 'loadingCircleColor', name: 'What is loaded', group: GROUP, kind: 'color' },
        { key: 'loadingTrackColor', name: 'What is not yet', group: GROUP, kind: 'color' },
        { key: 'loadingTextColor', name: 'Color of the words', group: GROUP, kind: 'color' },
        { key: 'loadingTextShadow', name: 'Glow', group: GROUP, kind: 'color' },
        { key: 'loadingBgImage', name: 'Picture behind it', group: GROUP, kind: 'picture', help: 'A small one: a large picture is not there before the game is.' },
    ];
    const ICON: Field[] = [{ key: 'favicon', name: 'Icon', group: GROUP, kind: 'picture', help: 'Square, 32 × 32 is enough.' }];
    const PACKING: Field[] = [
        { key: 'useSeparateImages', name: 'Pictures as files of their own', group: GROUP, help: 'The game opens much sooner.', also: (isOn) => isOn ? { useLocalViewer: false } : {} },
        { key: 'useLocalViewer', name: 'Opens without the internet', group: GROUP, help: 'The game is inside the page: it can be played from a folder.', also: (isOn) => isOn ? { useSeparateImages: false } : {} },
    ];

    /** Colors the author has chosen stay, those of the style before go with it. */
    function take(loader?: Loader) {
        const ring = { loadingStyle: RING, ...STOCK_RING, loadingText: app.viewerConfig.loadingText, loadingBgImage: now.image };
        const own = now.loader ? fieldsOf(now.loader) : ring;
        const isOwn = Object.entries(own).some(([key, value]) => key.endsWith('Color') && filled[key] !== value);
        const next: Item = loader ? fieldsOf(loader) : { ...ring, loadingType: now.type };
        write(isOwn ? { loadingStyle: next.loadingStyle } : next);
        if (!loader && app.viewerConfig.loadingType === 'ind0') app.viewerConfig.loadingType = 'ind2';
        play();
    }
    function likeGame() {
        const { page, accent, border, title, rowTitle } = readPalette(app.styling);
        write({ loadingBgColor: page, loadingCircleColor: readable(accent, [page], 3), loadingTrackColor: readable(border, [page], 1.4), loadingTextColor: readable(rowTitle ?? title, [page]), loadingTextShadow: accent });
    }

    // A game of 12 MB that comes in three seconds.
    const ALL = 12.4e6, LONG = 3000;
    let part = $state(1), isWhole = $state(false), frame = 0;
    const counted = (type: string) => type === 'ind2' ? `${Math.round(part * 100)} %` : loadedText(type, part * ALL, ALL);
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
    onDestroy(() => cancelAnimationFrame(frame));
</script>

<style>
    * { box-sizing:border-box; }
    .all { padding:0 16px 40px; font:14px/1.4 system-ui; }
    button { border:0; color:inherit; font:inherit; cursor:pointer; }
    .stage, .whole { position:relative; display:block; width:100%; overflow:hidden; background:var(--bg) center / 100% 100%; }
    .stage { height:216px; border-radius:10px; }
    .stage :global(.loader) { --size:118px; --title:30px; }
    .stage :global(.loader-text) { margin-top:10px; font-size:15px; }
    .stage :global(.loader-count) { margin-top:0; font-size:12.5px; }
    .whole { position:fixed; z-index:200; inset:0; height:100%; }
    :is(.stage, .whole) :global(.loader) { transition:none; }
    .under { display:flex; gap:8px; margin:8px 0 14px; }
    .under button { flex:1; min-height:36px; border-radius:8px; background:#85889430; }
    .under button:hover { background:#85889450; }
    .styles { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; }
    .styles button { padding:4px 4px 6px; border-radius:10px; background:transparent; font-size:13px; }
    .styles button:hover { background:#85889430; }
    .styles button[aria-pressed=true] { background:var(--action); color:#fff; }
    .thumb { position:relative; display:block; height:82px; margin-bottom:5px; border-radius:7px; overflow:hidden; background:var(--bg); }
    .thumb :global(.loader) { --size:64px; --title:38px; }
    .thumb :global(.loader-text) { margin:0; }
    .thumb :global(.loader > :not(.loader-art, .loader-text:not(:empty))) { display:none; }
    .thumb:not(.big) :global(.loader-text) { display:none; }
    .thumb :global(.loader *) { animation-play-state:paused !important; }
    .styles button:is(:hover, :focus-visible) .thumb :global(.loader *) { animation-play-state:running !important; }
    .ring { position:absolute; top:50%; left:50%; width:150px; height:150px; display:grid; place-content:center; transform:translate(-50%, -50%); color:var(--color); font:18px/1.5 var(--font); letter-spacing:3px; text-transform:uppercase; text-shadow:0 0 10px var(--shadow); }
    .ring b, i.ring { border:3px solid var(--track); border-top-color:var(--circle); border-right-color:var(--circle); border-radius:50%; }
    .ring b { position:absolute; inset:0; animation:turn 2s linear infinite; }
    i.ring { width:52px; height:52px; transform:translate(-50%, -50%) rotate(20deg); }
    @keyframes turn { to { transform:rotate(1turn); } }
    h4 { margin:24px 0 8px; font:600 15px system-ui; }
    p { margin:6px 0 10px; font-size:12.5px; opacity:.75; }
    .name { display:grid; grid-template-columns:128px minmax(0, 1fr); align-items:center; gap:10px; }
    .name input { width:100%; min-height:34px; padding:0 9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .name input::placeholder { color:inherit; opacity:.6; }
    summary { padding:12px 0; font-weight:600; cursor:pointer; }
    details { margin-top:14px; border-top:1px solid #8883; }
    @media (min-width:651px) and (min-height:700px) { .stage { position:sticky; z-index:1; top:0; box-shadow:0 6px 14px -6px #0006; } }
    @media (max-width:650px) { .name input { min-height:42px; font-size:16px; } .under button { min-height:42px; } }
    @media (prefers-reduced-motion:reduce) { .ring b { animation:none; } }
</style>
