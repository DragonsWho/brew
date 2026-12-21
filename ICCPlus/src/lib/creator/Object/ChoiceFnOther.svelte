<div class:disabled={choice.isActive} class="row gy-3">
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.cleanACtivatedOnSelect ?? false, (e) => choice.cleanACtivatedOnSelect = e} onchange={() => {
            if (!choice.cleanACtivatedOnSelect) delete choice.cleanACtivatedOnSelect;
        }} />
        {#snippet label()}
            Clear All Selected Choices
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.activateOtherChoice ?? false, (e) => choice.activateOtherChoice = e} onchange={() => {
            if (!choice.activateOtherChoice) {
                delete choice.activateOtherChoice;
                delete choice.isNotDeactivate;
                delete choice.isAllowDeselect;
                delete choice.isActivateRandom;
                delete choice.numActivateRandom;
                delete choice.activateThisChoice;
                delete choice.activateAfterReset;
            }
        }} />
        {#snippet label()}
            Force Other Choices to Be Active
        {/snippet}
    </FormField>
    {#if choice.activateOtherChoice}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.isNotDeactivate ?? false, (e) => choice.isNotDeactivate = e} onchange={() => {
                if (!choice.isNotDeactivate) delete choice.isNotDeactivate;
            }} />
            {#snippet label()}
                Keep Other Choices Active when Deselected
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.isAllowDeselect ?? false, (e) => choice.isAllowDeselect = e} onchange={() => {
                if (!choice.isAllowDeselect) {
                    delete choice.isAllowDeselect;
                    delete choice.activateAfterReset;
                }
            }} />
            {#snippet label()}
                Allow Deselection of Activated Choices
            {/snippet}
        </FormField>
        {#if choice.isAllowDeselect && choice.notDeselectedByClean}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.activateAfterReset ?? false, (e) => choice.activateAfterReset = e} onchange={() => {
                    if (!choice.activateAfterReset) delete choice.activateAfterReset;
                }} />
                {#snippet label()}
                    Activate Choices Again After Reset
                {/snippet}
            </FormField>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.isNotActiveUnselectable ?? false, (e) => choice.isNotActiveUnselectable = e} onchange={() => {
                if (!choice.isNotActiveUnselectable) delete choice.isNotActiveUnselectable;
            }} />
            {#snippet label()}
                Prevent Activation of Unselectable Choices
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.isActivateRandom ?? false, (e) => choice.isActivateRandom = e} onchange={() => {
                if (!choice.isActivateRandom) delete choice.isActivateRandom;
                else choice.numActivateRandom = 0;
            }} />
            {#snippet label()}
                Activate Choices at Random
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to activate multiple choices (ID,ID,ID/ON#1).
        </div>
        <div class="col-12 m-1 px-2">
            {#if choice.isActivateRandom}
                <Textfield bind:value={() => choice.numActivateRandom ?? 0, (e) => choice.numActivateRandom = e} label="Number of choices to activate" type="number" variant="filled" />
            {/if}
            <Textfield bind:value={() => choice.activateThisChoice ?? '', (e) => choice.activateThisChoice = e} label="Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.deactivateOtherChoice ?? false, (e) => choice.deactivateOtherChoice = e} onchange={() => {
            if (!choice.deactivateOtherChoice) {
                delete choice.deactivateOtherChoice;
                delete choice.deactivateThisChoice;
            }
        }} />
        {#snippet label()}
            Deactivate Other Choices
        {/snippet}
    </FormField>
    {#if choice.deactivateOtherChoice}
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to activate multiple choices (ID,ID,ID/ON#1).
        </div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.deactivateThisChoice ?? '', (e) => choice.deactivateThisChoice = e} label="Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.discountOther ?? false, (e) => choice.discountOther = e} onchange={() => {
            if (choice.discountOther) {
                choice.discountGroups = [];
                choice.discountPointTypes = [];
                choice.discountValue = 0;
                choice.discountShow = true;
                choice.discountTextDuplicated = true;
            } else {
                delete choice.discountOther;
                delete choice.discountLowLimitIsOn;
                delete choice.discountLowLimit;
                delete choice.discountShow;
                delete choice.discountBeforeText;
                delete choice.discountAfterText
                delete choice.isDisChoices;
                delete choice.discountGroups;
                delete choice.discountChoices;
                delete choice.discountRows;
                delete choice.discountPointTypes;
                delete choice.discountOperator;
                delete choice.discountValue;
                delete choice.discountTextDuplicated;
                delete choice.replaceScoreText;
                delete choice.hideScoreValue;
                delete choice.hideScoreIcon;
                delete choice.useDiscountCount;
                delete choice.discountCount;
                delete choice.countPerSelection;
                delete choice.showOrigScore;
            }
        }} />
        {#snippet label()}
            Discount Other Choices
        {/snippet}
    </FormField>
    {#if choice.discountOther}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.stackableDiscount ?? false, (e) => choice.stackableDiscount = e} onchange={() => {
                if (!choice.stackableDiscount) delete choice.stackableDiscount;
            }} />
            {#snippet label()}
                Allow Stacking Discounts
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.discountLowLimitIsOn ?? false, (e) => choice.discountLowLimitIsOn = e} onchange={() => {
                if (!choice.discountLowLimitIsOn) {
                    delete choice.discountLowLimitIsOn;
                    delete choice.discountLowLimit;
                } else {
                    choice.discountLowLimit = 0;
                }
            }} />
            {#snippet label()}
                Enable Minimum Score Cap
            {/snippet}
        </FormField>
        {#if choice.discountLowLimitIsOn}
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => choice.discountLowLimit ?? 0, (e) => choice.discountLowLimit = e} label="Score Cap" type="number" variant="filled" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.discountShow ?? false, (e) => choice.discountShow = e} onchange={() => {
                if (choice.discountShow) {
                    choice.discountTextDuplicated = true;
                } else {
                    delete choice.discountShow;
                    delete choice.discountBeforeText;
                    delete choice.discountAfterText;
                    delete choice.discountTextDuplicated;
                    delete choice.replaceScoreText;
                    delete choice.hideScoreValue;
                    delete choice.hideScoreIcon;
                    delete choice.showOrigScore;
                }
            }} />
            {#snippet label()}
                Display Discounted Score
            {/snippet}
        </FormField>
        {#if choice.discountShow}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.discountTextDuplicated ?? false, (e) => choice.discountTextDuplicated = e} onchange={() => {
                    if (!choice.discountTextDuplicated) delete choice.discountTextDuplicated;
                }} />
                {#snippet label()}
                    Display Repeated Text Only Once
                {/snippet}
            </FormField>
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.showOrigScore ?? false, (e) => choice.showOrigScore = e} onchange={() => {
                    if (!choice.showOrigScore) {
                        delete choice.showOrigScore;
                    }
                }} />
                {#snippet label()}
                    Display Original Score
                {/snippet}
            </FormField>
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.replaceScoreText ?? false, (e) => choice.replaceScoreText = e} onchange={() => {
                    if (!choice.replaceScoreText) {
                        delete choice.replaceScoreText;
                        delete choice.hideScoreValue;
                        delete choice.hideScoreIcon;
                    } else {
                        choice.discountTextDuplicated = true;
                    }
                }} />
                {#snippet label()}
                    Replace Score Text Completely
                {/snippet}
            </FormField>
            {#if choice.replaceScoreText}
                <FormField class="col-12 m-1 p-0">
                    <Checkbox bind:checked={() => choice.hideScoreValue ?? false, (e) => choice.hideScoreValue = e} onchange={() => {
                        if (!choice.hideScoreValue) {
                            delete choice.hideScoreValue;
                        }
                    }} />
                    {#snippet label()}
                        Hide Score Value
                    {/snippet}
                </FormField>
                <FormField class="col-12 m-1 p-0">
                    <Checkbox bind:checked={() => choice.hideScoreIcon ?? false, (e) => choice.hideScoreIcon = e} onchange={() => {
                        if (!choice.hideScoreIcon) {
                            delete choice.hideScoreIcon;
                        }
                    }} />
                    {#snippet label()}
                        Hide Score Icon
                    {/snippet}
                </FormField>
                <div class={col6}>
                    <Textfield bind:value={() => choice.discountBeforeText ?? '', (e) => choice.discountBeforeText = e} label="Text Before" variant="filled" />
                </div>
                <div class={col6}>
                    <Textfield bind:value={() => choice.discountAfterText ?? '', (e) => choice.discountAfterText = e} label="Text After" variant="filled" />
                </div>
            {:else}
                <div class={col6}>
                    <Textfield bind:value={() => choice.discountBeforeText ?? '', (e) => choice.discountBeforeText = e} label="Added to Text Before" variant="filled" />
                </div>
                <div class={col6}>
                    <Textfield bind:value={() => choice.discountAfterText ?? '', (e) => choice.discountAfterText = e} label="Added to Text After" variant="filled" />
                </div>
            {/if}
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.useDiscountCount ?? false, (e) => choice.useDiscountCount = e} onchange={() => {
                if (choice.useDiscountCount) {
                    choice.discountCount = 0;
                } else {
                    delete choice.useDiscountCount;
                    delete choice.discountCount;
                    delete choice.countPerSelection;
                }
            }} />
            {#snippet label()}
                Specify Number of Choices to Be Discounted
            {/snippet}
        </FormField>
        {#if choice.useDiscountCount}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.countPerSelection ?? false, (e) => choice.countPerSelection = e} onchange={() => {
                    if (!choice.countPerSelection) {
                        delete choice.countPerSelection;
                    }
                }} />
                {#snippet label()}
                    Count Multi-Choice Selections Separately
                {/snippet}
            </FormField>
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => choice.discountCount ?? 0, (e) => choice.discountCount = e} onchange={() => choice.discountCount = Math.max(0, choice.discountCount || 0)} label="Number of choices" type="number" input$min={0} variant="filled" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.isDisChoices ?? false, (e) => choice.isDisChoices = e} onchange={() => {
                if (choice.isDisChoices) {
                    choice.discountChoices = [];
                    choice.discountRows = [];
                    delete choice.discountGroups;
                } else {
                    choice.discountGroups = [];
                    delete choice.isDisChoices;
                    delete choice.discountChoices;
                    delete choice.discountRows;
                }
            }} />
            {#snippet label()}
                Select Individual Choices Instead of Groups
            {/snippet}
        </FormField>
        {#if choice.isDisChoices}
            <div class="col-12 m-1 px-4">
                Do not select choices that are already included in the selected rows.
            </div>
        {/if}
        <div class="col-12 m-1 px-2">
            {#if choice.isDisChoices}
                <CustomChipInput acValue={choice.discountRows} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Rows to apply discount" getLabel={getRowLabel} selectProp={choice} />
                <CustomChipInput acValue={choice.discountChoices} acOptions={isBackpack ? getBackpackSelectables() : getSelectables()} inputLabel="Choices to apply discount" getLabel={getChoiceLabel} selectProp={choice} />
            {:else}
                <CustomChipInput acValue={choice.discountGroups} acOptions={getGroups()} inputLabel="Groups to apply discount" getLabel={getGroupLabel} selectProp={choice} />
            {/if}
            <CustomChipInput acValue={choice.discountPointTypes} acOptions={getPointTypes()} inputLabel="Point Types to apply discount" getLabel={getPointTypeLabel} selectProp={choice} />
        </div>
        <div class={col6}>
            <Select bind:value={choice.discountOperator} label="Operator" variant="filled">
                {#each discountOperators as operator (operator.text)}
                    <Option value={operator.value}>{operator.text}</Option>
                {/each}
            </Select>
        </div>
        <div class={col6}>
            <Textfield bind:value={() => choice.discountValue ?? 0, (e) => choice.discountValue = e} label="Discount Value" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.duplicateRow ?? false, (e) => choice.duplicateRow = e} onchange={() => {
            if (!choice.duplicateRow) {
                delete choice.duplicateRow;
                delete choice.dRowAddSufReq;
                delete choice.dRowAddSufFunc;
                delete choice.duplicateRowId;
                delete choice.duplicateRowPlace;
            }
        }} />
        {#snippet label()}
            Duplicate a Row
        {/snippet}
    </FormField>
    {#if choice.duplicateRow}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.dRowAddSufReq ?? false, (e) => choice.dRowAddSufReq = e} onchange={() => {
                if (!choice.dRowAddSufReq) {
                    delete choice.dRowAddSufReq;
                }
            }} />
            {#snippet label()}
                Do Not Add Suffix to Requirement IDs
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.dRowAddSufFunc ?? false, (e) => choice.dRowAddSufFunc = e} onchange={() => {
                if (!choice.dRowAddSufFunc) {
                    delete choice.dRowAddSufFunc;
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
                bind:value={choice.duplicateRowId}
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
                bind:value={choice.duplicateRowPlace}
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
        <Checkbox bind:checked={() => choice.isContentHidden ?? false, (e) => choice.isContentHidden = e} onchange={() => {
            if (choice.isContentHidden) {
                choice.hiddenContentsRow = [];
                choice.hiddenContentsType = [];
            } else {
                delete choice.isContentHidden;
                delete choice.hiddenContentsRow;
                delete choice.hiddenContentsType;
            }
        }} />
        {#snippet label()}
            Hide the Contents of Choices
        {/snippet}
    </FormField>
    {#if choice.isContentHidden}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.hiddenContentsRow} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Target Row" getLabel={getRowLabel} selectProp={choice} />
            <CustomChipInput acValue={choice.hiddenContentsType} acOptions={hideContentValue} inputLabel="Target Content" getLabel={(e) => hideContentText[parseInt(e) - 1]} selectProp={choice} />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.addToAllowChoice ?? false, (e) => choice.addToAllowChoice = e} onchange={() => {
            if (choice.addToAllowChoice) {
                choice.idOfAllowChoice = [];
            } else {
                delete choice.addToAllowChoice;
                delete choice.idOfAllowChoice;
                delete choice.numbAddToAllowChoice;
            }
        }} />
        {#snippet label()}
            Adjust Allowed Choices for Rows
        {/snippet}
    </FormField>
    {#if choice.addToAllowChoice}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.idOfAllowChoice} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Target Row" getLabel={getRowLabel} selectProp={choice} />
            <Textfield bind:value={() => choice.numbAddToAllowChoice ?? 0, (e) => choice.numbAddToAllowChoice = e} label="Number to increase or decrease" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.showAllAddons ?? false, (e) => choice.showAllAddons = e} onchange={() => {
            if (!choice.showAllAddons) {
                delete choice.showAllAddons;
            }
        }} />
        {#snippet label()}
            Show All Addons
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.changeTemplates ?? false, (e) => choice.changeTemplates = e} onchange={() => {
            if (!choice.changeTemplates) {
                delete choice.changeTemplates;
                delete choice.changeTemplatesList;
                delete choice.changeToThisTemplate;
            } else {
                choice.changeToThisTemplate = 1;
            }
        }} />
        {#snippet label()}
            Change Image Template
        {/snippet}
    </FormField>
    {#if choice.changeTemplates}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.changeAddonTemplate ?? false, (e) => choice.changeAddonTemplate = e} onchange={() => {
                if (!choice.changeAddonTemplate) {
                    delete choice.changeAddonTemplate;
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
            <Select bind:value={() => choice.changeToThisTemplate ?? 1, (e) => choice.changeToThisTemplate = e} label="Template" variant="filled" alwaysFloat={true}>
                {#each templates as template (template.text)}
                    <Option value={template.value}>{template.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="col-12 mt-0 m-1 px-2">
            <Textfield bind:value={() => choice.changeTemplatesList ?? '', (e) => choice.changeTemplatesList = e} label="Row / Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.changeWidth ?? false, (e) => choice.changeWidth = e} onchange={() => {
            if (!choice.changeWidth) {
                delete choice.changeWidth;
                delete choice.changeWidthList;
                delete choice.changeToThisWidth;
            } else {
                choice.changeToThisWidth = '';
            }
        }} />
        {#snippet label()}
            Change Choices Per Row
        {/snippet}
    </FormField>
    {#if choice.changeWidth}
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to change multiple items (ID,ID,ID).
        </div>
        <div class="col-12 pe-1">
            <Select bind:value={() => choice.changeToThisWidth ?? '', (e) => choice.changeToThisWidth = e} label="Template" variant="filled" alwaysFloat={true}>
                {#each objectWidths as objectWidth (objectWidth.text)}
                    <Option value={objectWidth.value}>{objectWidth.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="col-12 mt-0 m-1 px-2">
            <Textfield bind:value={() => choice.changeWidthList ?? '', (e) => choice.changeWidthList = e} label="Row / Choice / Group IDs" variant="filled" />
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
    import Textfield from '$core/custom/textfield/index';
    import type { Choice } from '$core/store/types';
    import { objectWidths } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import { getRowLabel, getGroupLabel, getPointTypeLabel } from '$lib/store/editor/labels';
    import { getGroups, getPointTypes, getRows, getBackpackRows, getSelectables, getBackpackSelectables } from '$lib/store/editor/id-lists.svelte';

    // Extracted verbatim from EditObject.svelte by tools/refactor/extract-component.mjs.
    let { choice, col6, isBackpack, templates }: { choice: Choice; col6: string; isBackpack?: boolean; templates: { text: string, value: number }[] } = $props();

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

    const hideContentValue = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

    const hideContentText = ['Title of Choice', 'Image of Choice', 'Text of Choice', 'Score of Choice', 'Requirement of Choice', 'Title of Addon', 'Image of Addon', 'Text of Addon', 'Unselected Addon', 'Unmet Addon'];
</script>
