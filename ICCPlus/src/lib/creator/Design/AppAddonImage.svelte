<DesignDialog {open} {onclose} title="Addon Image Design" kind="addonImage" bind:styling {data} flag="privateAddonImageIsOn" defaults={addonImageStyling} own={{ useAddonImage: true }} disabled={false}>
    {#if typeof data === 'undefined'}
        <div class="col-12 pb-3">
            <Toggle of={styling} key="useAddonImage" switch>Use a Seperate Design?</Toggle>
        </div>
    {/if}
    <div class:disabled={isDisabled}>
        <div class="row">
            <div class="col-lg-4 col-12 gy-2">
                <div class="col-12 px-3">Style and Width of the border</div>
                <Select class="mb-4" bind:value={() => styling.addonImgBorderStyle ?? '', (e) => styling.addonImgBorderStyle = e} label="Border Style" variant="filled">
                    {#each borderStyles as borderStyle}
                        <Option value={borderStyle}>{borderStyle}</Option>
                    {/each}
                </Select>
                <Textfield class="mb-half" bind:value={() => styling.addonImgBorderWidth ?? 0, (e) => styling.addonImgBorderWidth = e} label="Thickness of the border" type="number" suffix="px" variant="filled" />
                <div class="col-12 px-3">Size and Margin of the addon image</div>
                <Textfield class="mb-4" bind:value={() => styling.addonImageWidth ?? 0, (e) => styling.addonImageWidth = e} label="Width of the image inside of the addon" type="number" suffix="%" variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.addonImageMarginTop ?? 0, (e) => styling.addonImageMarginTop = e} label="Margin Top" type="number" suffix="%" variant="filled" />
                <Textfield class="mb-half" bind:value={() => styling.addonImageMarginBottom ?? 0, (e) => styling.addonImageMarginBottom = e} label="Margin Bottom" type="number" suffix="%" variant="filled" />
                <div class="col-12 px-3">Works only with the Image Left/Right template</div>
                <Textfield class="mb-half" bind:value={() => styling.addonImageBoxWidth ?? 0, (e) => styling.addonImageBoxWidth = e} label="Width of the image box inside of addon" type="number" suffix="%" variant="filled" onchange={() => styling.addonImageBoxWidth = Math.max(0, Math.min(100, (styling.addonImageBoxWidth ?? 50)))} input$min={0} input$max={100} />
            </div>
            <div class="col-lg-4 col-12 gy-2">
                <div class="col-12 px-3">Rounded corners on the image</div>
                <Textfield class="mb-4" bind:value={() => styling.addonImgBorderRadiusTopLeft ?? 0, (e) => styling.addonImgBorderRadiusTopLeft = e} label="Border-radius Top Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.addonImgBorderRadiusTopRight ?? 0, (e) => styling.addonImgBorderRadiusTopRight = e} label="Border-radius Top Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.addonImgBorderRadiusBottomRight ?? 0, (e) => styling.addonImgBorderRadiusBottomRight = e} label="Border-radius Bottom Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                <Textfield class="mb-4" bind:value={() => styling.addonImgBorderRadiusBottomLeft ?? 0, (e) => styling.addonImgBorderRadiusBottomLeft = e} label="Border-radius Bottom Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                <FormField class="w-100">
                    <Switch bind:checked={() => styling.addonImgBorderRadiusIsPixels ?? false, (e) => styling.addonImgBorderRadiusIsPixels = e} disabled={isDisabled} color="secondary" class="switch-scale" />
                    {#snippet label()}
                        Border-Radius Percent or Pixels?
                    {/snippet}
                </FormField>
                <Toggle of={styling} key="addonImgBorderIsOn" class="w-100">Enable Border</Toggle>
                <Toggle of={styling} key="addonImgOverflowIsOn" class="w-100">Cut off overflow images</Toggle>
            </div>
            <div class="col-lg-4 col-12 gy-2 text-center">
                <div class="col-12 px-3">Border Color</div>
                <div class:disabled={!styling.addonImgBorderIsOn}>
                    <ColorPicker bind:hex={() => styling.addonImgBorderColor ?? '#000000', (e) => styling.addonImgBorderColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
            </div>
        </div>
        <div class="row pt-4">
            <div class="col-12">
                <Toggle of={styling} key="addonImgObjectFillIsOn" class="w-100"
                    on={() => ({ addonImgObjectFillStyle: 'none' })}
                    onchange={(on) => {
                        if (!on) {
                            styling.addonImgObjectFillStyle = '';
                            styling.addonImgObjectFillHeight = 0;
                        }
                    }}
                >Enable object-fit</Toggle>
                <div class="col-12 px-3">How the images fit inside of the addon.</div>
                <div class="col-12 px-3">A textfield where you can decide the Size of the container will appear in Row Settings when the switch is on.</div>
                <div class="col-12{styling.addonImgObjectFillIsOn ? '' : ' disabled'}">
                    <Select class="mb-half" bind:value={() => styling.addonImgObjectFillStyle ?? '', (e) => styling.addonImgObjectFillStyle = e} label="Fill" variant="filled">
                        {#each fitStyles as fitStyle}
                            <Option value={fitStyle.value}>{fitStyle.text}</Option>
                        {/each}
                    </Select>
                    <div class="col-12 px-3">If you don’t want to set the image height, just leave it as 0.</div>
                    <Textfield bind:value={() => styling.addonImgObjectFillHeight ?? 0, (e) => styling.addonImgObjectFillHeight = e} label="Image Height" type="number" suffix="px" variant="filled" />
                </div>
            </div>
        </div>
    </div>
</DesignDialog>

<script lang="ts">
    import DesignDialog, { stylingOf, type Designed } from './DesignDialog.svelte';
    import { borderStyles, fitStyles } from '../options';
    import Toggle from '$core/shared/Toggle.svelte';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import FormField from '@smui/form-field';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Switch from '@smui/switch';
    import { addonImageStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, addonImageStyling));
    const borderRadiusSuffix = $derived(styling.addonImgBorderRadiusIsPixels ? 'px' : '%');
    let isDisabled = $derived(typeof data === 'undefined' ? !styling.useAddonImage : !data.privateAddonImageIsOn);

</script>
