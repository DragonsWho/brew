<DesignDialog {open} {onclose} title="Choice Image Design" kind="choiceImage" bind:styling {data} flag="privateObjectImageIsOn" defaults={objectImageStyling}>
    <div class="row">
        <div class="col-lg-4 col-12 gy-2">
            <div class="col-12 px-3">Style and Width of the border</div>
            <Select class="mb-4" bind:value={() => styling.objectImgBorderStyle ?? '', (e) => styling.objectImgBorderStyle = e} label="Border Style" variant="filled">
                {#each borderStyles as borderStyle}
                    <Option value={borderStyle}>{borderStyle}</Option>
                {/each}
            </Select>
            <Textfield class="mb-half" bind:value={() => styling.objectImgBorderWidth ?? 0, (e) => styling.objectImgBorderWidth = e} label="Thickness of the border" type="number" suffix="px" variant="filled" />
            <div class="col-12 px-3">Size and Margin of the choice image</div>
            <Textfield class="mb-4" bind:value={() => styling.objectImageWidth ?? 0, (e) => styling.objectImageWidth = e} label="Width of the image inside of the choice" type="number" suffix="%" variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.objectImageMarginTop ?? 0, (e) => styling.objectImageMarginTop = e} label="Margin Top" type="number" suffix="%" variant="filled" />
            <Textfield class="mb-half" bind:value={() => styling.objectImageMarginBottom ?? 0, (e) => styling.objectImageMarginBottom = e} label="Margin Bottom" type="number" suffix="%" variant="filled" />
            <div class="col-12 px-3">Works only with the Image Left/Right template</div>
            <Textfield class="mb-half" bind:value={() => styling.objectImageBoxWidth ?? 0, (e) => styling.objectImageBoxWidth = e} label="Width of the image box inside of choice" type="number" suffix="%" variant="filled" onchange={() => styling.objectImageBoxWidth = Math.max(0, Math.min(100, (styling.objectImageBoxWidth ?? 50)))} input$min={0} input$max={100} />
        </div>
        <div class="col-lg-4 col-12 gy-2">
            <div class="col-12 px-3">Rounded corners on the image</div>
            <Textfield class="mb-4" bind:value={() => styling.objectImgBorderRadiusTopLeft ?? 0, (e) => styling.objectImgBorderRadiusTopLeft = e} label="Border-radius Top Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.objectImgBorderRadiusTopRight ?? 0, (e) => styling.objectImgBorderRadiusTopRight = e} label="Border-radius Top Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.objectImgBorderRadiusBottomRight ?? 0, (e) => styling.objectImgBorderRadiusBottomRight = e} label="Border-radius Bottom Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Textfield class="mb-4" bind:value={() => styling.objectImgBorderRadiusBottomLeft ?? 0, (e) => styling.objectImgBorderRadiusBottomLeft = e} label="Border-radius Bottom Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
            <Toggle of={styling} key="objectImgBorderRadiusIsPixels" switch class="w-100">Border-Radius Percent or Pixels?</Toggle>
            <Toggle of={styling} key="objectImgOverflowIsOn" class="w-100">Cut off overflow images</Toggle>
        </div>
        <div class="col-lg-4 col-12 gy-2 text-center">
            <Toggle of={styling} key="objectImgBorderIsOn" class="w-100 text-left">Enable Border</Toggle>
            <div class="col-12 px-3">Border Color</div>
            <div class:disabled={!styling.objectImgBorderIsOn}>
                <ColorPicker bind:hex={() => styling.objectImgBorderColor ?? '#000000', (e) => styling.objectImgBorderColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
    </div>
    <div class="row pt-4">
        <div class="col-12">
            <Toggle of={styling} key="objectImgObjectFillIsOn" class="w-100"
                on={() => ({ objectImgObjectFillStyle: 'none' })}
                onchange={(on) => {
                    if (!on) {
                        styling.objectImgObjectFillStyle = '';
                        styling.objectImgObjectFillHeight = 0;
                    }
                }}
            >Enable object-fit</Toggle>
            <div class="col-12 px-3">How the images fit inside of the choice.</div>
            <div class="col-12 px-3">A textfield where you can decide the Size of the container will appear in Row Settings when the switch is on.</div>
            <div class="col-12{styling.objectImgObjectFillIsOn ? '' : ' disabled'}">
                <Select class="mb-half" bind:value={() => styling.objectImgObjectFillStyle ?? '', (e) => styling.objectImgObjectFillStyle = e} label="Fill" variant="filled">
                    {#each fitStyles as fitStyle}
                        <Option value={fitStyle.value}>{fitStyle.text}</Option>
                    {/each}
                </Select>
                <div class="col-12 px-3">If you don’t want to set the image height, just leave it as 0.</div>
                <Textfield bind:value={() => styling.objectImgObjectFillHeight ?? 0, (e) => styling.objectImgObjectFillHeight = e} label="Image Height" type="number" suffix="px" variant="filled" />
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
    import { objectImageStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, objectImageStyling));
    const borderRadiusSuffix = $derived(styling.objectImgBorderRadiusIsPixels ? 'px' : '%');

</script>
