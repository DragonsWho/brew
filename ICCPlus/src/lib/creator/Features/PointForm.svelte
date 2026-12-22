<div class="row p-3">
    <div class="col-12 mb-2">
        <div class="d-column">
            <Toggle of={point} key="belowZeroNotAllowed" switch>This score is not allowed to go under 0.</Toggle>
            <Toggle of={point} key="isNotShownPointBar" switch>This score is not shown in the Point-Bar.</Toggle>
            <Toggle of={point} key="isNotShownObjects" switch>This score is not shown in the Choices.</Toggle>
            <Toggle of={point} key="allowFloat" switch
                on={() => ({ decimalPlaces: 2 })}
                clear={['decimalPlaces']}
            >This score can include decimal values.</Toggle>
            {#if point.allowFloat}
                <Wrapper text={'Digits beyond this value will not be displayed.'}>
                    <Textfield bind:value={point.decimalPlaces} label="Decimal Places" type="number" input$min={0} input$step="1" variant="filled" />
                </Wrapper>
            {/if}
            <Toggle of={point} key="plussOrMinusAdded" switch>Add a + or - in front of the scores.</Toggle>
            {#if point.plussOrMinusAdded}
                <Toggle of={point} key="plussOrMinusInverted" switch class="ms-4">Invert the + and -.</Toggle>
            {/if}
            <Toggle of={point} key="useScoreText" switch
                on={() => ({ scoreBeforeText: '', scoreAfterText: '' })}
                clear={['scoreBeforeText', 'scoreAfterText']}
            >Set default score text for this point type.</Toggle>
        </div>
    </div>
    <div class="col-12 my-2">
        <CategorySelect item={point} type="point" />
    </div>
    <div class="col-sm-4 col-12 my-2">
        <IdField item={point} map={pointTypeMap} kind="point" label="The Pointtype Id" required />
    </div>
    <div class="col-sm-4 col-12 my-2">
        <Textfield bind:value={point.name} label="The Pointtype Name" variant="filled" />
    </div>
    <div class="col-sm-4 col-12 my-2">
        <Textfield bind:value={point.startingSum} onchange={() => {
            if (!point.allowFloat) {
                point.startingSum = Math.floor(point.startingSum);
            }
            point.initValue = point.startingSum;
        }} label="Starting Sum" type="number" variant="filled" />
        </div>
    <div class="col-12 my-2">
        <Textfield bind:value={point.initValue} onchange={() => {
            if (!point.allowFloat) {
                point.initValue = Math.floor(point.initValue);
            }
        }} label="Initial Value" type="number" variant="filled" />
    </div>
    <div class="col-sm-4 col-12 my-2">
        <Wrapper text={!point.isNotShownPointBar && !point.isNotShownObjects ? 'Enable the \'Not shown\' option to use this.' : 'Enter a Choice ID, Global Requirement ID, or Variable ID.'}>
            <Textfield bind:value={point.activatedId} label="Id Needed to Show" variant="filled" disabled={!point.isNotShownPointBar && !point.isNotShownObjects} />
        </Wrapper>
    </div>
    <div class="col-sm-4 col-12 my-2">
        <Textfield bind:value={point.beforeText} label="Text Before Number" variant="filled" />
    </div>
    <div class="col-sm-4 col-12 my-2">
        <Textfield bind:value={point.afterText} label="Text After Number" variant="filled" />
    </div>
    {#if point.useScoreText}
        <div class="col-sm-6 col-12 my-2">
            <Textfield bind:value={point.scoreBeforeText} label="Text Before Score" variant="filled" />
        </div>
        <div class="col-sm-6 col-12 my-2">
            <Textfield bind:value={point.scoreAfterText} label="Text After Score" variant="filled" />
        </div>
    {/if}
</div>

<script lang="ts">
    import Toggle from '$core/shared/Toggle.svelte';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { pointTypeMap } from '$core/store/state/app.svelte';
    import type { PointType } from '$core/store/types';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';

    let { point }: { point: PointType } = $props();
</script>
