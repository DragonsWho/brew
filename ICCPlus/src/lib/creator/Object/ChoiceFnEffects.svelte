<div class:disabled={choice.isActive} class="row gy-3">
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.scrollToRow ?? false, (e) => choice.scrollToRow = e} onchange={() => {
            if (!choice.scrollToRow) {
                delete choice.scrollToRow;
                delete choice.scrollToObject;
                delete choice.scrollObjectId;
                delete choice.scrollRowId
            }
        }} />
        {#snippet label()}
            Scroll to Row
        {/snippet}
    </FormField>
    {#if choice.scrollToRow}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.scrollToObject ?? false, (e) => choice.scrollToObject = e} onchange={() => {
                if (choice.scrollToObject) {
                    delete choice.scrollRowId;
                } else {
                    delete choice.scrollToObject;
                    delete choice.scrollObjectId;
                }
            }} />
            {#snippet label()}
                Scroll to Choice Instead
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-2">
            {#if choice.scrollToObject}
                <Autocomplete
                    combobox
                    options={isBackpack ? getBackpackChoices() : getChoices()}
                    getOptionLabel={getChoiceLabel}
                    bind:value={choice.scrollObjectId}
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
                    bind:value={choice.scrollRowId}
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
        <Checkbox bind:checked={() => choice.changePointBar ?? false, (e) => choice.changePointBar = e} onchange={() => {
            if (!choice.changePointBar) {
                delete choice.changePointBar;
                delete choice.changeBarBgColorIsOn;
                delete choice.changeBarTextColorIsOn;
                delete choice.changeBarIconColorIsOn;
                delete choice.changedBarBgColor;
                delete choice.changedBarTextColor;
                delete choice.changedBarIconColor;
            }
        }} />
        {#snippet label()}
            Change Point Bar Design
        {/snippet}
    </FormField>
        {#if choice.changePointBar}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.changeBarBgColorIsOn ?? false, (e) => choice.changeBarBgColorIsOn = e} onchange={() => {
                if (!choice.changeBarBgColorIsOn) {
                    delete choice.changeBarBgColorIsOn;
                    delete choice.changedBarBgColor;
                } else {
                    choice.changedBarBgColor = '#000000';
                }
            }} />
            {#snippet label()}
                Change Point Bar Background Color
            {/snippet}
        </FormField>
        {#if choice.changeBarBgColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBarBgColor ?? '#000000', (e) => choice.changedBarBgColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.changeBarTextColorIsOn ?? false, (e) => choice.changeBarTextColorIsOn = e} onchange={() => {
                if (!choice.changeBarTextColorIsOn) {
                    delete choice.changeBarTextColorIsOn;
                    delete choice.changedBarTextColor;
                } else {
                    choice.changedBarTextColor = '#000000';
                }
            }} />
            {#snippet label()}
                Change Point Bar Text Color
            {/snippet}
        </FormField>
        {#if choice.changeBarTextColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBarTextColor ?? '#000000', (e) => choice.changedBarTextColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.changeBarIconColorIsOn ?? false, (e) => choice.changeBarIconColorIsOn = e} onchange={() => {
                if (!choice.changeBarIconColorIsOn) {
                    delete choice.changeBarIconColorIsOn;
                    delete choice.changedBarIconColor;
                } else {
                    choice.changedBarIconColor = '#000000';
                }
            }} />
            {#snippet label()}
                Change Point Bar Icon Color
            {/snippet}
        </FormField>
        {#if choice.changeBarIconColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBarIconColor ?? '#000000', (e) => choice.changedBarIconColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.changeBackground ?? false, (e) => choice.changeBackground = e} onchange={() => {
            if (!choice.changeBackground) {
                delete choice.changeBackground;
                delete choice.changedBgColorCode;
                delete choice.changeBgImage;
                delete choice.bgImage;
            } else {
                choice.changedBgColorCode = '#000000';
            }
        }} />
        {#snippet label()}
            Change Background Color
        {/snippet}
    </FormField>
    {#if choice.changeBackground}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.changeBgImage ?? false, (e) => choice.changeBgImage = e} onchange={() => {
                if (choice.changeBgImage) {
                    delete choice.changedBgColorCode;
                } else {
                    delete choice.changeBgImage;
                    delete choice.bgImage;
                }
            }} />
            {#snippet label()}
                Use Backgrond Image
            {/snippet}
        </FormField>
        {#if choice.changeBgImage}
            <div class="col-12 px-5 py-3">
                {#if choice.bgImage && !app.hideImages}
                    <button type="button" onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload'; imgDialog.data = choice; imgDialog.imgProp = 'bgImage'}} class="btn--image-background">
                        <img src={choice.bgImage} alt="" loading="lazy" class="btn--image" style="max-height: 175px"/>
                    </button>
                {/if}
                <Button onclickcapture={() => {imgDialog.currentDialog = 'appImageUpload'; imgDialog.data = choice; imgDialog.imgProp = 'bgImage'}} variant="raised">
                    <Label>Change Image</Label>
                </Button>
            </div>
        {:else}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBgColorCode ?? '#000000', (e) => choice.changedBgColorCode = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.setBgmIsOn ?? false, (e) => choice.setBgmIsOn = e} onchange={() => {
            if (!choice.setBgmIsOn) {
                delete choice.setBgmIsOn;
                delete choice.bgmNoLoop;
                delete choice.bgmFadeIn;
                delete choice.bgmFadeInSec;
                delete choice.bgmFadeOut;
                delete choice.bgmFadeOutSec;
                delete choice.bgmId;
                delete choice.useAudioURL;
            }
        }} />
        {#snippet label()}
            Enable Background Music
        {/snippet}
    </FormField>
    {#if choice.setBgmIsOn}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.useAudioURL ?? false, (e) => choice.useAudioURL = e} onchange={() => {
                if (!choice.useAudioURL) {
                    delete choice.useAudioURL;
                }
            }} />
            {#snippet label()}
                Use External URL
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.bgmNoLoop ?? false, (e) => choice.bgmNoLoop = e} onchange={() => {
                if (!choice.bgmNoLoop) {
                    delete choice.bgmNoLoop;
                }
            }} />
            {#snippet label()}
                Do Not Loop Music
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.bgmFadeIn ?? false, (e) => choice.bgmFadeIn = e} onchange={() => {
                if (choice.bgmFadeIn) {
                    choice.bgmFadeInSec = 0;
                } else {
                    delete choice.bgmFadeIn;
                    delete choice.bgmFadeInSec;
                }
            }} />
            {#snippet label()}
                Enable Fade In
            {/snippet}
        </FormField>
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.bgmFadeOut ?? false, (e) => choice.bgmFadeOut = e} onchange={() => {
                if (choice.bgmFadeOut) {
                    choice.bgmFadeOutSec = 0;
                } else {
                    delete choice.bgmFadeOut;
                    delete choice.bgmFadeOutSec;
                }
            }} />
            {#snippet label()}
                Enable Fade Out
            {/snippet}
        </FormField>
        <div class="col-12 m-1 px-4">
            {choice.useAudioURL ? 'Enter the audio file URL. Use the direct URL to the audio file, not a page or player link.' : 'Enter only the YouTube video ID (e.g., naktUDBaHuw), not the full URL.'}
        </div>
        <div class="col-12 m-1 px-2">
            {#if choice.bgmFadeIn}
                <Textfield bind:value={() => choice.bgmFadeInSec ?? 0, (e) => choice.bgmFadeInSec = e} label="Fade In Duration" type="number" suffix="ms" variant="filled" />
            {/if}
            {#if choice.bgmFadeOut}
                <Textfield bind:value={() => choice.bgmFadeOutSec ?? 0, (e) => choice.bgmFadeOutSec = e} label="Fade Out Duration" type="number" suffix="ms" variant="filled" />
            {/if}
            <Textfield bind:value={() => choice.bgmId ?? '', (e) => choice.bgmId = e} label={choice.useAudioURL ? 'Audio File URL' : 'Youtube Video ID'} variant="filled" />
        </div>
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.muteBgm ?? false, (e) => choice.muteBgm = e} onchange={() => {
            if (!choice.muteBgm) {
                delete choice.muteBgm;
            }
        }} />
        {#snippet label()}
            Mute Background Music
        {/snippet}
    </FormField>
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.useSfx ?? false, (e) => choice.useSfx = e} onchange={() => {
            if (!choice.useSfx) {
                delete choice.useSfx;
                delete choice.sfxId;
                delete choice.sfxOnSelect;
                delete choice.sfxIdOnSelect;
                delete choice.sfxOnDeselect;
                delete choice.sfxIdOnDeselect;
            }
        }} />
        {#snippet label()}
            Enable Sound Effect
        {/snippet}
    </FormField>
    {#if choice.useSfx}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.sfxOnSelect ?? false, (e) => choice.sfxOnSelect = e} onchange={() => {
                if (!choice.sfxOnSelect) {
                    delete choice.sfxOnSelect;
                    delete choice.sfxIdOnSelect;
                }
            }} />
            {#snippet label()}
                Play on Choice Selected
            {/snippet}
        </FormField>
        {#if choice.sfxOnSelect}
            <div class="col-12 m-1 px-2">
                <Autocomplete
                    combobox
                    options={getSoundEffects()}
                    getOptionLabel={getSfxLabel}
                    bind:value={choice.sfxIdOnSelect}
                    label="Sound Effect"
                    toggle={true}
                    showMenuWithNoInput={true}
                    selectOnExactMatch={false}
                    textfield$variant="filled"
                    class="w-100 p-0"
                />
            </div>
        {/if}
        <FormField class="col-12 m-1 p-0">
            <Checkbox bind:checked={() => choice.sfxOnDeselect ?? false, (e) => choice.sfxOnDeselect = e} onchange={() => {
                if (!choice.sfxOnDeselect) {
                    delete choice.sfxOnDeselect;
                    delete choice.sfxIdOnDeselect;
                }
            }} />
            {#snippet label()}
                Play on Choice Deselected
            {/snippet}
        </FormField>
        {#if choice.sfxOnDeselect}
            <div class="col-12 m-1 px-2">
                <Autocomplete
                    options={getSoundEffects()}
                    getOptionLabel={getSfxLabel}
                    bind:value={choice.sfxIdOnDeselect}
                    label="Sound Effect"
                    toggle={true}
                    showMenuWithNoInput={true}
                    textfield$variant="filled"
                    class="w-100 p-0"
                />
            </div>
        {/if}
        <div class="b-line"></div>
    {/if}
    <FormField class="col-12 m-1 p-0">
        <Checkbox bind:checked={() => choice.isFadeTransition ?? false, (e) => choice.isFadeTransition = e} onchange={() => {
            if (choice.isFadeTransition) {
                choice.fadeTransitionColor = '#000000FF';
                choice.fadeInTransitionTime = 250;
                choice.fadeOutTransitionTime = 250;
            } else {
                delete choice.isFadeTransition;
                delete choice.fadeTransitionColor;
                delete choice.fadeInTransitionTime;
                delete choice.fadeOutTransitionTime;
            }
        }} />
        {#snippet label()}
            Trigger Fade Transition
        {/snippet}
    </FormField>
    {#if choice.isFadeTransition}
        <div class="col-12 m-1 px-4">
            <ColorPicker bind:hex={() => choice.fadeTransitionColor ?? '#000000FF', (e) => choice.fadeTransitionColor = e} components={ChromeVariant} sliderDirection="horizontal" />
        </div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.fadeInTransitionTime ?? 0, (e) => choice.fadeInTransitionTime = e} label="Fade In Duration" type="number" suffix="ms" variant="filled" />
        </div>
        <div class="col-12 m-1 px-2">
            <Textfield bind:value={() => choice.fadeOutTransitionTime ?? 0, (e) => choice.fadeOutTransitionTime = e} label="Fade Out Duration" type="number" suffix="ms" variant="filled" />
        </div>
    {/if}
</div>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Button, { Label } from '@smui/button';
    import Checkbox from '@smui/checkbox';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import FormField from '@smui/form-field';
    import Textfield from '$core/custom/textfield/index';
    import type { Choice } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import { imgDialog } from '$core/store/state/ui.svelte';
    import { getRowLabel, getSfxLabel } from '$lib/store/editor/labels';
    import { getChoices, getRows, getBackpackChoices, getBackpackRows, getSoundEffects } from '$lib/store/editor/id-lists.svelte';

    // Extracted verbatim from EditObject.svelte by tools/refactor/extract-component.mjs.
    let { choice, isBackpack }: { choice: Choice; isBackpack?: boolean } = $props();
</script>
