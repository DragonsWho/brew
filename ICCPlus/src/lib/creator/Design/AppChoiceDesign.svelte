<DesignDialog {open} {onclose} title="Choice Design" kind="choiceDesign" bind:styling {data} flag="privateObjectIsOn" defaults={objectStyling}>
    {#snippet children(pickImage)}
        <div class="col-12 pb-3">
            <Toggle of={styling} key="objectHeight">If this is checked then every choice in a row will have identical height.</Toggle>
        </div>
        <div class="col-12 pb-3">
            <Toggle of={styling} key="objectDesignIsAdvanced" switch>Advanced Design?</Toggle>
        </div>
        {#if styling.objectDesignIsAdvanced}
            <div class="row">
                <div class="col-lg-4 col-12 gy-2">
                    <div class="col-12 px-3">Margin and Padding</div>
                    <Textfield class="mb-4" bind:value={() => styling.objectMargin ?? 0, (e) => styling.objectMargin = e} label="Margin" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-half" bind:value={() => styling.objectTextPadding ?? 0, (e) => styling.objectTextPadding = e} label="Padding" type="number" suffix="px" variant="filled" />
                    <div class="col-12 px-3">Border Style and Width</div>
                    <Select class="mb-4" bind:value={() => styling.objectBorderStyle ?? '', (e) => styling.objectBorderStyle = e} label="Border Style" variant="filled">
                        {#each borderStyles as borderStyle}
                            <Option value={borderStyle}>{borderStyle}</Option>
                        {/each}
                    </Select>
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderWidth ?? 0, (e) => styling.objectBorderWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                    <Toggle of={styling} key="objectBorderIsOn" class="w-100">Enable Border</Toggle>
                </div>
                <div class="col-lg-4 col-12 gy-2">
                    <div class="col-12 px-3">Shadow that the choice makes</div>
                    <Textfield class="mb-4" bind:value={() => styling.objectDropShadowH ?? 0, (e) => styling.objectDropShadowH = e} label="Horizontal Shadow" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.objectDropShadowV ?? 0, (e) => styling.objectDropShadowV = e} label="Vertical Shadow" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.objectDropShadowBlur ?? 0, (e) => styling.objectDropShadowBlur = e} label="Shadow Blur" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4{styling.objectUseBoxShadowIsOn ? '' : ' disabled'}" bind:value={() => styling.objectDropShadowSpread ?? 0, (e) => styling.objectDropShadowSpread = e} label="Shadow Spread" type="number" suffix="px" variant="filled" />
                    <Toggle of={styling} key="objectDropShadowIsOn" class="w-100">Enable Shadow</Toggle>
                    {#if styling.objectDropShadowIsOn}
                        <Toggle of={styling} key="objectUseBoxShadowIsOn" switch class="w-100">Drop Shadow or Box Shadow?</Toggle>
                    {/if}
                </div>
                <div class="col-lg-4 col-12 gy-2">
                    <div class="col-12 px-3">Rounded corners on the choice</div>
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderRadiusTopLeft ?? 0, (e) => styling.objectBorderRadiusTopLeft = e} label="Border-radius Top Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderRadiusTopRight ?? 0, (e) => styling.objectBorderRadiusTopRight = e} label="Border-radius Top Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderRadiusBottomRight ?? 0, (e) => styling.objectBorderRadiusBottomRight = e} label="Border-radius Bottom Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderRadiusBottomLeft ?? 0, (e) => styling.objectBorderRadiusBottomLeft = e} label="Border-radius Bottom Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Toggle of={styling} key="objectBorderRadiusIsPixels" switch class="w-100">Border-Radius Percent or Pixels?</Toggle>
                    <Toggle of={styling} key="objectOverflowIsOn" class="w-100">Border-Radius Cuts off overflow</Toggle>
                </div>
            </div>
        {:else}
            <div class="row">
                <div class="col-lg-4 col-12 gy-2">
                    <div class="col-12 px-3">Margin and Padding of the choices</div>
                    <Textfield class="mb-4" bind:value={() => styling.objectMargin ?? 0, (e) => styling.objectMargin = e} label="Space between the choices" type="number" suffix="px" variant="filled" />
                    <Textfield class="mb-4" bind:value={() => styling.objectTextPadding ?? 0, (e) => styling.objectTextPadding = e} label="Space between the text in the choices and its border" type="number" suffix="px" variant="filled" />
                    <Toggle of={styling} key="objectBorderIsOn" class="w-100">Enabler Border</Toggle>
                </div>
                <div class="col-lg-4 col-12 gy-2">
                    <div class="col-12 px-3">Border Style and Width</div>
                    <Select class="mb-4" bind:value={() => styling.objectBorderStyle ?? '', (e) => styling.objectBorderStyle = e} label="Border Style" variant="filled">
                        {#each borderStyles as borderStyle}
                            <Option value={borderStyle}>{borderStyle}</Option>
                        {/each}
                    </Select>
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderWidth ?? 0, (e) => styling.objectBorderWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                    <Toggle of={styling} key="objectDropShadowIsOn" class="w-100">Enable Shadow</Toggle>
                    {#if styling.objectDropShadowIsOn}
                        <Toggle of={styling} key="objectUseBoxShadowIsOn" switch class="w-100">Drop Shadow or Box Shadow?</Toggle>
                    {/if}
                </div>
                <div class="col-lg-4 col-12 gy-2">
                    
                    <div class="col-12 px-3">Rounded corners on the choice</div>
                    <Textfield class="mb-4" bind:value={() => styling.objectBorderRadiusTopLeft ?? 0, (e) => styling.objectBorderRadiusTopLeft = e} onchange={() => styling.objectBorderRadiusTopRight = styling.objectBorderRadiusTopLeft} label="Border-radius Top" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <Textfield class="mb-half" bind:value={() => styling.objectBorderRadiusBottomLeft ?? 0, (e) => styling.objectBorderRadiusBottomLeft = e} onchange={() => styling.objectBorderRadiusBottomRight = styling.objectBorderRadiusBottomLeft} label="Border-radius Bottom" type="number" suffix={borderRadiusSuffix} variant="filled" />
                    <div class="col-12 px-3">Shadow that the choice makes</div>
                    <Textfield class="mb-4" bind:value={() => styling.objectDropShadowH ?? 0, (e) => styling.objectDropShadowH = e} onchange={() => {
                        styling.objectDropShadowV = styling.objectDropShadowH;
                        styling.objectDropShadowSpread = styling.objectDropShadowH; 
                        styling.objectDropShadowBlur = styling.objectDropShadowH;
                    }} label="The Higher the number the bigger the shadow will be" type="number" suffix="px" variant="filled" />
                </div>
            </div>
        {/if}
        <div class="row">
            <div class="col-lg-4 col-12 gy-2 text-center">
                <div class="col-12 px-3">Border Color</div>
                <div class:disabled={!styling.objectBorderIsOn}>
                    <ColorPicker bind:hex={() => styling.objectBorderColor ?? '#000000', (e) => styling.objectBorderColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
            </div>
            <div class="col-lg-4 col-12 gy-2 text-center">
                <div class="col-12 px-3">Color of the choice shadow</div>
                <div class:disabled={!styling.objectDropShadowIsOn}>
                    <ColorPicker bind:hex={() => styling.objectDropShadowColor ?? '#000000', (e) => styling.objectDropShadowColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                </div>
            </div>
            <div class="col-lg-4 col-12 gy-2">
                <Toggle of={styling} key="titlePaddingIsOn" class="w-100">Apply padding to the Choice Title</Toggle>
                <Toggle of={styling} key="removeSpaceAddonIsOn" class="w-100">Remove the space below the addon text</Toggle>
                <Toggle of={styling} key="objectGradientIsOn" class="w-100">Enable Gradient</Toggle>
                {#if styling.objectGradientIsOn}
                    <Textfield bind:value={() => styling.objectGradient ?? '', (e) => styling.objectGradient = e} label="Gradient when Not Selected" variant="filled" input$placeholder="to left, blue, red" />
                    <Textfield bind:value={() => styling.objectGradientOnSelect ?? '', (e) => styling.objectGradientOnSelect = e} label="Gradient when Selected" variant="filled" input$placeholder="to left, blue, red" />
                    <Textfield bind:value={() => styling.objectGradientOnReq ?? '', (e) => styling.objectGradientOnReq = e} label="Gradient when Missing Requirement" variant="filled" input$placeholder="to left, blue, red" />
                    <div class="col-12">You might need to leave for the main menu if things stop updating, using something like (green, green) works. <a href="https://www.w3schools.com/css/css3_gradients.asp">https://www.w3schools.com/css/css3_gradients.asp</a></div>
                {/if}
            </div>
        </div>
        <div class="row">
            <div class="col-12 text-center">Border Image</div>
            <div class="col-lg-4 col-12 gy-2">
                <div class="col-12 text-center px-5">
                    {#if styling.objectBorderImage}
                        <button type="button" onclickcapture={() => pickImage('objectBorderImage')} class="btn--image-background">
                            <img src={styling.objectBorderImage} alt="Choice Border" loading="lazy" class="btn--image" style="max-height: 140px;" />
                        </button>
                    {/if}
                    <Button onclickcapture={() => pickImage('objectBorderImage')} variant="raised">
                        <Label>Change Image</Label>
                    </Button>
                </div>
            </div>
            <div class="col-lg-8 col-12 gy-2">
                <div class="row">
                    <div class="col-lg-4 col-12 gy-2">
                        <Select class="mb-4" bind:value={() => styling.objectBorderImageRepeat ?? '', (e) => styling.objectBorderImageRepeat = e} label="Image Repeat" variant="filled">
                            {#each borderImageRepeat as imageRepeat}
                                <Option value={imageRepeat}>{imageRepeat}</Option>
                            {/each}
                        </Select>
                        <Textfield class="mb-4" bind:value={() => styling.objectBorderImageWidth ?? 0, (e) => styling.objectBorderImageWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                    </div>
                    <div class="col-lg-4 col-12 gy-2">
                        <Textfield class="mb-4" bind:value={() => styling.objectBorderImageSliceTop ?? 0, (e) => styling.objectBorderImageSliceTop = e} label="Slice Top" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.objectBorderImageSliceBottom ?? 0, (e) => styling.objectBorderImageSliceBottom = e} label="Slice Bottom" type="number" suffix="px" variant="filled" />
                    </div>
                    <div class="col-lg-4 col-12 gy-2">
                        <Textfield class="mb-4" bind:value={() => styling.objectBorderImageSliceLeft ?? 0, (e) => styling.objectBorderImageSliceLeft = e} label="Slice Left" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.objectBorderImageSliceRight ?? 0, (e) => styling.objectBorderImageSliceRight = e} label="Slice Right" type="number" suffix="px" variant="filled" />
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
    import { objectStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, objectStyling));
    const borderRadiusSuffix = $derived(styling.objectBorderRadiusIsPixels ? 'px' : '%');

</script>
