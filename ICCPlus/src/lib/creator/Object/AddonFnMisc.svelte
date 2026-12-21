<div class:disabled={addon.isActive} class="row gy-3">
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.multiplyPointtypeIsOn ?? false, (e) => addon.multiplyPointtypeIsOn = e} onchange={() => {
            if (addon.multiplyPointtypeIsOn) {
                addon.pointTypeToMultiply = [];
                addon.multiplyWithThis = 0;
            } else {
                delete addon.multiplyPointtypeIsOn;
                delete addon.multiplyPointtypeIsId;
                delete addon.pointTypeToMultiply;
                delete addon.multiplyWithThis;
            }
        }} />
        {#snippet label()}
            Multiply into Point Types
        {/snippet}
    </FormField>
    {#if addon.multiplyPointtypeIsOn}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.multiplyPointtypeIsId ?? false, (e) => addon.multiplyPointtypeIsId = e} onchange={() => {
                if (addon.multiplyPointtypeIsId) {
                    delete addon.multiplyWithThis;
                } else {
                    delete addon.multiplyPointtypeIsId;
                    addon.multiplyWithThis = 0;
                }
            }} />
            {#snippet label()}
                Use a Point Type as multiplier
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={addon.pointTypeToMultiply} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={addon} />
                {#if addon.multiplyPointtypeIsId}
                    <Autocomplete
                        combobox
                        options={getPointTypes()}
                        getOptionLabel={getPointTypeLabel}
                        bind:value={addon.multiplyWithThis}
                        label="Multiplied by"
                        toggle={true}
                        showMenuWithNoInput={true}
                        selectOnExactMatch={false}
                        textfield$variant="filled"
                        class="w-100 p-0"
                    />
                {:else}
                    <Textfield bind:value={() => addon.multiplyWithThis ?? 0, (e) => addon.multiplyWithThis = e} label="Multiplied by" type="number" variant="filled" />
                {/if}
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.dividePointtypeIsOn ?? false, (e) => addon.dividePointtypeIsOn = e} onchange={() => {
            if (addon.dividePointtypeIsOn) {
                addon.pointTypeToDivide = [];
                addon.divideWithThis = 0;
            } else {
                delete addon.dividePointtypeIsOn;
                delete addon.pointTypeToDivide;
                delete addon.divideWithThis;
            }
        }} />
        {#snippet label()}
            Divide into Point Types
        {/snippet}
    </FormField>
    {#if addon.dividePointtypeIsOn}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={addon.pointTypeToDivide} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={addon} />
            <Textfield bind:value={() => addon.divideWithThis ?? 0, (e) => addon.divideWithThis = e} label="Divided by" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.setPointtypeIsOn ?? false, (e) => addon.setPointtypeIsOn = e} onchange={() => {
            if (addon.setPointtypeIsOn) {
                addon.pointTypeToSet = [];
                addon.setWithThis = '';
            } else {
                delete addon.setPointtypeIsOn;
                delete addon.pointTypeToSet;
                delete addon.setWithThis;
            }
        }} />
        {#snippet label()}
            Set Point Types Value
        {/snippet}
    </FormField>
    {#if addon.setPointtypeIsOn}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={addon.pointTypeToSet} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={addon} />
            <Textfield bind:value={() => addon.setWithThis ?? '', (e) => addon.setWithThis = e} label="Expression" input$placeholder="{'{point ID}'} * 2" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isChangeVariables ?? false, (e) => addon.isChangeVariables = e} onchange={() => {
            if (addon.isChangeVariables) {
                addon.changedVariables = [];
                addon.changeType = '1';
            } else {
                delete addon.isChangeVariables;
                delete addon.changedVariables;
                delete addon.changeType;
            }
        }} />
        {#snippet label()}
            Set Variable Status
        {/snippet}
    </FormField>
    {#if addon.isChangeVariables}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={addon.changedVariables} acOptions={getVariables()} inputLabel="Target Variable" selectProp={addon} />
            <Select bind:value={addon.changeType} label="Value" variant="filled">
                {#each variableTypes as type (type.text)}
                    <Option value={type.value}>{type.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.textfieldIsOn ?? false, (e) => addon.textfieldIsOn = e} onchange={() => {
            if (addon.textfieldIsOn) {
                addon.wordChangeSelect = '';
                addon.wordChangeDeselect = '';
                delete addon.confirmIsOn;
            } else {
                delete addon.textfieldIsOn;
                delete addon.customTextfieldIsOn;
                delete addon.idOfTheTextfieldWord;
                delete addon.wordPromptText;
                delete addon.wordChangeSelect;
                delete addon.wordChangeDeselect;
            }
        }} />
        {#snippet label()}
            Change Word
        {/snippet}
    </FormField>
    {#if addon.textfieldIsOn}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.customTextfieldIsOn ?? false, (e) => addon.customTextfieldIsOn = e} onchange={() => {
                if (addon.customTextfieldIsOn) {
                    addon.wordPromptText = '';
                } else {
                    delete addon.customTextfieldIsOn;
                    delete addon.wordPromptText;
                }
            }} />
            {#snippet label()}
                Allows the Player to Set Word
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-2">
            <Autocomplete
                combobox
                options={getWords()}
                bind:value={addon.idOfTheTextfieldWord}
                label="Word ID"
                toggle={true}
                showMenuWithNoInput={true}
                selectOnExactMatch={false}
                textfield$variant="filled"
                class="w-100 p-0"
            />
            {#if addon.customTextfieldIsOn}
                <Textfield bind:value={() => addon.wordPromptText ?? '', (e) => addon.wordPromptText = e} label="Prompt Text" variant="filled" />
            {:else}
                <Textfield bind:value={() => addon.wordChangeSelect ?? '', (e) => addon.wordChangeSelect = e} label="Replacement Text when Selected" variant="filled" />
            {/if}
            <Textfield bind:value={() => addon.wordChangeDeselect ?? '', (e) => addon.wordChangeDeselect = e} label="Replacement Text when Deselected" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.confirmIsOn ?? false, (e) => addon.confirmIsOn = e} onchange={() => {
            if (addon.confirmIsOn) {
                addon.wordPromptText = '';
                delete addon.textfieldIsOn;
                delete addon.customTextfieldIsOn;
                delete addon.idOfTheTextfieldWord;
                delete addon.wordPromptText;
                delete addon.wordChangeSelect;
                delete addon.wordChangeDeselect;
            } else {
                delete addon.confirmIsOn;
                delete addon.wordPromptText;
            }
        }} />
        {#snippet label()}
            Show Confirm Dialog
        {/snippet}
    </FormField>
    {#if addon.confirmIsOn}
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => addon.wordPromptText ?? '', (e) => addon.wordPromptText = e} label="Dialog Text" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.backpackBtnRequirement ?? false, (e) => addon.backpackBtnRequirement = e} onchange={() => {
            if (addon.backpackBtnRequirement) {
                app.hideBackpackBtn += 1;
            } else {
                delete addon.backpackBtnRequirement;
                app.hideBackpackBtn -= 1;
            }
        }} />
        {#snippet label()}
            Must Be Selected to Show Backpack Button
        {/snippet}
    </FormField>
</div>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Checkbox from '@smui/checkbox';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import FormField from '@smui/form-field';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { getPointTypes, getVariables, getWords } from '$lib/store/editor/id-lists.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import type { Addon, SelectableAddon } from '$core/store/types';

    // Extracted verbatim from EditAddon.svelte by tools/refactor/extract-component.mjs.
    let { addon }: { addon: Addon | SelectableAddon } = $props();

    const variableTypes = [{
        text: 'True',
        value: '1'
    }, {
        text: 'False',
        value: '2'
    }, {
        text: 'Toggle',
        value: '3'
    }];
</script>
