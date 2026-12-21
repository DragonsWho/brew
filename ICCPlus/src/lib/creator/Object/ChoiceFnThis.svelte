<div class="row gy-3">
    <FormField class="{choice.isActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isSelectableMultiple ?? false, (e) => choice.isSelectableMultiple = e} onchange={() => {
            if (choice.isSelectableMultiple) {
                choice.numMultipleTimesMinus = 0;
                choice.numMultipleTimesPluss = app.defaultChoiceMaxNum;
                choice.initMultipleTimesMinus = 0;
                choice.isMultipleUseVariable = true;
                delete choice.isAutoActive;
                tmpActivatedMap.delete(choice.id);
            } else {
                delete choice.isSelectableMultiple;
                delete choice.isMultipleUseVariable;
                delete choice.multipleScoreId;
                delete choice.hideMultipleCounter;
                delete choice.numMultipleTimesMinus;
                delete choice.numMultipleTimesPluss;
                delete choice.initMultipleTimesMinus;
                delete choice.allowSelectByClick;
                delete choice.useSlider;
                delete choice.hideCounter;
                delete choice.showMulInAddon;
                if (typeof choice.scores !== 'undefined') {
                    for (let i = 0; i < choice.scores.length; i++) {
                        const score = choice.scores[i];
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
    {#if choice.isSelectableMultiple}
        <Wrapper innerClass="m-0 p-0" text="Disabling this checkbox will make most features unavailable.">
            <FormField class="{choice.isActive ? 'disabled ' : ''}col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.isMultipleUseVariable ?? false, (e) => choice.isMultipleUseVariable = e} onchange={() => {
                    if (choice.isMultipleUseVariable) {
                        delete choice.multipleScoreId;
                    } else {
                        delete choice.isMultipleUseVariable;
                        if (typeof choice.scores !== 'undefined') {
                            for (let i = 0; i < choice.scores.length; i++) {
                                const score = choice.scores[i];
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
            <Checkbox bind:checked={() => choice.allowSelectByClick ?? false, (e) => choice.allowSelectByClick = e} onchange={() => {
                if (!choice.allowSelectByClick) delete choice.allowSelectByClick;
            }} />
            {#snippet label()}
                Allow First Selection by Clicking the Choice
            {/snippet}
        </FormField>
        {#if choice.allowSelectByClick}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.hideCounterUntilSelect ?? false, (e) => choice.hideCounterUntilSelect = e} onchange={() => {
                    if (!choice.hideCounterUntilSelect) delete choice.hideCounterUntilSelect;
                }} />
                {#snippet label()}
                    Hide Counter Until First Selection
                {/snippet}
            </FormField>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.hideMultipleCounter ?? false, (e) => choice.hideMultipleCounter = e} onchange={() => {
                if (!choice.hideMultipleCounter) delete choice.hideMultipleCounter;
            }} />
            {#snippet label()}
                Hide Counter if Requirement Is Missing
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.useSlider ?? false, (e) => choice.useSlider = e} onchange={() => {
                if (!choice.useSlider) {
                    delete choice.useSlider;
                    delete choice.hideCounter;
                }
            }} />
            {#snippet label()}
                Enable Slider for Selection
            {/snippet}
        </FormField>
        {#if choice.useSlider}
            <FormField class="col-12 m-1 p-0">
                <Checkbox bind:checked={() => choice.hideCounter ?? false, (e) => choice.hideCounter = e} onchange={() => {
                    if (!choice.hideCounter) {
                        delete choice.hideCounter;
                    }
                }} />
                {#snippet label()}
                    Hide Counter Completely
                {/snippet}
            </FormField>
        {/if}
        {#if !choice.isMultipleUseVariable}
            <div class="col-12 m-1">The point type used here should only be used for this choice.</div>
            <div class:disabled={choice.isActive} class="col-12 m-1 px-2">
                <Autocomplete
                    combobox
                    options={getPointTypes()}
                    getOptionLabel={getPointTypeLabel}
                    bind:value={choice.multipleScoreId}
                    label="Point Type"
                    toggle={true}
                    showMenuWithNoInput={true}
                    selectOnExactMatch={false}
                    textfield$variant="filled"
                    class="w-100 p-0"
                />
            </div>
        {/if}
        <div class:disabled={choice.isActive} class="col-12 m-1 px-2">
            <Wrapper text="Some features may not work properly if this value is set below 0.">
                <Textfield bind:value={() => choice.numMultipleTimesMinus ?? 0, (e) => choice.numMultipleTimesMinus = e} onchange={() => choice.initMultipleTimesMinus = choice.numMultipleTimesMinus} label="Number at which the minus stops working" type="number" variant="filled" />
            </Wrapper>
            <Textfield bind:value={() => choice.numMultipleTimesPluss ?? 0, (e) => choice.numMultipleTimesPluss = e} label="Number at which the plus stops working" type="number" variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="{choice.isAutoActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isNotSelectable ?? false, (e) => choice.isNotSelectable = e} onchange={() => {
            if (!choice.isNotSelectable) delete choice.isNotSelectable;
        }} />
        {#snippet label()}
            Cannot Be Selected Manually
        {/snippet}
    </FormField>
    <FormField class="{choice.isAutoActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.selectOnce ?? false, (e) => choice.selectOnce = e} onchange={() => {
            if (!choice.selectOnce) delete choice.selectOnce;
        }} />
        {#snippet label()}
            Cannot Be Deselected Manually
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.notDeselectedByReq ?? false, (e) => choice.notDeselectedByReq = e} onchange={() => {
            if (!choice.notDeselectedByReq) delete choice.notDeselectedByReq;
        }} />
        {#snippet label()}
            Cannot Be Deselected by Requirement
        {/snippet}
    </FormField>
    <FormField class="{choice.isAutoActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.notDeselectedByClean ?? false, (e) => choice.notDeselectedByClean = e} onchange={() => {
            if (!choice.notDeselectedByClean) {
                delete choice.notDeselectedByClean;
                delete choice.activateAfterReset;
            }
        }} />
        {#snippet label()}
            Cannot Be Reset Manually
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isNotResult ?? false, (e) => choice.isNotResult = e} onchange={() => {
            if (!choice.isNotResult) delete choice.isNotResult;
        }} />
        {#snippet label()}
            Cannot Be Shown in Result Row
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isNotBuild ?? false, (e) => choice.isNotBuild = e} onchange={() => {
            if (!choice.isNotBuild) delete choice.isNotBuild;
        }} />
        {#snippet label()}
            Cannot Be Shown in Build Form
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.hideScoreUpdate ?? false, (e) => choice.hideScoreUpdate = e} onchange={() => {
            if (!choice.hideScoreUpdate) delete choice.hideScoreUpdate;
        }} />
        {#snippet label()}
            Cannot Be Shown in Score Update
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isNotSearchable ?? false, (e) => choice.isNotSearchable = e} onchange={() => {
            if (!choice.isNotSearchable) delete choice.isNotSearchable;
        }} />
        {#snippet label()}
            Cannot Be Searched
        {/snippet}
    </FormField>
    <FormField class="{choice.isActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isImageUpload ?? false, (e) => choice.isImageUpload = e} onchange={() => {
            if (!choice.isImageUpload) delete choice.isImageUpload;
        }} />
        {#snippet label()}
            Allows the Player to Upload Image
        {/snippet}
    </FormField>
    <FormField class="{choice.isAutoActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isSelectDelayed ?? false, (e) => choice.isSelectDelayed = e} onchange={() => {
            if (choice.isSelectDelayed) {
                choice.selectDelayTime = 1000;
            } else {
                delete choice.isSelectDelayed;
                delete choice.selectDelayTime;
            }
        }} />
        {#snippet label()}
            Will Be Selected After a Delay
        {/snippet}
    </FormField>
    {#if choice.isSelectDelayed}
        <div class="col-12 m-1">Do not use this feature unless you know exactly what you're doing. User interactions during the delay may cause unexpected issues.</div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.selectDelayTime ?? 0, (e) => choice.selectDelayTime = e} label="Delay" type="number" suffix="ms" variant="filled" />
        </div>
    {/if}
    <FormField class="{choice.isAutoActive ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isDeselectDelayed ?? false, (e) => choice.isDeselectDelayed = e} onchange={() => {
            if (choice.isDeselectDelayed) {
                choice.deselectDelayTime = 1000;
            } else {
                delete choice.isDeselectDelayed;
                delete choice.deselectDelayTime;
            }
        }} />
        {#snippet label()}
            Will Be Deselected After a Delay
        {/snippet}
    </FormField>
    {#if choice.isDeselectDelayed}
        <div class="col-12 m-1">Do not use this feature unless you know exactly what you're doing. User interactions during the delay may cause unexpected issues.</div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.deselectDelayTime ?? 0, (e) => choice.deselectDelayTime = e} label="Delay" type="number" suffix="ms" variant="filled" />
        </div>
    {/if}
    <FormField class="{choice.isSelectableMultiple ? 'disabled ' : ''}col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isAutoActive ?? false, (e) => choice.isAutoActive = e} onchange={toggleAutoActive} />
        {#snippet label()}
            Will Be Automatically Selected
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.showScoreInAddon ?? false, (e) => choice.showScoreInAddon = e} onchange={() => {
            if (!choice.showScoreInAddon) {
                delete choice.showScoreInAddon;
            }
        }} />
        {#snippet label()}
            Show Scores in First Visible Addon
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.showReqInAddon ?? false, (e) => choice.showReqInAddon = e} onchange={() => {
            if (!choice.showReqInAddon) {
                delete choice.showReqInAddon;
            }
        }} />
        {#snippet label()}
            Show Requirements in First Visible Addon
        {/snippet}
    </FormField>
    {#if choice.isSelectableMultiple}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.showMulInAddon ?? false, (e) => choice.showMulInAddon = e} onchange={() => {
                if (!choice.showMulInAddon) {
                    delete choice.showMulInAddon;
                }
            }} />
            {#snippet label()}
                Show Counter in First Visible Addon
            {/snippet}
        </FormField>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isCountDisabled ?? false, (e) => choice.isCountDisabled = e} onchange={() => {
            if (!choice.isCountDisabled) delete choice.isCountDisabled;
        }} />
        {#snippet label()}
            Does Not Count as a Selected Choice in This Row
        {/snippet}
    </FormField>
    {#if sAddons}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.deselectWhenNoAddon ?? false, (e) => choice.deselectWhenNoAddon = e} onchange={() => {
                if (!choice.deselectWhenNoAddon) {
                    delete choice.deselectWhenNoAddon;
                }
            }} />
            {#snippet label()}
                Deselect When All Addons Are Deselected
            {/snippet}
        </FormField>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.showDebugTitle ?? false, (e) => choice.showDebugTitle = e} onchange={() => {
            if (!choice.showDebugTitle) delete choice.showDebugTitle;
        }} />
        {#snippet label()}
            Show Debug Title in Build Form
        {/snippet}
    </FormField>
</div>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Checkbox from '@smui/checkbox';
    import FormField from '@smui/form-field';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import type { Addon, Choice } from '$core/store/types';
    import { app, tmpActivatedMap } from '$core/store/state/app.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import { getPointTypes } from '$lib/store/editor/id-lists.svelte';

    // Extracted verbatim from EditObject.svelte by tools/refactor/extract-component.mjs.
    let { choice, toggleAutoActive, sAddons }: { choice: Choice; toggleAutoActive: () => void; sAddons: Addon[] | null } = $props();
</script>
