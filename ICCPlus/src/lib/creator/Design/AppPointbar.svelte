<DesignDialog {open} {onclose} title="Point Bar" kind="pointbar" bind:styling>
    {#snippet children(pickImage)}
        <div class="row">
            <div class="col-lg-3 col-sm-6 col-12 gy-2 mb-3">
                <div class="col-12">Bar Text Color</div>
                <ColorPicker bind:hex={() => styling.barTextColor ?? '#000000', (e) => styling.barTextColor = e} components={ChromeVariant} sliderDirection="horizontal"/>
            </div>
            <div class="col-lg-3 col-sm-6 col-12 gy-2 mb-3">
                <div class="col-12">Bar Points Color Positive</div>
                <ColorPicker bind:hex={() => styling.barPointPos ?? '#000000', (e) => styling.barPointPos = e} components={ChromeVariant} sliderDirection="horizontal"/>
            </div>
            <div class="col-lg-3 col-sm-6 col-12 gy-2 mb-3">
                <div class="col-12">Bar Points Color Negative</div>
                <ColorPicker bind:hex={() => styling.barPointNeg ?? '#000000', (e) => styling.barPointNeg = e} components={ChromeVariant} sliderDirection="horizontal"/>
            </div>
            <div class="col-lg-3 col-sm-6 col-12 gy-2 mb-3">
                <div class="col-12">Bar Icon Color</div>
                <ColorPicker bind:hex={() => styling.barIconColor ?? '#000000', (e) => styling.barIconColor = e} components={ChromeVariant} sliderDirection="horizontal"/>
            </div>
            <div class="text-center col-lg-4 col-sm-6 col-12 gy-2 mb-3">
                <div class="col-12">Bar Background Color</div>
                <ColorPicker bind:hex={() => styling.barBackgroundColor ?? '#000000', (e) => styling.barBackgroundColor = e} components={ChromeVariant} sliderDirection="horizontal"/>
            </div>
            <div class="text-center col-lg-4 col-sm-6 col-12 px-5 gy-2 mb-3">
                <div class="col-12">Bar Background Image</div>
                {#if styling.barBackgroundImage}
                    <button type="button" onclickcapture={() => pickImage('barBackgroundImage')} class="btn--image-background">
                        <img src={styling.barBackgroundImage} alt="Bar Background" loading="lazy" class="btn--image" style="max-height: 140px;" />
                    </button>
                {/if}
                <Button onclickcapture={() => pickImage('barBackgroundImage')} variant="raised">
                    <Label>Change Image</Label>
                </Button>
            </div>
            {#if styling.barBackgroundImage}
                <div class="col-lg-4 col-sm-6 col-12">
                    <Toggle of={styling} key="isBarBgOverlay" class="w-100">Overlay color on image?</Toggle>
                    <Toggle of={styling} key="isBarBgRepeat" class="w-100" on={() => ({ isBarBgFitIn: false })}>Does it repeat?</Toggle>
                    <Toggle of={styling} key="isBarBgFitIn" class="w-100" on={() => ({ isBarBgRepeat: false })}>Does it fit in?</Toggle>
                </div>
            {/if}
            <div class="col-lg-6 col-12 gy-2">
                <div class="col-12 px-3">Style of text inside the point-bar</div>
                <Textfield class="mb-4" bind:value={() => styling.barTextPadding ?? 0, (e) => styling.barTextPadding = e} label="Bar Text Padding" type="number" suffix="px" variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.barTextMargin ?? 0, (e) => styling.barTextMargin = e} label="Bar Text Margin" type="number" suffix="px" variant="filled" />
                <Toggle of={styling} key="customBarTextFont" class="w-100">Use Local Custom Font?</Toggle>
                {#if styling.customBarTextFont}
                    <Textfield class="mb-4" bind:value={() => styling.barTextFont ?? '', (e) => styling.barTextFont = e} label="Text Font" variant="filled" />
                {:else}
                    <Select class="mb-4" bind:value={() => styling.barTextFont ?? '', (e) => styling.barTextFont = e} label="Text Font" variant="filled">
                        {#each textFonts as textFont}
                            <Option value={textFont}>{textFont}</Option>
                        {/each}
                    </Select>
                {/if}
            </div>
            <div class="col-lg-6 col-12 gy-2">
                <div class="col-12 px-3">Style of text inside the point-bar</div>
                <Textfield class="mb-4" bind:value={() => styling.barPadding ?? 0, (e) => styling.barPadding = e} label="Bar Padding" type="number" suffix="px" variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.barMargin ?? 0, (e) => styling.barMargin = e} label="Bar Margin" type="number" suffix="px" variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.barTextSize ?? 0, (e) => styling.barTextSize = e} label="Bar Text Size" type="number" suffix="px" variant="filled" />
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
    import Select, { Option } from '$core/custom/select/index';
    import { textFonts } from '$lib/store/editor/state.svelte';

    let { open, onclose }: { open: boolean; onclose: () => void; } = $props();

    let styling = $state(stylingOf(undefined));
</script>
