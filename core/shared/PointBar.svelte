<!-- The bar with the points: buttons, points in as many lines as they need, the backpack. Class names are those of ICC Plus: games with a
     style sheet of their own and cyoa.cafe (cheat_shim.js) find it by them. -->
<header class="pointBar mdc-top-app-bar{app.styling.isBarBgOverlay ? ' bg-overlay' : ''}" class:isTop class:isEdited={!!edit} style="{barStyle} {position}" bind:offsetHeight={height}>
    <div class="mdc-top-app-bar__row">
        <section class="mdc-top-app-bar__section">
            {#if isPlay}
                <button class="pointbar-icons" aria-label="Open Import Window" title="Menu" aria-haspopup="menu" style={iconStyle} onclick={() => opened = opened === 'menu' ? '' : 'menu'} oncontextmenu={askedByPage}><Icon name="menu" size={22} /></button>
            {/if}
            {#if app.importedChoicesIsOpen && (isPlay || hasBuilds)}
                <button class="pointbar-icons" aria-label="Builds" title="Builds: save and load" style={iconStyle} onclick={() => opened = 'builds'}><i class="mdi mdi-content-save"></i></button>
            {/if}
        </section>
        <section class="mdc-top-app-bar__section pointbar-center--{place}">
            {#each app.pointTypes as point}
                {#if edit ? edit.isOnBar(point) : checkPointEnable(point)}
                    <div class="point" style={textStyle}>
                        {#if edit}{@render edit.point(point, view)}{:else}{@render view(point)}{/if}
                    </div>
                {/if}
            {/each}
        </section>
        <section class="mdc-top-app-bar__section">
            {@render edit?.end(iconStyle)}
            {#if app.backpack.length > 0 && (!app.hideBackpackBtn || app.hideBackpackBtn === app.btnBackpackIsOn)}
                <button class="pointbar-icons" aria-label="Open Backpack Window" title="Backpack" style={iconStyle} onclick={() => opened = 'backpack'}><Icon name="backpack" size={22} /></button>
            {/if}
        </section>
    </div>
    {#if opened === 'menu'}<PlayMenu bind:isTop onopen={(window) => opened = window} onclose={close} />{/if}
</header>
{#if isPlay && visits.isOffered && visits.last}<GoOn visit={visits.last} bar={isTop ? 0 : height} />{/if}
{#if opened === 'builds'}<Builds onclose={close} />
{:else if opened === 'backpack'}<DlgBackpack onclose={close} />
{:else if opened === 'search'}<AppSearchForm onclose={close} />
{:else if opened === 'settings'}<Settings onclose={close} />{/if}
{#if isAsked}
    <!-- For cyoa.cafe: it brings a build into any ICC game through the import form of the engine, by these words. -->
    <div class="forPage" aria-hidden="true">
        <label>Area To Import<textarea tabindex="-1" bind:value={code}></textarea></label>
        <button tabindex="-1" onclick={() => { isAsked = false; void loadBuild(code); }}>Import Choices</button>
    </div>
{/if}
{#snippet view(point: PointType)}<AppPointBar {point} />{/snippet}

<script module lang="ts">
    /** The editor's own bar: which points are on it, what surrounds each of them, what stands at the end. */
    export type BarEdit = { isOnBar: (point: PointType) => boolean; point: Snippet<[PointType, Snippet<[PointType]>]>; end: Snippet<[string]> };
</script>

<script lang="ts">
    import type { Snippet } from 'svelte';
    import AppPointBar from './AppPointBar.svelte';
    import Icon from '../player/Icon.svelte';
    import Builds from '../player/Builds.svelte';
    import GoOn from '../player/GoOn.svelte';
    import { visits } from '../player/visit.svelte';
    import PlayMenu from '../player/PlayMenu.svelte';
    import Settings from '../player/Settings.svelte';
    import AppSearchForm from '../viewer/AppSearchForm.svelte';
    import DlgBackpack from '../viewer/DlgBackpack.svelte';
    import { app } from '../store/state/app.svelte';
    import { loadBuild } from '../store/engine/exact-build';
    import { checkPointEnable } from '../store/engine/requirements';
    import { hexToRgba } from '../store/styling/styling';
    import type { PointType } from '../store/types';

    let { place, position, isPlay = false, hasBuilds = false, isTop = $bindable(false), edit }: { place: 'viewer' | 'creator'; position: string; /** With everything the player has. */ isPlay?: boolean; hasBuilds?: boolean; isTop?: boolean; edit?: BarEdit } = $props();

    let opened = $state<'' | 'menu' | 'builds' | 'backpack' | 'search' | 'settings'>('');
    const close = () => opened = '';
    let isAsked = $state(false), code = $state('');
    function askedByPage(e: MouseEvent) {
        e.preventDefault();
        if (e.isTrusted) return void (opened = 'builds'); // the right click of ICC Plus
        code = '';
        isAsked = true;
    }

    // The page leaves this much room (page-style.ts).
    let height = $state(0);
    $effect(() => {
        if (height) document.documentElement.style.setProperty('--bar-height', `${height}px`);
        return () => document.documentElement.style.removeProperty('--bar-height');
    });

    const barStyle = $derived.by(() => {
        const s = app.styling;
        return [
            s.barBackgroundImage && `background-image: url('${s.barBackgroundImage}');`,
            s.isBarBgRepeat ? 'background-repeat: repeat;' : s.isBarBgFitIn && 'background-size: 100% 100%;',
            typeof s.barBackgroundColor !== 'undefined' && `background-color: ${hexToRgba(s.barBackgroundColor)};`,
            typeof s.barMargin !== 'undefined' && `margin: ${s.barMargin}px;`,
            typeof s.barPadding !== 'undefined' && `padding: ${s.barPadding}px;`,
        ].filter(Boolean).join(' ');
    });
    const textStyle = $derived(`color: ${hexToRgba(app.styling.barTextColor)}; font-family: '${app.styling.barTextFont}'; font-size: ${app.styling.barTextSize}px;`);
    const iconStyle = $derived(`color: ${hexToRgba(app.styling.barIconColor)};`);
</script>

<style>
    .pointBar { position:fixed; left:0; right:0; z-index:4; display:block; width:auto; height:auto; box-shadow:0 0 16px #0005; }
    .mdc-top-app-bar__row { display:flex; align-items:center; gap:8px; width:100%; height:auto; min-height:48px; padding:2px max(8px,env(safe-area-inset-right,0px)) calc(2px + env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-left,0px)); }
    .isTop .mdc-top-app-bar__row { padding-bottom:2px; }
    section { display:flex; flex:0 0 auto; align-items:center; gap:6px; min-width:0; padding:0; }
    section[class*=pointbar-center] { flex:1 1 0; flex-wrap:wrap; justify-content:center; gap:0 14px; max-height:112px; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; }
    .point :global(span[translate=no]) { font-weight:700; font-variant-numeric:tabular-nums; }
    .pointbar-icons { display:grid; place-items:center; flex:none; width:38px; height:38px; padding:0; border:0; border-radius:9px; background:color-mix(in srgb,currentColor 11%,transparent); font-size:22px; line-height:1; cursor:pointer; transition:background .15s; }
    .isEdited .pointbar-icons { background:none; }
    .pointbar-icons:hover { background:color-mix(in srgb,currentColor 24%,transparent); }
    .pointbar-icons:focus-visible { outline:2px solid currentColor; outline-offset:1px; }
    .forPage { position:fixed; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
    @media (max-width:600px) { section[class*=pointbar-center] { max-height:84px; gap:0 4px; } }
</style>
