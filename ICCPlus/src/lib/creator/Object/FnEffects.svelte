<div class:disabled={choice.isActive} class="row gy-3">
    <Toggle of={choice} key="scrollToRow" class="col-12 m-1 p-0" clear={['scrollToObject', 'scrollObjectId', 'scrollRowId']}>Scroll to Row</Toggle>
    {#if choice.scrollToRow}
        <Toggle of={choice} key="scrollToObject" class="col-12 m-1 p-0"
            clear={['scrollObjectId']}
            onchange={(on) => {
                if (on) delete choice.scrollRowId;
            }}
        >Scroll to Choice Instead</Toggle>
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
    <Toggle of={choice} key="changePointBar" class="col-12 m-1 p-0"
        clear={[
            'changeBarBgColorIsOn', 'changeBarTextColorIsOn', 'changeBarIconColorIsOn', 'changedBarBgColor',
            'changedBarTextColor', 'changedBarIconColor',
        ]}
    >Change Point Bar Design</Toggle>
        {#if choice.changePointBar}
        <Toggle of={choice} key="changeBarBgColorIsOn" class="col-12 m-1 p-0"
            on={() => ({ changedBarBgColor: '#000000' })}
            clear={['changedBarBgColor']}
        >Change Point Bar Background Color</Toggle>
        {#if choice.changeBarBgColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBarBgColor ?? '#000000', (e) => choice.changedBarBgColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <Toggle of={choice} key="changeBarTextColorIsOn" class="col-12 m-1 p-0"
            on={() => ({ changedBarTextColor: '#000000' })}
            clear={['changedBarTextColor']}
        >Change Point Bar Text Color</Toggle>
        {#if choice.changeBarTextColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBarTextColor ?? '#000000', (e) => choice.changedBarTextColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <Toggle of={choice} key="changeBarIconColorIsOn" class="col-12 m-1 p-0"
            on={() => ({ changedBarIconColor: '#000000' })}
            clear={['changedBarIconColor']}
        >Change Point Bar Icon Color</Toggle>
        {#if choice.changeBarIconColorIsOn}
            <div class="col-12 m-1 px-4">
                <ColorPicker bind:hex={() => choice.changedBarIconColor ?? '#000000', (e) => choice.changedBarIconColor = e} components={ChromeVariant} sliderDirection="horizontal" />
            </div>
        {/if}
        <div class="b-line"></div>
    {/if}
    <Toggle of={choice} key="changeBackground" class="col-12 m-1 p-0"
        on={() => ({ changedBgColorCode: '#000000' })}
        clear={['changedBgColorCode', 'changeBgImage', 'bgImage']}
    >Change Background Color</Toggle>
    {#if choice.changeBackground}
        <Toggle of={choice} key="changeBgImage" class="col-12 m-1 p-0"
            clear={['bgImage']}
            onchange={(on) => {
                if (on) delete choice.changedBgColorCode;
            }}
        >Use Backgrond Image</Toggle>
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
    <Toggle of={choice} key="setBgmIsOn" class="col-12 m-1 p-0"
        clear={['bgmNoLoop', 'bgmFadeIn', 'bgmFadeInSec', 'bgmFadeOut', 'bgmFadeOutSec', 'bgmId', 'useAudioURL']}
    >Enable Background Music</Toggle>
    {#if choice.setBgmIsOn}
        <Toggle of={choice} key="useAudioURL" class="col-12 m-1 p-0" clear>Use External URL</Toggle>
        <Toggle of={choice} key="bgmNoLoop" class="col-12 m-1 p-0" clear>Do Not Loop Music</Toggle>
        <Toggle of={choice} key="bgmFadeIn" class="col-12 m-1 p-0" on={() => ({ bgmFadeInSec: 0 })} clear={['bgmFadeInSec']}>Enable Fade In</Toggle>
        <Toggle of={choice} key="bgmFadeOut" class="col-12 m-1 p-0" on={() => ({ bgmFadeOutSec: 0 })} clear={['bgmFadeOutSec']}>Enable Fade Out</Toggle>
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
    <Toggle of={choice} key="muteBgm" class="col-12 m-1 p-0" clear>Mute Background Music</Toggle>
    {#if !isAddon}
        <Toggle of={choice} key="useSfx" class="col-12 m-1 p-0"
            clear={['sfxId', 'sfxOnSelect', 'sfxIdOnSelect', 'sfxOnDeselect', 'sfxIdOnDeselect']}
        >Enable Sound Effect</Toggle>
        {#if choice.useSfx}
            <Toggle of={choice} key="sfxOnSelect" class="col-12 m-1 p-0" clear={['sfxIdOnSelect']}>Play on Choice Selected</Toggle>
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
            <Toggle of={choice} key="sfxOnDeselect" class="col-12 m-1 p-0" clear={['sfxIdOnDeselect']}>Play on Choice Deselected</Toggle>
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
        <Toggle of={choice} key="isFadeTransition" class="col-12 m-1 p-0"
            on={() => ({ fadeTransitionColor: '#000000FF', fadeInTransitionTime: 250, fadeOutTransitionTime: 250 })}
            clear={['fadeTransitionColor', 'fadeInTransitionTime', 'fadeOutTransitionTime']}
        >Trigger Fade Transition</Toggle>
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
    {/if}
</div>

<script lang="ts">
    import Toggle from '$core/shared/Toggle.svelte';
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import Button, { Label } from '@smui/button';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import Textfield from '$core/custom/textfield/index';
    import type { Choice } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import { imgDialog } from '$core/store/state/ui.svelte';
    import { getRowLabel, getSfxLabel } from '$lib/store/editor/labels';
    import { getChoices, getRows, getBackpackChoices, getBackpackRows, getSoundEffects } from '$lib/store/editor/id-lists.svelte';

    let { choice, isAddon, isBackpack }: { choice: Choice; isAddon: boolean; isBackpack?: boolean } = $props();
</script>
