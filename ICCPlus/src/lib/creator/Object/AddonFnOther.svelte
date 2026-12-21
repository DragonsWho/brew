<div class:disabled={addon.isActive} class="row gy-3">
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.cleanACtivatedOnSelect ?? false, (e) => addon.cleanACtivatedOnSelect = e} onchange={() => {
            if (!addon.cleanACtivatedOnSelect) delete addon.cleanACtivatedOnSelect;
        }} />
        {#snippet label()}
            Clear All Selected Choices
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.activateOtherChoice ?? false, (e) => addon.activateOtherChoice = e} onchange={() => {
            if (!addon.activateOtherChoice) {
                delete addon.activateOtherChoice;
                delete addon.isNotDeactivate;
                delete addon.isAllowDeselect;
                delete addon.isActivateRandom;
                delete addon.numActivateRandom;
                delete addon.activateThisChoice;
                delete addon.activateAfterReset;
            }
        }} />
        {#snippet label()}
            Force Other Choices to Be Active
        {/snippet}
    </FormField>
    {#if addon.activateOtherChoice}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.isNotDeactivate ?? false, (e) => addon.isNotDeactivate = e} onchange={() => {
                if (!addon.isNotDeactivate) delete addon.isNotDeactivate;
            }} />
            {#snippet label()}
                Keep Other Choices Active when Deselected
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.isAllowDeselect ?? false, (e) => addon.isAllowDeselect = e} onchange={() => {
                if (!addon.isAllowDeselect) {
                    delete addon.isAllowDeselect;
                    delete addon.activateAfterReset;
                }
            }} />
            {#snippet label()}
                Allow Deselection of Activated Choices
            {/snippet}
        </FormField>
        {#if addon.isAllowDeselect && addon.notDeselectedByClean}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.activateAfterReset ?? false, (e) => addon.activateAfterReset = e} onchange={() => {
                    if (!addon.activateAfterReset) delete addon.activateAfterReset;
                }} />
                {#snippet label()}
                    Activate Choices Again After Reset
                {/snippet}
            </FormField>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.isNotActiveUnselectable ?? false, (e) => addon.isNotActiveUnselectable = e} onchange={() => {
                if (!addon.isNotActiveUnselectable) delete addon.isNotActiveUnselectable;
            }} />
            {#snippet label()}
                Prevent Activation of Unselectable Choices
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.isActivateRandom ?? false, (e) => addon.isActivateRandom = e} onchange={() => {
                if (!addon.isActivateRandom) delete addon.isActivateRandom;
                else addon.numActivateRandom = 0;
            }} />
            {#snippet label()}
                Activate Choices at Random
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to activate multiple choices (ID,ID,ID/ON#1).
        </div>
        <div class="col-12 m-1 px-2">
            {#if addon.isActivateRandom}
                <Textfield bind:value={() => addon.numActivateRandom ?? 0, (e) => addon.numActivateRandom = e} label="Number of choices to activate" type="number" variant="filled" />
            {/if}
            <Textfield bind:value={() => addon.activateThisChoice ?? '', (e) => addon.activateThisChoice = e} label="Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.deactivateOtherChoice ?? false, (e) => addon.deactivateOtherChoice = e} onchange={() => {
            if (!addon.deactivateOtherChoice) {
                delete addon.deactivateOtherChoice;
                delete addon.deactivateThisChoice;
            }
        }} />
        {#snippet label()}
            Deactivate Other Choices
        {/snippet}
    </FormField>
    {#if addon.deactivateOtherChoice}
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to activate multiple choices (ID,ID,ID/ON#1).
        </div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => addon.deactivateThisChoice ?? '', (e) => addon.deactivateThisChoice = e} label="Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.discountOther ?? false, (e) => addon.discountOther = e} onchange={() => {
            if (addon.discountOther) {
                addon.discountGroups = [];
                addon.discountPointTypes = [];
                addon.discountValue = 0;
            } else {
                delete addon.discountOther;
                delete addon.discountLowLimitIsOn;
                delete addon.discountLowLimit;
                delete addon.discountShow;
                delete addon.discountBeforeText;
                delete addon.discountAfterText
                delete addon.isDisChoices;
                delete addon.discountGroups;
                delete addon.discountChoices;
                delete addon.discountRows;
                delete addon.discountPointTypes;
                delete addon.discountOperator;
                delete addon.discountValue;
                delete addon.discountTextDuplicated;
                delete addon.replaceScoreText;
                delete addon.hideScoreValue;
                delete addon.hideScoreIcon;
                delete addon.useDiscountCount;
                delete addon.discountCount;
                delete addon.countPerSelection;
                delete addon.showOrigScore;
            }
        }} />
        {#snippet label()}
            Discount Other Choices
        {/snippet}
    </FormField>
    {#if addon.discountOther}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.stackableDiscount ?? false, (e) => addon.stackableDiscount = e} onchange={() => {
                if (!addon.stackableDiscount) delete addon.stackableDiscount;
            }} />
            {#snippet label()}
                Allow Stacking Discounts
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.discountLowLimitIsOn ?? false, (e) => addon.discountLowLimitIsOn = e} onchange={() => {
                if (!addon.discountLowLimitIsOn) {
                    delete addon.discountLowLimitIsOn;
                    delete addon.discountLowLimit;
                } else {
                    addon.discountLowLimit = 0;
                }
            }} />
            {#snippet label()}
                Enable Minimum Score Cap
            {/snippet}
        </FormField>
        {#if addon.discountLowLimitIsOn}
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => addon.discountLowLimit ?? 0, (e) => addon.discountLowLimit = e} label="Score Cap" type="number" variant="filled" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.discountShow ?? false, (e) => addon.discountShow = e} onchange={() => {
                if (addon.discountShow) {
                    addon.discountTextDuplicated = true;
                } else {
                    delete addon.discountShow;
                    delete addon.discountBeforeText;
                    delete addon.discountAfterText;
                    delete addon.discountTextDuplicated;
                    delete addon.replaceScoreText;
                    delete addon.hideScoreValue;
                    delete addon.hideScoreIcon;
                    delete addon.showOrigScore;
                }
            }} />
            {#snippet label()}
                Display Discounted Score
            {/snippet}
        </FormField>
        {#if addon.discountShow}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.discountTextDuplicated ?? false, (e) => addon.discountTextDuplicated = e} onchange={() => {
                    if (!addon.discountTextDuplicated) delete addon.discountTextDuplicated;
                }} />
                {#snippet label()}
                    Display Repeated Text Only Once
                {/snippet}
            </FormField>
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.showOrigScore ?? false, (e) => addon.showOrigScore = e} onchange={() => {
                    if (!addon.showOrigScore) {
                        delete addon.showOrigScore;
                    }
                }} />
                {#snippet label()}
                    Display Original Score
                {/snippet}
            </FormField>
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.replaceScoreText ?? false, (e) => addon.replaceScoreText = e} onchange={() => {
                    if (!addon.replaceScoreText) {
                        delete addon.replaceScoreText;
                        delete addon.hideScoreValue;
                        delete addon.hideScoreIcon;
                    } else {
                        addon.discountTextDuplicated = true;
                    }
                }} />
                {#snippet label()}
                    Replace Score Text Completely
                {/snippet}
            </FormField>
            {#if addon.replaceScoreText}
                <FormField class="col-12 m-1 p-0">
                    <Checkbox bind:checked={() => addon.hideScoreValue ?? false, (e) => addon.hideScoreValue = e} onchange={() => {
                        if (!addon.hideScoreValue) {
                            delete addon.hideScoreValue;
                        }
                    }} />
                    {#snippet label()}
                        Hide Score Value
                    {/snippet}
                </FormField>
                <FormField class="col-12 m-1 p-0">
                    <Checkbox bind:checked={() => addon.hideScoreIcon ?? false, (e) => addon.hideScoreIcon = e} onchange={() => {
                        if (!addon.hideScoreIcon) {
                            delete addon.hideScoreIcon;
                        }
                    }} />
                    {#snippet label()}
                        Hide Score Icon
                    {/snippet}
                </FormField>
                <div class={col6}>
                    <Textfield bind:value={() => addon.discountBeforeText ?? '', (e) => addon.discountBeforeText = e} label="Text Before" variant="filled" />
                </div>
                <div class={col6}>
                    <Textfield bind:value={() => addon.discountAfterText ?? '', (e) => addon.discountAfterText = e} label="Text After" variant="filled" />
                </div>
            {:else}
                <div class={col6}>
                    <Textfield bind:value={() => addon.discountBeforeText ?? '', (e) => addon.discountBeforeText = e} label="Added to Text Before" variant="filled" />
                </div>
                <div class={col6}>
                    <Textfield bind:value={() => addon.discountAfterText ?? '', (e) => addon.discountAfterText = e} label="Added to Text After" variant="filled" />
                </div>
            {/if}
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.useDiscountCount ?? false, (e) => addon.useDiscountCount = e} onchange={() => {
                if (addon.useDiscountCount) {
                    addon.discountCount = 0;
                } else {
                    delete addon.useDiscountCount;
                    delete addon.discountCount;
                    delete addon.countPerSelection;
                }
            }} />
            {#snippet label()}
                Specify Number of Choices to Be Discounted
            {/snippet}
        </FormField>
        {#if addon.useDiscountCount}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.countPerSelection ?? false, (e) => addon.countPerSelection = e} onchange={() => {
                    if (!addon.countPerSelection) {
                        delete addon.countPerSelection;
                    }
                }} />
                {#snippet label()}
                    Count Multi-Choice Selections Separately
                {/snippet}
            </FormField>
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => addon.discountCount ?? 0, (e) => addon.discountCount = e} onchange={() => addon.discountCount = Math.max(0, addon.discountCount || 0)} label="Number of choices" type="number" input$min={0} variant="filled" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.isDisChoices ?? false, (e) => addon.isDisChoices = e} onchange={() => {
                if (addon.isDisChoices) {
                    addon.discountChoices = [];
                    addon.discountRows = [];
                    delete addon.discountGroups;
                } else {
                    addon.discountGroups = [];
                    delete addon.isDisChoices;
                    delete addon.discountChoices;
                    delete addon.discountRows;
                }
            }} />
            {#snippet label()}
                Select Individual Choices Instead of Groups
            {/snippet}
        </FormField>
        {#if addon.isDisChoices}
            <div class="col-12 m-1 px-4">
                Do not select choices that are already included in the selected rows.
            </div>
        {/if}
        <div class="col-12 m-1 px-2">
            {#if addon.isDisChoices}
                <CustomChipInput acValue={addon.discountRows} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Rows to apply discount" getLabel={getRowLabel} selectProp={addon} />
                <CustomChipInput acValue={addon.discountChoices} acOptions={isBackpack ? getBackpackSelectables() : getSelectables()} inputLabel="Choices to apply discount" getLabel={getChoiceLabel} selectProp={addon} />
            {:else}
                <CustomChipInput acValue={addon.discountGroups} acOptions={getGroups()} inputLabel="Groups to apply discount" getLabel={getGroupLabel} selectProp={addon} />
            {/if}
            <CustomChipInput acValue={addon.discountPointTypes} acOptions={getPointTypes()} inputLabel="Point Types to apply discount" getLabel={getPointTypeLabel} selectProp={addon} />
        </div>
        <div class={col6}>
            <Select bind:value={addon.discountOperator} label="Operator" variant="filled">
                {#each discountOperators as operator (operator.text)}
                    <Option value={operator.value}>{operator.text}</Option>
                {/each}
            </Select>
        </div>
        <div class={col6}>
            <Textfield bind:value={() => addon.discountValue ?? 0, (e) => addon.discountValue = e} label="Discount Value" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.duplicateRow ?? false, (e) => addon.duplicateRow = e} onchange={() => {
            if (!addon.duplicateRow) {
                delete addon.duplicateRow;
                delete addon.dRowAddSufReq;
                delete addon.dRowAddSufFunc;
                delete addon.duplicateRowId;
                delete addon.duplicateRowPlace;
            }
        }} />
        {#snippet label()}
            Duplicate a Row
        {/snippet}
    </FormField>
    {#if addon.duplicateRow}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.dRowAddSufReq ?? false, (e) => addon.dRowAddSufReq = e} onchange={() => {
                if (!addon.dRowAddSufReq) {
                    delete addon.dRowAddSufReq;
                }
            }} />
            {#snippet label()}
                Do Not Add Suffix to Requirement IDs
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.dRowAddSufFunc ?? false, (e) => addon.dRowAddSufFunc = e} onchange={() => {
                if (!addon.dRowAddSufFunc) {
                    delete addon.dRowAddSufFunc;
                }
            }} />
            {#snippet label()}
                Do Not Add Suffix to Function IDs
            {/snippet}
        </FormField>                                                
        <div class="col-12 m-1 px-4">
            IDs in the duplicated row will have a suffix (e.g., /D#n).
        </div>
        <div class="col-12 m-1 px-2">
            <Autocomplete
                combobox
                options={isBackpack ? getBackpackRows() : getRows()}
                getOptionLabel={getRowLabel}
                bind:value={addon.duplicateRowId}
                label="Source Row (to be duplicated)"
                toggle={true}
                showMenuWithNoInput={true}
                selectOnExactMatch={false}
                textfield$variant="filled"
                class="w-100 p-0"
            />
            <Autocomplete
                combobox
                options={isBackpack ? getBackpackRows() : getRows()}
                getOptionLabel={getRowLabel}
                bind:value={addon.duplicateRowPlace}
                label="Target Placement (insert after)"
                toggle={true}
                showMenuWithNoInput={true}
                selectOnExactMatch={false}
                textfield$variant="filled"
                class="w-100 p-0"
            />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isContentHidden ?? false, (e) => addon.isContentHidden = e} onchange={() => {
            if (addon.isContentHidden) {
                addon.hiddenContentsRow = [];
                addon.hiddenContentsType = [];
            } else {
                delete addon.isContentHidden;
                delete addon.hiddenContentsRow;
                delete addon.hiddenContentsType;
            }
        }} />
        {#snippet label()}
            Hide the Contents of Choices
        {/snippet}
    </FormField>
    {#if addon.isContentHidden}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={addon.hiddenContentsRow} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Target Row" getLabel={getRowLabel} selectProp={addon} />
            <CustomChipInput acValue={addon.hiddenContentsType} acOptions={hideContentValue} inputLabel="Target Content" getLabel={(e) => hideContentText[parseInt(e) - 1]} selectProp={addon} />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.addToAllowChoice ?? false, (e) => addon.addToAllowChoice = e} onchange={() => {
            if (addon.addToAllowChoice) {
                addon.idOfAllowChoice = [];
            } else {
                delete addon.addToAllowChoice;
                delete addon.idOfAllowChoice;
                delete addon.numbAddToAllowChoice;
            }
        }} />
        {#snippet label()}
            Adjust Allowed Choices for Rows
        {/snippet}
    </FormField>
    {#if addon.addToAllowChoice}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={addon.idOfAllowChoice} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Target Row" getLabel={getRowLabel} selectProp={addon} />
            <Textfield bind:value={() => addon.numbAddToAllowChoice ?? 0, (e) => addon.numbAddToAllowChoice = e} label="Number to increase or decrease" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.showAllAddons ?? false, (e) => addon.showAllAddons = e} onchange={() => {
            if (!addon.showAllAddons) {
                delete addon.showAllAddons;
            }
        }} />
        {#snippet label()}
            Show All Addons
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.changeTemplates ?? false, (e) => addon.changeTemplates = e} onchange={() => {
            if (!addon.changeTemplates) {
                delete addon.changeTemplates;
                delete addon.changeTemplatesList;
                delete addon.changeToThisTemplate;
            } else {
                addon.changeToThisTemplate = 1;
            }
        }} />
        {#snippet label()}
            Change Image Template
        {/snippet}
    </FormField>
    {#if addon.changeTemplates}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.changeAddonTemplate ?? false, (e) => addon.changeAddonTemplate = e} onchange={() => {
                if (!addon.changeAddonTemplate) {
                    delete addon.changeAddonTemplate;
                }
            }} />
            {#snippet label()}
                Change Addon Image Template too
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to change multiple items (ID,ID,ID).
        </div>
        <div class="col-12 pe-1">
            <Select bind:value={() => addon.changeToThisTemplate ?? 1, (e) => addon.changeToThisTemplate = e} label="Template" variant="filled" alwaysFloat={true}>
                {#each templates as template (template.text)}
                    <Option value={template.value}>{template.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="col-12 mt-0 m-1 px-2">
            <Textfield bind:value={() => addon.changeTemplatesList ?? '', (e) => addon.changeTemplatesList = e} label="Row / Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.changeWidth ?? false, (e) => addon.changeWidth = e} onchange={() => {
            if (!addon.changeWidth) {
                delete addon.changeWidth;
                delete addon.changeWidthList;
                delete addon.changeToThisWidth;
            } else {
                addon.changeToThisWidth = '';
            }
        }} />
        {#snippet label()}
            Change Choices Per Row
        {/snippet}
    </FormField>
    {#if addon.changeWidth}
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to change multiple items (ID,ID,ID).
        </div>
        <div class="col-12 pe-1">
            <Select bind:value={() => addon.changeToThisWidth ?? '', (e) => addon.changeToThisWidth = e} label="Template" variant="filled" alwaysFloat={true}>
                {#each objectWidths as objectWidth (objectWidth.text)}
                    <Option value={objectWidth.value}>{objectWidth.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="col-12 mt-0 m-1 px-2">
            <Textfield bind:value={() => addon.changeWidthList ?? '', (e) => addon.changeWidthList = e} label="Row / Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
</div>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Checkbox from '@smui/checkbox';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import FormField from '@smui/form-field';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { objectWidths } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import { getPointTypes, getGroups, getBackpackRows, getRows, getBackpackSelectables, getSelectables } from '$lib/store/editor/id-lists.svelte';
    import { getPointTypeLabel, getRowLabel, getGroupLabel } from '$lib/store/editor/labels';
    import type { Choice, Addon, SelectableAddon } from '$core/store/types';

    // Extracted verbatim from EditAddon.svelte by tools/refactor/extract-component.mjs.
    let { addon, col6, isBackpack, templates }: { addon: Addon | SelectableAddon; col6: string; isBackpack: boolean; templates: { text: string, value: number }[] } = $props();

    const discountOperators = [{
        text: '+ Plus',
        value: '1'
    }, {
        text: '- Minus',
        value: '2'
    }, {
        text: '× Multiply',
        value: '3'
    }, {
        text: '÷ Divide',
        value: '4'
    }, {
        text: '= Assignment',
        value: '5'
    }];

    const hideContentValue = ['1', '2', '3', '4', '5', '6', '7', '8'];

    const hideContentText = ['Title of Choice', 'Image of Choice', 'Text of Choice', 'Score of Choice', 'Requirement of Choice', 'Title of Addon', 'Image of Addon', 'Text of Addon'];
</script>
