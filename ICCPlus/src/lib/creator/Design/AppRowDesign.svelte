<DesignDialog {open} {onclose} title="Row Design" kind="rowDesign" bind:styling {data} flag="privateRowIsOn" defaults={rowStyling}>
    {#snippet children(pickImage)}
        <div class="col-12 pb-3">
            <Toggle of={styling} key="rowDesignIsAdvanced" switch>Advanced Design?</Toggle>
        </div>
        {#if styling.rowDesignIsAdvanced}
            <div class="row">
                <div class="col-lg-4 gy-2">
                    <div class="col-12 px-3">Margin and Padding</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowMargin ?? 0, (e) => styling.rowMargin = e} label="Text Margin" type="number" suffix="%" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBodyMarginSides ?? 0, (e) => styling.rowBodyMarginSides = e} label="Row Left and Right Margin" type="number" suffix="%" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBodyMarginTop ?? 0, (e) => styling.rowBodyMarginTop = e} label="Row Top Margin" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBodyMarginBottom ?? 0, (e) => styling.rowBodyMarginBottom = e} label="Row Bottom Margin" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-half" bind:value={() => styling.rowHeaderMarginBottom ?? 0, (e) => styling.rowHeaderMarginBottom = e} label="Row Header Bottom Margin" type="number" suffix="px" variant="filled" />
                    <div class="col-12 px-3">Text Padding</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowTextPaddingY ?? 0, (e) => styling.rowTextPaddingY = e} label="Text Left and Right Padding" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowTextPaddingX ?? 0, (e) => styling.rowTextPaddingX = e} label="Text Top and Bottom Padding" type="number" suffix="px" variant="filled" />
                </div>
                <div class="col-lg-4 gy-2">
                    <div class="col-12 px-3">Shadow that the row makes</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowDropShadowH ?? 0, (e) => styling.rowDropShadowH = e} label="Horizontal Shadow" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowDropShadowV ?? 0, (e) => styling.rowDropShadowV = e} label="Vertical Shadow" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowDropShadowBlur ?? 0, (e) => styling.rowDropShadowBlur = e} label="Shadow Blur" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-half{styling.rowUseBoxShadowIsOn ? '' : ' disabled'}" bind:value={() => styling.rowDropShadowSpread ?? 0, (e) => styling.rowDropShadowSpread = e} label="Shadow Spread" type="number" suffix="px" variant="filled" />
                    <div class="col-12 px-3">The Width and Height of the buttons</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowButtonXPadding ?? 0, (e) => styling.rowButtonXPadding = e} label="Button Height" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowButtonYPadding ?? 0, (e) => styling.rowButtonYPadding = e} label="Button Width" type="number" suffix="px" variant="filled" />
                </div>
                <div class="col-lg-4 gy-2">
                    <div class="col-12 px-3">Rounded corners on the row</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowBorderRadiusTopLeft ?? 0, (e) => styling.rowBorderRadiusTopLeft = e} label="Border-radius Top Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBorderRadiusTopRight ?? 0, (e) => styling.rowBorderRadiusTopRight = e} label="Border-radius Top Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBorderRadiusBottomRight ?? 0, (e) => styling.rowBorderRadiusBottomRight = e} label="Border-radius Bottom Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-half" bind:value={() => styling.rowBorderRadiusBottomLeft ?? 0, (e) => styling.rowBorderRadiusBottomLeft = e} label="Border-radius Bottom Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <div class="col-12 px-3">Border Style and Width</div>
                    <Select class="mb-4" bind:value={() => styling.rowBorderStyle ?? '', (e) => styling.rowBorderStyle = e} label="Border Style" variant="filled">
                        {#each borderStyles as borderStyle}
                            <Option value={borderStyle}>{borderStyle}</Option>
                        {/each}
                    </Select>
                    <Textfield class="mb-4" bind:value={() => styling.rowBorderWidth ?? 0, (e) => styling.rowBorderWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                </div>
            </div>
        {:else}
            <div class="row">
                <div class="col-lg-4 gy-2">
                    <div class="col-12 px-3">Size of the row</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowMargin ?? 0, (e) => styling.rowMargin = e} label="Width of the row top" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBodyMarginSides ?? 0, (e) => styling.rowBodyMarginSides = e} label="Space at the right and left of the rows" type="number" suffix="%" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBodyMarginBottom ?? 0, (e) => styling.rowBodyMarginBottom = e} label="Space Between Rows" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowHeaderMarginBottom ?? 0, (e) => styling.rowHeaderMarginBottom = e} label="Space Between Header and Choices" type="number" suffix="px" variant="filled" />
                </div>
                <div class="col-lg-4 gy-2">
                    <div class="col-12 px-3">Padding of the text inside of row</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowTextPaddingY ?? 0, (e) => styling.rowTextPaddingY = e} label="Text Left and Right Padding" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-half" bind:value={() => styling.rowTextPaddingX ?? 0, (e) => styling.rowTextPaddingX = e} label="Text Top and Bottom Padding" type="number" suffix="px" variant="filled" />
                    <div class="col-12 px-3">Shadow that the choice makes</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowDropShadowH ?? 0, (e) => styling.rowDropShadowH = e} onchange={() => {
                        styling.rowDropShadowV = styling.rowDropShadowH;
                        styling.rowDropShadowSpread = styling.rowDropShadowH; 
                        styling.rowDropShadowBlur = styling.rowDropShadowH;
                    }} label="The Higher the number the bigger the shadow will be" type="number" suffix="px" variant="filled" />
                </div>
                <div class="col-lg-4 gy-2">
                    <div class="col-12 px-3">Border Style and Width</div>
                    <Select class="mb-4" bind:value={() => styling.rowBorderStyle ?? '', (e) => styling.rowBorderStyle = e} label="Border Style" variant="filled">
                        {#each borderStyles as borderStyle}
                            <Option value={borderStyle}>{borderStyle}</Option>
                        {/each}
                    </Select>
                    <Textfield class="mb-half" bind:value={() => styling.rowBorderWidth ?? 0, (e) => styling.rowBorderWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                    <div class="col-12 px-3">Rounded corners on the row</div>
                    <Textfield class="mb-4" bind:value={() => styling.rowBorderRadiusTopLeft ?? 0, (e) => styling.rowBorderRadiusTopLeft = e} onchange={() => styling.rowBorderRadiusTopRight = styling.rowBorderRadiusTopLeft} label="Border-radius Top" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.rowBorderRadiusBottomLeft ?? 0, (e) => styling.rowBorderRadiusBottomLeft = e} onchange={() => styling.rowBorderRadiusBottomRight = styling.rowBorderRadiusBottomLeft} label="Border-radius Bottom" type="number" suffix={borderRadiusSuffix} variant="filled" />
                </div>
            </div>
        {/if}
        <div class="row">
            <div class="col-lg-4 gy-2 text-center">
                <Toggle of={styling} key="rowBorderIsOn" class="w-100 text-left">Enable Border</Toggle>
                <div class="col-12 px-3">Border Color</div>
                <div class:disabled={!styling.rowBorderIsOn}>
                    <ColorPicker bind:hex={() => styling.rowBorderColor ?? '#000000', (e) => styling.rowBorderColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
            </div>
            <div class="col-lg-4 gy-2 text-center">
                <Toggle of={styling} key="rowDropShadowIsOn" class="w-100 text-left">Enable Shadow</Toggle>
                {#if styling.rowDropShadowIsOn}
                    <Toggle of={styling} key="rowUseBoxShadowIsOn" switch class="w-100 text-left">Drop Shadow or Box Shadow?</Toggle>
                {/if}
                <div class="col-12 px-3">Color of the choice shadow</div>
                <div class:disabled={!styling.rowDropShadowIsOn}>
                    <ColorPicker bind:hex={() => styling.rowDropShadowColor ?? '#000000', (e) => styling.rowDropShadowColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
            </div>
            <div class="col-lg-4 gy-2">
                <Toggle of={styling} key="rowBorderRadiusIsPixels" switch class="w-100">Border-Radius Percent or Pixels?</Toggle>
                <Toggle of={styling} key="rowOverflowIsOn" class="w-100">Border-Radius Cuts off overflow</Toggle>
                <Toggle of={styling} key="rowGradientIsOn" class="w-100">Enable Gradient</Toggle>
                {#if styling.rowGradientIsOn}
                    <Textfield bind:value={() => styling.rowGradient ?? '', (e) => styling.rowGradient = e} label="Gradient" variant="filled" input$placeholder="to left, blue, red" />
                    <div class="col-12">You might need to leave for the main menu if things stop updating, using something like (green, green) works. <a href="https://www.w3schools.com/css/css3_gradients.asp">https://www.w3schools.com/css/css3_gradients.asp</a></div>
                {/if}
            </div>
        </div>
        <div class="row">
            <div class="col-12 text-center">Border Image</div>
            <div class="col-lg-4 gy-2">
                <div class="col-12 text-center px-5">
                    {#if styling.rowBorderImage}
                        <button type="button" onclickcapture={() => pickImage('rowBorderImage')} class="btn--image-background">
                            <img src={styling.rowBorderImage} alt="Row Border" loading="lazy" class="btn--image" style="max-height: 140px;" />
                        </button>
                    {/if}
                    <Button onclickcapture={() => pickImage('rowBorderImage')} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>
            </div>
            <div class="col-lg-8 gy-2">
                <div class="row">
                    <div class="col-lg-4 gy-2">
                        <Select class="mb-4" bind:value={() => styling.rowBorderImageRepeat ?? '', (e) => styling.rowBorderImageRepeat = e} label="Image Repeat" variant="filled">
                            {#each borderImageRepeat as imageRepeat}
                                <Option value={imageRepeat}>{imageRepeat}</Option>
                            {/each}
                        </Select>
                        <Textfield class="mb-4" bind:value={() => styling.rowBorderImageWidth ?? 0, (e) => styling.rowBorderImageWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                    </div>
                    <div class="col-lg-4 gy-2">
                        <Textfield class="mb-4" bind:value={() => styling.rowBorderImageSliceTop ?? 0, (e) => styling.rowBorderImageSliceTop = e} label="Slice Top" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.rowBorderImageSliceBottom ?? 0, (e) => styling.rowBorderImageSliceBottom = e} label="Slice Bottom" type="number" suffix="px" variant="filled" />
                    </div>
                    <div class="col-lg-4 gy-2">
                        <Textfield class="mb-4" bind:value={() => styling.rowBorderImageSliceLeft ?? 0, (e) => styling.rowBorderImageSliceLeft = e} label="Slice Left" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.rowBorderImageSliceRight ?? 0, (e) => styling.rowBorderImageSliceRight = e} label="Slice Right" type="number" suffix="px" variant="filled" />
                    </div>
                </div>
            </div>
        </div>
    {/snippet}
</DesignDialog>

<script lang="ts">
    import DesignDialog, { stylingOf, type Designed } from './DesignDialog.svelte';
    import { borderStyles, borderImageRepeat } from '../options';
    import Button, { Label } from '@smui/button';
    import Toggle from '$core/shared/Toggle.svelte';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import { rowStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, rowStyling));
    const borderRadiusSuffix = $derived(styling.rowBorderRadiusIsPixels ? 'px' : '%');

</script>
