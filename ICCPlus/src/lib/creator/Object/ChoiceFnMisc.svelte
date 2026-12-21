<div class:disabled={choice.isActive} class="row gy-3">
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.multiplyPointtypeIsOn ?? false, (e) => choice.multiplyPointtypeIsOn = e} onchange={() => {
            if (choice.multiplyPointtypeIsOn) {
                choice.pointTypeToMultiply = [];
                choice.multiplyWithThis = 0;
            } else {
                delete choice.multiplyPointtypeIsOn;
                delete choice.multiplyPointtypeIsId;
                delete choice.pointTypeToMultiply;
                delete choice.multiplyWithThis;
            }
        }} />
        {#snippet label()}
            Multiply into Point Types
        {/snippet}
    </FormField>
    {#if choice.multiplyPointtypeIsOn}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.multiplyPointtypeIsId ?? false, (e) => choice.multiplyPointtypeIsId = e} onchange={() => {
                if (choice.multiplyPointtypeIsId) {
                    delete choice.multiplyWithThis;
                } else {
                    delete choice.multiplyPointtypeIsId;
                    choice.multiplyWithThis = 0;
                }
            }} />
            {#snippet label()}
                Use a Point Type as multiplier
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.pointTypeToMultiply} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={choice} />
                {#if choice.multiplyPointtypeIsId}
                    <Autocomplete
                        options={getPointTypes()}
                        getOptionLabel={getPointTypeLabel}
                        bind:value={choice.multiplyWithThis}
                        label="Multiplied by"
                        toggle={true}
                        showMenuWithNoInput={true}
                        textfield$variant="filled"
                        class="w-100 p-0"
                    />
                {:else}
                    <Textfield bind:value={() => choice.multiplyWithThis ?? 0, (e) => choice.multiplyWithThis = e} label="Multiplied by" type="number" variant="filled" />
                {/if}
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.dividePointtypeIsOn ?? false, (e) => choice.dividePointtypeIsOn = e} onchange={() => {
            if (choice.dividePointtypeIsOn) {
                choice.pointTypeToDivide = [];
                choice.divideWithThis = 0;
            } else {
                delete choice.dividePointtypeIsOn;
                delete choice.pointTypeToDivide;
                delete choice.divideWithThis;
            }
        }} />
        {#snippet label()}
            Divide into Point Types
        {/snippet}
    </FormField>
    {#if choice.dividePointtypeIsOn}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.pointTypeToDivide} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={choice} />
            <Textfield bind:value={() => choice.divideWithThis ?? 0, (e) => choice.divideWithThis = e} label="Divided by" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.setPointtypeIsOn ?? false, (e) => choice.setPointtypeIsOn = e} onchange={() => {
            if (choice.setPointtypeIsOn) {
                choice.pointTypeToSet = [];
                choice.setWithThis = '';
            } else {
                delete choice.setPointtypeIsOn;
                delete choice.pointTypeToSet;
                delete choice.setWithThis;
            }
        }} />
        {#snippet label()}
            Set Point Types Value
        {/snippet}
    </FormField>
    {#if choice.setPointtypeIsOn}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.pointTypeToSet} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={choice} />
            <Textfield bind:value={() => choice.setWithThis ?? '', (e) => choice.setWithThis = e} label="Expression" input$placeholder="{'{point ID}'} * 2" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isChangeVariables ?? false, (e) => choice.isChangeVariables = e} onchange={() => {
            if (choice.isChangeVariables) {
                choice.changedVariables = [];
                choice.changeType = '1';
            } else {
                delete choice.isChangeVariables;
                delete choice.changedVariables;
                delete choice.changeType;
            }
        }} />
        {#snippet label()}
            Set Variable Status
        {/snippet}
    </FormField>
    {#if choice.isChangeVariables}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.changedVariables} acOptions={getVariables()} inputLabel="Target Variable" selectProp={choice} />
            <Select bind:value={choice.changeType} label="Value" variant="filled">
                {#each variableTypes as type (type.text)}
                    <Option value={type.value}>{type.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.textfieldIsOn ?? false, (e) => choice.textfieldIsOn = e} onchange={() => {
            if (choice.textfieldIsOn) {
                choice.wordChangeSelect = '';
                choice.wordChangeDeselect = '';
                delete choice.confirmIsOn;
            } else {
                delete choice.textfieldIsOn;
                delete choice.customTextfieldIsOn;
                delete choice.idOfTheTextfieldWord;
                delete choice.wordPromptText;
                delete choice.wordChangeSelect;
                delete choice.wordChangeDeselect;
            }
        }} />
        {#snippet label()}
            Change Word
        {/snippet}
    </FormField>
    {#if choice.textfieldIsOn}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.customTextfieldIsOn ?? false, (e) => choice.customTextfieldIsOn = e} onchange={() => {
                if (choice.customTextfieldIsOn) {
                    choice.wordPromptText = '';
                } else {
                    delete choice.customTextfieldIsOn;
                    delete choice.wordPromptText;
                }
            }} />
            {#snippet label()}
                Allows the Player to Set Word
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-2">
            <Autocomplete
                options={getWords()}
                bind:value={choice.idOfTheTextfieldWord}
                label="Word ID"
                toggle={true}
                showMenuWithNoInput={true}
                textfield$variant="filled"
                class="w-100 p-0"
            />
            {#if choice.customTextfieldIsOn}
                <Textfield bind:value={() => choice.wordPromptText ?? '', (e) => choice.wordPromptText = e} label="Prompt Text" variant="filled" />
            {:else}
                <Textfield bind:value={() => choice.wordChangeSelect ?? '', (e) => choice.wordChangeSelect = e} label="Replacement Text when Selected" variant="filled" />
            {/if}
            <Textfield bind:value={() => choice.wordChangeDeselect ?? '', (e) => choice.wordChangeDeselect = e} label="Replacement Text when Deselected" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.confirmIsOn ?? false, (e) => choice.confirmIsOn = e} onchange={() => {
            if (choice.confirmIsOn) {
                choice.wordPromptText = '';
                delete choice.textfieldIsOn;
                delete choice.customTextfieldIsOn;
                delete choice.idOfTheTextfieldWord;
                delete choice.wordPromptText;
                delete choice.wordChangeSelect;
                delete choice.wordChangeDeselect;
            } else {
                delete choice.confirmIsOn;
                delete choice.wordPromptText;
            }
        }} />
        {#snippet label()}
            Show Confirm Dialog
        {/snippet}
    </FormField>
    {#if choice.confirmIsOn}
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.wordPromptText ?? '', (e) => choice.wordPromptText = e} label="Dialog Text" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.backpackBtnRequirement ?? false, (e) => choice.backpackBtnRequirement = e} onchange={() => {
            if (choice.backpackBtnRequirement) {
                app.hideBackpackBtn += 1;
            } else {
                delete choice.backpackBtnRequirement;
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
    import Textfield from '$core/custom/textfield/index';
    import type { Choice } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import { getPointTypes, getVariables, getWords } from '$lib/store/editor/id-lists.svelte';

    // Extracted verbatim from EditObject.svelte by tools/refactor/extract-component.mjs.
    let { choice }: { choice: Choice } = $props();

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
