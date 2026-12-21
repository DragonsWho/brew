<Card class="mt-n3 studio-row-form">
    <CardContent class="p-0 mb-4">
        {#if app.useChoiceEditBtn && !row.isEditModeOn && row.isSimpleEditMode}
            <div class="row-edit-button__edit-mode">
                <IconButton onclickcapture={() => delete row.isSimpleEditMode} size="button"><i class="mdi mdi-wrench"></i></IconButton>
            </div>
        {/if}
        {#if compact}
            <div class="row-options">
                <RowLayout {row} {templates} update={fields => Object.assign(row, fields)} />
                <div class="row-actions">
                    {#if foldRequirements}
                        {@render requirementActions()}
                    {:else}
                        {@render actionButton(rowActions[0])}
                    {/if}
                    {#if inlineSettings}
                        <button type="button" class="studio-advanced" aria-expanded={advanced} onclick={() => advanced = !advanced}>
                            <i class="mdi mdi-cog"></i> Row settings <i class="mdi {advanced ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
                        </button>
                    {:else}
                        {@render actionButton(rowActions[1])}
                    {/if}
                    {#if canFold && !inlineSettings}
                        <button type="button" class="studio-advanced" aria-expanded={advanced} onclick={() => advanced = !advanced}>
                            Advanced <i aria-hidden="true" class="mdi {advanced ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
                        </button>
                    {/if}
                </div>
            </div>
        {:else}
        <div class="toolbar">
            <div class="spacer"></div>
            {#each rowToolbarButtons as rowButton (rowButton.text)}
                {#if foldRequirements && rowButton === rowActions[0]}
                    <div class="row-actions">{@render requirementActions()}</div>
                {:else}
                <Wrapper text={rowButton.text}>
                    {#if lab('row-toolbar-labels')}
                        <Button onclickcapture={rowButton.action} oncontextmenu={rowButton.contextAction} class="lab-toolbar-btn"><i class={rowButton.icon}></i><Label>{labRowLabels[rowButton.icon] ?? ''}</Label></Button>
                    {:else}
                    <IconButton onclickcapture={rowButton.action} oncontextmenu={rowButton.contextAction}><i class={rowButton.icon}></i></IconButton>  
                    {/if}
                </Wrapper>
                {/if}
            {/each}
        </div>
        {#if canFold}
                <button type="button" class="studio-advanced" aria-expanded={advanced} onclick={() => advanced = !advanced}>
                    <i class="mdi {advanced ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
                    Advanced · row ID, layout & behaviour
                </button>
            {/if}
        {/if}
        {#if !compact || !simple}
        <div class="row gy-4 p-4" class:studio-basic={simple}>
            {#if !compact}
            <div class={col2}>
                {#if row.isButtonRow}
                    <Button onclickcapture={() => {dlgVariables.currentDialog = 'appButtonSettings'; dlgVariables.row = row;}} variant="raised">
                        <Label>Open Button Settings</Label>
                    </Button>
                {:else}
                    {#if row.image && !app.hideImages}
                        <button type="button" onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload'; imgDialog.data = row; imgDialog.imgProp = 'image';}} class="btn--image-background">
                            <img src={row.image} alt="" loading="lazy" class="btn--image" style="max-height:140px;"/>
                        </button>
                    {/if}
                    <Button onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload'; imgDialog.data = row; imgDialog.imgProp = 'image';}} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                {/if}
                
            </div>
            {/if}
            {#if !simple}
            <div class={col2}>
                <div class="d-column">
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.isButtonRow ?? false, (e) => row.isButtonRow = e} onSMUISwitchChange={() => {
                            if (row.isButtonRow) {
                                row.image = '';
                                row.buttonType = true;
                                row.buttonId = '';
                                row.buttonText = 'Click';
                                row.buttonRandom = false;
                                row.buttonRandomNumber = 1;
                            } else {
                                delete row.buttonType;
                                delete row.buttonId;
                                delete row.buttonText;
                                delete row.buttonTypeRadio;
                                delete row.pointTypeRandom
                                delete row.btnPointAddon
                                delete row.randomMin;
                                delete row.randomMax;
                                delete row.buttonRandom;
                                delete row.buttonRandomNumber;
                                delete row.isWeightedRandom;
                                delete row.onlyUnselectedChoices;
                                delete row.onlyIfNoChoices;
                            }
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Button?
                        {/snippet}
                    </FormField>
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.isInfoRow ?? false, (e) => row.isInfoRow = e} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Non-activatable?
                        {/snippet}
                    </FormField>
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.isResultRow ?? false, (e) => row.isResultRow = e} onSMUISwitchChange={() => {if (row.isResultRow) row.isGroupRow = false}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Selected Choices?
                        {/snippet}
                    </FormField>
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.isGroupRow ?? false, (e) => row.isGroupRow = e} onSMUISwitchChange={() => {if (row.isGroupRow) row.isResultRow = false}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Group Choices?
                        {/snippet}
                    </FormField>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.width ?? false, (e) => {row.width = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Half of the screen?
                        {/snippet}
                    </FormField>
                </div>
            </div>
            <div class={col2}>
                <div class="d-column">
                    {#if !compact}
                    <Select bind:value={row.template} label="Template" variant="filled" alwaysFloat={true}>
                        {#each templates as template (template.text)}
                            <Option value={template.value}>{template.text}</Option>
                        {/each}
                    </Select>
                    {/if}
                    <Textfield bind:value={row.id} label="Row Id" onchange={changeRowId} variant="filled" />
                    <Textfield bind:value={() => row.debugTitle ?? '', (e) => row.debugTitle = e} label="Debug Title" variant="filled" />
                    {#if row.isResultRow || row.isGroupRow}
                        <Autocomplete
                            options={getGroups()}
                            getOptionLabel={getGroupLabel}
                            bind:value={row.resultGroupId}
                            label="Selected Choices from Group Id"
                            toggle={true}
                            showMenuWithNoInput={true}
                            textfield$variant="filled"
                            textfield$input$placeholder="All Rows and Choices"
                        />
                    {/if}
                </div>
            </div>
            {/if}
            <div class={simple ? "col-md-8" : col2}>
                <div class={simple ? "studio-limits" : "d-column"}>
                    {#if !compact}
                    <Select bind:value={row.objectWidth} label="Choices per row" variant="filled" alwaysFloat={true}>
                        {#each objectWidths as objectWidth (objectWidth.text)}
                            <Option value={objectWidth.value}>{objectWidth.text}</Option>
                        {/each}
                    </Select>
                    {/if}
                    {#if !simple}
                    <Select bind:value={row.rowJustify} label="Choices Justify" variant="filled">
                        {#each justifies as justify (justify.value)}
                            <Option value={justify.value}>{justify.value}</Option>
                        {/each}
                    </Select>
                    {/if}
                    {#if !compact}
                    <Textfield bind:value={row.allowedChoices} onchange={() => row.allowedChoices = Math.max(row.allowedChoices, 0)} input$min={0} label="Allowed Choices" variant="filled" type="number" />
                    {/if}
                    {#if !simple}<Textfield bind:value={row.currentChoices} onchange={() => row.currentChoices = Math.max(row.currentChoices, 0)} input$min={0} label="Selected Choices" variant="filled" type="number" />{/if}
                </div>
            </div>
            {#if !simple}
            <div class={col4}>
                <div class="d-column">
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.deselectChoices ?? false, (e) => {row.deselectChoices = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Deselect choices if row doesn't meet requirements
                        {/snippet}
                    </FormField>
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.overrideWidth ?? false, (e) => {row.overrideWidth = e}} onSMUISwitchChange={() => {
                            if (!row.overrideWidth) delete row.overrideWidth;
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Always use row's choices per row
                        {/snippet}
                    </FormField>
                    <FormField class="ml-4 mb-3">
                        <Switch bind:checked={() => row.preserveWidth ?? false, (e) => {row.preserveWidth = e}} onSMUISwitchChange={() => {
                            if (!row.preserveWidth) delete row.preserveWidth;
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Keep choices per row on small screens
                        {/snippet}
                    </FormField>
                    {#if row.isResultRow || row.isGroupRow}
                        <FormField class="ml-4 mb-3">
                            <Switch bind:checked={() => row.choicesShareTemplate ?? false, (e) => {row.choicesShareTemplate = e}} color="secondary" class="switch-scale" />
                            {#snippet label()}
                                Use 'Image Top' template for all choices
                            {/snippet}
                        </FormField>
                        <FormField class="ml-4 mb-3">
                            <Switch bind:checked={() => row.textIsRemoved ?? false, (e) => row.textIsRemoved = e} onSMUISwitchChange={() => {
                                if (!row.textIsRemoved) {
                                    delete row.objectTitleRemoved;
                                    delete row.objectImageRemoved;
                                    delete row.objectTextRemoved;
                                    delete row.objectScoreRemoved;
                                    delete row.objectRequirementRemoved;
                                    delete row.addonTitleRemoved;
                                    delete row.addonImageRemoved;
                                    delete row.addonTextRemoved;
                                    delete row.textIsRemoved;
                                    delete row.unselAddonRemoved;
                                    delete row.unmetAddonRemoved;
                                }
                            }} color="secondary" class="switch-scale" />
                            {#snippet label()}
                                Hide the contents of choices
                            {/snippet}
                        </FormField>
                        <FormField class="ml-4 mb-2">
                            <Switch bind:checked={() => row.resultShowRowTitle ?? false, (e) => {row.resultShowRowTitle = e}} color="secondary" class="switch-scale" />
                            {#snippet label()}
                                Show the title of the row in the choice
                            {/snippet}
                        </FormField>
                    {/if}
                </div>
            </div>
            {/if}
        </div>
        {/if}
        {#if (row.isResultRow || row.isGroupRow) && row.textIsRemoved}
            <div class="row px-4">
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.objectTitleRemoved ?? false, (e) => {row.objectTitleRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the title of choices
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.objectImageRemoved ?? false, (e) => {row.objectImageRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the image of choices
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.objectTextRemoved ?? false, (e) => {row.objectTextRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the text of choices
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.objectScoreRemoved ?? false, (e) => {row.objectScoreRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the scores of choices
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.objectRequirementRemoved ?? false, (e) => {row.objectRequirementRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the requirements of choices
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.addonTitleRemoved ?? false, (e) => {row.addonTitleRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the title of addons
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.addonImageRemoved ?? false, (e) => {row.addonImageRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the image of addons
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.addonTextRemoved ?? false, (e) => {row.addonTextRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the text of addons
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.unselAddonRemoved ?? false, (e) => {row.unselAddonRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the unselected addons
                        {/snippet}
                    </FormField>
                </div>
                <div class={col3}>
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.unmetAddonRemoved ?? false, (e) => {row.unmetAddonRemoved = e}} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Hide the unmet addons
                        {/snippet}
                    </FormField>
                </div>
            </div>
        {/if}
        {#if inlineSettings && advanced}
            {#key row}
                <AppRowSettings inline {row} open={true} onclose={() => advanced = false} />
            {/key}
        {/if}
        {#if foldRequirements}
            {#if listOpen && row.requireds.length}
                <div class="condition-list">
                    {#each row.requireds as required, i (required)}
                        {@const expanded = openRule === required}
                        <div class="condition" class:dense={expanded && lab('compact-rules')}>
                            <button class="summary" aria-expanded={expanded}
                                onclick={() => openRule = expanded ? undefined : required}>
                                <i class="mdi {expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'}" aria-hidden="true"></i>
                                <span>{i+1}</span>
                                <span class="summary-text">{ruleLabel(required)}</span>
                            </button>
                            {#if expanded}
                                <div class="condition-editor">
                                    {@render ruleEditor(required, i)}
                                </div>
                            {/if}
                        </div>
                    {/each}
                </div>
            {/if}
        {:else}
        <div class="row gx-0">
            {#each row.requireds as required, i (required)}
                <div class="col p-2">
                    {@render ruleEditor(required, i)}
                </div>
            {/each}
        </div>
        {/if}
        {#if !lab('row-heading')}
        <div class="row px-4 pt-3">
            <div class="col-12">
                {#if app.useTextEditor}
                    {#if lab('quiet-tools')}<div class="studio-label">Row Title</div>{/if}
                    <Tiptap data={row} dataProp="title" label="Row Title" />
                {:else}
                    <Textfield bind:value={row.title} label="Row Title" variant="filled" />
                {/if}
            </div>
        </div>
        {/if}
        <div class="row px-4 py-2" class:compact-text={compact}>
            <div class="col-12">
                {#if app.useTextEditor}
                    {#if lab('quiet-tools')}<div class="studio-label">Row Text</div>{/if}
                    <Tiptap data={row} dataProp="titleText" textarea={true} label="Row Text" rows={compact ? 4 : 8} />
                {:else}
                    <Textfield textarea bind:value={row.titleText} label="Row Text" variant="filled" input$rows={compact ? 4 : 8} />
                {/if}
            </div>
        </div>
        {#if compact}
            <div class="row-actions choice-actions">
                {#each choiceActions as item (item.text)}
                    {@render actionButton(item)}
                {/each}
            </div>
        {/if}
    </CardContent>
</Card>

{#snippet requirementActions()}
    <div class="req-actions">
        <button aria-expanded={listOpen} disabled={!row.requireds.length}
            onclick={() => { listOpen = !listOpen; openRule = undefined; }}>
            Requirements ({row.requireds.length})
            <i class="mdi {listOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'}" aria-hidden="true"></i>
        </button>
        <button aria-label="Add requirement" title="Add requirement · Right-click for clipboard"
            onclick={rowActions[0].action} oncontextmenu={reqContext}>
            <i class="mdi mdi-plus" aria-hidden="true"></i>
        </button>
    </div>
{/snippet}

{#snippet ruleEditor(required: Requireds, i: number)}
    <EditRequired required={required} data={row} index={i} isNotShown={true} />
    {#if foldRequirements && lab('compact-rules')}
        <button class="remove-rule" title="Delete requirement" aria-label="Delete requirement" onclick={() => row.requireds.splice(i, 1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>
            </svg>
        </button>
    {:else}
        <div class="col-12 pt-1">
            <Button onclickcapture={() => row.requireds.splice(i, 1)} variant="raised">
                <Label>Delete</Label>
            </Button>
        </div>
    {/if}
{/snippet}

{#snippet actionButton(item: (typeof rowToolbarButtons)[number])}
    <button type="button" class:primary={item.icon === 'mdi mdi-file-plus'}
        title={item.text.replace('<br>', '\n')} onclick={item.action} oncontextmenu={item.contextAction}>
        <i class={item.icon} aria-hidden="true"></i>{labRowLabels[item.icon]}
    </button>
{/snippet}

<script lang="ts">
    import { showPlacement } from './lab/placement-motion';
    import AppRowSettings from './AppRowSettings.svelte';
    import RowLayout from './lab/RowLayout.svelte';
    import Autocomplete from '$core/custom/autocomplete/index';
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import FormField from '@smui/form-field';
    import EditRequired from './Object/EditRequired.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Switch from '@smui/switch';
	import IconButton from '@smui/icon-button';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, groupMap, objectWidths, rowMap, rowDesignMap } from '$core/store/state/app.svelte';
    import { addChoice } from '../store/editor/rows';
    import { checkDupId } from '$core/store/text/labels';
    import { dlgVariables, snackbarVariables, imgDialog } from '$core/store/state/ui.svelte';
    import { getGroups } from '$lib/store/editor/id-lists.svelte';
    import { getGroupLabel } from '$lib/store/editor/labels';
    import { pasteObject, clearClipboard } from '$lib/store/editor/clipboard';
    import { menuVariables } from '$lib/store/editor/state.svelte';
    import { removeAnchor } from '$lib/store/editor/ui-misc';
    import { exportData } from '$lib/store/editor/import-export';
    import type { Row, Requireds } from '$core/store/types';
    import { reqSentence } from './lab/req-sentence';
    import { lab } from './lab/flags.svelte';

    // Lab 'row-toolbar-labels': words next to the row toolbar icons (tooltips stay).
    const labRowLabels: Record<string, string> = {
        'mdi mdi-file-plus': 'New choice',
        'mdi mdi-file-multiple': 'Several choices',
        'mdi mdi-format-list-bulleted': 'Choice list',
        'mdi mdi-key-plus': 'Requirement',
        'mdi mdi-cog': 'Row settings',
    };
    import { tick } from 'svelte';
    import Tiptap from '$lib/store/Tiptap.svelte';

    const { row, width }: { row: Row, width: number } = $props();
    let advanced = $state(false);
    const compact = $derived(lab('row-controls'));
    const foldRequirements = $derived(lab('row-conditions'));
    let listOpen = $state(false);
    let openRule = $state.raw<Requireds>();
    function ruleLabel(rule: Requireds) {
        if (rule.type === 'id' && !rule.reqId) return 'Choose a choice or variable';
        if (rule.type === 'points' && !rule.reqId) return 'Choose a point type';
        if (rule.type === 'or' && !rule.orRequireds?.length) return 'Add alternative conditions';
        return reqSentence(rule);
    }

    let lastRow: Row | undefined;
    let count = 0;

    // Only a newly added rule needs an editor. Existing rules start folded.
    $effect(() => {
        const total = row.requireds.length;
        if (row !== lastRow || !total) {
            openRule = undefined;
            listOpen = false;
        } else if (foldRequirements && total > count) {
            listOpen = true;
            openRule = row.requireds[total - 1];
        }
        lastRow = row;
        count = total;
    });
    const canFold = $derived(lab('simple-fields') && !row.isButtonRow && !row.isResultRow && !row.isGroupRow);
    const inlineSettings = $derived(compact && lab('inline-settings'));
    const simple = $derived(canFold && !advanced);
    const choiceActions = [{
        action: () => {
            addChoice(row);
            if (lab('floating-tools')) showPlacement(app.rows.indexOf(row), row.objects.length - 1);
        },
        contextAction: (e: MouseEvent) => { e.preventDefault(); pasteObject(row, -1); (e.currentTarget as HTMLElement)?.blur(); },
        text: 'L: Create New Single Choice<br>R: Paste Choice',
        icon: 'mdi mdi-file-plus'
    }, {
        action: () => { dlgVariables.currentDialog = 'appCreateMultipleChoices'; dlgVariables.func = createNewObjects },
        text: 'Create New Multiple Choices',
        icon: 'mdi mdi-file-multiple'
    }, {
        action: () => { dlgVariables.currentDialog = 'appObjectList'; dlgVariables.row = row },
        text: 'List of Choices',
        icon: 'mdi mdi-format-list-bulleted'
    }];
    const rowActions = [{
        action: () => { dlgVariables.currentDialog = 'appRequirement'; dlgVariables.data = row; dlgVariables.isWord = false; },
        contextAction: (e: MouseEvent) => { reqContext(e) },
        text: 'L: Create Requirement<br>R: Context Menu',
        icon: 'mdi mdi-key-plus'
    }, {
        action: () => { dlgVariables.currentDialog = 'appRowSettings'; dlgVariables.row = row },
        text: 'Open Row Settings',
        icon: 'mdi mdi-cog'
    }];
    const rowToolbarButtons = [...choiceActions, ...rowActions];
    const templates = [{
        text: 'Image Top',
        value: 1
    }, {
        text: 'Image Right',
        value: 2
    }, {
        text: 'Image Left',
        value: 3
    }, {
        text: 'Image Bottom',
        value: 4
    }, {
        text: 'Image Center',
        value: 5
    }];
    const justifies = [{
        value: 'start'
    }, {
        value: 'center'
    }, {
        value: 'end'
    }, {
        value: 'space-around'
    }, {
        value: 'space-between'
    }];

    // svelte-ignore state_referenced_locally
    let rowId = row.id;
    let col2 = $derived.by(() => {
        if (width > 1264) return 'col-2';
        else if (width > 960) return 'col-3';
        else if (width > 600) return 'col-4';
        else if (width > 470) return 'col-6';
        else return 'col-12';
    });
    let col3 = $derived.by(() => {
        if (width > 1264) return 'col-3';
        else if (width > 600) return 'col-6';
        else return 'col-12';
    });
    let col4 = $derived.by(() => {
        if (width > 1264) return 'col-4';
        else if (width > 960) return 'col-12';
        else if (width > 600) return 'col-8';
        else return 'col-12';
    });

    function changeRowId() {
        if (row.id === '') {
            row.id = rowId
        } else {
            if (row.id !== rowId) {
                row.id = checkDupId(row.id, rowMap);
                if (row.groups) {
                    for (let i = 0; i < row.groups.length; i++) {
                        let group = groupMap.get(row.groups[i]);
                        if (typeof group !== 'undefined') {
                            let elementIndex = group.rowElements.indexOf(rowId);
                            if (elementIndex !== -1) group.rowElements[elementIndex] = row.id;
                        }
                    }
                }
                if (row.rowDesignGroups) {
                    for (let i = 0; i < row.rowDesignGroups.length; i++) {
                        let dGroup = rowDesignMap.get(row.rowDesignGroups[i]);
                        if (typeof dGroup !== 'undefined') {
                            let elementIndex = dGroup.elements.indexOf(rowId);
                            if (elementIndex !== -1) dGroup.elements[elementIndex] = row.id;
                        }
                    }
                }
                rowMap.set(row.id, row);
                rowMap.delete(rowId);
                rowId = row.id;
            }
        }
    }

    function createNewObjects(num: number) {
        for(let i = 0; i < num; i++) {
            addChoice(row);
        }
    }

    function reqContext(e: MouseEvent) {
        const target = e.currentTarget as HTMLElement;
        e.preventDefault();
        target.blur();
        if (menuVariables.isOpen) {
            menuVariables.isOpen = false;
            removeAnchor();
        }
        menuVariables.anchor = target.parentElement;
        menuVariables.copy = () => copyRequireds();
        menuVariables.paste = () => pasteRequired();
        menuVariables.clear = () => clearClipboard(2);
        menuVariables.export = () => exportData(row.requireds, 'req');
        menuVariables.parent = row;
        menuVariables.importType = 'req';
        tick().then(() => {
            menuVariables.isOpen = true;
        });
    }

    function copyRequireds() {
        if (row.requireds && row.requireds.length > 0) {
            if (typeof app.tmpRequired === 'undefined') app.tmpRequired = [];
            app.tmpRequired.length = 0;
            for (let i = 0; i < row.requireds.length; i++) {
                const required = JSON.parse(JSON.stringify(row.requireds[i]));
                app.tmpRequired.push(required);
            }
            snackbarVariables.labelText = 'Copied to clipboard.';
            snackbarVariables.isOpen = true;
        } else {
            snackbarVariables.labelText = 'Nothing to copy.';
            snackbarVariables.isOpen = true;
        }
    }

    function pasteRequired() {
        if (typeof app.tmpRequired === 'undefined' || app.tmpRequired.length === 0) {
            snackbarVariables.labelText = 'The clipboard is empty.';
            snackbarVariables.isOpen = true;
        } else {
            for (var i = 0; i < app.tmpRequired.length; i++) {
                const tmpRequired = JSON.parse(JSON.stringify(app.tmpRequired[i]));
                row.requireds.push(tmpRequired);
            }
        }
    }
</script>
<style>
    .compact-text { --bs-gutter-x:0; margin-inline:0; }
    .row-options, .row-actions { display:flex; align-items:flex-end; flex-wrap:wrap; gap:10px; }
    .row-options { justify-content:space-between; padding:18px 24px 6px; gap:16px; container-type:inline-size; }
    .row-actions button {
        display:inline-flex; align-items:center; justify-content:center; gap:7px; margin:0;
        min-height:38px; border:1px solid #75788780; border-radius:7px; padding:6px 13px;
        color:inherit; font:500 14px/1.25 system-ui; background:transparent;
    }
    .row-actions button:hover { border-color:currentColor; background:#7779881f; }
    .req-actions { display:flex; }
    .req-actions button:first-child { border-radius:7px 0 0 7px; }
    .req-actions button:disabled { opacity:.75; }
    .req-actions button:last-child { border-radius:0 7px 7px 0; padding:0 10px; margin-left:-1px; }
    .condition-list { margin:10px 24px; border:1px solid #75788766; border-radius:7px; }
    .condition + .condition { border-top:1px solid #75788766; }
    .summary { width:100%; display:flex; align-items:center; text-align:left; gap:10px; padding:9px 12px; font:14px/1.4 system-ui; overflow-wrap:anywhere; color:inherit; }
    .summary span:first-of-type { opacity:.65; }
    .summary[aria-expanded=false] .summary-text { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .summary:hover { background:#8882; }
    .dense { position:relative; }
    .dense .condition-editor { max-width:none; padding:0 12px 12px; }
    .dense .summary { padding-right:218px; min-height:44px; }
    .dense .condition-editor > :global(div:first-child > .title--text) {
        position:absolute; right:48px; top:2px; width:160px; height:40px;
    }
    .dense .condition-editor > :global(div:first-child > .row:last-child:empty) { display:none; }
    .remove-rule { position:absolute; top:2px; right:6px; width:40px; height:40px; font-size:20px; color:inherit; }
    .remove-rule:hover { color:var(--accent); }
    @container (max-width:620px) {
        .dense .summary { padding-right:12px; }
        .dense .condition-editor > :global(div:first-child > .title--text) { position:static; }
        .dense .condition-editor { position:relative; }
        .dense .remove-rule { top:0; }
    }
    .condition-editor { padding:0 15px 12px; max-width:720px; margin:auto; }
    .condition-editor > :global(div) > :global(.lab-req-sentence) { display:none; }
    .row-actions button.primary { background:var(--action); color:white; border-color:transparent; }
    .row-actions i { font-size:18px; }
    .choice-actions { margin:10px 24px 0; }
    @container (max-width:440px) {
        .compact-text { padding-inline:16px !important; }
        .row-actions { gap:6px; width:100%; }
        .row-actions button { flex:1 0 auto; padding:5px 6px; font-size:13px; }
        .row-actions > button i { display:none; }
        .req-actions { width:100%; }
        .req-actions button:last-child { flex:none; width:44px; }
        .row-options { padding:14px 16px 4px; }
        .choice-actions { width:auto; margin-inline:16px; }
    }
</style>
