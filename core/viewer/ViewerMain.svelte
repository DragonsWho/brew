<div bind:clientWidth={width} bind:this={thisDiv} class="ab-0{app.styling.isBackgroundOverlay ? ' bg-overlay' : ''}" style={pageStyle()}>
    <div class="fadeOverlay" style={fadeStyle()}></div>
    {#if isAlive(app.scene)}<SceneLayers scene={app.scene!} isPage /><SceneLayers scene={app.scene!} isPage front />{/if}
    {@render menuBar?.(thisDiv, topPointBar)}
    <Drawer bind:open={menuOpen} style="top: 0;" variant="modal">
        <Content class="navigation-drawer">
            <List>
                <Item onSMUIAction={() => menuOpen = false} class="my-0">
                    <Graphic class="mdi mdi-chevron-left" />
                    <Text class="w-100 list-text text-center">Close Menu</Text>
                </Item>
                <Separator class="my-3" />
                <Item onSMUIAction={toggleTheme} class="my-0">
                    <Graphic class="mdi mdi-theme-light-dark" />
                    <Text class="w-100 list-text text-center">Toogle Dark/Light Theme</Text>
                </Item>
                <Item onSMUIAction={() => topPointBar = !topPointBar} class="my-0">
                    <Graphic class="mdi mdi-swap-vertical" />
                    <Text class="w-100 list-text text-center">Top/Bottom Point Bar</Text>
                </Item>
                <Item onSMUIAction={() => {confirmDialog.action = () => cleanActivated(); confirmDialog.context = "Are you sure you want to clear selected choices?<br>This action cannot be undone."; currentDialog = "dlgCommon"; menuOpen = false;}} class="my-0">
                    <Graphic class="mdi mdi-select-off" />
                    <Text class="w-100 list-text text-center">Clear Selected Choices</Text>
                </Item>
                {#if app.enableSearch}
                    <Item onSMUIAction={() => {currentDialog = 'appSearchForm'; menuOpen = false;}} class="my-0">
                        <Graphic class="mdi mdi-magnify" />
                        <Text class="w-100 list-text text-center">Search Choice</Text>
                    </Item>
                {/if}
                {#if app.importedChoicesIsOpen}
                    <Item onSMUIAction={() => {currentDialog = 'appBuildForm'; menuOpen = false;}} class="my-0">
                        <Graphic class="mdi mdi-format-list-checks" />
                        <Text class="w-100 list-text text-center">Open Build Form</Text>
                    </Item>
                    <Item onSMUIAction={() => {currentDialog = 'appSaveLoad'; menuOpen = false;}} class="my-0">
                        <Graphic class="mdi mdi-content-save" />
                        <Text class="w-100 list-text text-center">Save/Load Build</Text>
                    </Item>
                {/if}
                <Item onSMUIAction={() => {currentDialog = 'appGlobalSettings'; menuOpen = false;}} class="my-0">
                    <Graphic class="mdi mdi-cog" />
                    <Text class="w-100 list-text text-center">Settings</Text>
                </Item>
            </List>
        </Content>
    </Drawer>
    <Scrim />
    <div class="s-main" style={app.showMusicPlayer ? 'padding-top: 32px;' : ''}>
        {#if app.showMusicPlayer}
            <MusicBar />
        {/if}
        {#if pointBarIsOn()}
            <PointBar place="viewer" position={pointBarPosition} openBackpack={() => currentDialog = 'dlgBackpack'}>
                {#snippet start(iconStyle)}
                    {#if app.importedChoicesIsOpen}
                        <Wrapper text="L-Click: Open Side Menu<br>R-Click: Open Build Form">
                            <IconButton class="pointbar-icons" onclickcapture={() => menuOpen = true} oncontextmenu={buildContext} aria-label="Open Import Window" style={iconStyle}>
                                <i class="mdi mdi-format-list-checks"></i>
                            </IconButton>
                        </Wrapper>
                    {:else}
                        <IconButton class="pointbar-icons" onclickcapture={() => menuOpen = true} aria-label="Open Import Window" style={iconStyle}>
                            <i class="mdi mdi-format-list-checks"></i>
                        </IconButton>
                    {/if}
                {/snippet}
            </PointBar>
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
{#if currentDialog === 'appSaveLoad'}
    <AppSaveLoad open={currentDialog === 'appSaveLoad'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'dlgBackpack'}
    <DlgBackpack open={currentDialog === 'dlgBackpack'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appGlobalSettings'}
    <AppGlobalSettings open={currentDialog === 'appGlobalSettings'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appBuildForm'}
    <AppBuildForm open={currentDialog === 'appBuildForm'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'dlgCommon'}
    <DlgCommon open={currentDialog === 'dlgCommon'} onclose={() => (currentDialog = 'none')} title={confirmDialog.title} context={confirmDialog.context} closeHandler={(e) => {
        if (e.detail.action === 'accept') {
            confirmDialog.action();
        }
    }}/>
{:else if currentDialog === 'appSearchForm'}
    <AppSearchForm open={currentDialog === 'appSearchForm'} onclose={() => (currentDialog = 'none')} />
{/if}
<PlayDialogs />
<Tooltip />

<script lang="ts">
    import SceneLayers from '../shared/SceneLayers.svelte';
    import { isAlive } from '../store/layout/scene';
    import type { Snippet } from 'svelte';
    import Drawer, { Content, Scrim } from '@smui/drawer';
    import IconButton from '@smui/icon-button';
    import List, { Item, Text, Graphic, Separator } from '@smui/list';
    import Tooltip from '$core/custom/tooltip/index';
    import { app, winWidth } from '$core/store/state/app.svelte';
    import { cleanActivated } from '$core/store/engine/activation';
    import MusicBar from '$core/shared/MusicBar.svelte';
    import PointBar from '$core/shared/PointBar.svelte';
    import PlayDialogs from '$core/shared/PlayDialogs.svelte';
    import { fadeStyle, pageStyle, pointBarIsOn, rowWidthClass } from '$core/shared/page-style';
    import { toggleTheme } from '$core/store/styling/styling';
    import AppBuildForm from '$core/shared/AppBuildForm.svelte';
    import AppGlobalSettings from './AppGlobalSettings.svelte';
    import AppSaveLoad from '$core/viewer/AppSaveLoad.svelte';
    import AppSearchForm from '$core/viewer/AppSearchForm.svelte';
	import AppRow from '$core/viewer/AppRow.svelte';
    import DlgBackpack from '$core/viewer/DlgBackpack.svelte';
    import DlgCommon from '$core/viewer/DlgCommon.svelte';
    import { Wrapper } from '$core/custom/tooltip/index';

    const confirmDialog = {
        action: () => {},
        title: 'Warning',
        context: ''
    };
    
    // Editor fills this with its top bar (back / download image / load project); the viewer has none.
    let { menuBar }: { menuBar?: Snippet<[HTMLDivElement | undefined, boolean]> } = $props();

    let menuOpen = $state(false);
    let topPointBar = $state(false);
    let currentDialog = $state<'none' | 'appSaveLoad' | 'dlgBackpack' | 'appGlobalSettings' | 'appBuildForm' | 'appSearchForm' | 'dlgCommon'>('none');
    let pointBarPosition = $derived(topPointBar ? app.showMusicPlayer ? 'top: 32px;' : 'top: 0;' : 'bottom: 0;');
    let width = $state(0);
    let thisDiv = $state<HTMLDivElement>();
    let mainDiv = $state<HTMLDivElement>();

    function buildContext(e: MouseEvent) {
        const target = e.currentTarget as HTMLElement;
        e.preventDefault();
        target.blur();
        currentDialog = 'appBuildForm';
    }

</script>