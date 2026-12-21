{#if welcome}
    <FirstRow start={startProject} load={() => currentDialog = 'appSaveLoad'} />
{:else}
<div bind:clientWidth={width} class="ab-0{app.styling.isBackgroundOverlay ? ' bg-overlay' : ''}" style={background}>
    <div class="fadeOverlay" style={fadeStyle}></div>
    {#if preview}
        <button class="studio-return" onclick={() => preview = false}>Back to editor</button>
    {:else if studio}
        <StudioNav onpreview={() => preview = true} bind:focus primary={upperMenuCompoenet} secondary={lowerMenuCompoenet} />
        {#if floating && !focus && mainDiv}
            <InsertTools canvas={mainDiv} {insertRow} />
        {/if}
    {:else if useAltMenu.value}
        <TopAppBar style={creatorMenu} variant="fixed">
            <div bind:clientHeight={altMenuHeight}>
                <AppBarRow class="py-0 h-auto align-items-center" style="flex-wrap: wrap;">
                    <div class="col p-1 text-center">
                        <Wrapper text="Return To Menu">
                            <Button onclickcapture={() => currentComponent.value = 'appMain'} variant="unelevated">
                                <BtnIcon class="mdi mdi-chevron-left m-0" />
                            </Button>
                        </Wrapper>
                    </div>
                    {#each upperMenuCompoenet as _undefined, i}
                        <div class="col p-1 text-center">
                            <Wrapper text={upperMenuCompoenet[i].text}>
                                <Button onclickcapture={upperMenuCompoenet[i].action} variant="unelevated">
                                    <BtnIcon class="{upperMenuCompoenet[i].icon} m-0" />
                                </Button>
                            </Wrapper>
                        </div>
                    {/each}
                    {#each lowerMenuCompoenet as _undefined, i}
                        <div class="col p-1 text-center">
                            <Wrapper text={lowerMenuCompoenet[i].text}>
                                <Button onclickcapture={lowerMenuCompoenet[i].action} variant="unelevated">
                                    <BtnIcon class="{lowerMenuCompoenet[i].icon} m-0" />
                                </Button>
                            </Wrapper>
                        </div>
                    {/each}
                </AppBarRow>
            </div>
        </TopAppBar>
    {:else}
        <Drawer class="mdc-drawer--mini">
            <Content class="navigation-drawer">
                <List>
                    <Item onSMUIAction={() => currentComponent.value = "appMain"} class="my-0">
                        <Graphic class="mdi mdi-chevron-left" />
                        <Text class="w-100 list-text text-center">Return To Menu</Text>
                    </Item>
                    <Separator class="my-3" />
                    {#each upperMenuCompoenet as _undefined, i}
                        <Item onSMUIAction={upperMenuCompoenet[i].action} class="my-0">
                            <Graphic class={upperMenuCompoenet[i].icon} />
                            <Text class="w-100 list-text text-center">{upperMenuCompoenet[i].text}</Text>
                        </Item>
                    {/each}
                </List>
                <List>
                    {#each lowerMenuCompoenet as _undefined, i}
                        <Item onSMUIAction={lowerMenuCompoenet[i].action} class="my-0">
                            <Graphic class={lowerMenuCompoenet[i].icon} />
                            <Text class="w-100 list-text text-center">{lowerMenuCompoenet[i].text}</Text>
                        </Item>
                    {/each}
                </List>
            </Content>
        </Drawer>
    {/if}
    <div class="s-main" class:studio-main={studio || preview} class:studio-focus={studio && focus && !preview} style={mainStyle}>
        {#if app.showMusicPlayer}
            <TopAppBar class="music-player" style={bgmBar} variant="fixed" >
                <AppBarRow class="music-player--row">
                    <AppBarSection class="px-2 justify-left">
                        <IconButton class="music-player--button" onclickcapture={handlePlayButton} size="button" aria-label="Play">
                            <i class={bgmVariables.bgmIsPlaying ? 'mdi mdi-pause' : 'mdi mdi-play'}></i>
                        </IconButton>
                        <IconButton class="music-player--button" onclickcapture={handleStopButton} size="button" aria-label="Stop">
                            <i class="mdi mdi-stop"></i>
                        </IconButton>
                        <IconButton class="music-player--button" onclickcapture={handleMuteButton} size="button" aria-label="Mute">
                            <i class={app.isMute ? 'mdi mdi-volume-off' : 'mdi mdi-volume-high'}></i>
                        </IconButton>
                        <div class="px-1 music-player--volume" style="max-width: 104px; width: 100%">
                            <Slider bind:value={curVolume} min={0} max={100} step={1} class="mx-2" onpointerdown={handleVolumebarDown} onpointerup={handleVolumebarUp} disabled={app.isMute} />
                        </div>
                        <div class="ps-1" style="max-width:150px; overflow: hidden;">
                            <span class="scrolling-text">
                                {bgmVariables.bgmTitle}
                            </span>
                        </div>
                        <div class="px-1 col music-player--progress-bar">
                            <Slider bind:value={curBgmTime} min={0} max={bgmVariables.curBgmLength || 1} step={1} class="mx-2" onpointerdown={handlePlaybarDown} onpointerup={handlePlaybarUp} />
                        </div>
                        <div class="text-center" style="width: 180px">
                            {bgmTime}
                        </div>
                    </AppBarSection>
                </AppBarRow>
            </TopAppBar>
        {/if}
        {#if pointBarIsOn}
            <TopAppBar class="pointBar{app.styling.isBarBgOverlay ? ' bg-overlay' : ''}" style={pointBar} color="secondary" variant="fixed" >
                <AppBarRow class="justify-space-around">
                    <AppBarSection class="py-0 justify-center">
                        {#if app.importedChoicesIsOpen}
                            <IconButton class="pointbar-icons" onclickcapture={() => currentDialog = 'appBuildForm'} aria-label="Open Import Window" style={pointBarIcon}>
                                <i class="mdi mdi-format-list-checks"></i>
                            </IconButton>
                        {/if}
                    </AppBarSection>
                    <AppBarSection class="pointbar-center--creator">
                        {#each app.pointTypes as point}
                            {#if checkPointEnable(point)}
                                <div class="py-0 justify-center" style={pointBarText}>
                                    <AppPointBar point={point} />
                                </div>
                            {/if}
                        {/each}
                    </AppBarSection>
                    <AppBarSection class="py-0 justify-center">
                        {#if app.backpack.length > 0 && ((typeof app.hideBackpackBtn === "undefined" || app.hideBackpackBtn === 0) || (app.hideBackpackBtn > 0 && app.hideBackpackBtn === app.btnBackpackIsOn))}
                            <IconButton class="pointbar-icons" onclickcapture={() => currentDialog = 'dlgBackpack'} aria-label="Open Backpack Window" style={pointBarIcon}>
                                <i class="mdi mdi-checkbox-marked-circle-outline"></i>
                            </IconButton>
                        {/if}
                    </AppBarSection>
                </AppBarRow>
            </TopAppBar>
        {/if}
        <div class="container-fluid p-0">
            <div bind:this={mainDiv}  class="row gx-0">
                {#if bCreatorMode && !preview && !app.useToolbarBtn && !floating}
                    <div class="p-2 col-12 studio-insert">
                        <Wrapper text="L: Create New Row<br>R: Paste Row">
                            <button type="button" class="create-box col-12" style="min-height: 100px; font-size: 40px;" onclickcapture={() => insertRow(0)} oncontextmenu={(e: MouseEvent) => pasteAction(e, 0)} aria-label="Create New Row">
                                <i class="mdi mdi-plus-thick"></i>
                            </button>
                        </Wrapper>
                    </div>
                {/if}
                {#each app.rows as row, i (lab('floating-tools') ? row : i)}
                    {@const heading = lab('row-heading') && bCreatorMode && !preview}
                    <div data-place-row={floating ? i : undefined} class:row-folded={heading && folded.has(row)} class:studio-draft={studio && !preview && row.isEditModeOn} id={lab('first-row') || studio ? 'studio-row-' + i : undefined} class={rowWidthClass(row)} class:hidden={app.hideRowMenu && !checkRequirements(row.requireds)}>
                        {#if bCreatorMode && !preview}
                            <div class="p-2 col-12">
                                <Card class="studio-row-head">
                                    <CardContent class="toolbar toolbar--row justify-space-between px-3 py-2">
                                        {#if heading}
                                            {#key row}
                                                <RowHeading {row} number={i+1} movable={floating} />
                                            {/key}
                                        {:else}
                                        {#if floating}<MoveHandle kind="row" number={i+1} />{/if}
                                        <div class="toolbar__title">{#if lab('quiet-tools')}<small>Row {i+1}</small> {/if}{@html (typeof row.debugTitle !== 'undefined' ? row.debugTitle : '') + (row.title !== '' ? ' ' + row.title : '')}</div>
                                        {/if}
                                        <div class="d-row">
                                            {#if lab('quiet-tools')}
                                                <button class="studio-edit" onclick={() => { folded.delete(row); row.isEditModeOn = !row.isEditModeOn; }}>
                                                    <i class="mdi {row.isEditModeOn ? 'mdi-play' : 'mdi-pencil'}"></i>
                                                    {row.isEditModeOn ? 'Preview' : 'Edit row'}
                                                </button>
                                            {:else}
                                            <Wrapper text={row.isEditModeOn ? 'Preview' : 'Edit Row'}>
                                                <IconButton class={row.isEditModeOn ? 'mdi mdi-arrow-left' : 'mdi mdi-wrench'} onclickcapture={() => {folded.delete(row); row.isEditModeOn = !row.isEditModeOn;}} />
                                            </Wrapper>
                                            {/if}
                                            {#if app.useToolbarBtn}
                                                <Wrapper text="L: Insert Row Above<br>R: Paste Row Above">
                                                    <IconButton class="mdi mdi-folder-arrow-up" onclickcapture={() => insertRow(i)} oncontextmenu={(e: MouseEvent) => {
                                                        pasteAction(e, i);
                                                    }} />
                                                </Wrapper>
                                            {/if}
                                            <Wrapper text="Delete Row">
                                                <IconButton class="mdi mdi-delete-forever" onclickcapture={() => {deleteRow(row, i);}} />
                                            </Wrapper>
                                            <Wrapper text="L: Clone Row<br>R: Context Menu">
                                                <IconButton class="mdi mdi-content-copy" onclickcapture={() => {
                                                    cloneRow(row, i);
                                                    if (floating) showPlacement(i + 1);
                                                }} oncontextmenu={(e) => rowContext(e, row, i)} />
                                            </Wrapper>
                                            {#if !floating}
                                                <Wrapper text="Move Row Up">
                                                    <IconButton class="mdi mdi-chevron-up" onclickcapture={() => moveRowUp(i)} />
                                                </Wrapper>
                                                <Wrapper text="Move Row Down">
                                                    <IconButton class="mdi mdi-chevron-down" onclickcapture={() => moveRowDown(i)} />
                                                </Wrapper>
                                            {/if}
                                            {#if heading}
                                                {@const collapsed = folded.has(row)}
                                                <button class="row-fold" aria-expanded={!collapsed}
                                                    aria-label={collapsed ? 'Expand row' : 'Collapse row'}
                                                    title={collapsed ? 'Expand row' : 'Collapse row'}
                                                    onclick={() => collapsed ? folded.delete(row) : folded.add(row)}>
                                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                                                        <path d={collapsed ? 'M3 3h14M5 8l5 5 5-5M3 17h14' : 'M5 2l5 4 5-4M3 10h14M5 18l5-4 5 4'}/>
                                                    </svg>
                                                </button>
                                            {/if}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        {/if}
                        {#if preview}
                            <PlayerRow {row} windowWidth={width} {mainDiv} />
                        {:else}
                            <AppRow {row} {bCreatorMode} windowWidth={width} {mainDiv} />
                        {/if}
                        {#if bCreatorMode && !preview && !app.useToolbarBtn && !floating}
                            <div class="p-2 col-12 studio-insert">
                                <Wrapper text="L: Create New Row<br>R: Paste Row">
                                    <button type="button" class="create-box col-12" style="min-height: 100px; font-size: 40px;" onclickcapture={() => insertRow(i + 1)} oncontextmenu={(e: MouseEvent) => pasteAction(e, i + 1)} aria-label="Create New Row">
                                        <i class="mdi mdi-plus-thick"></i>
                                    </button>
                                </Wrapper>
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>
        </div>
    </div>
</div>
{/if}
{#if currentDialog === 'appFeature'}
    <AppFeature open={currentDialog === 'appFeature'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appDesign'}
    <AppDesign open={currentDialog === 'appDesign'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appSaveLoad'}
    <AppSaveLoad open={currentDialog === 'appSaveLoad'} onclose={() => {
        currentDialog = 'none';
        if (welcome && app.rows.length) currentComponent.value = 'appCyoaCreator';
    }} />
{:else if currentDialog === 'appBuildForm'}
    <AppBuildForm open={currentDialog === 'appBuildForm'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appIdSearch'}
    <AppIdSearch open={currentDialog === 'appIdSearch'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'dlgBackpack'}
    <DlgBackpack open={currentDialog === 'dlgBackpack'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appRowList' && mainDiv}
    <AppRowList open={currentDialog === 'appRowList'} onclose={() => (currentDialog = 'none')} mainDiv={mainDiv} />
{:else if currentDialog === 'appGlobalSettings'}
    <AppGlobalSettings open={currentDialog === 'appGlobalSettings'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appSearchForm'}
    <AppSearchForm open={currentDialog === 'appSearchForm'} onclose={() => (currentDialog = 'none')}>
        {#snippet card(row, choice, index, windowWidth)}
            <AppObject {row} {choice} {index} {windowWidth} isSearch={true} bCreatorMode={true} />
        {/snippet}
    </AppSearchForm>
{/if}
{#if wordDialog.currentDialog === 'dlgCommon' && typeof wordDialog.cFunc !== 'undefined' && typeof wordDialog.context !== 'undefined'}
    <DlgCommon open={wordDialog.currentDialog === 'dlgCommon'} onclose={() => (wordDialog.currentDialog = 'none')} closeHandler={wordDialog.cFunc} title={wordDialog.title} context={wordDialog.context} isWord={wordDialog.isWord} prevText={wordDialog.prevText} isDeselect={wordDialog.isDeselect} isForced={wordDialog.isForced} />
{/if}
{#if imgDialog.currentDialog === 'appImageUpload' && typeof imgDialog.data !== 'undefined' && typeof imgDialog.imgProp !== 'undefined'}
    <ImageUpload open={imgDialog.currentDialog === 'appImageUpload'} onclose={() => (imgDialog.currentDialog = 'none')} imgObject={imgDialog.data} imgProp={imgDialog.imgProp} isDeselect={imgDialog.isDeselect} closeHandler={imgDialog.cFunc} />
{/if}
{#if dlgVariables.currentDialog === 'appPointSettings' && typeof dlgVariables.point !== 'undefined'}
    <AppPointSettings open={dlgVariables.currentDialog === 'appPointSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} currentPoint={dlgVariables.point} />
{:else if dlgVariables.currentDialog === 'appButtonSettings' && typeof dlgVariables.row !== 'undefined'}
    <AppButtonSettings open={dlgVariables.currentDialog === 'appButtonSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} row={dlgVariables.row} />
{:else if dlgVariables.currentDialog === 'appCreateMultipleChoices' && typeof dlgVariables.func !== 'undefined'}
    <AppCreateMultipleChoice open={dlgVariables.currentDialog === 'appCreateMultipleChoices'} onclose={() => (dlgVariables.currentDialog = 'none')} submit={dlgVariables.func} />
{:else if dlgVariables.currentDialog === 'appRequirement' && typeof dlgVariables.data !== 'undefined'}
    <AppRequirement open={dlgVariables.currentDialog === 'appRequirement'} onclose={() => (dlgVariables.currentDialog = 'none')} data={dlgVariables.data} orReq={dlgVariables.isWord} />
{:else if dlgVariables.currentDialog === 'appRowSettings' && typeof dlgVariables.row !== 'undefined'}
    <AppRowSettings open={dlgVariables.currentDialog === 'appRowSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} row={dlgVariables.row} />
{:else if dlgVariables.currentDialog === 'appObjectSettings' && typeof dlgVariables.row !== 'undefined' && typeof dlgVariables.choice !== 'undefined'}
    <AppObjectSettings open={dlgVariables.currentDialog === 'appObjectSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} choice={dlgVariables.choice as Choice} />
{:else if dlgVariables.currentDialog === 'appObjectList' && mainDiv && typeof dlgVariables.row !== 'undefined'}
    <AppObjectList open={dlgVariables.currentDialog === 'appObjectList'} onclose={() => (dlgVariables.currentDialog = 'none')} row={dlgVariables.row} mainDiv={mainDiv} />
{:else if dlgVariables.currentDialog === 'dlgCommon' && typeof dlgVariables.cFunc !== 'undefined' && typeof dlgVariables.context !== 'undefined'}
    <DlgCommon open={dlgVariables.currentDialog === 'dlgCommon'} onclose={() => (dlgVariables.currentDialog = 'none')} closeHandler={dlgVariables.cFunc} title={dlgVariables.title} context={dlgVariables.context} isWord={dlgVariables.isWord} />
{:else if dlgVariables.currentDialog === 'selectDialog' && typeof dlgVariables.choice !== 'undefined' && typeof dlgVariables.func !== 'undefined'}
    <ViewSelectDialog open={dlgVariables.currentDialog === 'selectDialog'} onclose={() => (dlgVariables.currentDialog = 'none')} submit={dlgVariables.func} changeNum={dlgVariables.choice.multipleUseVariable} minVal={dlgVariables.choice.numMultipleTimesMinus} maxVal={dlgVariables.choice.numMultipleTimesPluss} />
{/if}
<Menu bind:this={menu} onSMUIMenuSurfaceClosed={removeAnchor} anchor={false} anchorElement={menuVariables.anchor || undefined} anchorCorner="BOTTOM_RIGHT" style={menuStyle}>
    <List>
        <Item onclickcapture={menuVariables.copy}>
            <Text>Copy</Text>
        </Item>
        <Item onclickcapture={menuVariables.paste}>
            <Text>Paste</Text>
        </Item>
        <Separator style="opacity: .25;" />
        <Item onclickcapture={menuVariables.export}>
            <Text>Export</Text>
        </Item>
        <Item onclickcapture={() => fileInput.click()}>
            <input type="file" accept=".{menuVariables.importType}" bind:this={fileInput} bind:files={valueTypeFiles} onchange={() => importData(valueTypeFiles, menuVariables.importNum, menuVariables.importType, menuVariables.parent)} style="display: none;">
            <Text>Import</Text>
        </Item>
        <Separator style="opacity: .25;" />
        <Item onclickcapture={menuVariables.clear}>
            <Text>Clear</Text>
        </Item>
    </List>
</Menu>
<Tooltip />

<svelte:window onkeydown={escapeMode} />

<script lang="ts">
    import { showPlacement } from './lab/placement-motion';
    import { lab } from './lab/flags.svelte';
    import InsertTools from './lab/InsertTools.svelte';
    import StudioNav from './lab/StudioNav.svelte';
    import FirstRow from './lab/FirstRow.svelte';
    import { addChoice } from '../store/editor/rows';
    import { tick } from 'svelte';

    import PlayerRow from '$core/viewer/AppRow.svelte';

    import MoveHandle from './lab/MoveHandle.svelte';
    import RowHeading from './lab/RowHeading.svelte';
    import { SvelteSet } from 'svelte/reactivity';

    const folded = new SvelteSet<Row>();
    let focus = $state(false);
    let preview = $state(false);
    const welcome = $derived((lab('studio') && currentComponent.value === 'appMain') ||
        (lab('first-row') && !app.rows.length));

    function startProject(example: boolean) {
        currentComponent.value = 'appCyoaCreator';
        if (app.rows.length) return;
        if (lab('studio') && app.styling.backgroundColor === defaultApp.styling.backgroundColor) {
            app.styling.backgroundColor = '#999999FF';
        }
        if (lab('studio') && app.styling.barBackgroundColor === defaultApp.styling.barBackgroundColor) {
            app.styling.barBackgroundColor = '#9DA3AEFF';
        }
        insertRow(-1, example);
    }

    function escapeMode(event: KeyboardEvent) {
        if (event.key !== 'Escape' || currentDialog !== 'none' || document.querySelector('.mdc-dialog--open')) return;
        if (preview) preview = false;
        else focus = false;
    }

    $effect(() => {
        if (!lab('studio')) {
            preview = false;
            focus = false;
        }
    });

    const studio = $derived(lab('studio') && !useAltMenu.value);
    async function insertRow(index: number, example = false) {
        createNewRow(index);
        if (!example && !lab('first-row')) return;
        const position = index < 0 ? app.rows.length - 1 : index;
        const row = app.rows[position];
        if (example) {
            row.title = 'The last dream';
            row.titleText = 'The moon is sinking. Before you wake, you can visit one more place.';
            row.allowedChoices = 1;
            row.objectWidth = 'col-sm-6';
            for (const [title, text] of [['The forest', 'Follow the fireflies into the pines.'], ['The river', 'Board the last ferry before dawn.']]) {
                addChoice(row);
                Object.assign(row.objects[row.objects.length - 1], { title, text, objectWidth: '' });
            }
        }
        row.isEditModeOn = !example;
        if (floating) {
            if (index === -1 && app.rows.length > 1) showPlacement(position);
            return;
        }
        await tick();
        document.getElementById('studio-row-' + position)?.scrollIntoView();
    }

    import { rowContext, cloneRow, createNewRow, pasteAction, deleteRow, moveRowUp, moveRowDown } from '$lib/store/editor/rows';
    import Card, { Content as CardContent } from '@smui/card';
    import Button, { Icon as BtnIcon } from '@smui/button';
    import Drawer, { Content } from '@smui/drawer';
    import List, { Item, Text, Graphic, Separator } from '@smui/list';
    import IconButton from '@smui/icon-button';
    import Menu from '@smui/menu';
    import Slider from '@smui/slider';
    import Tooltip, { Wrapper } from '$core/custom/tooltip/index';
    import TopAppBar, { Row as AppBarRow, Section as AppBarSection } from '@smui/top-app-bar';
    import { app, defaultApp, currentComponent, winWidth } from '$core/store/state/app.svelte';
    import { cleanActivated } from '$core/store/engine/activation';
    import { dlgVariables, wordDialog, imgDialog } from '$core/store/state/ui.svelte';
    import { bgmVariables, musicPlayer } from '$core/store/media/bgm.svelte';
    import { toggleTheme, hexToRgba } from '$core/store/styling/styling';
    import { checkPointEnable, checkRequirements } from '$core/store/engine/requirements';
    import { useAltMenu, menuVariables } from '$lib/store/editor/state.svelte';
    import { removeAnchor } from '$lib/store/editor/ui-misc';
    import { importData } from '$lib/store/editor/import-export';
    import type { Row, Choice } from '$core/store/types';
    import AppBuildForm from '$core/shared/AppBuildForm.svelte';
    import AppDesign from './AppDesign.svelte';
	import AppFeature from './AppFeature.svelte';
    import AppSaveLoad from './AppSaveLoad.svelte';
	import AppRow from './AppRow.svelte';
	import AppObject from './AppObject.svelte';
    import AppPointBar from '$core/shared/AppPointBar.svelte';
    import DlgBackpack from '$core/viewer/DlgBackpack.svelte';
	import ImageUpload from '$core/store/ImageUpload.svelte';
	import AppButtonSettings from './AppButtonSettings.svelte';
	import AppCreateMultipleChoice from './AppCreateMultipleChoice.svelte';
    import AppPointSettings from './Features/AppPointSettings.svelte';
    import AppSearchForm from '$core/viewer/AppSearchForm.svelte';
    import AppRowList from './AppRowList.svelte';
	import AppRequirement from './AppRequirement.svelte';
	import AppRowSettings from './AppRowSettings.svelte';
	import AppObjectSettings from './AppObjectSettings.svelte';
	import AppIdSearch from './Features/AppIdSearch.svelte';
	import AppObjectList from './AppObjectList.svelte';
	import AppGlobalSettings from './AppGlobalSettings.svelte';
    import DlgCommon from '$core/viewer/DlgCommon.svelte';
    import ViewSelectDialog from '$core/shared/ViewSelectDialog.svelte';
	import { get } from 'svelte/store';

    const upperMenuCompoenet = [{
        action: () => {
            insertRow(-1);
        },
        text: 'Create New Row',
        icon: 'mdi mdi-folder-plus'
    }, {
        action: () => {
            currentDialog = 'appRowList';
        },
        text: 'Open Row List',
        icon: 'mdi mdi-format-list-bulleted'
    }, {
        action: () => {
            currentDialog = 'appFeature';
        },
        text: 'Open Features',
        icon: 'mdi mdi-tools'
    }, {
        action: () => {
            currentDialog = 'appDesign';
        },
        text: 'Modify Design',
        icon: 'mdi mdi-pencil'
    }, {
        action: () => {
            currentDialog = 'appSaveLoad';
        },
        text: 'Save/Load Project',
        icon: 'mdi mdi-content-save'
    }];
    const lowerMenuCompoenet = $state([{
        action: () => {
            currentDialog = 'appSearchForm';
        },
        text: 'Search Choice',
        icon: 'mdi mdi-magnify'
    }, {
        action: () => {
            toggleTheme();
        },
        text: 'Toggle Dark/Light Theme',
        icon: 'mdi mdi-theme-light-dark'
    }, {
        action: () => {
            currentDialog = 'appGlobalSettings';
        },
        text: 'Global Settings',
        icon: 'mdi mdi-cog'
    }, {
        action: () => {
            cleanActivated();
        },
        text: 'Clear Selected Choices',
        icon: 'mdi mdi-select-off'
    }, {
        action: () => {
            currentDialog = 'appIdSearch';
        },
        text: 'See ID/Title List',
        icon: 'mdi mdi-clipboard-list'
    }]);
    
    let currentDialog = $state<'none' | 'appFeature' | 'appDesign' | 'appSaveLoad' | 'appBuildForm' | 'appIdSearch' | 'dlgBackpack' | 'appRowList' | 'appGlobalSettings' | 'appSearchForm'>('none');
    let { bCreatorMode }: { bCreatorMode: boolean } = $props();
    const floating = $derived(studio && bCreatorMode && !preview && lab('floating-tools'));
    let pointBarPosition = $state('bottom:0');
    let fadeStyle = $derived(`opacity: ${app.fadeTransitionIsOn ? 1 : 0}; transition: opacity ${app.fadeTransitionTime}s ease-out; background-color: ${hexToRgba(app.fadeTransitionColor)}; pointer-events: ${app.fadeTransitionIsOn ? 'auto' : 'none'}; cursor: ${app.fadeTransitionIsOn ? 'none' : 'auto'};`);
    let width = $state(0);
    let mainDiv = $state<HTMLDivElement>();
    let altMenuHeight = $state(0);
    let menu: Menu;
    let valueTypeFiles: FileList | null = $state(null);
    let fileInput: HTMLInputElement;
    
    
    let pointBarIsOn = $derived(app.pointTypes.length > 0 || app.backpack.length > 0 || app.importedChoicesIsOpen);
    let pointBar = $derived.by(() => {
        const styles: string[] = [];

        if (useAltMenu.value) {
            styles.push(`max-width: 100%;`);
        } else {
            styles.push(`max-width: calc(100% - 56px);`);
        }

        if (app.styling.barBackgroundImage) {
            styles.push(`background-image: url('${app.styling.barBackgroundImage}');`);
        }

        if (app.styling.isBarBgRepeat) {
            styles.push(`background-repeat: repeat;`);
        } else if (app.styling.isBarBgFitIn) {
            styles.push(`background-size: 100% 100%;`);
        }

        if (typeof app.styling.barBackgroundColor !== 'undefined') {
            styles.push(`background-color: ${hexToRgba(app.styling.barBackgroundColor)};`);
        }

        if (typeof app.styling.barMargin !== 'undefined') {
            styles.push(`margin: ${app.styling.barMargin}px;`);
        }

        if (typeof app.styling.barPadding !== 'undefined') {
            styles.push(`padding: ${app.styling.barPadding}px;`)
        }

        styles.push(`${pointBarPosition}`);

        return styles.join(' ');
    });
    let pointBarText = $derived(`color: ${hexToRgba(app.styling.barTextColor)}; margin: ${app.styling.barTextMargin}px; padding: ${app.styling.barTextPadding}px; font-family: '${app.styling.barTextFont}'; font-size: ${app.styling.barTextSize}px`);
    let pointBarIcon = $derived(`color: ${hexToRgba(app.styling.barIconColor)};`);
    let background = $derived.by(() => {
        const styles: string[] = [];;

        if (app.styling.backgroundImage) {
            styles.push(`background-image: url('${app.styling.backgroundImage}');`);
        }
        styles.push(`background-color: ${hexToRgba(app.styling.backgroundColor)};`);
        if (app.styling.isBackgroundRepeat) {
            styles.push(`background-repeat: repeat;`);
        } else if (app.styling.isBackgroundFitIn) {
            styles.push(`background-size: 100% 100%;`);
        } else {
            styles.push(`background-size: cover;`);
        }
        if (pointBarIsOn) {
            styles.push(`padding-bottom: 56px;`);
        }

        if(app.useVW) {
            styles.push(`font-size: 0.835vw;`);
        }
        
        return styles.join(' '); 
    });
    let mainStyle = $derived.by(() => {
        const styles: string[] = [];;

        if (useAltMenu.value) {
            if (altMenuHeight) {
                styles.push(`margin-top: ${altMenuHeight}px;`);
            }
        } else {
            styles.push(`margin-left: 56px;`);
        }

        if (app.showMusicPlayer) {
            styles.push(`padding-top: 32px;`);
        }

        return styles.join(' ');
    });
    let creatorMenu = $derived(app.showMusicPlayer ? 'padding-top: 32px; height: auto;' : 'height: auto;');
    let bgmBar = $derived(useAltMenu.value ? 'max-width: 100vw;' : 'max-width: calc(100vw - 56px);');
    let bgmTime = $derived.by(() => {
        return `${calTime(bgmVariables.curBgmTime)} | ${calTime(bgmVariables.curBgmLength)}`;
    });
    let curBgmTime = $state(0);
    let curVolume = $state(100);
    let isChangingVol = $state(false);
    let menuStyle = $derived.by(() => {
        const anchor = menuVariables.anchor;
        if (anchor && menu) {
            const rect = anchor.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            let xPos = rect.left + window.scrollX;
            let yPos = rect.top + window.scrollY;
            let xPosText = `left: ${xPos}px;`;
            let yPosText = `top: ${yPos}px;`;

            if (rect.left + 120 > viewportWidth) {
                xPos = rect.right + window.scrollX;
                xPosText = `left: ${xPos - 120}px; right: auto;`;
            }

            if (rect.top + 300 > viewportHeight) {
                yPos = rect.bottom + window.scrollY;
                yPosText = `top: ${yPos - 300}px; bottom: auto;`;
            }
            
            return `${xPosText} ${yPosText} height: 290px;`;
        }
        return '';
    });

    $effect(() => {
        if (!bgmVariables.isSeeking) {
            curBgmTime = bgmVariables.curBgmTime;
        }
    });

    $effect(() => {
        if (!isChangingVol) {
            curVolume = app.curVolume;
        }
    });

    $effect(() => {
        if (menuVariables.isOpen) {
            menu.setOpen(true);
        }
    });

    function calTime(num: number) {
        const h = Math.floor(num / 3600);
        const m = Math.floor((num % 3600) / 60);
        const s = Math.floor(num % 60);
        const rm = String(m).padStart(2, '0');
        const rs = String(s).padStart(2, '0');

        return h > 0 ? `${h}:${rm}:${rs}` : `${rm}:${rs}`;
    }

    function rowWidthClass(row: Row) {
        if (!row.width) return 'col-12';
        if ($winWidth > 1280 || app.enableHalfRow) return 'col-6';
        return 'col-12';
    }

    function handlePlayButton() {
        const player = get(musicPlayer);
        if (player) {
            if (bgmVariables.bgmIsPlaying) {
                player.pause();
                bgmVariables.bgmIsPlaying = false;

                if (bgmVariables.bgmPlayInterval !== 0) {
                    clearInterval(bgmVariables.bgmPlayInterval);
                    bgmVariables.bgmPlayInterval = 0;
                }
            } else {
                let bgmTime = 0;
                let checkTime = 0;

                if (bgmVariables.bgmPlayInterval !== 0) {
                    clearInterval(bgmVariables.bgmPlayInterval);
                    bgmVariables.bgmPlayInterval = 0;
                }

                player.play();
                bgmVariables.bgmIsPlaying = true;
                bgmVariables.bgmPlayInterval = window.setInterval(() => {
                    if (!bgmVariables.isSeeking && player.isPlaying()) {
                        const curTime = Math.floor(player.getCurrentTime());

                        if (curTime !== bgmVariables.curBgmTime) {
                            if (bgmTime !== curTime) {
                                bgmVariables.curBgmTime = curTime
                            } else {
                                checkTime++;
                                if (checkTime > bgmVariables.curBgmLength) checkTime = 1;
                                bgmVariables.curBgmTime = checkTime;
                            }
                        } else {
                            bgmTime = curTime;
                            checkTime = curTime + 1;
                            bgmVariables.curBgmTime = checkTime;
                        }
                    }
                }, 1000);
            }
        }
    }

    function handleStopButton() {
        const player = get(musicPlayer);

        if (player && bgmVariables.bgmIsPlaying) {
            player.stop();
            bgmVariables.bgmIsPlaying = false;
            bgmVariables.curBgmTime = 0;
            
            if (bgmVariables.bgmPlayInterval !== 0) {
                clearInterval(bgmVariables.bgmPlayInterval);
                bgmVariables.bgmPlayInterval = 0;
            }
        }
    }

    function handleMuteButton() {
        const player = get(musicPlayer);

        app.isMute = !app.isMute;
        if (player) {
            if (app.isMute) {
                player.mute();
            } else {
                player.unMute();
            }
        }
    }

    function handlePlaybarDown() {
        const player = get(musicPlayer);
        
        if (player && bgmVariables.bgmIsPlaying) {
            bgmVariables.isSeeking = true;
        }
    }

    function handlePlaybarUp() {
        if (bgmVariables.bgmIsPlaying) {
            const player = get(musicPlayer);

            if (player && player.seekTo?.(curBgmTime)) {
                bgmVariables.curBgmTime = curBgmTime;
            }
            bgmVariables.isSeeking = false;
        }
        (document.activeElement as HTMLElement)?.blur();
    }

    function handleVolumebarDown() {
        isChangingVol = true;
    }

    function handleVolumebarUp() {
        const player = get(musicPlayer);

        app.curVolume = curVolume;
        if (player) {
            player.setVolume(curVolume);
        }
        isChangingVol = false;
        (document.activeElement as HTMLElement)?.blur();
    }
</script>