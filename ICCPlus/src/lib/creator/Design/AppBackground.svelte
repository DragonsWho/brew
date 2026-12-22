<DesignDialog {open} {onclose} title="Background" kind="background" bind:styling {data} flag="privateBackgroundIsOn" defaults={backgroundStyling}
    own={isChoice ? { backgroundImage: '', rowBackgroundImage: '' } : {}}>
    {#snippet children(pickImage)}
        <div class="row">
            <div class="col-lg-4 col-12 gy-2">
                <div class:transparent={typeof data === 'undefined'}>
                    <Toggle of={styling} key="bgColorIsOn" class="w-100"
                        onchange={() => {
                            if (!styling.bgColorIsOn && styling.isBackgroundOverlay) styling.isBackgroundOverlay = false;
                        }}
                    >Color of the background</Toggle>
                </div>
                <div class:disabled={typeof data !== 'undefined' && !styling.bgColorIsOn} class="text-center">
                    <ColorPicker bind:hex={() => styling.backgroundColor ?? '#000000', (e) => styling.backgroundColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
                {#if styling.backgroundImage}
                    {#if typeof data === 'undefined' || styling.bgColorIsOn}
                        <Toggle of={styling} key="isBackgroundOverlay" class="w-100">Overlay color on image?</Toggle>
                    {/if}
                    <Toggle of={styling} key="isBackgroundRepeat" class="w-100" on={() => ({ isBackgroundFitIn: false })}>Does it repeat?</Toggle>
                    <Toggle of={styling} key="isBackgroundFitIn" class="w-100" on={() => ({ isBackgroundRepeat: false })}>Does it fit in?</Toggle>
                {/if}
                <div class="px-5">
                    {#if styling.backgroundImage}
                        <button type="button" onclickcapture={() => pickImage('backgroundImage')} class="btn--image-background">
                            <img src={styling.backgroundImage} alt="Addon Background" loading="lazy" class="btn--image" style="max-height: 140px;" />
                        </button>
                    {/if}
                    <Button onclickcapture={() => pickImage('backgroundImage')} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>
            </div>
            <div class="col-lg-4 col-12 gy-2">
                <Toggle of={styling} key="rowBgColorIsOn" class="w-100"
                    onchange={() => {
                        if (!styling.rowBgColorIsOn && styling.isRowBackgroundOverlay) styling.isRowBackgroundOverlay = false;
                    }}
                >Color of the row background</Toggle>
                <div class:disabled={!styling.rowBgColorIsOn} class="text-center">
                    <ColorPicker bind:hex={() => styling.rowBgColor ?? '#000000', (e) => styling.rowBgColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
                {#if styling.rowBackgroundImage}
                    {#if styling.rowBgColorIsOn}    
                        <Toggle of={styling} key="isRowBackgroundOverlay" class="w-100">Overlay color on image?</Toggle>
                    {/if}
                    <Toggle of={styling} key="isRowBackgroundRepeat" class="w-100" on={() => ({ isRowBackgroundFitIn: false })}>Does it repeat?</Toggle>
                    <Toggle of={styling} key="isRowBackgroundFitIn" class="w-100" on={() => ({ isRowBackgroundRepeat: false })}>Does it fit in?</Toggle>
                {/if}
                <div class="px-5">
                    {#if styling.rowBackgroundImage}
                        <button type="button" onclickcapture={() => pickImage('rowBackgroundImage')} class="btn--image-background">
                            <img src={styling.rowBackgroundImage} alt="Addon Background" loading="lazy" class="btn--image" style="max-height: 140px;" />
                        </button>
                    {/if}
                    <Button onclickcapture={() => pickImage('rowBackgroundImage')} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>
            </div>
            <div class="col-lg-4 col-12 gy-2">
                <Toggle of={styling} key="objectBgColorIsOn" class="w-100"
                    onchange={() => {
                        if (!styling.objectBgColorIsOn && styling.isObjectBackgroundOverlay) styling.isObjectBackgroundOverlay = false;
                    }}
                >Color of the choice background</Toggle>
                <div class:disabled={!styling.objectBgColorIsOn} class="text-center">
                    <ColorPicker bind:hex={() => styling.objectBgColor ?? '#000000', (e) => styling.objectBgColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
                {#if styling.objectBackgroundImage}
                    {#if styling.objectBgColorIsOn}
                        <Toggle of={styling} key="isObjectBackgroundOverlay" class="w-100">Overlay color on image?</Toggle>
                    {/if}
                    <Toggle of={styling} key="isObjectBackgroundRepeat" class="w-100" on={() => ({ isObjectBackgroundFitIn: false })}>Does it repeat?</Toggle>
                    <Toggle of={styling} key="isObjectBackgroundFitIn" class="w-100" on={() => ({ isObjectBackgroundRepeat: false })}>Does it fit in?</Toggle>
                {/if}
                <div class="px-5">
                    {#if styling.objectBackgroundImage}
                        <button type="button" onclickcapture={() => pickImage('objectBackgroundImage')} class="btn--image-background">
                            <img src={styling.objectBackgroundImage} alt="Addon Background" loading="lazy" class="btn--image" style="max-height: 140px;" />
                        </button>
                    {/if}
                    <Button onclickcapture={() => pickImage('objectBackgroundImage')} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>
            </div>
        </div>
    {/snippet}
</DesignDialog>

<script lang="ts">
    import DesignDialog, { stylingOf, type Designed } from './DesignDialog.svelte';
    import Button, { Label } from '@smui/button';
    import Toggle from '$core/shared/Toggle.svelte';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import { backgroundStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data, isChoice = false }: { open: boolean; onclose: () => void; data?: Designed, isChoice?: boolean } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, backgroundStyling));

    $effect(() => {
        if (styling.backgroundImage === '') styling.isBackgroundOverlay = false;
    });
    $effect(() => {
        if (styling.rowBackgroundImage === '') styling.isRowBackgroundOverlay = false;
    });
    $effect(() => {
        if (styling.objectBackgroundImage === '') styling.isObjectBackgroundOverlay = false;
    });

</script>
