<Card class="mt-n3">
    <CardContent class="p-0 mb-4">
        {#if app.useChoiceEditBtn && !row.isEditModeOn && row.isSimpleEditMode}
            <div class="row-edit-button__edit-mode">
                <IconButton onclickcapture={() => delete row.isSimpleEditMode} size="button"><i class="mdi mdi-wrench"></i></IconButton>
            </div>
        {/if}
        <div class="toolbar">
            <div class="spacer"></div>
            {#each rowToolbarButtons as rowButton (rowButton.text)}
                <Wrapper text={rowButton.text}>
                    <IconButton onclickcapture={rowButton.action} oncontextmenu={rowButton.contextAction}><i class={rowButton.icon}></i></IconButton>
                </Wrapper>
            {/each}
        </div>
        <div class="row gy-4 p-4">
            <div class={col2}>
                {#if row.isButtonRow}
                    <Button onclickcapture={() => {dlgVariables.currentDialog = 'appButtonSettings'; dlgVariables.row = row;}} variant="raised">
                        <Label>Open Button Settings</Label>
                    </Button>
                {:else}
                    <ImageButton image={!app.hideImages && row.image} pick={() => pickImage(row, 'image')} />
                {/if}
            </div>
            <div class={col2}>
                <div class="d-column">
                    <Toggle of={row} key="isButtonRow" switch class="ml-4 mb-3"
                        on={() => ({ image: '', buttonType: true, buttonId: '', buttonText: 'Click', buttonRandom: false, buttonRandomNumber: 1 })}
                        onchange={(on) => {
                            if (!on) {
                                delete row.buttonType;
                                delete row.buttonId;
                                delete row.buttonText;
                                delete row.buttonTypeRadio;
                                delete row.pointTypeRandom;
                                delete row.btnPointAddon;
                                delete row.randomMin;
                                delete row.randomMax;
                                delete row.buttonRandom;
                                delete row.buttonRandomNumber;
                                delete row.isWeightedRandom;
                                delete row.onlyUnselectedChoices;
                                delete row.onlyIfNoChoices;
                            }
                        }}
                    >Button?</Toggle>
                    <Toggle of={row} key="isInfoRow" switch class="ml-4 mb-3">Non-activatable?</Toggle>
                    <Toggle of={row} key="isResultRow" switch class="ml-4 mb-3" on={() => ({ isGroupRow: false })}>Selected Choices?</Toggle>
                    <Toggle of={row} key="isGroupRow" switch class="ml-4 mb-3" on={() => ({ isResultRow: false })}>Group Choices?</Toggle>
                    <Toggle of={row} key="width" switch class="ml-4 mb-2">Half of the screen?</Toggle>
                </div>
            </div>
            <div class={col2}>
                <div class="d-column">
                    <Select bind:value={row.template} label="Template" variant="filled" alwaysFloat={true}>
                        {#each templates as template (template.text)}
                            <Option value={template.value}>{template.text}</Option>
                        {/each}
                    </Select>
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
            <div class={col2}>
                <div class={"d-column"}>
                    <Select bind:value={row.objectWidth} label="Choices per row" variant="filled" alwaysFloat={true}>
                        {#each objectWidths as objectWidth (objectWidth.text)}
                            <Option value={objectWidth.value}>{objectWidth.text}</Option>
                        {/each}
                    </Select>
                    <Select bind:value={row.rowJustify} label="Choices Justify" variant="filled">
                        {#each justifies as justify (justify.value)}
                            <Option value={justify.value}>{justify.value}</Option>
                        {/each}
                    </Select>
                    <Textfield bind:value={row.allowedChoices} onchange={() => row.allowedChoices = Math.max(row.allowedChoices, 0)} input$min={0} label="Allowed Choices" variant="filled" type="number" />
                    <Textfield bind:value={row.currentChoices} onchange={() => row.currentChoices = Math.max(row.currentChoices, 0)} input$min={0} label="Selected Choices" variant="filled" type="number" />
                </div>
            </div>
            <div class={col4}>
                <div class="d-column">
                    <Toggle of={row} key="deselectChoices" switch class="ml-4 mb-3">Deselect choices if row doesn't meet requirements</Toggle>
                    <Toggle of={row} key="overrideWidth" switch class="ml-4 mb-3" clear>Always use row's choices per row</Toggle>
                    <Toggle of={row} key="preserveWidth" switch class="ml-4 mb-3" clear>Keep choices per row on small screens</Toggle>
                    {#if row.isResultRow || row.isGroupRow}
                        <Toggle of={row} key="choicesShareTemplate" switch class="ml-4 mb-3">Use 'Image Top' template for all choices</Toggle>
                        <Toggle of={row} key="textIsRemoved" switch class="ml-4 mb-3"
                            clear={[
                                'objectTitleRemoved', 'objectImageRemoved', 'objectTextRemoved', 'objectScoreRemoved',
                                'objectRequirementRemoved', 'addonTitleRemoved', 'addonImageRemoved', 'addonTextRemoved', 'unselAddonRemoved',
                                'unmetAddonRemoved',
                            ]}
                        >Hide the contents of choices</Toggle>
                        <Toggle of={row} key="resultShowRowTitle" switch class="ml-4 mb-2">Show the title of the row in the choice</Toggle>
                    {/if}
                </div>
            </div>
        </div>
        {#if (row.isResultRow || row.isGroupRow) && row.textIsRemoved}
            <div class="row px-4">
                <div class={col3}>
                    <Toggle of={row} key="objectTitleRemoved" switch class="ml-4 mb-2">Hide the title of choices</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="objectImageRemoved" switch class="ml-4 mb-2">Hide the image of choices</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="objectTextRemoved" switch class="ml-4 mb-2">Hide the text of choices</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="objectScoreRemoved" switch class="ml-4 mb-2">Hide the scores of choices</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="objectRequirementRemoved" switch class="ml-4 mb-2">Hide the requirements of choices</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="addonTitleRemoved" switch class="ml-4 mb-2">Hide the title of addons</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="addonImageRemoved" switch class="ml-4 mb-2">Hide the image of addons</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="addonTextRemoved" switch class="ml-4 mb-2">Hide the text of addons</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="unselAddonRemoved" switch class="ml-4 mb-2">Hide the unselected addons</Toggle>
                </div>
                <div class={col3}>
                    <Toggle of={row} key="unmetAddonRemoved" switch class="ml-4 mb-2">Hide the unmet addons</Toggle>
                </div>
            </div>
        {/if}
        <div class="row gx-0">
            {#each row.requireds as required, i (required)}
                <div class="col p-2">
                    {@render ruleEditor(required, i)}
                </div>
            {/each}
        </div>
        <div class="row px-4 pt-3">
            <div class="col-12">
                {#if app.useTextEditor}
                    <Tiptap data={row} dataProp="title" label="Row Title" />
                {:else}
                    <Textfield bind:value={row.title} label="Row Title" variant="filled" />
                {/if}
            </div>
        </div>
        <div class="row px-4 py-2">
            <div class="col-12">
                {#if app.useTextEditor}
                    <Tiptap data={row} dataProp="titleText" textarea={true} label="Row Text" rows={8} />
                {:else}
                    <Textfield textarea bind:value={row.titleText} label="Row Text" variant="filled" input$rows={8} />
                {/if}
            </div>
        </div>
    </CardContent>
</Card>

{#snippet ruleEditor(required: Requireds, i: number)}
    <EditRequired required={required} data={row} index={i} isNotShown={true} />
    <div class="col-12 pt-1">
        <Button onclickcapture={() => row.requireds.splice(i, 1)} variant="raised">
            <Label>Delete</Label>
        </Button>
    </div>
{/snippet}

<script lang="ts">
    import ImageButton from './ImageButton.svelte';
    import { pickImage } from '$lib/store/editor/ui-misc';
    import Toggle from '$core/shared/Toggle.svelte';
    import Autocomplete from '$core/custom/autocomplete/index';
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import EditRequired from './Object/EditRequired.svelte';
    import Select, { Option } from '$core/custom/select/index';
	import IconButton from '@smui/icon-button';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, objectWidths } from '$core/store/state/app.svelte';
    import { rowTemplates as templates, rowJustifies as justifies } from './options';
    import { commitRowId } from '$lib/store/editor/objects';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { getGroups } from '$lib/store/editor/id-lists.svelte';
    import { getGroupLabel } from '$lib/store/editor/labels';
    import { pasteObject, requiredContext } from '$lib/store/editor/clipboard';
    import { addChoice } from '$lib/store/editor/rows';
    import type { Row, Requireds } from '$core/store/types';

    import Tiptap from '$lib/store/Tiptap.svelte';

    const { row, width }: { row: Row, width: number } = $props();
    const rowToolbarButtons = [{
        action: () => {
            addChoice(row);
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
    }, {
        action: () => { dlgVariables.currentDialog = 'appRequirement'; dlgVariables.data = row; dlgVariables.isWord = false; },
        contextAction: (e: MouseEvent) => requiredContext(e, row),
        text: 'L: Create Requirement<br>R: Context Menu',
        icon: 'mdi mdi-key-plus'
    }, {
        action: () => { dlgVariables.currentDialog = 'appRowSettings'; dlgVariables.row = row },
        text: 'Open Row Settings',
        icon: 'mdi mdi-cog'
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
        commitRowId(row, rowId);
        rowId = row.id;
    }

    function createNewObjects(num: number) {
        for(let i = 0; i < num; i++) {
            addChoice(row);
        }
    }

</script>
