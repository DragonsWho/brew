<DesignDialog {open} {onclose} title="Addon Design" kind="addonDesign" bind:styling {data} flag="privateAddonIsOn" defaults={addonStyling} own={{ useAddonDesign: true }} disabled={false}>
    {#snippet children(pickImage)}
        {#if typeof data === 'undefined'}
            <div class="col-12 pb-3">
                <Toggle of={styling} key="useAddonDesign" switch>Use a Seperate Design?</Toggle>
            </div>
        {/if}
        <div class:disabled={isDisabled}>
            <div class="col-12 pb-3">
                <FormField>
                    <Switch bind:checked={() => styling.addonDesignIsAdvanced ?? false, (e) => styling.addonDesignIsAdvanced = e} disabled={isDisabled} color="secondary" class="switch-scale" />
                    {#snippet label()}
                        Advanced Design?
                    {/snippet}
                </FormField>
            </div>
            {#if styling.addonDesignIsAdvanced}
                <div class="row">
                    <div class="col-lg-4 col-12 gy-2">
                        <div class="col-12 px-3">Margin and Padding</div>
                        <Textfield class="mb-4" bind:value={() => styling.addonMargin ?? 0, (e) => styling.addonMargin = e} label="Margin" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-half" bind:value={() => styling.addonTextPadding ?? 0, (e) => styling.addonTextPadding = e} label="Padding" type="number" suffix="px" variant="filled" />
                        <div class="col-12 px-3">Border Style and Width</div>
                        <Select class="mb-4" bind:value={() => styling.addonBorderStyle ?? '', (e) => styling.addonBorderStyle = e} label="Border Style" variant="filled">
                            {#each borderStyles as borderStyle}
                                <Option value={borderStyle}>{borderStyle}</Option>
                            {/each}
                        </Select>
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderWidth ?? 0, (e) => styling.addonBorderWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                        <Toggle of={styling} key="addonBorderIsOn" class="w-100">Enable Border</Toggle>
                    </div>
                    <div class="col-lg-4 col-12 gy-2">
                        <div class="col-12 px-3">Shadow that the addon makes</div>
                        <Textfield class="mb-4" bind:value={() => styling.addonDropShadowH ?? 0, (e) => styling.addonDropShadowH = e} label="Horizontal Shadow" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.addonDropShadowV ?? 0, (e) => styling.addonDropShadowV = e} label="Vertical Shadow" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.addonDropShadowBlur ?? 0, (e) => styling.addonDropShadowBlur = e} label="Shadow Blur" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4{styling.addonUseBoxShadowIsOn ? '' : ' disabled'}" bind:value={() => styling.addonDropShadowSpread ?? 0, (e) => styling.addonDropShadowSpread = e} label="Shadow Spread" type="number" suffix="px" variant="filled" />
                        <Toggle of={styling} key="addonDropShadowIsOn" class="w-100">Enable Shadow</Toggle>
                        {#if styling.addonDropShadowIsOn}
                            <Toggle of={styling} key="addonUseBoxShadowIsOn" switch class="w-100">Drop Shadow or Box Shadow?</Toggle>
                        {/if}
                    </div>
                    <div class="col-lg-4 col-12 gy-2">
                        <div class="col-12 px-3">Rounded corners on the addon</div>
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderRadiusTopLeft ?? 0, (e) => styling.addonBorderRadiusTopLeft = e} label="Border-radius Top Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderRadiusTopRight ?? 0, (e) => styling.addonBorderRadiusTopRight = e} label="Border-radius Top Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderRadiusBottomRight ?? 0, (e) => styling.addonBorderRadiusBottomRight = e} label="Border-radius Bottom Right" type="number" suffix={borderRadiusSuffix} variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderRadiusBottomLeft ?? 0, (e) => styling.addonBorderRadiusBottomLeft = e} label="Border-radius Bottom Left" type="number" suffix={borderRadiusSuffix} variant="filled" />
                        <Toggle of={styling} key="addonBorderRadiusIsPixels" switch class="w-100">Border-Radius Percent or Pixels?</Toggle>
                        <Toggle of={styling} key="addonOverflowIsOn" class="w-100">Border-Radius Cuts off overflow</Toggle>
                    </div>
                </div>
            {:else}
                <div class="row">
                    <div class="col-lg-4 col-12 gy-2">
                        <div class="col-12 px-3">Margin and Padding of the addons</div>
                        <Textfield class="mb-4" bind:value={() => styling.addonMargin ?? 0, (e) => styling.addonMargin = e} label="Space between the addons" type="number" suffix="px" variant="filled" />
                        <Textfield class="mb-4" bind:value={() => styling.addonTextPadding ?? 0, (e) => styling.addonTextPadding = e} label="Space between the text in the addons and its border" type="number" suffix="px" variant="filled" />
                        <Toggle of={styling} key="addonBorderIsOn" class="w-100">Enable Border</Toggle>
                    </div>
                    <div class="col-lg-4 col-12 gy-2">
                        <div class="col-12 px-3">Border Style and Width</div>
                        <Select class="mb-4" bind:value={() => styling.addonBorderStyle ?? '', (e) => styling.addonBorderStyle = e} label="Border Style" variant="filled">
                            {#each borderStyles as borderStyle}
                                <Option value={borderStyle}>{borderStyle}</Option>
                            {/each}
                        </Select>
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderWidth ?? 0, (e) => styling.addonBorderWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                        <Toggle of={styling} key="addonDropShadowIsOn" class="w-100">Enable Shadow</Toggle>
                        {#if styling.addonDropShadowIsOn}
                            <Toggle of={styling} key="addonUseBoxShadowIsOn" switch class="w-100">Drop Shadow or Box Shadow?</Toggle>
                        {/if}
                    </div>
                    <div class="col-lg-4 col-12 gy-2">                                    
                        <div class="col-12 px-3">Rounded corners on the addon</div>
                        <Textfield class="mb-4" bind:value={() => styling.addonBorderRadiusTopLeft ?? 0, (e) => styling.addonBorderRadiusTopLeft = e} onchange={() => styling.addonBorderRadiusTopRight = styling.addonBorderRadiusTopLeft} label="Border-radius Top" type="number" suffix={borderRadiusSuffix} variant="filled" />
                        <Textfield class="mb-half" bind:value={() => styling.addonBorderRadiusBottomLeft ?? 0, (e) => styling.addonBorderRadiusBottomLeft = e} onchange={() => styling.addonBorderRadiusBottomRight = styling.addonBorderRadiusBottomLeft} label="Border-radius Bottom" type="number" suffix={borderRadiusSuffix} variant="filled" />
                        <div class="col-12 px-3">Shadow that the addon makes</div>
                        <Textfield class="mb-4" bind:value={() => styling.addonDropShadowH ?? 0, (e) => styling.addonDropShadowH = e} onchange={() => {
                            styling.addonDropShadowV = styling.addonDropShadowH;
                            styling.addonDropShadowSpread = styling.addonDropShadowH; 
                            styling.addonDropShadowBlur = styling.addonDropShadowH;
                        }} label="The Higher the number the bigger the shadow will be" type="number" suffix="px" variant="filled" />
                    </div>
                </div>
            {/if}
            <div class="row">
                <div class="col-lg-4 col-12 gy-2 text-center">
                    <div class="col-12 px-3">Border Color</div>
                    <div class:disabled={!styling.addonBorderIsOn}>
                        <ColorPicker bind:hex={() => styling.addonBorderColor ?? '#000000', (e) => styling.addonBorderColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                    </div>
                </div>
                <div class="col-lg-4 col-12 gy-2 text-center">
                    <div class="col-12 px-3">Color of the addon shadow</div>
                    <div class:disabled={!styling.addonDropShadowIsOn}>
                        <ColorPicker bind:hex={() => styling.addonDropShadowColor ?? '#000000', (e) => styling.addonDropShadowColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                    </div>
                </div>
                <div class="col-lg-4 col-12 gy-2">
                    <Toggle of={styling} key="titlePaddingIsOn" class="w-100">Apply padding to the Addon Title</Toggle>
                    <Toggle of={styling} key="addonGradientIsOn" class="w-100">Enable Gradient</Toggle>
                    {#if styling.addonGradientIsOn}
                        <Textfield bind:value={() => styling.addonGradient ?? '', (e) => styling.addonGradient = e} label="Gradient when Not Selected" variant="filled" input$placeholder="to left, blue, red" />
                        <Textfield bind:value={() => styling.addonGradientOnSelect ?? '', (e) => styling.addonGradientOnSelect = e} label="Gradient when Selected" variant="filled" input$placeholder="to left, blue, red" />
                        <Textfield bind:value={() => styling.addonGradientOnReq ?? '', (e) => styling.addonGradientOnReq = e} label="Gradient when Missing Requirement" variant="filled" input$placeholder="to left, blue, red" />
                        <div class="col-12">You might need to leave for the main menu if things stop updating, using something like (green, green) works. <a href="https://www.w3schools.com/css/css3_gradients.asp">https://www.w3schools.com/css/css3_gradients.asp</a></div>
                    {/if}
                    <Toggle of={styling} key="addonBgColorIsOn" class="w-100"
                        onchange={() => {
                            if (!styling.addonBgColorIsOn && styling.isAddonBackgroundOverlay) styling.isAddonBackgroundOverlay = false;
                        }}
                    >Use addon background color?</Toggle>
                    <div class:disabled={!styling.addonBgColorIsOn}>
                        <ColorPicker bind:hex={() => styling.addonBgColor ?? '#000000', (e) => styling.addonBgColor = e} components={ChromeVariant} sliderDirection="horizontal" />
                    </div>
                    <Toggle of={styling} key="useAddonBackgroundImage"
                        onchange={(on) => {
                            if (!on) {
                                styling.isAddonBackgroundOverlay = false;
                                styling.isAddonBackgroundRepeat = false;
                                styling.isAddonBackgroundFitIn = false;
                                styling.addonBackgroundImage = '';
                            }
                        }}
                    >Use a Background Image?</Toggle>
                    {#if styling.useAddonBackgroundImage}
                        {#if styling.addonBgColorIsOn}
                            <Toggle of={styling} key="isAddonBackgroundOverlay" class="w-100">Overlay color on image?</Toggle>
                        {/if}
                        <Toggle of={styling} key="isAddonBackgroundRepeat" class="w-100" on={() => ({ isAddonBackgroundFitIn: false })}>Does it repeat?</Toggle>
                        <Toggle of={styling} key="isAddonBackgroundFitIn" class="w-100" on={() => ({ isAddonBackgroundRepeat: false })}>Does it fit in?</Toggle>
                        <div>
                            {#if styling.addonBackgroundImage}
                                <button type="button" onclickcapture={() => pickImage('addonBackgroundImage')} class="btn--image-background">
                                    <img src={styling.addonBackgroundImage} alt="Addon Background" loading="lazy" class="btn--image" style="max-height: 80px;" />
                                </button>
                            {/if}
                            <Button onclickcapture={() => pickImage('addonBackgroundImage')} variant="raised">
                                <Label>Change Image</Label>
                            </Button>
                        </div>
                    {/if}
                </div>
            </div>
            <div class="row">
                <div class="col-12 text-center">Border Image</div>
                <div class="col-lg-4 col-12 gy-2">
                    <div class="col-12 text-center px-5">
                        {#if styling.addonBorderImage}
                            <button type="button" onclickcapture={() => pickImage('addonBorderImage')} class="btn--image-background">
                                <img src={styling.addonBorderImage} alt="Addon Border" loading="lazy" class="btn--image" style="max-height: 140px;" />
                            </button>
                        {/if}
                        <Button onclickcapture={() => pickImage('addonBorderImage')} variant="raised">
                            <Label>Change Image</Label>
                        </Button>
                    </div>
                </div>
                <div class="col-lg-8 col-12 gy-2">
                    <div class="row">
                        <div class="col-lg-4 col-12 gy-2">
                            <Select class="mb-4" bind:value={() => styling.addonBorderImageRepeat ?? '', (e) => styling.addonBorderImageRepeat = e} label="Image Repeat" variant="filled">
                                {#each borderImageRepeat as imageRepeat}
                                    <Option value={imageRepeat}>{imageRepeat}</Option>
                                {/each}
                            </Select>
                            <Textfield class="mb-4" bind:value={() => styling.addonBorderImageWidth ?? 0, (e) => styling.addonBorderImageWidth = e} label="Border Width" type="number" suffix="px" variant="filled" />
                        </div>
                        <div class="col-lg-4 col-12 gy-2">
                            <Textfield class="mb-4" bind:value={() => styling.addonBorderImageSliceTop ?? 0, (e) => styling.addonBorderImageSliceTop = e} label="Slice Top" type="number" suffix="px" variant="filled" />
                            <Textfield class="mb-4" bind:value={() => styling.addonBorderImageSliceBottom ?? 0, (e) => styling.addonBorderImageSliceBottom = e} label="Slice Bottom" type="number" suffix="px" variant="filled" />
                        </div>
                        <div class="col-lg-4 col-12 gy-2">
                            <Textfield class="mb-4" bind:value={() => styling.addonBorderImageSliceLeft ?? 0, (e) => styling.addonBorderImageSliceLeft = e} label="Slice Left" type="number" suffix="px" variant="filled" />
                            <Textfield class="mb-4" bind:value={() => styling.addonBorderImageSliceRight ?? 0, (e) => styling.addonBorderImageSliceRight = e} label="Slice Right" type="number" suffix="px" variant="filled" />
                        </div>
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
    import FormField from '@smui/form-field';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Switch from '@smui/switch';
    import { addonStyling } from '$core/store/state/styling-defaults';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, addonStyling));
    const borderRadiusSuffix = $derived(styling.addonBorderRadiusIsPixels ? 'px' : '%');
    let isDisabled = $derived(typeof data === 'undefined' ? !styling.useAddonDesign : !data.privateAddonIsOn);

</script>
