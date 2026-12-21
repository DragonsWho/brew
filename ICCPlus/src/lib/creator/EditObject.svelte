
<div data-place-choice={lab('floating-tools') ? index : undefined} class={objectWidthClass()}>
    <div bind:clientWidth={width} class="container-fluid gx-0 position-relative">
        {#if row.isEditModeOn || choice.isEditModeOn}
            <div class="choice-active-button">
                <IconButton disabled={row.infoRow || (choice.isActive ? choice.selectOnce || choice.forcedActivated : choice.isNotSelectable)} onclickcapture={toggleActive} size="button">
                    <Icon class="mdi {choice.isActive ? 'mdi-checkbox-outline' : 'mdi-checkbox-blank-outline'}" />
                </IconButton>
            </div>
        {/if}
        {#if app.useChoiceEditBtn && !row.isEditModeOn && choice.isEditModeOn}
            <div class="choice-edit-button__edit-mode">
                <IconButton onclickcapture={() => delete choice.isEditModeOn} size="button"><i class="mdi mdi-wrench"></i></IconButton>
            </div>
        {/if}
        <Card class="mx-1 my-2">
            <CardContent class="p-0">
                <div class="toolbar justify-space-around">
                    {#if lab('floating-tools') && row.isEditModeOn && !isSearch && !isBackpack}
                        <button type="button" class="move-choice" title="Drag or click to move this choice"
                            aria-label={'Move choice ' + (index + 1)}>
                            <svg width="18" height="24" viewBox="0 0 18 24" fill="currentColor" aria-hidden="true">
                                {#each [5, 12, 19] as y}
                                    <circle cx="5" cy={y} r="1.9"/><circle cx="13" cy={y} r="1.9"/>
                                {/each}
                            </svg>
                        </button>
                    {/if}
                    {#each choiceToolbarButtons as choiceButton, i (choiceButton.text)}
                        <Wrapper text={choiceButton.text} innerClass={i === 0 || i === 4 ? 'choice-arrow' : ''}>
                            <IconButton disabled={choice.isActive && (i === 1 || i === 3)} onclickcapture={choiceButton.action} oncontextmenu={choiceButton.contextAction}><i class={choiceButton.icon}></i></IconButton>
                        </Wrapper>
                    {/each}
                    {#if lab('insert-choice') && row.isEditModeOn && !isSearch && !isBackpack}
                        <button type="button" class="insert-choice" title="Insert choice after this card"
                            aria-label="Insert choice after this card" onclick={() => addChoice(row, index + 1)}>
                            <i class="mdi mdi-plus" aria-hidden="true"></i>
                        </button>
                    {/if}
                </div>
                {#if row.isWeightedRandom}
                    <div class="col-12">
                        <Textfield bind:value={() => choice.randomWeight ?? 100, (e) => choice.randomWeight = e} label="Random Weight" variant="filled" type="number" />
                    </div>
                {/if}
                <div class="py-3 px-5 col-12">
                    {#if choice.image && !app.hideImages}
                        <button type="button" onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload', imgDialog.data = choice, imgDialog.imgProp = 'image'}} class="btn--image-background">
                            <img src={choice.image} alt="" loading="lazy" class="btn--image" style="max-height: 175px"/>
                        </button>
                    {/if}
                    <Button onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload', imgDialog.data = choice, imgDialog.imgProp = 'image'}} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>                    
                <div class="row g-1 px-2 py-2">
                    <div class="col-12">
                        {#if app.useTextEditor}
                            {#if lab('quiet-tools')}<div class="studio-label">Choice Title</div>{/if}
                            <Tiptap data={choice} dataProp="title" label="Choice Title" />
                        {:else}
                            <Textfield bind:value={choice.title} label="Choice Title" variant="filled" />
                        {/if}
                    </div>
                </div>
                <div class="row gx-1 px-2 pb-3">
                    <div class="col-12">
                        {#if app.useTextEditor}
                            {#if lab('quiet-tools')}<div class="studio-label">Choice Text</div>{/if}
                            <Tiptap data={choice} dataProp="text" textarea={true} label="Choice Text" />
                        {:else}
                            <Textfield textarea bind:value={choice.text} label="Choice Text" variant="filled" input$rows={5} />
                        {/if}
                    </div>
                </div>
                {#if lab('simple-fields')}
                <button type="button" class="studio-advanced" aria-expanded={advanced} onclick={() => advanced = !advanced}>
                    <i class="mdi {advanced ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
                    Advanced · choice ID & layout
                </button>
            {/if}
                {#if !simple}
                <div class="row g-1 px-2 pb-2">
                    <div class={app.hideChoiceDT ? 'col-12' : col6}>
                        <Textfield bind:value={choice.id} onfocus={() => choiceId = choice.id} onchange={() => changeObjectId()} label="Choice Id" variant="filled" disabled={choice.isActive} />
                    </div>
                    {#if !app.hideChoiceDT}
                        <div class={col6}>
                            <Textfield bind:value={() => choice.debugTitle ?? '', (e) => choice.debugTitle = e} label="Debug Title" variant="filled" />
                        </div>
                    {/if}
                </div>
                <div class="row g-1 px-2 pb-2">
                    <div class={col6}>
                        <Select bind:value={choice.template} label="Template" variant="filled" alwaysFloat={true}>
                            {#each templates as template (template.text)}
                                <Option value={template.value}>{template.text}</Option>
                            {/each}
                        </Select>
                    </div>
                    <div class={col6}>
                        <Select bind:value={choice.objectWidth} label="Choices Per Row" variant="filled" alwaysFloat={true}>
                            {#each objectWidths as objectWidth (objectWidth.text)}
                                <Option value={objectWidth.value}>{objectWidth.text}</Option>
                            {/each}
                        </Select>
                    </div>
                </div>
                {/if}
                <div class="toolbar justify-space-around">
                    {#each choiceBottomToolbarButtons as choiceButton}
                        {#if lab('choice-toolbar-labels')}
                            <div class="lab-icon-cap">
                                <Wrapper text={choiceButton.text}>
                                    <IconButton disabled={choice.isActive && choiceButton.icon !== 'mdi mdi-comment-plus'} onclickcapture={choiceButton.action} oncontextmenu={choiceButton.contextAction}><i class={choiceButton.icon}></i></IconButton>
                                </Wrapper>
                                <span>{labChoiceLabels[choiceButton.icon]}</span>
                            </div>
                        {:else}
                        <Wrapper text={choiceButton.text}>
                            <IconButton disabled={choice.isActive && choiceButton.icon !== 'mdi mdi-comment-plus'} onclickcapture={choiceButton.action} oncontextmenu={choiceButton.contextAction}><i class={choiceButton.icon}></i></IconButton>
                        </Wrapper>
                        {/if}
                    {/each}
                    {#if app.useDesignGroupBtn}
                        <Wrapper text="L: Add to Design Group<br>R: Context Menu">
                            <IconButton disabled={choice.isActive} onclickcapture={() => { 
                                if (typeof choice.objectDesignGroups === 'undefined') choice.objectDesignGroups = [];
                                choice.objectDesignGroups.push('');
                            }} oncontextmenu={(e: MouseEvent) => { dGroupContext(e, choice)}}><i class="mdi mdi-pencil"></i></IconButton>
                        </Wrapper>
                    {/if}
                </div>
                <Accordion>
                {#if choice.scores && choice.scores.length > 0}
                    <Panel class="bordered-panel{panelScore ? ' on-top' : ''}" bind:open={panelScore} variant="unelevated" conditionalRender={true}>
                        <Header class="p-0">
                            Scores: {choice.scores.length}
                        </Header>
                        <AcdContent style="overflow:visible">
                            {#if panelScore}
                            <div class="row gy-4">
                                {#each choice.scores as score, i (score)}
                                    <div class="col-12 p-0">
                                        <EditScore score={score} data={choice} num={i} />
                                        <Button onclickcapture={() => {choice.scores.splice(i, 1); scoreSet.delete(score.idx)}} class="w-100 mt-1" variant="raised" disabled={choice.isActive}>
                                            <Label>Delete</Label>
                                        </Button>
                                    </div>
                                {/each}
                            </div>
                            {/if}
                        </AcdContent>
                    </Panel>
                {/if}
                {#if choice.addons && choice.addons.length > 0}
                    <Panel class="bordered-panel{panelAddon ? ' on-top' : ''}" bind:open={panelAddon} variant="unelevated" conditionalRender={true}>
                        <Header class="p-0">
                            Addons: {choice.addons.length}
                        </Header>
                        <AcdContent style="overflow:visible">
                            {#if panelAddon}
                            <div class="row gy-4">
                                <Wrapper text="Applies only when the choice image template is left or right." innerClass="mt-3 p-0">
                                    <FormField class="col-12 p-0">
                                        <Checkbox bind:checked={() => choice.useSeperateAddon ?? false, (e) => choice.useSeperateAddon = e} onchange={() => {
                                            if (!choice.useSeperateAddon) {
                                                delete choice.useSeperateAddon;
                                            }
                                        }} />
                                        {#snippet label()}
                                            Use Seperate Layout
                                        {/snippet}
                                    </FormField>
                                </Wrapper>
                                <div class="col-12 p-0 mt-0">
                                    <Select bind:value={choice.addonJustify} label="Addon Justify" variant="filled">
                                        {#each justifies as justify (justify)}
                                            <Option value={justify}>{justify}</Option>
                                        {/each}
                                    </Select>
                                </div>
                                {#each choice.addons as addon, i (addon)}
                                    <div class="col-12 p-0">
                                        <EditAddon row={row} choice={choice} addon={addon} index={i} isBackpack={isBackpack} />
                                        <Button disabled={addon.isActive} onclickcapture={() => deleteAddon(i)} class="w-100 mt-1" variant="raised">
                                            <Label>Delete</Label>
                                        </Button>
                                    </div>
                                {/each}
                            </div>
                            {/if}
                        </AcdContent>
                    </Panel>
                {/if}
                {#if choice.requireds && choice.requireds.length > 0}
                    <Panel class="bordered-panel{panelReq ? ' on-top' : ''}" bind:open={panelReq} variant="unelevated" conditionalRender={true}>
                        <Header class="p-0">
                            Requirements: {choice.requireds.length}
                        </Header>
                        <AcdContent style="overflow:visible">
                            {#if panelReq}
                            <div class="row">
                                {#each choice.requireds as req, i (req)}
                                    <div class="{(req.requireds && req.requireds.length > 0) || req.type === 'or' ? 'col-12' : reqCol} p-2">
                                        <EditRequired required={req} data={choice} index={i} />
                                        <Button onclickcapture={() => choice.requireds.splice(i, 1)} class="w-100 mt-1" variant="raised" disabled={choice.isActive}>
                                            <Label>Delete</Label>
                                        </Button>
                                    </div>
                                {/each}
                            </div>
                            {/if}
                        </AcdContent>
                    </Panel>
                {/if}
                {#if choice.groups && choice.groups.length > 0}
                    <Panel class="bordered-panel{panelGroup ? ' on-top' : ''}" bind:open={panelGroup} variant="unelevated" conditionalRender={true}>
                        <Header class="p-0">
                            Groups: {choice.groups.length}
                        </Header>
                        <AcdContent style="overflow:visible">
                            {#if panelGroup}
                            <div class="row">
                                {#each choice.groups, i}
                                    <div class="col-12 p-0 pb-2">
                                        <EditGroup choice={choice} index={i} />
                                        <Button onclickcapture={() => deleteGroup(i)} class="w-100 mt-1" variant="raised" disabled={choice.isActive}>
                                            <Label>Delete</Label>
                                        </Button>
                                    </div>
                                {/each}
                            </div>
                            {/if}
                        </AcdContent>
                    </Panel>
                {/if}
                {#if app.useDesignGroupBtn && choice.objectDesignGroups && choice.objectDesignGroups.length > 0}
                    <Panel class="bordered-panel{panelDGroup ? ' on-top' : ''}" bind:open={panelDGroup} variant="unelevated" conditionalRender={true}>
                        <Header class="p-0">
                            Design Groups: {choice.objectDesignGroups.length}
                        </Header>
                        <AcdContent style="overflow:visible">
                            {#if panelDGroup}
                            <div class="row">
                                {#each choice.objectDesignGroups, i}
                                    <div class="col-12 p-0 pb-2">
                                        <ObjectDesignGroup choice={choice} index={i} />
                                        <Button onclickcapture={() => deleteDesignGroup(i)} class="w-100 mt-1" variant="raised">
                                            <Label>Delete</Label>
                                        </Button>
                                    </div>
                                {/each}
                            </div>
                            {/if}
                        </AcdContent>
                    </Panel>
                {/if}
                <Panel class="bordered-panel" variant="unelevated">
                    <Header class="p-0">
                        Functions:
                    </Header>
                    <AcdContent class="p-0">
                        {#if lab('functions-filter') || lab('functions-common-first')}
                            <div class="lab-fn-bar" bind:this={labFnBar}>
                                {#if lab('functions-filter')}
                                    <input class="lab-fn-filter" placeholder="Find an option (e.g. deselect, hide, random)" bind:value={labFnQuery} oninput={(event) => { if (event.currentTarget.value) { panel01 = true; panel02 = true; panel03 = true; panel04 = true; } }} />
                                {/if}
                                {#if lab('functions-common-first')}
                                    <button type="button" class="lab-fn-more" onclick={() => (labFnShowAll = !labFnShowAll)}>
                                        {labFnShowAll ? 'Show common options only' : `Showing common options – show all${labFnHidden ? ` (${labFnHidden} more)` : ''}`}
                                    </button>
                                {/if}
                            </div>
                        {/if}
                        <Accordion class="p-0">
                            <Panel class="bordered-panel" bind:open={panel01} variant="unelevated" conditionalRender={true}>
                                <Header class="p-0">
                                    - This Choice
                                    {#snippet icon()}
                                        <IconButton toggle pressed={panel01} size="mini">
                                            <Icon class="mdi mdi-chevron-up" on></Icon>
                                            <Icon class="mdi mdi-chevron-down"></Icon>
                                        </IconButton>
                                    {/snippet}
                                </Header>
                                <AcdContent style="overflow:visible">
                                    {#if panel01}
                                    <ChoiceFnThis {choice} {toggleAutoActive} {sAddons} />
                                    {/if}
                                </AcdContent>
                            </Panel>
                            <Panel class="bordered-panel{panel02 ? ' on-top' : ''}" bind:open={panel02} variant="unelevated" conditionalRender={true}>
                                <Header class="p-0">
                                    - Other Choices
                                    {#snippet icon()}
                                        <IconButton toggle pressed={panel02} size="mini">
                                            <Icon class="mdi mdi-chevron-up" on></Icon>
                                            <Icon class="mdi mdi-chevron-down"></Icon>
                                        </IconButton>
                                    {/snippet}
                                </Header>
                                <AcdContent style="overflow:visible">
                                    {#if panel02}
                                    <ChoiceFnOther {choice} {col6} {isBackpack} {templates} />
                                    {/if}
                                </AcdContent>
                            </Panel>
                            <Panel class="bordered-panel{panel03 ? ' on-top' : ''}" bind:open={panel03} variant="unelevated" conditionalRender={true}>
                                <Header class="p-0">
                                    - Effects
                                    {#snippet icon()}
                                        <IconButton toggle pressed={panel03} size="mini">
                                            <Icon class="mdi mdi-chevron-up" on></Icon>
                                            <Icon class="mdi mdi-chevron-down"></Icon>
                                        </IconButton>
                                    {/snippet}
                                </Header>
                                <AcdContent style="overflow:visible">
                                    {#if panel03}
                                    <ChoiceFnEffects {choice} {isBackpack} />
                                    {/if}
                                </AcdContent>
                            </Panel>
                            <Panel class="bordered-panel{panel04 ? ' on-top' : ''}" bind:open={panel04} variant="unelevated" conditionalRender={true}>
                                <Header class="p-0">
                                    - Miscellaneous
                                    {#snippet icon()}
                                        <IconButton toggle pressed={panel04} size="mini">
                                            <Icon class="mdi mdi-chevron-up" on></Icon>
                                            <Icon class="mdi mdi-chevron-down"></Icon>
                                        </IconButton>
                                    {/snippet}
                                </Header>
                                <AcdContent style="overflow:visible">
                                    {#if panel04}
                                    <ChoiceFnMisc {choice} />
                                    {/if}
                                </AcdContent>
                            </Panel>
                        </Accordion>
                    </AcdContent>
                </Panel>
                </Accordion>
            </CardContent>
        </Card>
    </div>
</div>

<script lang="ts">
    let advanced = $state(false);
    const simple = $derived(lab('simple-fields') && !advanced);
    import { lab } from './lab/flags.svelte';
    import { COMMON_CHOICE_OPTIONS } from './lab/common-options';
    import { watchFnVisibility } from './lab/fn-visibility';
    import ChoiceFnThis from './Object/ChoiceFnThis.svelte';
    import ChoiceFnOther from './Object/ChoiceFnOther.svelte';
    import ChoiceFnEffects from './Object/ChoiceFnEffects.svelte';
    import ChoiceFnMisc from './Object/ChoiceFnMisc.svelte';
    import Accordion, { Panel, Header, Content as AcdContent} from '$lib/custom/accordion';
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import Checkbox from '@smui/checkbox';
    import FormField from '@smui/form-field';
    import IconButton, { Icon } from '@smui/icon-button';
    import EditAddon from './Object/EditAddon.svelte';
    import ObjectDesignGroup from './Object/EditDesignGroup.svelte';
    import EditGroup from './Object/EditGroup.svelte';
    import EditRequired from './Object/EditRequired.svelte';
    import EditScore from './Object/EditScore.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/index';
    import Tiptap from '$lib/store/Tiptap.svelte';
    import { Wrapper } from '$core/custom/tooltip/index';
	import type { Choice, ChoiceOptions, Row, SelectableAddon } from '$core/store/types';
	import { app, choiceMap, groupMap, objectWidths, sanitizeArg, activatedMap, tmpActivatedMap, objectDesignMap, winWidth, scoreSet } from '$core/store/state/app.svelte';
	import { checkDupId, getChoiceLabel, generateId } from '$core/store/text/labels';
	import { checkRequirements } from '$core/store/engine/requirements';
	import { objectWidthToNum, fixedWidth } from '$core/store/layout/width';
	import { dlgVariables, snackbarVariables, imgDialog } from '$core/store/state/ui.svelte';
	import { deleteDiscount } from '$core/store/engine/discount';
	import { selectObject, deselectObject, selectedOneMore, selectedOneLess } from '$core/store/engine/select';
    import { addChoice } from '../store/editor/rows';
    import { choiceContext, scoreContext, addonContext, requiredContext, groupContext, dGroupContext } from '$lib/store/editor/clipboard';
    
    const { row, choice, index, bCreatorMode, isBackpack, mainDiv, isSearch = false }: { row: Row, choice: Choice, index: number, bCreatorMode: boolean, isBackpack?: boolean, mainDiv?: HTMLDivElement, isSearch?: boolean } = $props();
    const choiceToolbarButtons = [{
        action: () => { moveChoiceLeft() },
        text: 'Move Left',
        icon: 'mdi mdi-chevron-left'
    }, {
        action: () => { deleteObject() },
        text: 'Delete Choice',
        icon: 'mdi mdi-delete-forever'
    }, {
        action: () => { dlgVariables.currentDialog = 'appObjectSettings'; dlgVariables.row = row; dlgVariables.choice = choice; },
        text: 'Choice Settings',
        icon: 'mdi mdi-cog'
    }, {
        action: () => { cloneObject() },
        contextAction: (e: MouseEvent) => { choiceContext(e, row, choice) },
        text: 'L: Clone Choice<br>R: Context Menu',
        icon: 'mdi mdi-content-copy'
    }, {
        action: () => { moveChoiceRight() },
        text: 'Move Right',
        icon: 'mdi mdi-chevron-right'
    }];
    // Lab 'choice-toolbar-labels': a word under each icon of the choice toolbar.
    const labChoiceLabels: Record<string, string> = {
        'mdi mdi-numeric-9-plus-box': 'Points',
        'mdi mdi-comment-plus': 'Addon',
        'mdi mdi-key-plus': 'Requirement',
        'mdi mdi-group': 'Group',
    };
    const choiceBottomToolbarButtons = [{
        action: () => { createNewScore() },
        contextAction: (e: MouseEvent) => { scoreContext(e, choice) },
        text: 'L: Create Score<br>R: Context Menu',
        icon: 'mdi mdi-numeric-9-plus-box'
    }, {
        action: () => { createNewAddon() },
        contextAction: (e: MouseEvent) => { addonContext(e, row, choice) },
        text: 'L: Create Addon<br>R: Context Menu',
        icon: 'mdi mdi-comment-plus'
    }, {
        action: () => { dlgVariables.currentDialog = 'appRequirement'; dlgVariables.data = choice; dlgVariables.isWord = false; },
        contextAction: (e: MouseEvent) => { requiredContext(e, choice) },
        text: 'L: Create Requirement<br>R: Context Menu',
        icon: 'mdi mdi-key-plus'
    }, {
        action: () => { choice.groups.push('') },
        contextAction: (e: MouseEvent) => { groupContext(e, choice) },
        text: 'L: Add to Group<br>R: Context Menu',
        icon: 'mdi mdi-group'
    }];
    const templates = [{
        text: 'Image Top',
        value: 1
    }, {
        text: 'Image Left',
        value: 2
    }, {
        text: 'Image Right',
        value: 3
    }, {
        text: 'Image Bottom',
        value: 4
    }, {
        text: 'Image Center',
        value: 5
    }];
    const justifies = ['start', 'center', 'end', 'space-around', 'space-between', 'fill'];

    // svelte-ignore state_referenced_locally
    const options: ChoiceOptions = {linkedObjects: [], mainDiv: mainDiv, bCreatorMode: bCreatorMode, isBackpack: isBackpack, isOverDlg: false, isOverImg: false};
    const sAddons = $derived.by(() => {
        const list = choice.addons;
        if (!list || list.length === 0) return null;
        
        const result = [];
        for (let i = 0; i < list.length; i++) {
            const addon = list[i];
            if (addon.isSelectable === true && (!row.unselAddonRemoved || addon.isActive) && (!row.isResultRow || addon.isActive) && (app.showAllAddons > 0 || (!addon.hideAddon || choice.isActive) && (addon.showAddon || checkRequirements(addon.requireds)))) result.push(addon);
        }
        return result.length === 0 ? null : result;
    });

    let panelScore = $state(false);
    let panelReq = $state(false);
    let panelAddon = $state(false);
    let panelGroup = $state(false);
    let panelDGroup = $state(false);
    // Lab 'functions-filter' / 'functions-common-first': show or hide Functions controls (display only).
    // Common-first hides checkbox options used by < 10% of corpus games unless they are ticked here.
    let labFnQuery = $state('');
    let labFnShowAll = $state(false);
    let labFnHidden = $state(0);
    let labFnBar: HTMLDivElement | undefined = $state();
    $effect(() => {
        const root = labFnBar?.parentElement;
        if (!root) return;
        return watchFnVisibility(root, { query: labFnQuery, commonOnly: lab('functions-common-first') && !labFnShowAll, common: COMMON_CHOICE_OPTIONS, onHidden: (n) => (labFnHidden = n) });
    });
    let panel01 = $state(false);
    let panel02 = $state(false);
    let panel03 = $state(false);
    let panel04 = $state(false);

    let width = $state(0);
    let choiceId = '';

    let col6 = $derived.by(() => {
        if (width > 278) return 'col-6';
        else return 'col-12';
    });
    let reqCol = $derived.by(() => {
        if (width > 600) return 'col-6';
        else return 'col-12';
    })

    $effect(() => {
        if (mainDiv) options.mainDiv = mainDiv;
        if (isBackpack) options.isBackpack = isBackpack;
    });

    function changeObjectId() {
        if (choice.id === '') {
            choice.id = choiceId
        } else {
            if (choice.id !== choiceId) {
                choice.id = checkDupId(choice.id, choiceMap);
                if (choice.groups) {
                    for (let i = 0; i < choice.groups.length; i++) {
                        const group = groupMap.get(choice.groups[i]);
                        if (typeof group !== 'undefined') {
                            const elementIndex = group.elements.indexOf(choiceId);
                            if (elementIndex !== -1) group.elements[elementIndex] = choice.id;
                        }
                    }
                }
                if (choice.objectDesignGroups) {
                    for (let i = 0; i < choice.objectDesignGroups.length; i++) {
                        const dGroup = objectDesignMap.get(choice.objectDesignGroups[i]);
                        if (typeof dGroup !== 'undefined') {
                            const elementIndex = dGroup.elements.indexOf(choiceId);
                            if (elementIndex !== -1) dGroup.elements[elementIndex] = choice.id;
                        }
                    }
                }
                if (choice.addons) {
                    for (let i = 0; i < choice.addons.length; i++) {
                        const addon = choice.addons[i];
                        addon.parentId = choice.id;
                    }
                }
                choiceMap.set(choice.id, {choice: choice, row: row});
                choiceMap.delete(choiceId);
                choiceId = choice.id;
            }
        }
    }

    function createNewAddon() {
        if (typeof choice.addons === 'undefined') choice.addons = [];
        if (!choice.addonJustify) choice.addonJustify = app.defaultAddonJustify;
        if (!choice.useSeperateAddon) choice.useSeperateAddon = app.defaultUseSeperateAddon;
        choice.addons.push({
            id: '',
            title: app.defaultAddonTitle,
            text: app.defaultAddonText,
            template: app.defaultAddonTemplate,
            addonWidth: app.defaultAddonWidth,
            image: '',
            requireds: [],
            parentId: choice.id,
            ...(app.defaultUseShowAddon && { showAddon: true }),
            ...(app.defaultUseHideAddon && { hideAddon: true })
        });
    }

    function createNewScore() {
        if (typeof choice.scores === 'undefined') choice.scores = [];
        choice.scores.push({
            idx: generateId(0, 5, 's'),
            id: '',
            value: 0,
            type: '',
            requireds: [],
            beforeText: app.defaultBeforePoint,
            afterText: app.defaultAfterPoint,
            showScore: app.defaultUseShowScore
        });
    }

    function cloneObject() {
        const id = generateId(0, app.objectIdLength, 'choice');
        const clone: Choice = JSON.parse(JSON.stringify(choice));

        clone.id = id;
        clone.index = index + 1;
        clone.isActive = false;
        delete clone.forcedActivated;
        delete clone.appliedDisChoices;

        for (let i = 0; i < clone.scores.length; i++) {
            const score = clone.scores[i];

            score.idx = generateId(0, 5, 's');
            scoreSet.add(score.idx);
            if (clone.isSelectableMultiple) {
                delete score.isActiveMul;
                delete score.isActiveMulMinus;
            } else {
                delete score.isActive;
            }
            delete score.setValue;
            deleteDiscount(score);
        }

        if (clone.backpackBtnRequirement) {
            if (typeof app.hideBackpackBtn !== 'undefined') {
                app.hideBackpackBtn += 1;
            } else {
                delete clone.backpackBtnRequirement;
            }
        }

        row.objects.splice(index + 1, 0, clone);
        choiceMap.set(id, {choice: row.objects[index + 1], row: row});
        if (clone.addons) {
            for (let i = 0; i < clone.addons.length; i++) {
                const addon = clone.addons[i];

                addon.parentId = clone.id;
                if (addon.isSelectable) {
                    addon.id = generateId(0, app.objectIdLength, 'addon');
                    addon.isActive = false;
                    delete addon.forcedActivated;
                    delete addon.appliedDisChoices;

                    if (addon.scores) {
                        for (let j = 0; j < addon.scores.length; j++) {
                            const score = addon.scores[j];

                            score.idx = generateId(0, 5, 's');
                            scoreSet.add(score.idx);
                            if (addon.isSelectableMultiple) {
                                delete score.isActiveMul;
                                delete score.isActiveMulMinus;
                            } else {
                                delete score.isActive;
                            }
                            delete score.setValue;
                            deleteDiscount(score);
                        }
                    }
                    choiceMap.set(addon.id, {choice: row.objects[index + 1].addons[i] as SelectableAddon, row: row});
                }
            }
        }

        for (let i = index + 2; i < row.objects.length; i++) {
            row.objects[i].index += 1;
        }

        if (clone.groups) {
            for (let i = 0; i < clone.groups.length; i++) {
                let group = groupMap.get(clone.groups[i]);
                if (typeof group !== 'undefined') {
                    let elementIndex = group.elements.indexOf(id);
                    if (elementIndex === -1) group.elements.push(id);
                }
            }
        }
        if (clone.objectDesignGroups) {
            for (let i = 0; i < clone.objectDesignGroups.length; i++) {
                let dGroup = objectDesignMap.get(clone.objectDesignGroups[i]);
                if (typeof dGroup !== 'undefined') {
                    let elementIndex = dGroup.elements.indexOf(id);
                    if (elementIndex === -1) dGroup.elements.push(id);
                }
            }
        }
    }

    function deleteGroup(num: number) {
        const group = groupMap.get(choice.groups[num]);
        choice.groups.splice(num, 1);
        if (typeof group !== 'undefined') {
            const elementIndex = group.elements.indexOf(choice.id);
            const rowElementIndex = group.rowElements.indexOf(row.id);
            if (elementIndex !== -1) group.elements.splice(elementIndex, 1);
            if (rowElementIndex !== -1) group.rowElements.splice(rowElementIndex, 1);
        }
    }

    function deleteDesignGroup(num: number) {
        if (choice.objectDesignGroups) {
            const group = objectDesignMap.get(choice.objectDesignGroups[num]);
            choice.objectDesignGroups.splice(num, 1);
            if (typeof group !== 'undefined') {
                const elementIndex = group.elements.indexOf(choice.id);
                if (elementIndex !== -1) group.elements.splice(elementIndex, 1);
            }
        }
    }

    function deleteObject() {
        function deleteProc() {
            const idx = choice.index;
            if (choice.backpackBtnRequirement) {
                if (choice.isActive) {
                    app.btnBackpackIsOn -= 1;
                }
                app.hideBackpackBtn -= 1;
            }
            if (choice.showAllAddons && choice.isActive) {
                app.showAddons -= 1;
            }
            if (choice.groups) {
                for (let i = 0; i < choice.groups.length; i++) {
                    const group = groupMap.get(choice.groups[i]);
                    if (typeof group !== 'undefined') {
                        const elementIndex = group.elements.indexOf(choice.id);
                        if (elementIndex !== -1) group.elements.splice(elementIndex, 1);
                    }
                }
            }
            if (choice.objectDesignGroups) {
                for (let i = 0; i < choice.objectDesignGroups.length; i++) {
                    const dGroup = objectDesignMap.get(choice.objectDesignGroups[i]);
                    if (typeof dGroup !== 'undefined') {
                        const elementIndex = dGroup.elements.indexOf(choice.id);
                        if (elementIndex !== -1) dGroup.elements.splice(elementIndex, 1);
                    }
                }
            }
            if (choice.scores) {
                for (let i = 0; i < choice.scores.length; i++) {
                    const score = choice.scores[i];
                    scoreSet.delete(score.idx);
                }
            }
            if (choice.addons) {
                for (let i = 0; i < choice.addons.length; i++) {
                    const addon = choice.addons[i];
                    if (addon.isSelectable) {
                        if (addon.scores) {
                            for (let j = 0; j < addon.scores.length; j++) {
                                const score = addon.scores[j];
                                scoreSet.delete(score.idx);
                            }
                        }
                        choiceMap.delete(addon.id);
                    }
                }
            }

            activatedMap.delete(choice.id);
            tmpActivatedMap.delete(choice.id);
            row.objects.splice(index, 1);
            choiceMap.delete(choice.id);
            for (let i = idx; i < row.objects.length; i++) {
                row.objects[i].index = i;
            }
        }
        if (app.checkDeleteObject) {
            dlgVariables.currentDialog = 'dlgCommon';
            dlgVariables.row = row;
            dlgVariables.context = 'Are you sure you want to delete this choice?<br>Be sure to deselect this choice before delete.';
            dlgVariables.title = '';
            dlgVariables.cFunc = (e: CustomEvent) => {
                if (e.detail.action === 'accept') {
                    deleteProc();
                }
            }
        } else {
            deleteProc();
        }
    }

    function deleteAddon(num: number) {
        const addon = choice.addons[num];

        choice.addons.splice(num, 1);
        if (addon.isSelectable) {
            choiceMap.delete(addon.id);

            let count = 0;
            for (let i = 0; i < choice.addons.length; i++) {
                if (choice.addons[i].isSelectable) count++;
            }

            if (count === 0) {
                delete choice.deselectWhenNoAddon;
            }
        }
    }

    function moveChoiceLeft() {
        if (index > 0) {
            [row.objects[index - 1], row.objects[index]] = [row.objects[index], row.objects[index - 1]];
            row.objects[index - 1].index -= 1;
            row.objects[index].index += 1;
        }
    }

    function moveChoiceRight() {
        if (index < row.objects.length - 1) {
            [row.objects[index], row.objects[index + 1]] = [row.objects[index + 1], row.objects[index]];
            row.objects[index].index -= 1;
            row.objects[index + 1].index += 1;
        }
    }

    function objectWidthClass() {
        if (isSearch) return 'col-sm-6 col-12';
        const objectWidth = row.overrideWidth ? row.objectWidth : (choice.objectWidth || row.objectWidth);
        const objectWidthNum = objectWidthToNum(objectWidth);
        const objectsPerRowNum = app.objectsPerRow === 'col-6' ? 2 : app.objectsPerRow === 'col-4' ? 3 : 4;
        if ($winWidth > 1280 || row.preserveWidth) {
            return objectWidth;
        } else if ($winWidth > app.smallerScreenPx) {
            if (app.objectsPerRow === 'default') return fixedWidth(objectWidth);
            switch(objectWidthNum) {
                case 1: return 'col-12';
                case 2: return 'col-6';
                case 3: return objectsPerRowNum > 2 ? 'col-4' : app.objectsPerRow;
                case 4: return objectsPerRowNum > 3 ? 'col-3' : app.objectsPerRow;
                default: return app.objectsPerRow;
            }
        } else if ($winWidth > 480) {
            return objectWidthNum === 1 ? 'col-12' : 'col-6';
        } else {
            return 'col-12';
        }
    }

    function toggleAutoActive() {
        if (choice.isAutoActive) {
            delete choice.isNotSelectable;
            delete choice.selectOnce;
            delete choice.isImageUpload;
            delete choice.notDeselectedByClean;
            delete choice.activateAfterReset;
            delete choice.isSelectDelayed;
            delete choice.selectDelayTime;
            if (!choice.isActive) {
                selectObject(choice, row, options);
                if (choice.isActive) choice.forcedActivated = true;
            }
            if (!choice.isActive) tmpActivatedMap.set(choice.id, {multiple: 0});
        } else {
            const newOptions = {...options};

            newOptions.isOverDlg = true;
            newOptions.linkedObjects = [];
            delete choice.isAutoActive;
            delete choice.forcedActivated;
            tmpActivatedMap.delete(choice.id);
            if (choice.isActive) deselectObject(choice, row, newOptions);
        }
    }

    async function toggleActive() {
        if (row.infoRow) return;
        if (choice.isActive) {
            if (choice.isSelectableMultiple && choice.isMultipleUseVariable) {
                const mul = choice.multipleUseVariable;

                for (let i = 0; i < Math.abs(mul); i++) {
                    if (mul > 0) {
                        await selectedOneLess(choice, row, options);
                    } else if (mul < 0) {
                        await selectedOneMore(choice, row, options);
                    }
                }
            } else if (!choice.selectOnce && !choice.forcedActivated) {
                deselectObject(choice, row, options);
            }
        } else if (!choice.isNotSelectable) {
            if (choice.isSelectableMultiple && choice.isMultipleUseVariable) {
                selectedOneMore(choice, row, options);
            } else {
                selectObject(choice, row, options);
            }
        }
    }

    function copyTooltip(e: Event) {
        if (!choice.imageSourceTooltip) return;
        navigator.clipboard.writeText(choice.imageSourceTooltip).then(() => {
            snackbarVariables.labelText = 'Tooltip copied to clipboard.';
            snackbarVariables.isOpen = true;
        }).catch(() => {
            console.log(choice.imageSourceTooltip);
            snackbarVariables.labelText = 'Tooltip text logged to developer console.';
            snackbarVariables.isOpen = true;
        });
    }
</script>