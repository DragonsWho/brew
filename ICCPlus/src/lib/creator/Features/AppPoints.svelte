<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="Point Types" noun="Point Type" idType="point" items={app.pointTypes} map={pointTypeMap} cardHeight={680} boxHeight={528}
    escapeKeyAction={dlgVariables.currentDialog === 'none' ? 'close' : ''}
    make={newPoint} onclone={() => {}}
>
    {#snippet tools(point)}
        <Wrapper text="Open Point Settings">
            <IconButton class="mdi mdi-cog" onclickcapture={() => {dlgVariables.currentDialog = 'appPointSettings'; dlgVariables.point = point}} />
        </Wrapper>
    {/snippet}
    {#snippet card(point)}
        <div class="row p-3">
            <div class="col-12 mb-2">
                <div class="d-column">
                    <FormField>
                        <Switch bind:checked={() => point.belowZeroNotAllowed ?? false, (e) => point.belowZeroNotAllowed = e} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            This score is not allowed to go under 0.
                        {/snippet}
                    </FormField>
                    <FormField>
                        <Switch bind:checked={() => point.isNotShownPointBar ?? false, (e) => point.isNotShownPointBar = e} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            This score is not shown in the Point-Bar.
                        {/snippet}
                    </FormField>
                    <FormField>
                        <Switch bind:checked={() => point.isNotShownObjects ?? false, (e) => point.isNotShownObjects = e} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            This score is not shown in the Choices.
                        {/snippet}
                    </FormField>
                    <FormField>
                        <Switch bind:checked={() => point.allowFloat ?? false, (e) => point.allowFloat = e} onSMUISwitchChange={() => {
                            if (point.allowFloat) {
                                point.decimalPlaces = 2;
                            } else {
                                delete point.decimalPlaces;
                                delete point.allowFloat;
                            }
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            This score can include decimal values.
                        {/snippet}
                    </FormField>
                    {#if point.allowFloat}
                        <Wrapper text={'Digits beyond this value will not be displayed.'}>
                            <Textfield bind:value={point.decimalPlaces} label="Decimal Places" type="number" input$min={0} input$step="1" variant="filled" />
                        </Wrapper>
                    {/if}
                    <FormField>
                        <Switch bind:checked={() => point.plussOrMinusAdded ?? false, (e) => point.plussOrMinusAdded = e} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Add a + or - in front of the scores.
                        {/snippet}
                    </FormField>
                    {#if point.plussOrMinusAdded}
                        <FormField class="ms-4">
                            <Switch bind:checked={() => point.plussOrMinusInverted ?? false, (e) => point.plussOrMinusInverted = e} color="secondary" class="switch-scale" />
                            {#snippet label()}
                                Invert the + and -.
                            {/snippet}
                        </FormField>
                    {/if}
                    <FormField>
                        <Switch bind:checked={() => point.useScoreText ?? false, (e) => point.useScoreText = e} onSMUISwitchChange={() => {
                            if (point.useScoreText) {
                                point.scoreBeforeText = '';
                                point.scoreAfterText = '';
                            } else {
                                delete point.useScoreText;
                                delete point.scoreBeforeText;
                                delete point.scoreAfterText;
                            }
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Set default score text for this point type.
                        {/snippet}
                    </FormField>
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
    {/snippet}
</SlotDialog>

<script lang="ts">
    import FormField from '@smui/form-field';
    import IconButton from '@smui/icon-button';
    import Switch from '@smui/switch';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, pointTypeMap } from '$core/store/state/app.svelte';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import type { PointType } from '$core/store/types';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    let { open, onclose, category, showAll, slots }: SlotDialogProps = $props();

    function newPoint(id: string, category: number): PointType {
        const name = `Point ${app.pointTypes.length + 1}`;
        return { id, name, startingSum: 0, initValue: 0, activatedId: '', beforeText: `${name}:`, afterText: '', category };
    }
</script>
