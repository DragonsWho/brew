{#if welcome}
    <FirstRow start={startProject} load={() => currentDialog = 'appSaveLoad'} />
{:else}
<div bind:clientWidth={width} class="ab-0{app.styling.isBackgroundOverlay ? ' bg-overlay' : ''}" style={pageStyle()}>
    <div class="fadeOverlay" style={fadeStyle()}></div>
    {#if preview}
        <button class="studio-return" onclick={endPreview}>Back to editor</button>
    {:else if studio}
        {#if nextMenu}
            <ProjectMenu {panel} {show} hasBar={hasBar} onplay={() => startPreview(true)} onnew={() => insertRow(-1)} />
            {#if hasBar}<TopBar {panel} {show} onplay={() => startPreview(true)} />{/if}
        {:else}<StudioNav onpreview={() => startPreview(true)} ontest={lab('test-panel') ? () => currentDialog = 'test' : undefined} primary={upperMenuCompoenet} secondary={lowerMenuCompoenet} />{/if}
        {#if floating && mainDiv && (!paint.on || isOwn())}
            <InsertTools canvas={mainDiv} {insertRow} {panel} {show} onplay={() => startPreview(true)} />
        {/if}
        {#if lab('find-window')}<FindWindow {show} onplay={() => startPreview(true)} onnew={() => insertRow(-1)} />{/if}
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
    {#if bCreatorMode && !preview && lab('quick-prices')}<PriceEditor />{/if}
    {#if barEdit}<PointEditor />{/if}
    {#if floating && mainDiv && lab('page-tools') && !paint.on && !rule.data && !cardPick.open}<RightClick canvas={mainDiv} {insertRow} />{/if}
    {#if floating && rowEdit.open}{#key rowEdit.open}<RowPanel {...rowEdit.open} onclose={() => rowEdit.open = undefined} />{/key}{/if}
    {#if floating && !paint.on && !form.open && lab('test-panel')}
        {#if currentDialog === 'test'}<TestPanel onclose={() => currentDialog = 'none'} onpreview={() => { currentDialog = 'none'; startPreview(false); }} />
        {:else if !nextMenu}<PlayPill onopen={() => { testView.tab = 'play'; currentDialog = 'test'; }} />{/if}
    {/if}
    {#if floating && cardPick.open}<PickCards choice={cardPick.open.choice} key={cardPick.open.key} done={() => { const { row, choice, at } = cardPick.open!; cardEdit.open = { row, choice, at }; cardPick.open = undefined; }} />{/if}
    {#if floating && cardEdit.open}{#key cardEdit.open}<CardPanel {...cardEdit.open} onclose={() => cardEdit.open = undefined} />{/key}{/if}
    {#if floating && !paint.on && !rule.data && !preview && lab('loose-cards')}<LooseCards />{/if}
    {#if floating && !paint.on && !preview && lab('shelf')}<PageKeys />{/if}
    {#if floating && !paint.on && form.open}
        {#if lab('all-settings') || lab('short-window')}<AllSettings {...form.open} onclose={() => form.open = undefined} />{:else}<FormDrawer {...form.open} onclose={() => form.open = undefined} />{/if}
    {/if}
    {#if floating && !paint.on && sceneEdit.open}{#key sceneEdit.open}<ScenePanel {...sceneEdit.open} onclose={() => sceneEdit.open = undefined} />{/key}{/if}
    {#if lab('scroll-map') && studio && !preview && (!paint.on || isOwn()) && mainDiv}<ScrollMap canvas={mainDiv} />{/if}
    {#if paint.on && bCreatorMode && !preview}<Paint />
    {:else if bCreatorMode && !preview && !rule.data && (lab('picture-edges') || lab('picture-frame') || lab('picture-drop'))}<PictureTools />{/if}
    {#if why.open && !writing.now && bCreatorMode && !preview && !rule.data && !paint.on}{#key why.open}<WhyClosed {...why.open} />{/key}{/if}
    {#if bCreatorMode && !preview && lab('living-text')}<TextTools />{#if talk.open}{#key talk.open}<TalkSheet of={talk.open} />{/key}{/if}{/if}
    {#if rule.data && bCreatorMode && !preview}{#key rule.data}<RuleEditor data={rule.data} />{/key}{/if}
    <div class="s-main" class:studio-main={studio || preview} style={mainStyle}>
        {#if app.showMusicPlayer}
            <MusicBar style={useAltMenu.value ? 'max-width: 100vw;' : 'max-width: calc(100vw - 56px);'} />
        {/if}
        {#if pointBarIsOn() || barEdit}
            <PointBar place="creator" position="max-width: {useAltMenu.value ? '100%' : 'calc(100% - 56px)'}; bottom: 0;" openBackpack={() => currentDialog = 'dlgBackpack'} edit={barEdit}>
                {#snippet start(iconStyle)}
                    {#if app.importedChoicesIsOpen && (!studio || preview || !isNarrow() && !isOwn())}
                        <IconButton class="pointbar-icons" onclickcapture={() => currentDialog = 'appBuildForm'} aria-label="Open Import Window" style={iconStyle}>
                            <i class="mdi mdi-format-list-checks"></i>
                        </IconButton>
                    {/if}
                {/snippet}
            </PointBar>
        {/if}
        <div class="container-fluid p-0">
            <div bind:this={mainDiv}  class="row gx-0">
                {#if bCreatorMode && !preview && !app.useToolbarBtn && !floating}
                    <div class="p-2 col-12 studio-insert">
                        <Wrapper text="L: Create New Row<br>R: Paste Row">
                            <button type="button" class="create-box new-row col-12" data-word={t('Add row')} style="min-height: 100px; font-size: 40px;" onclickcapture={() => insertRow(0)} oncontextmenu={(e: MouseEvent) => pasteAction(e, 0)} aria-label="Create New Row">
                                <i class="mdi mdi-plus-thick"></i>
                            </button>
                        </Wrapper>
                    </div>
                {/if}
                {#each app.rows as row, i (lab('floating-tools') ? row : i)}
                    {@const heading = lab('row-heading') && bCreatorMode && !preview}
                    {@const onPage = heading && floating && lab('page-tools') && !row.isEditModeOn}
                    {@const isWaiting = onPage && !checkRequirements(row.requireds)}
                    {@const isClosed = onPage && (folded.has(row) || isWaiting && !peeked.has(row))}
                    <div data-place-row={floating ? i : undefined} class:row-folded={heading && folded.has(row)} class:position-relative={onPage} class:row-form-open={onPage && row.isSimpleEditMode} class:studio-draft={studio && !preview && row.isEditModeOn} id={lab('first-row') || studio ? 'studio-row-' + i : undefined} class={rowWidthClass(row, $winWidth)} class:hidden={app.hideRowMenu && !checkRequirements(row.requireds)}>
                        {#if onPage}
                            <RowTools {row} number={i + 1} {isClosed} onfold={() => isClosed ? unfold(row) : fold(row)} />
                            {#if isClosed}<FoldedRow {row} {isWaiting} onopen={(card) => unfold(row, card === undefined ? undefined : [i, card])} />{/if}
                        {:else if bCreatorMode && !preview}
                            <div class="p-2 col-12">
                                <Card class="studio-row-head">
                                    <CardContent class="toolbar toolbar--row justify-space-between px-3 py-2">
                                        {#if heading}
                                            {#key row}
                                                <RowHeading {row} number={i+1} movable={floating} folded={folded.has(row)} />
                                            {/key}
                                        {:else}
                                        {#if floating}<MoveHandle kind="row" number={i+1} />{/if}
                                        <div class="toolbar__title">{#if lab('quiet-tools')}<small>Row {i+1}</small> {/if}{@html clean(`${row.debugTitle ?? ''}${row.title && ` ${row.title}`}`)}</div>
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
                            <AppRow {row} {bCreatorMode} windowWidth={width} {mainDiv} isPeeked={isWaiting && !isClosed} />
                        {/if}
                        {#if bCreatorMode && !preview && !app.useToolbarBtn && !floating}
                            <div class="p-2 col-12 studio-insert">
                                <Wrapper text="L: Create New Row<br>R: Paste Row">
                                    <button type="button" class="create-box new-row col-12" data-word={t('Add row')} style="min-height: 100px; font-size: 40px;" onclickcapture={() => insertRow(i + 1)} oncontextmenu={(e: MouseEvent) => pasteAction(e, i + 1)} aria-label="Create New Row">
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
{#if currentDialog === 'appFeature' && floating && lab('features-panel')}
    {#if !paint.on && !form.open}<GamePanel onclose={() => currentDialog = 'none'} />{/if}
{:else if currentDialog === 'appFeature'}
    <AppFeature open={currentDialog === 'appFeature'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'arrange'}
    {#if !paint.on && !form.open}<Arrange onclose={() => currentDialog = 'none'} />{/if}
{:else if currentDialog === 'shelf'}
    {#if !paint.on && !form.open}<Shelf onclose={() => currentDialog = 'none'} />{/if}
{:else if currentDialog === 'appDesign'}
    <AppDesign open={currentDialog === 'appDesign'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appSaveLoad' && saveWindow}
    {#if !paint.on && !form.open}<SaveWindow onclose={saveClosed} />{/if}
{:else if currentDialog === 'appSaveLoad'}
    <AppSaveLoad open={currentDialog === 'appSaveLoad'} onclose={saveClosed} />
{:else if currentDialog === 'appBuildForm'}
    <AppBuildForm open={currentDialog === 'appBuildForm'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appIdSearch'}
    <AppIdSearch open={currentDialog === 'appIdSearch'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'dlgBackpack'}
    <DlgBackpack open={currentDialog === 'dlgBackpack'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appRowList' && mainDiv}
    <AppRowList open={currentDialog === 'appRowList'} onclose={() => (currentDialog = 'none')} mainDiv={mainDiv} />
{:else if currentDialog === 'appGlobalSettings' && floating && lab('settings-panel')}
    {#if !paint.on && !form.open}<SettingsPanel onclose={() => currentDialog = 'none'} />{/if}
{:else if currentDialog === 'appGlobalSettings'}
    <AppGlobalSettings open={currentDialog === 'appGlobalSettings'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appSearchForm'}
    <AppSearchForm open={currentDialog === 'appSearchForm'} onclose={() => (currentDialog = 'none')}>
        {#snippet card(row, choice, index, windowWidth)}
            <AppObject {row} {choice} {index} {windowWidth} isSearch={true} bCreatorMode={true} />
        {/snippet}
    </AppSearchForm>
{/if}
<PlayDialogs />
{#if dlgVariables.currentDialog === 'appPointSettings' && typeof dlgVariables.point !== 'undefined'}
    <AppPointSettings open={dlgVariables.currentDialog === 'appPointSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} currentPoint={dlgVariables.point} />
{:else if dlgVariables.currentDialog === 'appButtonSettings' && typeof dlgVariables.row !== 'undefined'}
    <AppButtonSettings open={dlgVariables.currentDialog === 'appButtonSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} row={dlgVariables.row} />
{:else if dlgVariables.currentDialog === 'appCreateMultipleChoices' && typeof dlgVariables.func !== 'undefined'}
    <AppCreateMultipleChoice open={dlgVariables.currentDialog === 'appCreateMultipleChoices'} onclose={() => (dlgVariables.currentDialog = 'none')} submit={dlgVariables.func} />
{:else if (dlgVariables.currentDialog === 'appRequirement' || dlgVariables.currentDialog === 'appRequirement-all') && typeof dlgVariables.data !== 'undefined'}
    <AppRequirement open={true} onclose={() => (dlgVariables.currentDialog = 'none')} data={dlgVariables.data} orReq={dlgVariables.isWord} />
{:else if dlgVariables.currentDialog === 'appRowSettings' && typeof dlgVariables.row !== 'undefined'}
    <AppRowSettings open={dlgVariables.currentDialog === 'appRowSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} row={dlgVariables.row} />
{:else if dlgVariables.currentDialog === 'appObjectSettings' && typeof dlgVariables.row !== 'undefined' && typeof dlgVariables.choice !== 'undefined'}
    <AppObjectSettings open={dlgVariables.currentDialog === 'appObjectSettings'} onclose={() => (dlgVariables.currentDialog = 'none')} choice={dlgVariables.choice as Choice} />
{:else if dlgVariables.currentDialog === 'appObjectList' && mainDiv && typeof dlgVariables.row !== 'undefined'}
    <AppObjectList open={dlgVariables.currentDialog === 'appObjectList'} onclose={() => (dlgVariables.currentDialog = 'none')} row={dlgVariables.row} mainDiv={mainDiv} />
{/if}
<Menu bind:this={menu} onSMUIMenuSurfaceClosed={removeAnchor} anchor={false} anchorElement={menuVariables.anchor || undefined} anchorCorner="BOTTOM_RIGHT" style={menuStyle}>
    <List>
        <Item onclickcapture={menuVariables.copy}>
            <Text>Copy</Text>
        </Item>
        <Item onclickcapture={menuVariables.paste}>
            <Text>Paste</Text>
        </Item>
        {#if menuVariables.importType}
        <Separator style="opacity: .25;" />
        <Item onclickcapture={menuVariables.export}>
            <Text>Export</Text>
        </Item>
        <Item onclickcapture={() => fileInput.click()}>
            <input type="file" accept=".{menuVariables.importType}" bind:this={fileInput} bind:files={valueTypeFiles} onchange={() => importData(valueTypeFiles, menuVariables.importNum, menuVariables.importType, menuVariables.parent)} style="display: none;">
            <Text>Import</Text>
        </Item>
        {/if}
        <Separator style="opacity: .25;" />
        <Item onclickcapture={menuVariables.clear}>
            <Text>Clear</Text>
        </Item>
    </List>
</Menu>
<Tooltip />

<svelte:window onkeydown={escapeMode} onstorage={receive} />

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { clean } from '$core/store/text/html';
    import { showPlacement } from './lab/placement-motion';
    import { lab, labEnabled } from './lab/flags.svelte';
    import InsertTools from './lab/InsertTools.svelte';
    import { isNarrow, isTouch, watchKeyboard } from './lab/phone.svelte';
    import PlayPill from './lab/PlayPill.svelte';
    import TestPanel, { view as testView } from './lab/TestPanel.svelte';
    import { clearPlay, loadPlay, whole } from '$lib/store/editor/test-play.svelte';
    import PickCards from './lab/PickCards.svelte';
    import PriceEditor from './lab/PriceEditor.svelte';
    import PointEditor from './lab/PointEditor.svelte';
    import RuleEditor from './lab/RuleEditor.svelte';
    import { rule, takeOver, why } from './lab/rule.svelte';
    import TalkSheet from './lab/TalkSheet.svelte';
    import TextTools from './lab/TextTools.svelte';
    import { talk, watchRules, writing } from './lab/writing.svelte';
    import WhyClosed from './lab/WhyClosed.svelte';
    import Paint from './lab/Paint.svelte';
    import LooseCards from './lab/LooseCards.svelte';
    import { gameCss } from '$lib/store/editor/game-css';
    import { applyCustomCSS } from '$core/store/styling/styling';
    import ScrollMap from './lab/ScrollMap.svelte';
    import PictureTools from './lab/PictureTools.svelte';
    import { paint } from './lab/paint.svelte';
    import { buildDemo } from './lab/demo';
    import { PLAIN, styleOf, type Look } from './lab/looks';
    import { useFonts } from '$lib/store/editor/fonts';
    import { receive } from '$lib/store/editor/shared-clip';
    import * as barPoints from './lab/BarPoints.svelte';
    import Arrange from './lab/Arrange.svelte';
    import Shelf from './lab/Shelf.svelte';
    import PageKeys from './lab/PageKeys.svelte';
    import { watchShelf } from '$lib/store/editor/shelf.svelte';
    import FindWindow from './lab/FindWindow.svelte';
    import { isOwn } from './lab/bar.svelte';
    import ProjectMenu from './lab/ProjectMenu.svelte';
    import { shell, type Panel } from './lab/shell.svelte';
    import StudioNav from './lab/StudioNav.svelte';
    import TopBar from './lab/TopBar.svelte';
    import FirstRow from './lab/FirstRow.svelte';
    import { addChoice } from '../store/editor/rows';
    import { tick, untrack } from 'svelte';

    import PlayerRow from '$core/viewer/AppRow.svelte';

    import MoveHandle from './lab/MoveHandle.svelte';
    import RowHeading from './lab/RowHeading.svelte';
    import RightClick from './lab/RightClick.svelte';
    import RowTools from './lab/RowTools.svelte';
    import FoldedRow from './lab/FoldedRow.svelte';
    import RowPanel from './lab/RowPanel.svelte';
    import ScenePanel from './lab/ScenePanel.svelte';
    import { closeGoneScene, sceneEdit } from './lab/scene.svelte';
    import CardPanel from './lab/CardPanel.svelte';
    import AllSettings from './lab/AllSettings.svelte';
    import FormDrawer from './lab/FormDrawer.svelte';
    import SettingsPanel from './lab/SettingsPanel.svelte';
    import GamePanel from './lab/GamePanel.svelte';
    import SaveWindow from './lab/SaveWindow.svelte';
    import { watchAccount } from '$lib/store/editor/account.svelte';
    import { forgetSteps, watchHistory } from '$lib/store/editor/history.svelte';
    import { watchDrafts } from '$lib/store/editor/drafts.svelte';
    import { cardEdit, cardPick, closeGone, form, rowEdit } from './lab/price.svelte';
    import { SvelteSet } from 'svelte/reactivity';

    const folded = new SvelteSet<Row>();
    /** Rows that wait for their requirements and are looked at all the same. */
    const peeked = new SvelteSet<Row>();
    function fold(row: Row) {
        peeked.delete(row);
        folded.add(row);
    }
    function unfold(row: Row, card?: [number, number]) {
        folded.delete(row);
        if (!checkRequirements(row.requireds)) peeked.add(row);
        if (card) void showPlacement(...card);
    }
    let preview = $state(false);
    // The menu shows the game as a player meets it, with nothing taken; what was taken in the editor comes back afterwards.
    let before = '';
    async function startPreview(isClean: boolean) {
        before = isClean && lab('test-panel') ? whole() : '';
        preview = true;
        if (before) await clearPlay();
    }
    async function endPreview() {
        preview = false;
        if (before) await loadPlay(before);
    }
    const welcome = $derived((lab('studio') && currentComponent.value === 'appMain') ||
        (lab('first-row') && !app.rows.length));

    function startProject(example: boolean, look?: Look) {
        currentComponent.value = 'appCyoaCreator';
        if (app.rows.length) return;
        if (lab('rules')) app.defaultUseShowReq = true; // the player reads why a card is closed
        if (lab('new-page')) app.defaultRowJustify = 'center'; // cards of a line that is not full stand in the middle
        if (example && lab('demo-game')) return buildDemo();
        if (lab('new-page') && !example) {
            Object.assign(app, { defaultRowTitle: '', defaultRowText: '', defaultChoiceTitle: '', defaultChoiceText: '' });
            look ??= PLAIN[theme()];
            Object.assign(app.styling, styleOf(look));
            useFonts(look.fonts);
            app.defaultRowWidth = 'col-lg-2';
        }
        if (lab('studio') && app.styling.backgroundColor === defaultApp.styling.backgroundColor) {
            app.styling.backgroundColor = '#999999FF';
        }
        if (lab('studio') && app.styling.barBackgroundColor === defaultApp.styling.barBackgroundColor) {
            app.styling.barBackgroundColor = '#9DA3AEFF';
        }
        void insertRow(-1, example);
        forgetSteps(); // the game as it starts
    }

    // A blank game nobody has colored yet follows the theme of the editor.
    const theme = () => currentTheme.value === 'dark' ? 'dark' : 'light';
    $effect(() => {
        const [now, other] = theme() === 'dark' ? [PLAIN.dark, PLAIN.light] : [PLAIN.light, PLAIN.dark];
        untrack(() => {
            const s = app.styling;
            if (s.backgroundColor === other.page && s.objectBgColor === other.card.bg && s.objectBorderColor === other.card.border && s.barBackgroundColor === other.bar.bg)
                for (const [field, value] of Object.entries(styleOf(now))) if (/color/i.test(field) || field.startsWith('barPoint')) s[field] = value;
        });
    });

    function escapeMode(event: KeyboardEvent) {
        if (event.key !== 'Escape' || currentDialog !== 'none' || document.querySelector('.mdc-dialog--open')) return;
        if (preview) endPreview();
    }

    // Examples, from the menu: the demo in a tab of its own.
    if (lab('demo-game') && !app.rows.length && new URLSearchParams(location.search).has('demo')) startProject(true);

    $effect(() => {
        if (!lab('studio')) {
            preview = false;
        }
    });

    const studio = $derived(lab('studio') && !useAltMenu.value);
    // The frame: a menu, one panel at a time, a bar on top (lab/shell.svelte.ts).
    const hasBar = $derived(lab('top-bar') && !isOwn()), nextMenu = $derived(lab('next-menu') || hasBar || isOwn());
    const DIALOGS = { lists: 'appFeature', check: 'test', save: 'appSaveLoad', settings: 'appGlobalSettings', arrange: 'arrange', shelf: 'shelf' } as const;
    const panel = $derived(paint.on ? 'look' : (Object.keys(DIALOGS) as (keyof typeof DIALOGS)[]).find((id) => DIALOGS[id] === currentDialog));
    function show(next: Panel) {
        const isSame = panel === next;
        shell.isMenu = false;
        cardEdit.open = rowEdit.open = form.open = undefined;
        paint.on = next === 'look' && !isSame;
        currentDialog = isSame || next === 'look' ? 'none' : DIALOGS[next];
    }
    const saveWindow = $derived(studio && lab('save-window'));
    watchRules();
    $effect(watchKeyboard);
    // The strip around the clock of a phone takes the color of the body.
    $effect(() => { if (isTouch()) document.body.style.backgroundColor = welcome ? theme() === 'dark' ? '#121213' : '#999' : String(app.styling.backgroundColor).slice(0, 7); });
    $effect(closeGone);
    $effect(closeGoneScene);
    // Frames, effects and loose cards reach the player as CSS of the game; games without them are left alone.
    $effect(() => {
        if (!bCreatorMode) return;
        const next = gameCss();
        if (next !== (app.customCSS ?? '')) untrack(() => applyCustomCSS(next));
    });
    $effect(() => { if (bCreatorMode && (labEnabled || lab('studio'))) return watchHistory(); });
    $effect(() => { if (bCreatorMode && saveWindow) return watchDrafts(); });
    $effect(() => { if (bCreatorMode && lab('shelf')) return watchShelf(); });
    $effect(() => { if (bCreatorMode && saveWindow) return watchAccount(); });
    function saveClosed() {
        currentDialog = 'none';
        if (welcome && app.rows.length) currentComponent.value = 'appCyoaCreator';
    }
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
        if (lab('new-page') && !example) {
            // Not a form but the page as it will be, with room to write; the first row has a few cards to start with.
            if (app.rows.length === 1) {
                for (let i = 0; i < 6; i++) addChoice(row);
            }
            await tick();
            if (!isTouch()) document.querySelector(`[data-place-row="${position}"] h2 > .in-place`)?.dispatchEvent(new Event('write'));
        }
        else row.isEditModeOn = !example;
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
    import Tooltip, { Wrapper } from '$core/custom/tooltip/index';
    import TopAppBar, { Row as AppBarRow } from '@smui/top-app-bar';
    import { app, defaultApp, currentComponent, currentTheme, winWidth } from '$core/store/state/app.svelte';
    import { cleanActivated } from '$core/store/engine/activation';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { toggleTheme } from '$core/store/styling/styling';
    import { checkRequirements } from '$core/store/engine/requirements';
    import { useAltMenu, menuVariables } from '$lib/store/editor/state.svelte';
    import { removeAnchor } from '$lib/store/editor/ui-misc';
    import { importData } from '$lib/store/editor/import-export';
    import type { Row, Choice } from '$core/store/types';
    import MusicBar from '$core/shared/MusicBar.svelte';
    import PointBar from '$core/shared/PointBar.svelte';
    import PlayDialogs from '$core/shared/PlayDialogs.svelte';
    import { fadeStyle, pageStyle, pointBarIsOn, rowWidthClass } from '$core/shared/page-style';
    import AppBuildForm from '$core/shared/AppBuildForm.svelte';
    import AppDesign from './AppDesign.svelte';
	import AppFeature from './AppFeature.svelte';
    import AppSaveLoad from './AppSaveLoad.svelte';
	import AppRow from './AppRow.svelte';
	import AppObject from './AppObject.svelte';
    import DlgBackpack from '$core/viewer/DlgBackpack.svelte';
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
            const isBrush = floating && lab('paint') && lab('design-in-paint');
            paint.on = isBrush;
            currentDialog = isBrush ? 'none' : 'appDesign';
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
    
    let currentDialog = $state<'none' | 'test' | 'arrange' | 'shelf' | 'appFeature' | 'appDesign' | 'appSaveLoad' | 'appBuildForm' | 'appIdSearch' | 'dlgBackpack' | 'appRowList' | 'appGlobalSettings' | 'appSearchForm'>('none');
    let { bCreatorMode }: { bCreatorMode: boolean } = $props();
    $effect.pre(takeOver);
    const barEdit = $derived(bCreatorMode && !preview && lab('point-bar') ? { isOnBar: barPoints.isOnBar, point: barPoints.barPoint, end: barPoints.barEnd } : undefined);
    const floating = $derived(studio && bCreatorMode && !preview && lab('floating-tools'));
    let width = $state(0);
    let mainDiv = $state<HTMLDivElement>();
    let altMenuHeight = $state(0);
    let menu: Menu;
    let valueTypeFiles: FileList | null = $state(null);
    let fileInput: HTMLInputElement;
    
    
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
        if (menuVariables.isOpen) {
            menu.setOpen(true);
        }
    });

</script>