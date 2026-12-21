<Dialog
    bind:open
    escapeKeyAction={currentDialog === 'none' ? 'close' : ''}
    surface$style="width: 600px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Title tabindex={0} autofocus>
        Design Settings
    </Title>
    <Content>
        <div class="container-fluid">
            <div class="row">
                <div class="col-12 gy-2">
                    <div class="row">
                        <div class="col-12 py-2">
                            <div class="hide-file-ui">
                                <Textfield bind:files={valueTypeFiles} label="Import Design" type="file" input$accept="application/json" />
                            </div>
                        </div>
                        <div class="col-12 py-3">
                            <Wrapper text="Here you can export your design.">
                                <Button onclickcapture={exportDesign} variant="raised" >
                                    <Label>Export Design</Label>
                                </Button>
                            </Wrapper>
                        </div>
                        {#each designMenuComponent as menu, i}
                            {#if i > 1 || (i <= 1 && isRow)}
                                <div class="col-sm-6 col-12 pt-2 pb-3">
                                    <Wrapper text={menu.text}>
                                        <Button onclickcapture={menu.action} variant="raised" >
                                            <Label class="line-default">{menu.name}</Label>
                                        </Button>
                                    </Wrapper>
                                </div>
                            {/if}
                        {/each}
                    </div>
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
{#if currentDialog === 'appRowDesign'}
    <AppRowDesign open={currentDialog === 'appRowDesign'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appRowImage'}
    <AppRowImage open={currentDialog === 'appRowImage'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appChoiceDesign'}
    <AppChoiceDesign open={currentDialog === 'appChoiceDesign'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appChoiceImage'}
    <AppChoiceImage open={currentDialog === 'appChoiceImage'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appAddonDesign'}
    <AppAddonDesign open={currentDialog === 'appAddonDesign'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appAddonImage'}
    <AppAddonImage open={currentDialog === 'appAddonImage'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appFilter'}
    <AppFilter open={currentDialog === 'appFilter'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appBackground'}
    <AppBackground open={currentDialog === 'appBackground'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appText'}
    <AppText open={currentDialog === 'appText'} onclose={() => (currentDialog = 'none')} data={data} />
{:else if currentDialog === 'appMultiChoice'}
    <AppMultiChoice open={currentDialog === 'appMultiChoice'} onclose={() => (currentDialog = 'none')} data={data} />
{/if}

<script lang="ts">
    import AppAddonDesign from '../Design/AppAddonDesign.svelte';
    import AppAddonImage from '../Design/AppAddonImage.svelte';
    import AppBackground from '../Design/AppBackground.svelte';
    import AppChoiceDesign from '../Design/AppChoiceDesign.svelte';
    import AppChoiceImage from '../Design/AppChoiceImage.svelte';
    import AppFilter from '../Design/AppFilter.svelte';
    import AppMultiChoice from '../Design/AppMultiChoice.svelte';
    import AppRowDesign from '../Design/AppRowDesign.svelte';
    import AppRowImage from '../Design/AppRowImage.svelte';
    import AppText from '../Design/AppText.svelte';
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { backpackStyling, pointBarStyling, rowImageStyling, rowStyling, filterStyling, textStyling, objectImageStyling, addonImageStyling, backgroundStyling, objectStyling, addonStyling, multiChoiceStyling } from '$core/store/state/styling-defaults';
    import { privateDesignMenu, importDesignFile, exportDesignFile, stripStylingKeys } from '../design-io';
    import type { RowDesignGroup, ObjectDesignGroup } from '$core/store/types';
    
    let { open, onclose, data, isRow }: { open: boolean; onclose: () => void; data: RowDesignGroup | ObjectDesignGroup; isRow: boolean } = $props();
    const designMenuComponent = privateDesignMenu((d) => { currentDialog = d });
    let currentDialog = $state<'none' | 'appRowDesign' | 'appRowImage' | 'appChoiceDesign' | 'appChoiceImage' | 'appAddonDesign' | 'appAddonImage' | 'appFilter' | 'appBackground' | 'appText' | 'appMultiChoice'>('none');
    let valueTypeFiles: FileList | null = $state(null);

    $effect(() => {
        importDesignFile(valueTypeFiles, (styling) => {
            removeInvalidStyles(styling);
            data.styling = styling;
            checkPrivateDesign(styling, isRow);
        });
    });

    function removeInvalidStyles(style: any) {
        const bgKeys = isRow ? ['bgColorIsOn', 'backgroundColor', 'isBackgroundRepeat', 'isBackgroundFitIn', 'backgroundImage'] : ['bgColorIsOn', 'backgroundColor', 'rowBgColorIsOn', 'rowBgColor', 'isBackgroundRepeat', 'isBackgroundFitIn', 'backgroundImage', 'isRowBackgroundRepeat', 'isRowBackgroundFitIn', 'rowBackgroundImage'];

        stripStylingKeys(style, isRow ? [pointBarStyling, backpackStyling] : [rowStyling, rowImageStyling, pointBarStyling, backpackStyling], bgKeys);
    }

    function checkPrivateDesign(styling: any, isRow: boolean) {
        if (isRow) {
            data.privateRowImageIsOn = Object.keys(rowImageStyling).some(key => key in styling);
            data.privateRowIsOn = Object.keys(rowStyling).some(key => key in styling);
        }
        data.privateFilterIsOn = Object.keys(filterStyling).some(key => key in styling);
        data.privateTextIsOn = Object.keys(textStyling).some(key => key in styling);
        data.privateObjectImageIsOn = Object.keys(objectImageStyling).some(key => key in styling);
        data.privateAddonImageIsOn = Object.keys(addonImageStyling).some(key => key in styling);
        data.privateBackgroundIsOn = Object.keys(backgroundStyling).some(key => key in styling);
        data.privateObjectIsOn = Object.keys(objectStyling).some(key => key in styling);
        data.privateAddonIsOn = Object.keys(addonStyling).some(key => key in styling);
        data.privateMultiChoiceIsOn = Object.keys(multiChoiceStyling).some(key => key in styling);
    }

    function exportDesign() {
        exportDesignFile(data.styling);
    }
</script>