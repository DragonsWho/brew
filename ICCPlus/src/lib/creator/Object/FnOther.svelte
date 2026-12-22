<div class:disabled={choice.isActive} class="row gy-3">
    <Toggle of={choice} key="cleanACtivatedOnSelect" class="col-12 m-1 p-0" clear>Clear All Selected Choices</Toggle>
    <Toggle of={choice} key="activateOtherChoice" class="col-12 m-1 p-0"
        clear={[
            'isNotDeactivate', 'isAllowDeselect', 'isActivateRandom', 'numActivateRandom', 'activateThisChoice',
            'activateAfterReset',
        ]}
    >Force Other Choices to Be Active</Toggle>
    {#if choice.activateOtherChoice}
        <Toggle of={choice} key="isNotDeactivate" class="col-12 m-1 p-0" clear>Keep Other Choices Active when Deselected</Toggle>
        <Toggle of={choice} key="isAllowDeselect" class="col-12 m-1 p-0" clear={['activateAfterReset']}>Allow Deselection of Activated Choices</Toggle>
        {#if choice.isAllowDeselect && choice.notDeselectedByClean}
            <Toggle of={choice} key="activateAfterReset" class="col-12 m-1 p-0" clear>Activate Choices Again After Reset</Toggle>
        {/if}
        <Toggle of={choice} key="isNotActiveUnselectable" class="col-12 m-1 p-0" clear>Prevent Activation of Unselectable Choices</Toggle>
        <Toggle of={choice} key="isActivateRandom" class="col-12 m-1 p-0" on={() => ({ numActivateRandom: 0 })} clear>Activate Choices at Random</Toggle>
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
    <Toggle of={choice} key="deactivateOtherChoice" class="col-12 m-1 p-0" clear={['deactivateThisChoice']}>Deactivate Other Choices</Toggle>
    {#if choice.deactivateOtherChoice}
        <div class="col-12 m-1 px-4">
            Using the same ID multiple times may cause issues. You can use comma to activate multiple choices (ID,ID,ID/ON#1).
        </div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.deactivateThisChoice ?? '', (e) => choice.deactivateThisChoice = e} label="Choice / Group IDs" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="discountOther" class="col-12 m-1 p-0"
        on={() => ({ discountGroups: [], discountPointTypes: [], discountValue: 0, ...(isAddon ? {} : { discountShow: true, discountTextDuplicated: true }) })}
        clear={[
            'discountLowLimitIsOn', 'discountLowLimit', 'discountShow', 'discountBeforeText', 'discountAfterText',
            'isDisChoices', 'discountGroups', 'discountChoices', 'discountRows', 'discountPointTypes', 'discountOperator',
            'discountValue', 'discountTextDuplicated', 'replaceScoreText', 'hideScoreValue', 'hideScoreIcon',
            'useDiscountCount', 'discountCount', 'countPerSelection', 'showOrigScore',
        ]}
    >Discount Other Choices</Toggle>
    {#if choice.discountOther}
        <Toggle of={choice} key="stackableDiscount" class="col-12 m-1 p-0" clear>Allow Stacking Discounts</Toggle>
        <Toggle of={choice} key="discountLowLimitIsOn" class="col-12 m-1 p-0"
            on={() => ({ discountLowLimit: 0 })}
            clear={['discountLowLimit']}
        >Enable Minimum Score Cap</Toggle>
        {#if choice.discountLowLimitIsOn}
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => choice.discountLowLimit ?? 0, (e) => choice.discountLowLimit = e} label="Score Cap" type="number" variant="filled" />
            </div>
        {/if}
        <Toggle of={choice} key="discountShow" class="col-12 m-1 p-0"
            on={() => ({ discountTextDuplicated: true })}
            clear={[
                'discountBeforeText', 'discountAfterText', 'discountTextDuplicated', 'replaceScoreText', 'hideScoreValue',
                'hideScoreIcon', 'showOrigScore',
            ]}
        >Display Discounted Score</Toggle>
        {#if choice.discountShow}
            <Toggle of={choice} key="discountTextDuplicated" class="col-12 m-1 p-0" clear>Display Repeated Text Only Once</Toggle>
            <Toggle of={choice} key="showOrigScore" class="col-12 m-1 p-0" clear>Display Original Score</Toggle>
            <Toggle of={choice} key="replaceScoreText" class="col-12 m-1 p-0"
                on={() => ({ discountTextDuplicated: true })}
                clear={['hideScoreValue', 'hideScoreIcon']}
            >Replace Score Text Completely</Toggle>
            {#if choice.replaceScoreText}
                <Toggle of={choice} key="hideScoreValue" class="col-12 m-1 p-0" clear>Hide Score Value</Toggle>
                <Toggle of={choice} key="hideScoreIcon" class="col-12 m-1 p-0" clear>Hide Score Icon</Toggle>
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
        <Toggle of={choice} key="useDiscountCount" class="col-12 m-1 p-0"
            on={() => ({ discountCount: 0 })}
            clear={['discountCount', 'countPerSelection']}
        >Specify Number of Choices to Be Discounted</Toggle>
        {#if choice.useDiscountCount}
            <Toggle of={choice} key="countPerSelection" class="col-12 m-1 p-0" clear>Count Multi-Choice Selections Separately</Toggle>
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => choice.discountCount ?? 0, (e) => choice.discountCount = e} onchange={() => choice.discountCount = Math.max(0, choice.discountCount || 0)} label="Number of choices" type="number" input$min={0} variant="filled" />
            </div>
        {/if}
        <Toggle of={choice} key="isDisChoices" class="col-12 m-1 p-0"
            on={() => ({ discountChoices: [], discountRows: [] })}
            clear={['discountChoices', 'discountRows']}
            onchange={(on) => {
                if (on) {
                    delete choice.discountGroups;
                } else {
                    choice.discountGroups = [];
                }
            }}
        >Select Individual Choices Instead of Groups</Toggle>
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
    <Toggle of={choice} key="duplicateRow" class="col-12 m-1 p-0"
        clear={['dRowAddSufReq', 'dRowAddSufFunc', 'duplicateRowId', 'duplicateRowPlace']}
    >Duplicate a Row</Toggle>
    {#if choice.duplicateRow}
        <Toggle of={choice} key="dRowAddSufReq" class="col-12 m-1 p-0" clear>Do Not Add Suffix to Requirement IDs</Toggle>
        <Toggle of={choice} key="dRowAddSufFunc" class="col-12 m-1 p-0" clear>Do Not Add Suffix to Function IDs</Toggle>                                                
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
    <Toggle of={choice} key="isContentHidden" class="col-12 m-1 p-0"
        on={() => ({ hiddenContentsRow: [], hiddenContentsType: [] })}
        clear={['hiddenContentsRow', 'hiddenContentsType']}
    >Hide the Contents of Choices</Toggle>
    {#if choice.isContentHidden}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.hiddenContentsRow} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Target Row" getLabel={getRowLabel} selectProp={choice} />
            <CustomChipInput acValue={choice.hiddenContentsType} acOptions={isAddon ? hideContentValue.slice(0, 8) : hideContentValue} inputLabel="Target Content" getLabel={(e) => hideContentText[parseInt(e) - 1]} selectProp={choice} />
        </div>
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="addToAllowChoice" class="col-12 m-1 p-0"
        on={() => ({ idOfAllowChoice: [] })}
        clear={['idOfAllowChoice', 'numbAddToAllowChoice']}
    >Adjust Allowed Choices for Rows</Toggle>
    {#if choice.addToAllowChoice}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.idOfAllowChoice} acOptions={isBackpack ? getBackpackRows() : getRows()} inputLabel="Target Row" getLabel={getRowLabel} selectProp={choice} />
            <Textfield bind:value={() => choice.numbAddToAllowChoice ?? 0, (e) => choice.numbAddToAllowChoice = e} label="Number to increase or decrease" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="showAllAddons" class="col-12 m-1 p-0" clear>Show All Addons</Toggle>
    <Toggle of={choice} key="changeTemplates" class="col-12 m-1 p-0"
        on={() => ({ changeToThisTemplate: 1 })}
        clear={['changeTemplatesList', 'changeToThisTemplate']}
    >Change Image Template</Toggle>
    {#if choice.changeTemplates}
        <Toggle of={choice} key="changeAddonTemplate" class="col-12 m-1 p-0" clear>Change Addon Image Template too</Toggle>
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
    <Toggle of={choice} key="changeWidth" class="col-12 m-1 p-0"
        on={() => ({ changeToThisWidth: '' })}
        clear={['changeWidthList', 'changeToThisWidth']}
    >Change Choices Per Row</Toggle>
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
    import Toggle from '$core/shared/Toggle.svelte';
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/index';
    import type { Choice } from '$core/store/types';
    import { objectWidths } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import { getRowLabel, getGroupLabel, getPointTypeLabel } from '$lib/store/editor/labels';
    import { getGroups, getPointTypes, getRows, getBackpackRows, getSelectables, getBackpackSelectables } from '$lib/store/editor/id-lists.svelte';

    let { choice, isAddon, col6, isBackpack, templates }: { choice: Choice; isAddon: boolean; col6: string; isBackpack?: boolean; templates: { text: string, value: number }[] } = $props();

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
