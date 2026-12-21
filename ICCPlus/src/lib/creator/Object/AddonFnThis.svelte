<div class="row gy-3">
    <FormField class="{addon.isActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isSelectableMultiple ?? false, (e) => addon.isSelectableMultiple = e} onchange={() => {
            if (addon.isSelectableMultiple) {
                addon.numMultipleTimesMinus = 0;
                addon.numMultipleTimesPluss = app.defaultChoiceMaxNum;
                addon.initMultipleTimesMinus = 0;
                addon.isMultipleUseVariable = true;
                addon.multipleUseVariable = 0;
                delete addon.isAutoActive;
                tmpActivatedMap.delete(addon.id);
            } else {
                addon.multipleUseVariable = 0;
                delete addon.isSelectableMultiple;
                delete addon.isMultipleUseVariable;
                delete addon.multipleScoreId;
                delete addon.hideMultipleCounter;
                delete addon.numMultipleTimesMinus;
                delete addon.numMultipleTimesPluss;
                delete addon.initMultipleTimesMinus;
                delete addon.allowSelectByClick;
                delete addon.useSlider;
                delete addon.hideCounter;
                if (typeof addon.scores !== 'undefined') {
                    for (let i = 0; i < addon.scores.length; i++) {
                        const score = addon.scores[i];
                        delete score.multiplyByTimes;
                        delete score.displayMulScore;
                    }
                }
            }
        }} />
        {#snippet label()}
            Can Be Selected Multiple Times
        {/snippet}
    </FormField>
    {#if addon.isSelectableMultiple}
        <Wrapper innerClass="m-0 p-0" text="Disabling this checkbox will make most features unavailable.">
            <FormField class="{addon.isActive ? 'disabled ' : ''}col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.isMultipleUseVariable ?? false, (e) => addon.isMultipleUseVariable = e} onchange={() => {
                    if (addon.isMultipleUseVariable) {
                        delete addon.multipleScoreId;
                    } else {
                        delete addon.isMultipleUseVariable;
                        if (typeof addon.scores !== 'undefined') {
                            for (let i = 0; i < addon.scores.length; i++) {
                                const score = addon.scores[i];
                                delete score.multiplyByTimes;
                                delete score.displayMulScore;
                            }
                        }
                    }
                }} />
                {#snippet label()}
                    Use a Simple Variable
                {/snippet}
            </FormField>
        </Wrapper>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.allowSelectByClick ?? false, (e) => addon.allowSelectByClick = e} onchange={() => {
                if (!addon.allowSelectByClick) delete addon.allowSelectByClick;
            }} />
            {#snippet label()}
                Allow First Selection by Clicking the Choice
            {/snippet}
        </FormField>
        {#if addon.allowSelectByClick}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.hideCounterUntilSelect ?? false, (e) => addon.hideCounterUntilSelect = e} onchange={() => {
                    if (!addon.hideCounterUntilSelect) delete addon.hideCounterUntilSelect;
                }} />
                {#snippet label()}
                    Hide Counter Until First Selection
                {/snippet}
            </FormField>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.hideMultipleCounter ?? false, (e) => addon.hideMultipleCounter = e} onchange={() => {
                if (!addon.hideMultipleCounter) delete addon.hideMultipleCounter;
            }} />
            {#snippet label()}
                Hide Counter if Requirement Is Missing
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.useSlider ?? false, (e) => addon.useSlider = e} onchange={() => {
                if (!addon.useSlider) {
                    delete addon.useSlider;
                    delete addon.hideCounter;
                }
            }} />
            {#snippet label()}
                Enable Slider for Selection
            {/snippet}
        </FormField>
        {#if addon.useSlider}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => addon.hideCounter ?? false, (e) => addon.hideCounter = e} onchange={() => {
                    if (!addon.hideCounter) {
                        delete addon.hideCounter;
                    }
                }} />
                {#snippet label()}
                    Hide Counter Completely
                {/snippet}
            </FormField>
        {/if}
        {#if !addon.isMultipleUseVariable}
            <div class="col-12 m-1">The point type used here should only be used for this addon.</div>
            <div class:disabled={addon.isActive} class="col-12 m-1 px-2">
                <Autocomplete
                    combobox
                    options={getPointTypes()}
                    getOptionLabel={getPointTypeLabel}
                    bind:value={addon.multipleScoreId}
                    label="Point Type"
                    toggle={true}
                    showMenuWithNoInput={true}
                    selectOnExactMatch={false}
                    textfield$variant="filled"
                    class="w-100 p-0"
                />
            </div>
        {/if}
        <div class:disabled={addon.isActive} class="col-12 m-1 px-2">
            <Wrapper text="Some features may not work properly if this value is set below 0.">
                <Textfield bind:value={() => addon.numMultipleTimesMinus ?? 0, (e) => addon.numMultipleTimesMinus = e} onchange={() => addon.initMultipleTimesMinus = addon.numMultipleTimesMinus} label="Number at which the minus stops working" type="number" variant="filled" />
            </Wrapper>
            <Textfield bind:value={() => addon.numMultipleTimesPluss ?? 0, (e) => addon.numMultipleTimesPluss = e} label="Number at which the plus stops working" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isNotSelectable ?? false, (e) => addon.isNotSelectable = e} onchange={() => {
            if (!addon.isNotSelectable) delete addon.isNotSelectable;
        }} />
        {#snippet label()}
            Cannot Be Selected Manually
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.selectOnce ?? false, (e) => addon.selectOnce = e} onchange={() => {
            if (!addon.selectOnce) delete addon.selectOnce;
        }} />
        {#snippet label()}
            Cannot Be Deselected Manually
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.notDeselectedByClean ?? false, (e) => addon.notDeselectedByClean = e} onchange={() => {
            if (!addon.notDeselectedByClean) {
                delete addon.notDeselectedByClean;
                delete addon.activateAfterReset;
            }
        }} />
        {#snippet label()}
            Cannot Be Reset Manually
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isNotResult ?? false, (e) => addon.isNotResult = e} onchange={() => {
            if (!addon.isNotResult) delete addon.isNotResult;
        }} />
        {#snippet label()}
            Cannot Be Shown in Result Row
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isNotBuild ?? false, (e) => addon.isNotBuild = e} onchange={() => {
            if (!addon.isNotBuild) delete addon.isNotBuild;
        }} />
        {#snippet label()}
            Cannot Be Shown in Build Form
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.hideScoreUpdate ?? false, (e) => addon.hideScoreUpdate = e} onchange={() => {
            if (!addon.hideScoreUpdate) delete addon.hideScoreUpdate;
        }} />
        {#snippet label()}
            Cannot Be Shown in Score Update
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isNotSearchable ?? false, (e) => addon.isNotSearchable = e} onchange={() => {
            if (!addon.isNotSearchable) delete addon.isNotSearchable;
        }} />
        {#snippet label()}
            Cannot Be Searched
        {/snippet}
    </FormField>
    <FormField class="{addon.isActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.isImageUpload ?? false, (e) => addon.isImageUpload = e} onchange={() => {
            if (!addon.isImageUpload) delete addon.isImageUpload;
        }} />
        {#snippet label()}
            Allows the Player to Upload Image
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.deselectParent ?? false, (e) => addon.deselectParent = e} onchange={() => {
            if (!addon.deselectParent) delete addon.deselectParent;
        }} />
        {#snippet label()}
            Will Deselect Parent Choice when Deselected
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.countAsChoice ?? false, (e) => addon.countAsChoice = e} onchange={() => {
            if (!addon.countAsChoice) delete addon.countAsChoice;
        }} />
        {#snippet label()}
            Counts as a Selected Choice in This Row
        {/snippet}
    </FormField>
</div>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Checkbox from '@smui/checkbox';
    import FormField from '@smui/form-field';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, tmpActivatedMap } from '$core/store/state/app.svelte';
    import { getPointTypes } from '$lib/store/editor/id-lists.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import type { Addon, SelectableAddon } from '$core/store/types';

    // Extracted verbatim from EditAddon.svelte by tools/refactor/extract-component.mjs.
    let { addon }: { addon: Addon | SelectableAddon } = $props();
</script>
