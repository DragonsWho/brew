<div class:disabled={choice.isActive} class="row gy-3">
    <Toggle of={choice} key="multiplyPointtypeIsOn" class="col-12 m-1 p-0"
        on={() => ({ pointTypeToMultiply: [], multiplyWithThis: 0 })}
        clear={['multiplyPointtypeIsId', 'pointTypeToMultiply', 'multiplyWithThis']}
    >Multiply into Point Types</Toggle>
    {#if choice.multiplyPointtypeIsOn}
        <Toggle of={choice} key="multiplyPointtypeIsId" class="col-12 m-1 p-0" clear
            onchange={(on) => {
                if (on) {
                    delete choice.multiplyWithThis;
                } else {
                    choice.multiplyWithThis = 0;
                }
            }}
        >Use a Point Type as multiplier</Toggle>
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
    <Toggle of={choice} key="dividePointtypeIsOn" class="col-12 m-1 p-0"
        on={() => ({ pointTypeToDivide: [], divideWithThis: 0 })}
        clear={['pointTypeToDivide', 'divideWithThis']}
    >Divide into Point Types</Toggle>
    {#if choice.dividePointtypeIsOn}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.pointTypeToDivide} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={choice} />
            <Textfield bind:value={() => choice.divideWithThis ?? 0, (e) => choice.divideWithThis = e} label="Divided by" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="setPointtypeIsOn" class="col-12 m-1 p-0"
        on={() => ({ pointTypeToSet: [], setWithThis: '' })}
        clear={['pointTypeToSet', 'setWithThis']}
    >Set Point Types Value</Toggle>
    {#if choice.setPointtypeIsOn}
        <div class="col-12 m-1 px-2">
            <CustomChipInput acValue={choice.pointTypeToSet} acOptions={getPointTypes()} inputLabel="Target Point Type" getLabel={getPointTypeLabel} selectProp={choice} />
            <Textfield bind:value={() => choice.setWithThis ?? '', (e) => choice.setWithThis = e} label="Expression" input$placeholder="{'{point ID}'} * 2" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="isChangeVariables" class="col-12 m-1 p-0"
        on={() => ({ changedVariables: [], changeType: '1' })}
        clear={['changedVariables', 'changeType']}
    >Set Variable Status</Toggle>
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
    <Toggle of={choice} key="textfieldIsOn" class="col-12 m-1 p-0"
        on={() => ({ wordChangeSelect: '', wordChangeDeselect: '' })}
        clear={['customTextfieldIsOn', 'idOfTheTextfieldWord', 'wordPromptText', 'wordChangeSelect', 'wordChangeDeselect']}
        onchange={(on) => {
            if (on) delete choice.confirmIsOn;
        }}
    >Change Word</Toggle>
    {#if choice.textfieldIsOn}
        <Toggle of={choice} key="customTextfieldIsOn" class="col-12 m-1 p-0"
            on={() => ({ wordPromptText: '' })}
            clear={['wordPromptText']}
        >Allows the Player to Set Word</Toggle>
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
    <Toggle of={choice} key="confirmIsOn" class="col-12 m-1 p-0"
        on={() => ({ wordPromptText: '' })}
        clear={['wordPromptText']}
        onchange={(on) => {
            if (on) {
                delete choice.textfieldIsOn;
                delete choice.customTextfieldIsOn;
                delete choice.idOfTheTextfieldWord;
                delete choice.wordPromptText;
                delete choice.wordChangeSelect;
                delete choice.wordChangeDeselect;
            }
        }}
    >Show Confirm Dialog</Toggle>
    {#if choice.confirmIsOn}
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.wordPromptText ?? '', (e) => choice.wordPromptText = e} label="Dialog Text" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="backpackBtnRequirement" class="col-12 m-1 p-0" clear
        onchange={(on) => {
            if (on) {
                app.hideBackpackBtn += 1;
            } else {
                app.hideBackpackBtn -= 1;
            }
        }}
    >Must Be Selected to Show Backpack Button</Toggle>
</div>

<script lang="ts">
    import Toggle from '$core/shared/Toggle.svelte';
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/index';
    import type { Choice } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import { getPointTypes, getVariables, getWords } from '$lib/store/editor/id-lists.svelte';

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
