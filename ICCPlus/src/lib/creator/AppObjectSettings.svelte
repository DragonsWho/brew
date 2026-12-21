<Dialog
    bind:open
    escapeKeyAction={currentDialog === 'none' ? 'close' : ''}
    surface$style="width: 600px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
    style={dialogStyle}
>
    <Title tabindex={0} autofocus>
        Choice Settings
    </Title>
    <Content>
        <div class="container-fluid">
            <div class="row">
                <div class:disabled={curChoice.isActive} class="col-12 gy-2 pb-5">
                    <div class="col-12">Copy Choice Into Another Row</div>
                    <Autocomplete
                        options={[...getRows(), ...getBackpackRows()]}
                        getOptionLabel={getRowLabel}
                        bind:value={newRow}
                        label="Copy this choice into..."
                        toggle={true}
                        showMenuWithNoInput={true}
                        textfield$variant="filled"
                        class="w-100"
                    />
                    <div class="row gx-4 pt-2 pb-4">
                        <div class="col-sm-6 col-12">
                            <Button onclickcapture={copyToAnotherRow} variant="raised">
                                <Label>Copy</Label>
                            </Button>
                        </div>
                        <div class="col-sm-6 col-12">
                            <Button onclickcapture={cropChoice} variant="raised">
                                <Label>Copy and Delete</Label>
                            </Button>
                        </div>
                    </div>
                </div>
                {#if app.styling.useAddonDesign && app.styling.addonImgObjectFillIsOn}
                    <div class="col-12 gy-2">
                        <Textfield bind:value={() => curChoice.addonImgObjectFillHeight ?? 0, (e) => curChoice.addonImgObjectFillHeight = e} label="Height of Image Container" type="number" input$min={0} suffix="px" onchange={() => {
                            if (typeof curChoice.addonImgObjectFillHeight !== 'undefined' && curChoice.addonImgObjectFillHeight < 0) {
                                curChoice.addonImgObjectFillHeight = 0;
                            }
                        }} class="w-100"/>
                    </div>
                {/if}
                <div class="col-12 gy-2">
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => curChoice.isPrivateStyling ?? false, (e) => curChoice.isPrivateStyling = e} onSMUISwitchChange={() => {
                            if (curChoice.isPrivateStyling) {
                                curChoice.styling = {};
                            } else {
                                delete curChoice.isPrivateStyling;
                                delete curChoice.privateFilterIsOn;
                                delete curChoice.privateTextIsOn;
                                delete curChoice.privateObjectImageIsOn;
                                delete curChoice.privateObjectIsOn;
                                delete curChoice.privateAddonImageIsOn;
                                delete curChoice.privateAddonIsOn;
                                delete curChoice.privateBackgroundIsOn;
                                delete curChoice.privateMultiChoiceIsOn;
                                delete curChoice.styling;
                            }
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Use private styling?
                        {/snippet}
                    </FormField>
                    {#if curChoice.isPrivateStyling}
                        <PrivateDesignMenu bind:files={valueTypeFiles} onexport={exportDesign} menu={designMenuComponent} />
                    {/if}
                </div>
            </div>
        </div>
    </Content>
    <Actions>
        <Button action="close">
            <Label class="dialog-actions--btn">Close</Label>
        </Button>
    </Actions>
</Dialog>
{#if currentDialog === 'appChoiceDesign'}
    <AppChoiceDesign open={currentDialog === 'appChoiceDesign'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appChoiceImage'}
    <AppChoiceImage open={currentDialog === 'appChoiceImage'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appAddonDesign'}
    <AppAddonDesign open={currentDialog === 'appAddonDesign'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appAddonImage'}
    <AppAddonImage open={currentDialog === 'appAddonImage'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appFilter'}
    <AppFilter open={currentDialog === 'appFilter'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appBackground'}
    <AppBackground open={currentDialog === 'appBackground'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appText'}
    <AppText open={currentDialog === 'appText'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{:else if currentDialog === 'appMultiChoice'}
    <AppMultiChoice open={currentDialog === 'appMultiChoice'} onclose={() => (currentDialog = 'none')} data={curChoice} />
{/if}

<script lang="ts">
    import AppAddonDesign from './Design/AppAddonDesign.svelte';
    import AppAddonImage from './Design/AppAddonImage.svelte';
    import AppBackground from './Design/AppBackground.svelte';
    import AppChoiceDesign from './Design/AppChoiceDesign.svelte';
    import AppChoiceImage from './Design/AppChoiceImage.svelte';
    import AppFilter from './Design/AppFilter.svelte';
    import AppMultiChoice from './Design/AppMultiChoice.svelte';
    import AppText from './Design/AppText.svelte';
    import Autocomplete from '$core/custom/autocomplete/index';
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import FormField from '@smui/form-field';
    import Switch from '@smui/switch';
    import Textfield from '$core/custom/textfield/index';
    import { app, choiceMap, rowMap } from '$core/store/state/app.svelte';
    import { generateId } from '$core/store/text/labels';
    import { filterStyling, textStyling, objectImageStyling, addonImageStyling, objectStyling, addonStyling, backgroundStyling, multiChoiceStyling, rowStyling, rowImageStyling, backpackStyling, pointBarStyling } from '$core/store/state/styling-defaults';
    import { getRows, getBackpackRows } from '$lib/store/editor/id-lists.svelte';
    import { getRowLabel } from '$lib/store/editor/labels';
    import PrivateDesignMenu from './PrivateDesignMenu.svelte';
    import { privateDesignMenu, importDesignFile, exportDesignFile, stripStylingKeys } from './design-io';
    import type { DesignDialog } from './design-io';
    import { resetClonedChoiceState, addCloneToGroups, resetClonedAddon } from './clone-choice';
    import type { Choice, SelectableAddon } from '$core/store/types';
    
    let { open, onclose, choice }: { open: boolean; onclose: () => void; choice: Choice } = $props();
    const designMenuComponent = privateDesignMenu((d) => { currentDialog = d }).slice(2);
    let currentDialog = $state<'none' | DesignDialog>('none');
    let newRow = $state('');

    // svelte-ignore state_referenced_locally
    let curChoice = $state(choice);
    let valueTypeFiles: FileList | null = $state(null);
    let dialogStyle = $derived.by(() => {
        const styles: string[] = [];

        styles.push('transition:opacity 0.1s;');
        if (currentDialog !== 'none') {
            styles.push('opacity: 0;');
        }
        
        return styles.join(' ');
    });

    $effect(() => {
        importDesignFile(valueTypeFiles, (styling) => {
            removeInvalidStyles(styling);
            curChoice.styling = styling;
            checkPrivateDesign(styling);
        });
    });

    function removeInvalidStyles(data: any) {
        stripStylingKeys(data, [rowStyling, rowImageStyling, pointBarStyling, backpackStyling], ['bgColorIsOn', 'backgroundColor', 'rowBgColorIsOn', 'rowBgColor', 'isBackgroundRepeat', 'isBackgroundFitIn', 'backgroundImage', 'isRowBackgroundRepeat', 'isRowBackgroundFitIn', 'rowBackgroundImage']);
    }

    function checkPrivateDesign(data: any) {
        curChoice.privateFilterIsOn = Object.keys(filterStyling).some(key => key in data);
        curChoice.privateTextIsOn = Object.keys(textStyling).some(key => key in data);
        curChoice.privateObjectImageIsOn = Object.keys(objectImageStyling).some(key => key in data);
        curChoice.privateAddonImageIsOn = Object.keys(addonImageStyling).some(key => key in data);
        curChoice.privateBackgroundIsOn = Object.keys(backgroundStyling).some(key => key in data);
        curChoice.privateObjectIsOn = Object.keys(objectStyling).some(key => key in data);
        curChoice.privateAddonIsOn = Object.keys(addonStyling).some(key => key in data);
        curChoice.privateMultiChoiceIsOn = Object.keys(multiChoiceStyling).some(key => key in data);
    }

    function exportDesign() {
        exportDesignFile(curChoice.styling);
    }

    function copyToAnotherRow() {
        if (newRow !== '') {
            const nRow = rowMap.get(newRow);

            if (typeof nRow !== 'undefined') {
                const clone: Choice = JSON.parse(JSON.stringify(curChoice));

                clone.id = generateId(0, app.objectIdLength, 'choice');
                clone.index = nRow.objects.length;
                resetClonedChoiceState(clone);

                nRow.objects.push(clone);
                choiceMap.set(clone.id, {choice: clone, row: nRow});

                if (clone.addons) {
                    for (let i = 0; i < clone.addons.length; i++) {
                        if (resetClonedAddon(clone.addons[i], clone.id)) {
                            choiceMap.set(clone.addons[i].id, {choice: clone.addons[i] as SelectableAddon, row: nRow});
                        }
                    }
                }
                addCloneToGroups(clone);
            }
        }
    }

    function cropChoice() {
        if (newRow === '') return;

        const row = choiceMap.get(curChoice.id)?.row;
        if (typeof row === 'undefined') return;

        const nRow = rowMap.get(newRow);
        if (typeof nRow === 'undefined') return;

        const idx = curChoice.index;
        nRow.objects.push(curChoice);
        row.objects.splice(curChoice.index, 1);

        for (let i = idx; i < row.objects.length; i++) {
            row.objects[i].index = i;
        }

        const nIdx = nRow.objects.length - 1;
        const nChoice = nRow.objects[nIdx];

        nChoice.index = nIdx;
        choiceMap.set(nChoice.id, {choice: nChoice, row: nRow});
        curChoice = nChoice;
    }
</script>