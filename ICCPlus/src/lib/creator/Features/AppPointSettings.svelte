<Dialog
    bind:open
    escapeKeyAction={currentDialog === 'none' ? 'close' : ''}
    surface$style="width: 800px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Title class="dialog-title" tabindex={0} autofocus>
        Point Settings
    </Title>
    <Content class="pb-0">
        <div class="row gx-0 p-4">
            <div class="col-12">
                <Toggle of={currentPoint} key="treatZeroAsNegative" switch clear>Treat zero as negative for colors and icons.</Toggle>
            </div>
            <div class="col-12">
                <Toggle of={currentPoint} key="pointColorsIsOn" switch
                    on={() => ({ positiveColor: hex, negativeColor: hex })}
                    clear={['positiveColor', 'negativeColor']}
                >Set colors for positive or negative in the choice.</Toggle>
            </div>
            {#if currentPoint.pointColorsIsOn}
                <div class="col-md-6 col-12 text-center">
                    <div class="d-column">
                        Positive Color
                        <ColorPicker bind:hex={() => currentPoint.positiveColor ?? hex, (e) => {currentPoint.positiveColor = e}} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                    </div>
                </div>
                <div class="col-md-6 col-12 text-center">
                    <div class="d-column">
                        Negative Color
                        <ColorPicker bind:hex={() => currentPoint.negativeColor ?? hex, (e) => {currentPoint.negativeColor = e}} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                    </div>
                </div>
            {/if}
            <div class="col-12">
                <Toggle of={currentPoint} key="pointPrivateColorIsOn" switch
                    on={() => ({ privateColor: hex, privateNegativeColor: hex })}
                    clear={['privateColor', 'privateNegativeColor']}
                >Set colors for positive or negative in the point bar.</Toggle>
            </div>
            {#if currentPoint.pointPrivateColorIsOn}
                <div class="col-md-6 col-12 text-center">
                    <div class="d-column">
                        Positive Color
                        <ColorPicker bind:hex={() => currentPoint.privateColor ?? hex, (e) => {currentPoint.privateColor = e}} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                    </div>
                </div>
                <div class="col-md-6 col-12 text-center">
                    <div class="d-column">
                        Negative Color
                        <ColorPicker bind:hex={() => currentPoint.privateNegativeColor ?? hex, (e) => {currentPoint.privateNegativeColor = e}} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
                    </div>
                </div>
            {/if}
            <div class="col-12">
                <Toggle of={currentPoint} key="iconIsOn" switch
                    clear={['image', 'iconWidth', 'iconHeight', 'imageOnSide', 'imageSidePlacement']}
                >Set icon for positive or negative.</Toggle>
            </div>
            {#if currentPoint.iconIsOn}
                <div class="col-12 ps-3">
                    <Toggle of={currentPoint} key="negativeIconIsOn" switch
                        clear={['negativeImage', 'negativeIconWidth', 'negativeIconHeight', 'negativeImageOnSide', 'negativeImageSidePlacement']}
                    >Use seperate icon for negative.</Toggle>
                </div>
                <div class="col-12 ps-3">
                    <Toggle of={currentPoint} key="useSeperatePosition" switch
                        clear={[
                            'imageOnSideInChoice', 'imageSidePlacementInChoice', 'negativeImageOnSideInChoice',
                            'negativeImageSidePlacementInChoice',
                        ]}
                    >Use seperate icon position for choice.</Toggle>
                </div>
                {#if currentPoint.negativeIconIsOn}
                    <div class="col-12 text-center">Icon for positive</div>
                {/if}
                <div class="col-md-6 col-12">
                    <div class="p-3">
                        {#if currentPoint.image}
                            <button type="button" onclickcapture={() => {currentDialog = 'appImageUpload'; imgProp = 'image'}} class="btn--image-background">
                                <img src={currentPoint.image} alt="Icon for Positive Number" loading="lazy" class="btn--image" style="max-height: 140px;" />
                            </button>
                        {/if}
                        <Button onclickcapture={() => {currentDialog = 'appImageUpload'; imgProp = 'image'}} variant="raised">
                            <Label>Change Image</Label>
                        </Button>
                    </div>
                </div>
                <div class="col-md-6 col-12">
                    <div class="d-column p-3">
                        <Toggle of={currentPoint} key="imageOnSide" switch>Image is on Left/Right side.</Toggle>
                        <Toggle of={currentPoint} key="imageSidePlacement" switch>Image is on Before/After text.</Toggle>
                        {#if currentPoint.useSeperatePosition}
                            <Toggle of={currentPoint} key="imageOnSideInChoice" switch>Image is on Left/Right side. (C)</Toggle>
                            <Toggle of={currentPoint} key="imageSidePlacementInChoice" switch>Image is on Before/After text. (C)</Toggle>
                        {/if}
                        <Textfield bind:value={() => currentPoint.iconWidth ?? 0, (e) => currentPoint.iconWidth = e} onchange={() => currentPoint.iconWidth = Math.max(currentPoint.iconWidth || 0, 0)} input$min={0} label="Image Width" type="number" variant="filled" suffix="px" />
                        <Textfield bind:value={() => currentPoint.iconHeight ?? 0, (e) => currentPoint.iconHeight = e} onchange={() => currentPoint.iconHeight = Math.max(currentPoint.iconHeight || 0, 0)} input$min={0} label="Image Height" type="number" variant="filled" suffix="px" />
                    </div>
                </div>
                {#if currentPoint.negativeIconIsOn}
                    <div class="col-12 text-center">Icon for negative</div>
                    <div class="col-md-6 col-12">
                        <div class="p-3">
                            {#if currentPoint.negativeImage}
                                <button type="button" onclickcapture={() => {currentDialog = 'appImageUpload'; imgProp = 'negativeImage'}} class="btn--image-background">
                                    <img src={currentPoint.negativeImage} alt="Icon for Negative Number" loading="lazy" class="btn--image" style="max-height: 140px;" />
                                </button>
                            {/if}
                            <Button onclickcapture={() => {currentDialog = 'appImageUpload'; imgProp = 'negativeImage'}} variant="raised">
                                <Label>Change Image</Label>
                            </Button>
                        </div>
                    </div>
                    <div class="col-md-6 col-12">
                        <div class="d-column p-3">
                            <Toggle of={currentPoint} key="negativeImageOnSide" switch>Image is on Left/Right side.</Toggle>
                            <Toggle of={currentPoint} key="negativeImageSidePlacement" switch>Image is on Before/After text.</Toggle>
                            {#if currentPoint.useSeperatePosition}
                                <Toggle of={currentPoint} key="negativeImageOnSideInChoice" switch>Image is on Left/Right side. (C)</Toggle>
                                <Toggle of={currentPoint} key="negativeImageSidePlacementInChoice" switch>Image is on Before/After text. (C)</Toggle>
                            {/if}
                            <Textfield bind:value={() => currentPoint.negativeIconWidth ?? 0, (e) => currentPoint.negativeIconWidth = e} onchange={() => currentPoint.negativeIconWidth = Math.max(currentPoint.negativeIconWidth || 0, 0)} input$min={0} label="Image Width" type="number" variant="filled" suffix="px" />
                            <Textfield bind:value={() => currentPoint.negativeIconHeight ?? 0, (e) => currentPoint.negativeIconHeight = e} onchange={() => currentPoint.negativeIconHeight = Math.max(currentPoint.negativeIconHeight || 0, 0)} input$min={0} label="Image Height" type="number" variant="filled" suffix="px" />
                        </div>
                    </div>
                {/if}
            {/if}
        </div>
    </Content>
    <Actions>
        <Button action="close">
            <Label class="dialog-actions--btn">Close</Label>
        </Button>
    </Actions>
</Dialog>
{#if currentDialog === 'appImageUpload'}
    <ImageUpload open={currentDialog === 'appImageUpload'} onclose={() => (currentDialog = 'none')} imgObject={currentPoint} imgProp={imgProp} />
{/if}
<script lang="ts">
    import Toggle from '$core/shared/Toggle.svelte';
    import Button, { Label } from '@smui/button';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import Textfield from '$core/custom/textfield/index';
    import ImageUpload from '$core/store/ImageUpload.svelte';
    import type { PointType } from '$core/store/types';

    let { open, onclose, currentPoint }: { open: boolean; onclose: () => void; currentPoint: PointType } = $props();

    let currentDialog = $state<'none' | 'appImageUpload'>('none');
    let hex = $state('#000000FF');
    let imgProp = $state('');
</script>