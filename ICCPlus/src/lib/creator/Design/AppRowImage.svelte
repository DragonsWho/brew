<DesignDialog {open} {onclose} title="Row Image Design" kind="rowImage" bind:styling {data} flag="privateRowImageIsOn" defaults={rowImageStyling}>
    <div class="row">
        <div class="col-lg-4 col-12 gy-2">
            <div class="col-12 px-3">Style and Width of the border</div>
            <Select class="mb-4" bind:value={() => styling.rowImgBorderStyle ?? '', (e) => styling.rowImgBorderStyle = e} label="Border Style" variant="filled">
                {#each borderStyles as borderStyle}
                    <Option value={borderStyle}>{borderStyle}</Option>
                {/each}
            </Select>
            <Textfield class="mb-half" bind:value={() => styling.rowImgBorderWidth ?? 0, (e) => styling.rowImgBorderWidth = e} label="Thickness of the border" type="number" suffix="px" variant="filled" />
            <div class="col-12 px-3">Size and Margin of the row image</div>
            <Textfield class="mb-4" bind:value={() => styling.rowImageWidth ?? 0, (e) => styling.rowImageWidth = e} label="Width of the image inside of the row" type="number" suffix="%" variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.rowImageMarginTop ?? 0, (e) => styling.rowImageMarginTop = e} label="Margin Top" type="number" suffix="%" variant="filled" />
            <Textfield class="mb-half" bind:value={() => styling.rowImageMarginBottom ?? 0, (e) => styling.rowImageMarginBottom = e} label="Margin Bottom" type="number" suffix="%" variant="filled" />
            <div class="col-12 px-3">Works only with the Image Left/Right template</div>
            <Textfield class="mb-half" bind:value={() => styling.rowImageBoxWidth ?? 0, (e) => styling.rowImageBoxWidth = e} label="Width of the image box inside of row" type="number" suffix="%" variant="filled" onchange={() => styling.rowImageBoxWidth = Math.max(0, Math.min(100, (styling.rowImageBoxWidth ?? 50)))} input$min={0} input$max={100} />
        </div>
        <div class="col-lg-4 col-12 gy-2">
            <div class="col-12 px-3">Rounded corners on the image</div>
            <Textfield class="mb-4" bind:value={() => styling.rowImgBorderRadiusTopLeft ?? 0, (e) => styling.rowImgBorderRadiusTopLeft = e} label="Border-radius Top Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.rowImgBorderRadiusTopRight ?? 0, (e) => styling.rowImgBorderRadiusTopRight = e} label="Border-radius Top Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.rowImgBorderRadiusBottomRight ?? 0, (e) => styling.rowImgBorderRadiusBottomRight = e} label="Border-radius Bottom Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.rowImgBorderRadiusBottomLeft ?? 0, (e) => styling.rowImgBorderRadiusBottomLeft = e} label="Border-radius Bottom Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Toggle of={styling} key="rowImgBorderRadiusIsPixels" switch class="w-100">Border-Radius Percent or Pixels?</Toggle>
            <Toggle of={styling} key="rowImgBorderIsOn" class="w-100">Enable Border</Toggle>
            <Toggle of={styling} key="rowImgOverflowIsOn" class="w-100">Cut off overflow images</Toggle>
        </div>
        <div class="col-lg-4 col-12 gy-2 text-center">
            <div class="col-12 px-3">Border Color</div>
            <div class:disabled={!styling.rowImgBorderIsOn}>
                <ColorPicker bind:hex={() => styling.rowImgBorderColor ?? '#000000', (e) => styling.rowImgBorderColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
        <div class="row pt-4">
            <div class="col-12">
                <Toggle of={styling} key="rowImgObjectFillIsOn" class="w-100"
                    on={() => ({ rowImgObjectFillStyle: 'none' })}
                    onchange={(on) => {
                        if (!on) {
                            styling.rowImgObjectFillStyle = '';
                            styling.rowImgObjectFillHeight = 0;
                        }
                    }}
                >Enable object-fit</Toggle>
                <div class="col-12 px-3">How the images fit inside of the row.</div>
                <div class="col-12{styling.rowImgObjectFillIsOn ? '' : ' disabled'}">
                    <Select class="mb-half" bind:value={() => styling.rowImgObjectFillStyle ?? '', (e) => styling.rowImgObjectFillStyle = e} label="Fill" variant="filled">
                        {#each fitStyles as fitStyle}
                            <Option value={fitStyle.value}>{fitStyle.text}</Option>
                        {/each}
                    </Select>
                    <div class="col-12 px-3">If you don’t want to set the image height, just leave it as 0.</div>
                    <Textfield bind:value={() => styling.rowImgObjectFillHeight ?? 0, (e) => styling.rowImgObjectFillHeight = e} label="Image Height" type="number" suffix="px" variant="filled" />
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
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import { rowImageStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, rowImageStyling));
    const borderRadiusSuffix = $derived(styling.rowImgBorderRadiusIsPixels ? 'px' : '%');

</script>
