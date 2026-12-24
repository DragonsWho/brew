<div bind:clientWidth={width} bind:this={thisDiv} class="ab-0{app.styling.isBackgroundOverlay ? ' bg-overlay' : ''}" style={pageStyle(topPointBar)}>
    <div class="fadeOverlay" style={fadeStyle()}></div>
    {#if isAlive(app.scene)}<SceneLayers scene={app.scene!} isPage /><SceneLayers scene={app.scene!} isPage front />{/if}
    {@render menuBar?.(thisDiv, topPointBar)}
    <div class="s-main" style={app.showMusicPlayer ? 'padding-top: 32px;' : ''}>
        {#if app.showMusicPlayer}
            <MusicBar />
        {/if}
        {#if pointBarIsOn()}
            <PointBar place="viewer" isPlay position={pointBarPosition} bind:isTop={topPointBar} />
        {/if}
        <div class="container-fluid p-0">
            <div bind:this={mainDiv} class="row gx-0">
                {#each app.rows as row}
                    <div class={rowWidthClass(row, $winWidth)}>
                        <AppRow row={row} windowWidth={width} mainDiv={mainDiv} />
                    </div>
                {/each}
            </div>
        </div>
    </div>
</div>
<PlayDialogs />
<Tooltip />

<script lang="ts">
    import SceneLayers from '../shared/SceneLayers.svelte';
    import { isAlive } from '../store/layout/scene';
    import type { Snippet } from 'svelte';
    import Tooltip from '$core/custom/tooltip/index';
    import { app, winWidth } from '$core/store/state/app.svelte';
    import MusicBar from '$core/shared/MusicBar.svelte';
    import PointBar from '$core/shared/PointBar.svelte';
    import PlayDialogs from '$core/shared/PlayDialogs.svelte';
    import { fadeStyle, pageStyle, pointBarIsOn, rowWidthClass } from '$core/shared/page-style';
	import AppRow from '$core/viewer/AppRow.svelte';

    // Editor fills this with its top bar (back / download image / load project); the viewer has none.
    let { menuBar }: { menuBar?: Snippet<[HTMLDivElement | undefined, boolean]> } = $props();

    let topPointBar = $state(false);
    let pointBarPosition = $derived(topPointBar ? app.showMusicPlayer ? 'top: 32px;' : 'top: 0;' : 'bottom: 0;');
    let width = $state(0);
    let thisDiv = $state<HTMLDivElement>();
    let mainDiv = $state<HTMLDivElement>();
</script>