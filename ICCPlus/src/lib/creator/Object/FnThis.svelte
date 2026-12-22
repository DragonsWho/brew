<div class="row gy-3">
    <Toggle of={choice} key="isSelectableMultiple" class="col-12 m-1 p-0" disabled={!!choice.isActive}
        on={() => ({
            numMultipleTimesMinus: 0, numMultipleTimesPluss: app.defaultChoiceMaxNum, initMultipleTimesMinus: 0,
            isMultipleUseVariable: true, ...(isAddon ? { multipleUseVariable: 0 } : {}),
        })}
        clear={[
            'isMultipleUseVariable', 'multipleScoreId', 'hideMultipleCounter', 'numMultipleTimesMinus',
            'numMultipleTimesPluss', 'initMultipleTimesMinus', 'allowSelectByClick', 'useSlider', 'hideCounter',
            'showMulInAddon',
        ]}
        onchange={(on) => {
            if (on) {
                delete choice.isAutoActive;
                tmpActivatedMap.delete(choice.id);
            } else {
                if (isAddon) choice.multipleUseVariable = 0;
                if (typeof choice.scores !== 'undefined') {
                    for (let i = 0; i < choice.scores.length; i++) {
                        const score = choice.scores[i];
                        delete score.multiplyByTimes;
                        delete score.displayMulScore;
                    }
                }
            }
        }}
    >Can Be Selected Multiple Times</Toggle>
    {#if choice.isSelectableMultiple}
        <Wrapper innerClass="m-0 p-0" text="Disabling this checkbox will make most features unavailable.">
            <Toggle of={choice} key="isMultipleUseVariable" class="col-12 m-1 p-0" disabled={!!choice.isActive} clear
                onchange={(on) => {
                    if (on) {
                        delete choice.multipleScoreId;
                    } else {
                        if (typeof choice.scores !== 'undefined') {
                            for (let i = 0; i < choice.scores.length; i++) {
                                const score = choice.scores[i];
                                delete score.multiplyByTimes;
                                delete score.displayMulScore;
                            }
                        }
                    }
                }}
            >Use a Simple Variable</Toggle>
        </Wrapper>
        <Toggle of={choice} key="allowSelectByClick" class="col-12 m-1 p-0" clear>Allow First Selection by Clicking the Choice</Toggle>
        {#if choice.allowSelectByClick}
            <Toggle of={choice} key="hideCounterUntilSelect" class="col-12 m-1 p-0" clear>Hide Counter Until First Selection</Toggle>
        {/if}
        <Toggle of={choice} key="hideMultipleCounter" class="col-12 m-1 p-0" clear>Hide Counter if Requirement Is Missing</Toggle>
        <Toggle of={choice} key="useSlider" class="col-12 m-1 p-0" clear={['hideCounter']}>Enable Slider for Selection</Toggle>
        {#if choice.useSlider}
            <Toggle of={choice} key="hideCounter" class="col-12 m-1 p-0" clear>Hide Counter Completely</Toggle>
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
    <Toggle of={choice} key="isNotSelectable" class="col-12 m-1 p-0" disabled={!!choice.isAutoActive} clear>Cannot Be Selected Manually</Toggle>
    <Toggle of={choice} key="selectOnce" class="col-12 m-1 p-0" disabled={!!choice.isAutoActive} clear>Cannot Be Deselected Manually</Toggle>
    {#if !isAddon}
        <Toggle of={choice} key="notDeselectedByReq" class="col-12 m-1 p-0" clear>Cannot Be Deselected by Requirement</Toggle>
    {/if}
    <Toggle of={choice} key="notDeselectedByClean" class="col-12 m-1 p-0" disabled={!!choice.isAutoActive}
        clear={['activateAfterReset']}
    >Cannot Be Reset Manually</Toggle>
    <Toggle of={choice} key="isNotResult" class="col-12 m-1 p-0" clear>Cannot Be Shown in Result Row</Toggle>
    <Toggle of={choice} key="isNotBuild" class="col-12 m-1 p-0" clear>Cannot Be Shown in Build Form</Toggle>
    <Toggle of={choice} key="hideScoreUpdate" class="col-12 m-1 p-0" clear>Cannot Be Shown in Score Update</Toggle>
    <Toggle of={choice} key="isNotSearchable" class="col-12 m-1 p-0" clear>Cannot Be Searched</Toggle>
    <Toggle of={choice} key="isImageUpload" class="col-12 m-1 p-0" disabled={!!choice.isActive} clear>Allows the Player to Upload Image</Toggle>
    {#if isAddon}
        <Toggle of={choice} key="deselectParent" class="col-12 m-1 p-0" clear>Will Deselect Parent Choice when Deselected</Toggle>
        <Toggle of={choice} key="countAsChoice" class="col-12 m-1 p-0" clear>Counts as a Selected Choice in This Row</Toggle>
    {:else}
        <Toggle of={choice} key="isSelectDelayed" class="col-12 m-1 p-0" disabled={!!choice.isAutoActive}
            on={() => ({ selectDelayTime: 1000 })}
            clear={['selectDelayTime']}
        >Will Be Selected After a Delay</Toggle>
        {#if choice.isSelectDelayed}
            <div class="col-12 m-1">Do not use this feature unless you know exactly what you're doing. User interactions during the delay may cause unexpected issues.</div>
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => choice.selectDelayTime ?? 0, (e) => choice.selectDelayTime = e} label="Delay" type="number" suffix="ms" variant="filled" />
            </div>
        {/if}
        <Toggle of={choice} key="isDeselectDelayed" class="col-12 m-1 p-0" disabled={!!choice.isAutoActive}
            on={() => ({ deselectDelayTime: 1000 })}
            clear={['deselectDelayTime']}
        >Will Be Deselected After a Delay</Toggle>
        {#if choice.isDeselectDelayed}
            <div class="col-12 m-1">Do not use this feature unless you know exactly what you're doing. User interactions during the delay may cause unexpected issues.</div>
            <div class="col-12 m-1 px-2">
                <Textfield bind:value={() => choice.deselectDelayTime ?? 0, (e) => choice.deselectDelayTime = e} label="Delay" type="number" suffix="ms" variant="filled" />
            </div>
        {/if}
        <Toggle of={choice} key="isAutoActive" class="col-12 m-1 p-0" disabled={!!choice.isSelectableMultiple}
            onchange={toggleAutoActive}
        >Will Be Automatically Selected</Toggle>
        <Toggle of={choice} key="showScoreInAddon" class="col-12 m-1 p-0" clear>Show Scores in First Visible Addon</Toggle>
        <Toggle of={choice} key="showReqInAddon" class="col-12 m-1 p-0" clear>Show Requirements in First Visible Addon</Toggle>
        {#if choice.isSelectableMultiple}
            <Toggle of={choice} key="showMulInAddon" class="col-12 m-1 p-0" clear>Show Counter in First Visible Addon</Toggle>
        {/if}
        <Toggle of={choice} key="isCountDisabled" class="col-12 m-1 p-0" clear>Does Not Count as a Selected Choice in This Row</Toggle>
        {#if hasAddons}
            <Toggle of={choice} key="deselectWhenNoAddon" class="col-12 m-1 p-0" clear>Deselect When All Addons Are Deselected</Toggle>
        {/if}
        <Toggle of={choice} key="showDebugTitle" class="col-12 m-1 p-0" clear>Show Debug Title in Build Form</Toggle>
    {/if}
</div>

<script lang="ts">
    import Toggle from '$core/shared/Toggle.svelte';
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import type { Choice } from '$core/store/types';
    import { app, tmpActivatedMap } from '$core/store/state/app.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import { getPointTypes } from '$lib/store/editor/id-lists.svelte';

    let { choice, isAddon, toggleAutoActive, hasAddons }: { choice: Choice; isAddon: boolean; toggleAutoActive?: () => void; hasAddons: boolean } = $props();
</script>
