<DesignDialog {open} {onclose} title="Backpack" kind="backpack" bind:styling>
    {#snippet children(pickImage)}
        <div class="col-12 pb-3">
            <Toggle of={styling} key="useBackpackDesign" switch>Use a Seperate Design?</Toggle>
        </div>
        <div class:disabled={!styling.useBackpackDesign} class="row">
            <div class="col-sm-6 col-12 gy-2 text-center">
                <ColorPicker bind:hex={() => styling.backpackBgColor ?? '#000000', (e) => styling.backpackBgColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
            <div class="col-sm-6 col-12 gy-2">                                
                <Toggle of={styling} key="isBackpackBgRepeat" class="w-100"
                    onchange={() => {
                        if (styling.isBackpackBgFitIn) styling.isBackpackBgFitIn = false;
                    }}
                >Does it repeat?</Toggle>
                <Toggle of={styling} key="isBackpackBgFitIn" class="w-100"
                    onchange={() => {
                        if (styling.isBackpackBgRepeat) styling.isBackpackBgRepeat = false;
                    }}
                >Does it fit in?</Toggle>
                <div class="px-5">
                    {#if styling.backpackBgImage}
                        <button type="button" onclickcapture={() => pickImage('backpackBgImage')} class="btn--image-background">
                            <img src={styling.backpackBgImage} alt="Addon Background" loading="lazy" class="btn--image" style="max-height: 140px;" />
                        </button>
                    {/if}
                    <Button onclickcapture={() => pickImage('backpackBgImage')} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>
            </div>
        </div>
        <div class="row">
            <div class="col-12">
                <Textfield bind:value={() => styling.backPackWidth ?? 1200, (e) => styling.backPackWidth = e} label="Backpack Width" type="number" suffix="px" variant="filled" />
            </div>
        </div>
    {/snippet}
</DesignDialog>

<script lang="ts">
    import DesignDialog, { stylingOf } from './DesignDialog.svelte';
    import Button, { Label } from '@smui/button';
    import Toggle from '$core/shared/Toggle.svelte';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import Textfield from '$core/custom/textfield/Textfield.svelte';

    let { open, onclose }: { open: boolean; onclose: () => void; } = $props();
    let styling = $state(stylingOf(undefined));
</script>
