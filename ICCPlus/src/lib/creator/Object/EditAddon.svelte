<div bind:clientWidth={width}>
    <div class="d-row justify-space-between overflow-auto title--text">
        <Wrapper text="Move Up">
            <IconButton onclickcapture={moveAddonUp}><i class="mdi mdi-chevron-up"></i></IconButton>
        </Wrapper>
        <div class="d-flex">
            {#if addon.isSelectable}
                <Wrapper text="L: Create Score<br>R: Context Menu">
                    <IconButton onclickcapture={createNewScore} oncontextmenu={(e) => scoreContext(e, addon)}><i class="mdi mdi-numeric-9-plus-box"></i></IconButton>
                </Wrapper>
            {/if}
            <Wrapper text="L: Create Requirement<br>R: Context Menu">
                <IconButton onclickcapture={() => {dlgVariables.data = addon; dlgVariables.currentDialog = 'appRequirement'; dlgVariables.isWord = false;}} oncontextmenu={(e) => requiredContext(e, addon)}><i class="mdi mdi-key-plus"></i></IconButton>
            </Wrapper>
            {#if addon.isSelectable}
                <Wrapper text="L: Add to Group<br>R: Context Menu">
                    <IconButton onclickcapture={() => {
                        if (typeof addon.groups === 'undefined') addon.groups = [];
                        addon.groups.push('');
                    }} oncontextmenu={(e) => groupContext(e, addon)}><i class="mdi mdi-group"></i></IconButton>
                </Wrapper>
            {/if}
            <Wrapper text="Copy Addon">
                <IconButton disabled={addon.isActive} onclickcapture={copyAddon}><i class="mdi mdi-clipboard-outline"></i></IconButton>
            </Wrapper>
        </div>
        <Wrapper text="Move Down">
            <IconButton onclickcapture={moveAddonDown}><i class="mdi mdi-chevron-down"></i></IconButton>
        </Wrapper>
    </div>
    <div class="py-3 px-5 col-12">
        {#if addon.image && !app.hideImages}
            <button type="button" onclickcapture={() => {imgDialog.data = addon; imgDialog.currentDialog = 'appImageUpload'; imgDialog.imgProp = 'image'}} class="btn--image-background">
                <img src={addon.image} alt="" loading="lazy" class="btn--image" style="max-height: 175px"/>
            </button>
        {/if}
        <Button onclickcapture={() => {imgDialog.data = addon; imgDialog.currentDialog = 'appImageUpload'; imgDialog.imgProp = 'image'}} variant="raised">
            <Label>Change Image</Label>
        </Button>
    </div>
    <div class="row gx-3">
        <FormField class="col-12">
            <Checkbox bind:checked={() => addon.showAddon ?? false, (e) => addon.showAddon = e} onchange={() => {
                if (!addon.showAddon) {
                    delete addon.showAddon;
                }
            }} />
            {#snippet label()}
                Always show this addon
            {/snippet}
        </FormField>
        <FormField class="col-12">
            <Checkbox bind:checked={() => addon.hideAddon ?? false, (e) => addon.hideAddon = e} onchange={() => {
                if (!addon.hideAddon) {
                    delete addon.hideAddon;
                }
            }} />
            {#snippet label()}
                Hide unless this choice is selected
            {/snippet}
        </FormField>
        {#if choice.showScoreInAddon || choice.showReqInAddon}
            <FormField class="col-12">
                <Checkbox bind:checked={() => addon.skipIndex ?? false, (e) => addon.skipIndex = e} onchange={() => {
                    if (!addon.skipIndex) {
                        delete addon.skipIndex;
                    }
                }} />
                {#snippet label()}
                    Skip displaying choice score / requirement
                {/snippet}
            </FormField>
        {/if}
        <Wrapper text="Selectable Addons are always shown below other Addons.">
            <FormField class="col-12">
                <Checkbox disabled={addon.isActive} bind:checked={() => addon.isSelectable ?? false, (e) => addon.isSelectable = e} onchange={toggleSelectable} />
                {#snippet label()}
                    This addon is selectable
                {/snippet}
            </FormField>
        </Wrapper>
        <div class="col-12">
            <div class="row g-1">
                {#if addon.isSelectable}
                    <div class="col-12">
                        <Textfield bind:value={addon.id} onfocus={() => addonId = addon.id} onchange={() => changeAddonId()} label="Addon Id" variant="filled" disabled={addon.isActive} />
                    </div>
                {/if}
                <div class={col6}>
                    <Select bind:value={addon.template} label="Template" variant="filled" alwaysFloat={true}>
                        {#each templates as template (template.text)}
                            <Option value={template.value}>{template.text}</Option>
                        {/each}
                    </Select>
                </div>
                <div class={col6}>
                    <Select bind:value={addon.addonWidth} label="Addons per row" variant="filled">
                        {#each addonWidths as addonWidth (addonWidth.text)}
                            <Option value={addonWidth.value}>{addonWidth.text}</Option>
                        {/each}
                    </Select>
                </div>
            </div>
            <div class="py-2 col-12">
                {#if app.useTextEditor}
                    <Tiptap data={addon} dataProp="title" label="Addon Title" />
                {:else}
                    <Textfield bind:value={addon.title} label="Addon Title" variant="filled" />
                {/if}
            </div>
            <div class="pb-3 col-12">
                {#if app.useTextEditor}
                    <Tiptap data={addon} dataProp="text" textarea={true} label="Addon Text" />
                {:else}
                    <Textfield textarea bind:value={addon.text} label="Addon Text" variant="filled" input$rows={5} />
                {/if}
            </div>
        </div>
    </div>
    <Accordion>
        {#if addon.isSelectable && addon.scores && addon.scores.length > 0}
            <Panel class="bordered-panel{panelScore ? ' on-top' : ''}" bind:open={panelScore} variant="unelevated" conditionalRender={true}>
                <Header class="p-0">
                    Scores: {addon.scores.length}
                </Header>
                <AcdContent style="overflow:visible">
                    {#if panelScore}
                    <div class="row gy-4">
                        {#each addon.scores as score, i (score)}
                            <div class="col-12 p-0">
                                <EditScore score={score} data={addon} num={i} />
                                <Button onclickcapture={() => {addon.scores.splice(i, 1); scoreSet.delete(score.idx)}} class="w-100 mt-1" variant="raised" disabled={addon.isActive}>
                                    <Label>Delete</Label>
                                </Button>
                            </div>
                        {/each}
                    </div>
                    {/if}
                </AcdContent>
            </Panel>
        {/if}
        {#if addon.requireds.length > 0}
            <Panel class="bordered-panel{panelReq ? ' on-top' : ''}" bind:open={panelReq} variant="unelevated" conditionalRender={true}>
                <Header class="p-0">
                    Requirements: {addon.requireds.length}
                </Header>
                <AcdContent style="overflow:visible">
                    {#if panelReq}
                    <div class="row">
                        {#each addon.requireds as req, i (req)}
                            <div class="{req.requireds.length > 0 ? 'col-12' : reqCol} p-2">
                                <EditRequired required={req} data={addon} index={i} />
                                <Button onclickcapture={() => addon.requireds.splice(i, 1)} class="w-100 mt-1" variant="raised" disabled={addon.isActive}>
                                    <Label>Delete</Label>
                                </Button>
                            </div>
                        {/each}
                    </div>
                    {/if}
                </AcdContent>
            </Panel>
        {/if}
        {#if addon.isSelectable && addon.groups && addon.groups.length > 0}
            <Panel class="bordered-panel{panelGroup ? ' on-top' : ''}" bind:open={panelGroup} variant="unelevated" conditionalRender={true}>
                <Header class="p-0">
                    Groups: {addon.groups.length}
                </Header>
                <AcdContent style="overflow:visible">
                    {#if panelGroup}
                    <div class="row">
                        {#each addon.groups, i}
                            <div class="col-12 p-0 pb-2">
                                <ObjectGroup choice={addon} index={i} />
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
        {#if addon.isSelectable}
            <Panel class="bordered-panel" variant="unelevated">
                <Header class="p-0">
                    Functions:
                </Header>
                <AcdContent class="p-0">
                    {#if lab('functions-filter') || lab('functions-common-first')}
                        <div class="lab-fn-bar" bind:this={labFnBar}>
                            {#if lab('functions-filter')}
                                <input class="lab-fn-filter" placeholder="Find an option" bind:value={labFnQuery} oninput={() => { if (labFnQuery) { panel01 = true; panel02 = true; panel03 = true; panel04 = true; } }} />
                            {/if}
                            {#if lab('functions-common-first')}
                                <button type="button" class="lab-fn-more" onclick={() => (labFnShowAll = !labFnShowAll)}>
                                    {labFnShowAll ? 'Show common options only' : `Rare options hidden – show all${labFnHidden ? ` (${labFnHidden})` : ''}`}
                                </button>
                            {/if}
                        </div>
                    {/if}
                    <Accordion class="p-0">
                        <Panel class="bordered-panel" bind:open={panel01} variant="unelevated" conditionalRender={true}>
                            <Header class="p-0">
                                - This Addon
                                {#snippet icon()}
                                    <IconButton toggle pressed={panel01} size="mini">
                                        <Icon class="mdi mdi-chevron-up" on></Icon>
                                        <Icon class="mdi mdi-chevron-down"></Icon>
                                    </IconButton>
                                {/snippet}
                            </Header>
                            <AcdContent style="overflow:visible">
                                {#if panel01}
                                <AddonFnThis {addon} />
                                {/if}
                            </AcdContent>
                        </Panel>
                        <Panel class="bordered-panel {panel02 ? 'on-top' : ''}" bind:open={panel02} variant="unelevated" conditionalRender={true}>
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
                                <AddonFnOther {addon} {col6} {isBackpack} {templates} />
                                {/if}
                            </AcdContent>
                        </Panel>
                        <Panel class="bordered-panel {panel03 ? 'on-top' : ''}" bind:open={panel03} variant="unelevated" conditionalRender={true}>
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
                                <AddonFnEffects {addon} {isBackpack} />
                                {/if}
                            </AcdContent>
                        </Panel>
                        <Panel class="bordered-panel {panel04 ? 'on-top' : ''}" bind:open={panel04} variant="unelevated" conditionalRender={true}>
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
                                <AddonFnMisc {addon} />
                                {/if}
                            </AcdContent>
                        </Panel>
                    </Accordion>
                </AcdContent>
            </Panel>
        {/if}
    </Accordion>
</div>

<script lang="ts">
    import { lab } from '../lab/flags.svelte';
    import { COMMON_ADDON_OPTIONS } from '../lab/common-options';
    import { watchFnVisibility } from '../lab/fn-visibility';
    import AddonFnThis from './AddonFnThis.svelte';
    import AddonFnOther from './AddonFnOther.svelte';
    import AddonFnEffects from './AddonFnEffects.svelte';
    import AddonFnMisc from './AddonFnMisc.svelte';
    import Accordion, { Panel, Header, Content as AcdContent} from '$lib/custom/accordion';
    import Button, { Label } from '@smui/button';
    import Checkbox from '@smui/checkbox';
    import FormField from '@smui/form-field';
    import IconButton, { Icon } from '@smui/icon-button';
    import EditRequired from './EditRequired.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, scoreSet, objectWidths, choiceMap, tmpActivatedMap, groupMap } from '$core/store/state/app.svelte';
    import { dlgVariables, snackbarVariables, imgDialog } from '$core/store/state/ui.svelte';
    import { generateId, getChoiceLabel, checkDupId } from '$core/store/text/labels';
    import { selectableAddonItems } from '$core/store/state/styling-defaults';
    import { scoreContext, requiredContext, groupContext } from '$lib/store/editor/clipboard';
    import type { Choice, Row, Addon, SelectableAddon } from '$core/store/types';
    import Tiptap from '$lib/store/Tiptap.svelte';
    import EditScore from './EditScore.svelte';
    import ObjectGroup from './EditGroup.svelte';

    let { row, choice, addon, index, isBackpack = false }: { row: Row; choice: Choice; addon: Addon | SelectableAddon; index?: number; isBackpack?: boolean; } = $props();

    const templates = [{
        text: "Image Top",
        value: 1
    }, {
        text: "Image Left",
        value: 2
    }, {
        text: "Image Right",
        value: 3
    }, {
        text: "Image Bottom",
        value: 4
    }, {
        text: "Image Center",
        value: 5
    }];
    const addonWidths = [{
        text: '1 per row',
        value: 'col-12'
    }, {
        text: '11/12',
        value: 'col-sm-11'
    }, {
        text: '10/12',
        value: 'col-sm-10'
    }, {
        text: '9/12',
        value: 'col-sm-9'
    }, {
        text: '8/12',
        value: 'col-sm-8'
    }, {
        text: '7/12',
        value: 'col-sm-7'
    }, {
        text: '2 per row',
        value: 'col-sm-6'
    }, {
        text: '5/12',
        value: 'col-sm-5'
    }, {
        text: '3 per row',
        value: 'col-md-4'
    }, {
        text: '4 per row',
        value: 'col-md-3'
    }, {
        text: '5 per row',
        value: 'w-20'
    }, {
        text: '6 per row',
        value: 'col-lg-2'
    }, {
        text: '7 per row',
        value: 'w-14'
    }, {
        text: '8 per row',
        value: 'w-12'
    }, {
        text: '9 per row',
        value: 'w-11'
    }, {
        text: '10 per row',
        value: 'w-10'
    }, {
        text: '11 per row',
        value: 'w-9'
    }, {
        text: '12 per row',
        value: 'col-xl-1'
    }];
    let addonId = '';
    let width = $state(0);
    let reqCol = $derived.by(() => {
        if (width > 600) return 'col-6';
        else return 'col-12';
    });
    let col6 = $derived.by(() => {
        if (width > 278) return 'col-6';
        else return 'col-12';
    });
    let panelScore = $state(false);
    let panelReq = $state(false);
    let panelGroup = $state(false);
    // Lab 'functions-filter' / 'functions-common-first' (see lab/fn-visibility.ts).
    let labFnQuery = $state('');
    let labFnShowAll = $state(false);
    let labFnHidden = $state(0);
    let labFnBar: HTMLDivElement | undefined = $state();
    $effect(() => {
        const root = labFnBar?.parentElement;
        if (!root) return;
        return watchFnVisibility(root, { query: labFnQuery, commonOnly: lab('functions-common-first') && !labFnShowAll, common: COMMON_ADDON_OPTIONS, onHidden: (n) => (labFnHidden = n) });
    });
    let panel01 = $state(false);
    let panel02 = $state(false);
    let panel03 = $state(false);
    let panel04 = $state(false);

    function copyAddon() {
        if (typeof app.tmpAddon === 'undefined') app.tmpAddon = [];
        app.tmpAddon.length = 0;
        app.tmpAddon.push(JSON.parse(JSON.stringify(addon)));
        snackbarVariables.labelText = 'Copied to clipboard.';
        snackbarVariables.isOpen = true;
    }
    
    function moveAddonUp() {
        if (typeof choice !== 'undefined' && typeof index !== 'undefined' && index > 0) {
            choice.addons.splice(index - 1, 2, choice.addons[index], choice.addons[index - 1]);
        }
    }

    function moveAddonDown() {
        if (typeof choice !== 'undefined' && typeof index !== 'undefined' && index < choice.addons.length - 1) {
            choice.addons.splice(index, 2, choice.addons[index + 1], choice.addons[index]);
        }
    }

    function toggleSelectable() {
        if (addon.isSelectable) {
            const idx = choice.addons.indexOf(addon);
            addon.id = generateId(0, app.objectIdLength, 'addon');
            addon.scores = [];
            
            choiceMap.set(addon.id, {choice: choice.addons[idx] as SelectableAddon, row: row});
        } else {
            for (let i = 0; i < selectableAddonItems.length; i++) {
                const item = selectableAddonItems[i];
                delete addon[item];
            }

            choiceMap.delete(addon.id);
            addon.id = '';
            
            let count = 0;
            for (let i = 0; i < choice.addons.length; i++) {
                if (choice.addons[i].isSelectable) count++;
            }

            if (count === 0) {
                delete choice.deselectWhenNoAddon;
            }
        }
    }

    function createNewScore() {
        if (!addon.scores) addon.scores = [];
        addon.scores.push({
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

    function changeAddonId() {
        if (addon.id === '') {
            addon.id = addonId
        } else {
            if (addon.id !== addonId) {
                addon.id = checkDupId(addon.id, choiceMap);
                choiceMap.set(addon.id, {choice: addon as SelectableAddon, row: row});
                choiceMap.delete(addonId);
                addonId = addon.id;
            }
        }
    }

    function deleteGroup(num: number) {
        const group = groupMap.get(addon.groups[num]);
        addon.groups.splice(num, 1);
        if (typeof group !== 'undefined') {
            const elementIndex = group.elements.indexOf(addon.id);
            const rowElementIndex = group.rowElements.indexOf(row.id);
            if (elementIndex !== -1) group.elements.splice(elementIndex, 1);
            if (rowElementIndex !== -1) group.rowElements.splice(rowElementIndex, 1);
        }
    }
</script>