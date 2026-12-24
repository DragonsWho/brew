<!-- How this player reads the game; kept in the browser (reader-settings.ts). -->
<Sheet title="Settings" width={480} onclose={close}>
    <div class="play">
        <label><span>Cards in a row</span>
            <select bind:value={app.objectsPerRow}>{#each PER_ROW_LIMITS as { value, text } (text)}<option {value}>{value === 'default' ? 'As the author set it' : text}</option>{/each}</select></label>
        {@render check('Two rows side by side on a small screen', app, 'enableHalfRow')}
        {@render check('Pictures above the text on a small screen', app, 'minimizeTemplate')}
        <label><span>A screen is small below<small>Up to 1280 px</small></span>
            <span class="number"><input type="number" min="0" max="1280" bind:value={() => app.smallerScreenPx ?? 720, (px) => app.smallerScreenPx = px} /> px</span></label>

        <h3>Builds and backpack</h3>
        {@render check('Save the build by itself', app, 'buildAutoSaveIsOn', () => void buildSlots.restartAutoSave())}
        {#if app.buildAutoSaveIsOn}
            <label><span>Every</span><span class="number"><input type="number" min="1" bind:value={() => app.buildAutoSaveInterval || 10, (n) => app.buildAutoSaveInterval = Math.max(1, n || 1)} onchange={() => void buildSlots.restartAutoSave()} /> min</span></label>
        {/if}
        {@render check('Cards can be let go in the backpack', viewerSettings, 'allowDeselect', applyAllowDeselect)}
        {@render check('Load the pictures of the backpack early', app, 'preloadImages')}
        {@render check('Save the backpack as one picture', viewerSettings, 'isSingleFile', undefined, 'A long one may come out smaller or not at all')}
        <label><span>Width of the backpack</span><span class="number"><input type="number" min="300" bind:value={() => app.styling.backPackWidth || 1200, (px) => app.styling.backPackWidth = Math.max(0, px || 0)} /> px</span></label>

        <h3>More</h3>
        {@render check('Show the music player', app, 'showMusicPlayer', toggleMusicBar)}
        <label><span>Cropping your pictures starts</span>
            <select bind:value={app.cropperPosition}>{#each CROPPER_POSITIONS as { value, text } (text)}<option {value}>{text}</option>{/each}</select></label>
        {#if appHooks.profile === 'viewer'}<label><span>Dark questions and warnings</span><input type="checkbox" checked={currentTheme.value === 'dark'} onchange={toggleTheme} /></label>{/if}
        <p>CYOA Brew, on ICC Plus {appVersion}</p>
    </div>
</Sheet>

{#snippet check(text: string, of: any, key: string, then?: (on: boolean) => void, more = '')}
    <label><span>{text}{#if more}<small>{more}</small>{/if}</span><input type="checkbox" bind:checked={() => !!of[key], (on) => { of[key] = on; then?.(on); }} /></label>
{/snippet}

<script lang="ts">
    import Sheet from './Sheet.svelte';
    import { appVersion, CROPPER_POSITIONS, PER_ROW_LIMITS } from '../store/constants';
    import { toggleMusicBar } from '../store/media/bgm.svelte';
    import { applyAllowDeselect, currentSettings, keepChangedSettings } from '../store/persist/reader-settings';
    import { buildSlots } from '../store/persist/saves.svelte';
    import { app, currentTheme } from '../store/state/app.svelte';
    import { appHooks } from '../store/state/app-hooks';
    import { viewerSettings } from '../store/state/ui.svelte';
    import { toggleTheme } from '../store/styling/styling';

    let { onclose }: { onclose: () => void } = $props();
    const before = currentSettings();
    function close() {
        if (appHooks.profile === 'viewer') keepChangedSettings(before);
        onclose();
    }
</script>

<style>
    label { display:flex; align-items:center; justify-content:space-between; gap:16px; min-height:44px; padding:4px 0; cursor:pointer; }
    label > span:first-child { flex:1; }
    small { display:block; font-size:13px; color:var(--soft); }
    h3 { margin:14px 0 2px; padding-top:14px; border-top:1px solid var(--line); font:650 14px/1.4 system-ui,sans-serif; }
    input[type=checkbox] { appearance:none; flex:none; position:relative; width:42px; height:24px; margin:0; border-radius:12px; background:color-mix(in srgb,var(--ink) 26%,transparent); cursor:pointer; transition:background .15s; }
    input[type=checkbox]::after { content:''; position:absolute; top:3px; left:3px; width:18px; height:18px; border-radius:50%; background:#fff; transition:translate .15s; }
    input[type=checkbox]:checked { background:#2f9e5b; }
    input[type=checkbox]:checked::after { translate:18px 0; }
    select, input[type=number] { min-height:36px; padding:5px 9px; border:1px solid var(--line); border-radius:8px; background:var(--field); color:inherit; font:15px/1.3 system-ui,sans-serif; }
    option { background:var(--panel); color:var(--ink); }
    input[type=number] { width:84px; text-align:right; }
    .number { white-space:nowrap; color:var(--soft); }
    p { margin:16px 0 0; font-size:13px; color:var(--soft); }
</style>
