<div class:disabled={addon.isActive} class="row gy-3">
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.scrollToRow ?? false, (e) => addon.scrollToRow = e} onchange={() => {
            if (!addon.scrollToRow) {
                delete addon.scrollToRow;
                delete addon.scrollToObject;
                delete addon.scrollObjectId;
                delete addon.scrollRowId
            }
        }} />
        {#snippet label()}
            Scroll to Row
        {/snippet}
    </FormField>
    {#if addon.scrollToRow}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.scrollToObject ?? false, (e) => addon.scrollToObject = e} onchange={() => {
                if (addon.scrollToObject) {
                    delete addon.scrollRowId;
                } else {
                    delete addon.scrollToObject;
                    delete addon.scrollObjectId;
                }
            }} />
            {#snippet label()}
                Scroll to Choice Instead
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-2">
            {#if addon.scrollToObject}
                <Autocomplete
                    combobox
                    options={isBackpack ? getBackpackChoices() : getChoices()}
                    getOptionLabel={getChoiceLabel}
                    bind:value={addon.scrollObjectId}
                    label="Target Choice"
                    toggle={true}
                    showMenuWithNoInput={true}
                    selectOnExactMatch={false}
                    textfield$variant="filled"
                    class="w-100 p-0"
                />
            {:else}
                <Autocomplete
                    combobox
                    options={isBackpack ? getBackpackRows() : getRows()}
                    getOptionLabel={getRowLabel}
                    bind:value={addon.scrollRowId}
                    label="Target Row"
                    toggle={true}
                    showMenuWithNoInput={true}
                    selectOnExactMatch={false}
                    textfield$variant="filled"
                    class="w-100 p-0"
                />
            {/if}
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.changePointBar ?? false, (e) => addon.changePointBar = e} onchange={() => {
            if (!addon.changePointBar) {
                delete addon.changePointBar;
                delete addon.changeBarBgColorIsOn;
                delete addon.changeBarTextColorIsOn;
                delete addon.changeBarIconColorIsOn;
                delete addon.changedBarBgColor;
                delete addon.changedBarTextColor;
                delete addon.changedBarIconColor;
            }
        }} />
        {#snippet label()}
            Change Point Bar Design
        {/snippet}
    </FormField>
        {#if addon.changePointBar}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.changeBarBgColorIsOn ?? false, (e) => addon.changeBarBgColorIsOn = e} onchange={() => {
                if (!addon.changeBarBgColorIsOn) {
                    delete addon.changeBarBgColorIsOn;
                    delete addon.changedBarBgColor;
                } else {
                    addon.changedBarBgColor = '#000000';
                }
            }} />
            {#snippet label()}
                Change Point Bar Background Color
            {/snippet}
        </FormField>
        {#if addon.changeBarBgColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => addon.changedBarBgColor ?? '#000000', (e) => addon.changedBarBgColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.changeBarTextColorIsOn ?? false, (e) => addon.changeBarTextColorIsOn = e} onchange={() => {
                if (!addon.changeBarTextColorIsOn) {
                    delete addon.changeBarTextColorIsOn;
                    delete addon.changedBarTextColor;
                } else {
                    addon.changedBarTextColor = '#000000';
                }
            }} />
            {#snippet label()}
                Change Point Bar Text Color
            {/snippet}
        </FormField>
        {#if addon.changeBarTextColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => addon.changedBarTextColor ?? '#000000', (e) => addon.changedBarTextColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.changeBarIconColorIsOn ?? false, (e) => addon.changeBarIconColorIsOn = e} onchange={() => {
                if (!addon.changeBarIconColorIsOn) {
                    delete addon.changeBarIconColorIsOn;
                    delete addon.changedBarIconColor;
                } else {
                    addon.changedBarIconColor = '#000000';
                }
            }} />
            {#snippet label()}
                Change Point Bar Icon Color
            {/snippet}
        </FormField>
        {#if addon.changeBarIconColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => addon.changedBarIconColor ?? '#000000', (e) => addon.changedBarIconColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.changeBackground ?? false, (e) => addon.changeBackground = e} onchange={() => {
            if (!addon.changeBackground) {
                delete addon.changeBackground;
                delete addon.changedBgColorCode;
                delete addon.changeBgImage;
                delete addon.bgImage;
            } else {
                addon.changedBgColorCode = '#000000';
            }
        }} />
        {#snippet label()}
            Change Background Color
        {/snippet}
    </FormField>
    {#if addon.changeBackground}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.changeBgImage ?? false, (e) => addon.changeBgImage = e} onchange={() => {
                if (addon.changeBgImage) {
                    delete addon.changedBgColorCode;
                } else {
                    delete addon.changeBgImage;
                    delete addon.bgImage;
                }
            }} />
            {#snippet label()}
                Use Backgrond Image
            {/snippet}
        </FormField>
        {#if addon.changeBgImage}
            <div class="col-12 px-5 py-3">
                {#if addon.bgImage && !app.hideImages}
                    <button type="button" onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload'; imgDialog.data = addon; imgDialog.imgProp = 'bgImage'}} class="btn--image-background">
                        <img src={addon.bgImage} alt="" loading="lazy" class="btn--image" style="max-height: 175px"/>
                    </button>
                {/if}
                <Button onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload'; imgDialog.data = addon; imgDialog.imgProp = 'bgImage'}} variant="raised">
                    <Label>Change Image</Label>
                </Button>
            </div>
        {:else}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => addon.changedBgColorCode ?? '#000000', (e) => addon.changedBgColorCode = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.setBgmIsOn ?? false, (e) => addon.setBgmIsOn = e} onchange={() => {
            if (!addon.setBgmIsOn) {
                delete addon.setBgmIsOn;
                delete addon.bgmNoLoop;
                delete addon.bgmFadeIn;
                delete addon.bgmFadeInSec;
                delete addon.bgmFadeOut;
                delete addon.bgmFadeOutSec;
                delete addon.bgmId;
                delete addon.useAudioURL;
            }
        }} />
        {#snippet label()}
            Enable Background Music
        {/snippet}
    </FormField>
    {#if addon.setBgmIsOn}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.useAudioURL ?? false, (e) => addon.useAudioURL = e} onchange={() => {
                if (!addon.useAudioURL) {
                    delete addon.useAudioURL;
                }
            }} />
            {#snippet label()}
                Use External URL
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.bgmNoLoop ?? false, (e) => addon.bgmNoLoop = e} onchange={() => {
                if (!addon.bgmNoLoop) {
                    delete addon.bgmNoLoop;
                }
            }} />
            {#snippet label()}
                Do Not Loop Music
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.bgmFadeIn ?? false, (e) => addon.bgmFadeIn = e} onchange={() => {
                if (addon.bgmFadeIn) {
                    addon.bgmFadeInSec = 0;
                } else {
                    delete addon.bgmFadeIn;
                    delete addon.bgmFadeInSec;
                }
            }} />
            {#snippet label()}
                Enable Fade In
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => addon.bgmFadeOut ?? false, (e) => addon.bgmFadeOut = e} onchange={() => {
                if (addon.bgmFadeOut) {
                    addon.bgmFadeOutSec = 0;
                } else {
                    delete addon.bgmFadeOut;
                    delete addon.bgmFadeOutSec;
                }
            }} />
            {#snippet label()}
                Enable Fade Out
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-4">
            {addon.useAudioURL ? 'Enter the audio file URL. Use the direct URL to the audio file, not a page or player link.' : 'Enter only the YouTube video ID (e.g., naktUDBaHuw), not the full URL.'}
        </div>
        <div class="col-12 m-1 px-2">
            {#if addon.bgmFadeIn}
                <Textfield bind:value={() => addon.bgmFadeInSec ?? 0, (e) => addon.bgmFadeInSec = e} label="Fade In Duration" type="number" suffix="ms" variant="filled" />
            {/if}
            {#if addon.bgmFadeOut}
                <Textfield bind:value={() => addon.bgmFadeOutSec ?? 0, (e) => addon.bgmFadeOutSec = e} label="Fade Out Duration" type="number" suffix="ms" variant="filled" />
            {/if}
            <Textfield bind:value={() => addon.bgmId ?? '', (e) => addon.bgmId = e} label={addon.useAudioURL ? 'Audio File URL' : 'Youtube Video ID'} variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => addon.muteBgm ?? false, (e) => addon.muteBgm = e} onchange={() => {
            if (!addon.muteBgm) {
                delete addon.muteBgm;
            }
        }} />
        {#snippet label()}
            Mute Background Music
        {/snippet}
    </FormField>
</div>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Button, { Label } from '@smui/button';
    import Checkbox from '@smui/checkbox';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import FormField from '@smui/form-field';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { imgDialog } from '$core/store/state/ui.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import { getBackpackRows, getRows, getBackpackChoices, getChoices } from '$lib/store/editor/id-lists.svelte';
    import { getRowLabel } from '$lib/store/editor/labels';
    import type { Addon, SelectableAddon } from '$core/store/types';

    // Extracted verbatim from EditAddon.svelte by tools/refactor/extract-component.mjs.
    let { addon, isBackpack }: { addon: Addon | SelectableAddon; isBackpack: boolean } = $props();
</script>
