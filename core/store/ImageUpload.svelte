<Dialog
    bind:open
    surface$style="width: 1200px; max-width: calc(100vw - 32px);"
    style="text-align: center"
    onSMUIDialogClosed={beforeClose}
>
    <Title tabindex={0} autofocus>
        Image
    </Title>
    <Content>
        <div class="container">
            {#if canHaveURL && (appHooks.profile !== 'editor' || isLinked)}
                <div class="mb-4 text-left">
                    <FormField>
                        <Switch bind:checked={imgIsUrl} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Uploaded Image or External URL.
                        {/snippet}
                    </FormField>
                </div>
            {/if}
            <div class="row">
                {#if imgIsUrl}
                    <div class="col col-lg-4">
                        <Textfield bind:value={() => imgObject?.imageLink || '', (e) => {imgObject.imageLink = e}} label="External Image URL" variant="filled" />
                        <Button onclick={() => {setImage(imgObject.imageLink ?? '')}} variant="raised">
                            <Label>Convert URL to Image</Label>
                        </Button>
                    </div>
                    <div class="col col-lg-8">
                        {#if image}
                            <img class="d-block w-100" src={image} alt="Converted" loading="lazy">
                            <Button onclick={() => {setImage(''); delete imgObject.imageLink}} variant="raised" class="my-3">
                                <Label>Remove Photo</Label>
                            </Button>
                            <Textfield bind:value={() => imgObject?.imageSourceTooltip || '', (e) => {imgObject.imageSourceTooltip = e}} label="Tooltip That Shows When Hovering over it" variant="filled" />
                        {/if}
                    </div>
                {:else}
                    <div class="col col-lg-4">
                        <PictureInput value={isDataURL(image) ? image : ''} onpick={pick} onremove={() => setImage('')} />
                        <div class:hidden={!image} class="p-2">
                            <b>Before:</b>{sizeInKb(image)} kB|<b>After:</b>{sizeInKb(compressed)} kB
                        </div>
                        <Textfield bind:value={() => imgObject?.imageSourceTooltip || '', (e) => {imgObject.imageSourceTooltip = e}} label="Tooltip That Shows When Hovering over it" variant="filled" />
                    </div>
                    <div class="col-lg-8">
                        <TabBar tabs={['Cropper', 'Compress']} bind:active>
                            {#snippet tab(tab)}
                                <Tab {tab}>
                                    <TabLabel>{tab}</TabLabel>
                                </Tab>
                            {/snippet}
                        </TabBar>
                        <Paper role="tabpanel" variant="unelevated" style={active !== 'Cropper' ? 'display: none;' : ''}>
                            <PaperContent>
                                <div class="row justify-center">
                                    <div class="col">
                                        <Textfield bind:value={aspectWidth} onchange={keepAspect} label="Width Aspect" type="number" variant="filled" />
                                    </div>
                                    <div class="col">
                                        <Textfield bind:value={aspectHeight} onchange={keepAspect} label="Height Aspect" type="number" variant="filled" />
                                    </div>
                                    <div class="col">
                                        <Button onclick={changeAspect} variant="raised" style="height: 100%;">
                                            <Label>Change Aspect</Label>
                                        </Button>
                                    </div>
                                </div>
                                <div class="mt-2">
                                    <Button onclick={cropImage} variant="raised">
                                        <Label>Crop Image</Label>
                                    </Button>
                                </div>
                                {#if isDataURL(image)}
                                    <div>
                                        <img bind:this={imageElement} alt="Cropper" src={image} loading="lazy" class="cropper-image">
                                    </div>
                                {/if}
                            </PaperContent>
                        </Paper>
                        <Paper role="tabpanel" variant="unelevated" style={active !== 'Compress' ? 'display: none;' : ''}>
                            <PaperContent>
                                <div class="row justify-center">
                                    <div class="col">
                                        <Textfield bind:value={scale} onchange={compress} label="Image Scale" type="number" variant="filled" />
                                    </div>
                                    <div class="col">
                                        <Textfield bind:value={quality} onchange={compress} label="Image Quality" type="number" variant="filled" />
                                    </div>
                                    <div class="col">
                                        <Button onclick={() => { if (compressed) setImage(compressed); }} variant="raised" style="height: 100%;">
                                            <Label>Compress Image</Label>
                                        </Button>
                                    </div>
                                    {#if isDataURL(image)}
                                        <div class="pt-3 col col-12">
                                            <img class="d-block w-100" alt="Compress" src={image} loading="lazy">
                                        </div>
                                    {/if}
                                </div>
                            </PaperContent>
                        </Paper>
                    </div>
                {/if}
            </div>
        </div>
    </Content>
    <Actions>
        {#if isDeselect}
            <div class="col-sm-6 col-12">
                <Button action="deselect">
                    <Label class="dialog-actions--btn">Deselect Choice</Label>
                </Button>
            </div>
            <div class="col-sm-6 col-12">
                <Button action="close">
                    <Label class="dialog-actions--btn">Close</Label>
                </Button>
            </div>
        {:else}
            <Button action="close">
                <Label class="dialog-actions--btn">Close</Label>
            </Button>
        {/if}
    </Actions>
</Dialog>
<script lang="ts">
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import Button, { Label } from '@smui/button';
    import Cropper from 'cropperjs';
    import FormField from '@smui/form-field';
    import Paper, { Content as PaperContent } from '@smui/paper';
    import PictureInput from './PictureInput.svelte';
    import Switch from '@smui/switch';
    import Tab, { Label as TabLabel } from '@smui/tab';
    import TabBar from '@smui/tab-bar';
    import Textfield from '../custom/textfield/index';
    import type { CommonImage } from './types';
    import 'cropperjs/dist/cropper.min.css';
	import { app, choiceMap, rowMap } from './state/app.svelte';
	import { appHooks } from './state/app-hooks';
	import { getDataURL, isDataURL } from './format/schema';
    import { onMount } from 'svelte';
    
    let { open, onclose, imgObject, imgProp, canHaveURL = true, isDeselect = false, closeHandler = (e: CustomEvent<{ action: string }>) => {} }: { open: boolean; onclose: () => void; imgObject: CommonImage; imgProp: string; canHaveURL?: boolean; isDeselect?: boolean; closeHandler?: (e: CustomEvent<{ action: string }>) => void } = $props();

    const image: string = $derived(imgObject?.[imgProp] || '');
    // The author's last aspect ratio is kept in the row the image belongs to.
    const row = $derived(choiceMap.get(imgObject?.parentId)?.row ?? rowMap.get(imgObject?.id ?? '') ?? choiceMap.get(imgObject?.id ?? '')?.row);

    let active = $state('Cropper');
    let cropper: Cropper | undefined;
    let scale = $state(100);
    let quality = $state(90);
    let aspectHeight = $state(1);
    let aspectWidth = $state(1);
    let imageElement = $state<HTMLImageElement>();
    let compressed = $state('');
    let imgIsUrl = $state(false);
    // The editor makes no new links to pictures on other sites; one that is there can be looked at and taken off.
    // svelte-ignore state_referenced_locally
    const isLinked = !!image && !isDataURL(image);
    let lastJob = 0;

    const sizeInKb = (image: string) => image ? Math.round((getDataURL(image).length * (3 / 4) - 2) / 1024) : 0;

    $effect(() => {
        if (!imageElement) return;
        const made = cropper = new Cropper(imageElement, { viewMode: 3, dragMode: 'move', ready: placeCrop });
        return () => {
            made.destroy();
            cropper = undefined;
        };
    });

    onMount(() => {
        aspectHeight = row?.defaultAspectHeight ?? aspectHeight;
        aspectWidth = row?.defaultAspectWidth ?? aspectWidth;
        compress();
    });

    /** Puts the frame where the settings say: 0-8, from the top left to the bottom right. */
    function placeCrop() {
        if (!cropper) return;
        const { naturalWidth, naturalHeight } = cropper.getImageData();
        const { width, height } = cropper.getData();
        const position = app.cropperPosition;
        cropper.setData({ x: (naturalWidth - width) * (position % 3) / 2, y: (naturalHeight - height) * Math.floor(position / 3) / 2 });
    }

    function beforeClose(e: CustomEvent<{ action: string }>) {
        closeHandler(e);
        onclose();
    }

    function keepAspect() {
        if (row) Object.assign(row, { defaultAspectWidth: aspectWidth, defaultAspectHeight: aspectHeight });
    }

    function changeAspect() {
        cropper?.setAspectRatio(aspectWidth / aspectHeight);
        placeCrop();
    }

    function cropImage() {
        if (cropper) setImage(cropper.getCroppedCanvas().toDataURL('image/webp'));
    }

    async function setImage(value: string) {
        if (!imgObject) return;
        imgObject[imgProp] = value;
        if (value) cropper?.replace(value);
        await compress();
    }

    async function pick(picked: string) {
        await setImage(picked);
        if (app.compressImageAuto && compressed) await setImage(compressed);
    }

    /** Makes `compressed` from the image; the last call wins. */
    async function compress() {
        const job = ++lastJob;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = image;
        const loaded = !!image && await img.decode().then(() => true, () => false);
        if (job !== lastJob) return;
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale / 100;
        canvas.height = img.height * scale / 100;
        compressed = '';
        if (!loaded || !canvas.width || !canvas.height) return;
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        compressed = canvas.toDataURL('image/webp', quality / 100);
    }
</script>
