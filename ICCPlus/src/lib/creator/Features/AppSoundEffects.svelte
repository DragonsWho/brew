<SlotDialog
    bind:this={dialog}
    {open} {onclose} showAll={true}
    title="Sound Effects" noun="Sound Effect" verb="Upload" idType="sfx" items={app.soundEffects} map={sfxMap} cardHeight={358} boxHeight={286}
    escapeKeyAction={edited ? '' : 'close'}
    oncreate={() => fileInput.click()} onremove={(sfx) => audioBuffers.delete(sfx.id)}
>
    {#snippet tools(sfx)}
        <Wrapper text="Play Sound Effect">
            <IconButton class="mdi mdi-play" onclickcapture={() => playSfx(sfx)} />
        </Wrapper>
        <Wrapper text="Create New Requirement">
            <IconButton class="mdi mdi-key-plus" onclickcapture={() => edited = sfx} />
        </Wrapper>
    {/snippet}
    {#snippet card(sfx)}
        <div class="row gy-4 p-3">
            {#if getFileSize(sfx.audio) > 1024000}
                <div class="col-12 text-center text-danger">Warning: The audio file size is too large and may affect performance on certain devices.</div>
            {/if}
            <div class="d-column col-12">
                <FormField>
                    <Switch bind:checked={sfx.isDefault} color="secondary" class="switch-scale" />
                    {#snippet label()}
                        This sound effect applies to all choices.
                    {/snippet}
                </FormField>
                {#if sfx.isDefault}
                    <FormField>
                        <Switch bind:checked={sfx.onSelected} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Play on choice select
                        {/snippet}
                    </FormField>
                    <FormField>
                        <Switch bind:checked={sfx.onDeselected} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Play on choice deselect
                        {/snippet}
                    </FormField>
                {/if}
            </div>
            <div class="col-sm-6 col-12">
                <IdField item={sfx} map={sfxMap} kind="sfx" label="Sfx Id" onrename={moveBuffer} />
            </div>
            <div class="col-sm-6 col-12">
                <Textfield bind:value={sfx.name} label="Sfx Name" variant="filled" />
            </div>
            
            {#if sfx.isDefault}
                <div class="col-12">
                    <CustomChipInput acValue={sfx.groups} acOptions={getGroups()} inputLabel="Group Id" getLabel={getGroupLabel} />
                </div>
            {/if}
            <div class="col-sm-6 col-12">
                <div class="px-3">Volume: {(sfx.volume * 100) | 0} %</div>
                <div class="px-3 music-player--volume">
                    <Slider bind:value={sfx.volume} min={0} max={1} step={0.01} class="mx-2" onpointerup={onSliderUp} />
                </div>
            </div>
            <div class="col-sm-6 col-12">
                <div class="px-3">Pitch: {sfx.pitch >= 0 ? '+' : ''}{sfx.pitch / 100} st.</div>
                <div class="px-3 music-player--volume">
                    <Slider bind:value={sfx.pitch} min={-1200} max={1200} step={100} class="mx-2" onpointerup={onSliderUp} />
                </div>
            </div>
        </div>
        <RequirementPanel requireds={sfx.requireds} />
    {/snippet}
</SlotDialog>
<input type="file" accept=".mp3, .wav, .ogg, .m4a, .aac" bind:this={fileInput} bind:files={valueTypeFiles} onchange={uploadNewSfx} style="display: none;">
{#if edited}
    <AppRequirement open={true} onclose={() => edited = undefined} data={edited} />
{/if}

<script lang="ts">
    import FormField from '@smui/form-field';
    import IconButton from '@smui/icon-button';
    import Slider from '@smui/slider';
    import Switch from '@smui/switch';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import { app, sfxMap } from '$core/store/state/app.svelte';
    import { generateId } from '$core/store/text/labels';
    import { loadSfx, playSfx, audioBuffers } from '$core/store/media/sfx';
    import { snackbarVariables } from '$core/store/state/ui.svelte';
    import { getGroups } from '$lib/store/editor/id-lists.svelte';
    import { getGroupLabel } from '$lib/store/editor/labels';
    import type { SoundEffect } from '$core/store/types';
    import AppRequirement from '../AppRequirement.svelte';
    import IdField from './IdField.svelte';
    import RequirementPanel from './RequirementPanel.svelte';
    import SlotDialog from './SlotDialog.svelte';

    let { open, onclose }: { open: boolean; onclose: () => void; } = $props();
    let edited = $state<SoundEffect>();
    let valueTypeFiles: FileList | null = $state(null);
    let fileInput: HTMLInputElement;
    let dialog: { show(id: string): void };

    function moveBuffer(from: string, id: string) {
        const buffer = audioBuffers.get(from);
        if (buffer) audioBuffers.set(id, buffer);
        audioBuffers.delete(from);
    }

    function uploadNewSfx() {
        if (!valueTypeFiles) return;

        const file = valueTypeFiles[0];
        const allowed = ['mp3','wav','ogg','m4a','aac'];
        const ext = file.name.split('.').pop()?.toLowerCase();
        if (!ext || !allowed.includes(ext)) {
            snackbarVariables.isOpen = true;
            snackbarVariables.labelText = 'Failed to upload audio: Invalid file type.';
            return;
        }
        const reader = new FileReader;
        
        reader.onload = async () => {
            const audio = reader.result as string;
            const id = generateId(0, 4, 'sfx');

            app.soundEffects.push({
                id: id,
                name: file.name.replace(/\.[^/.]+$/, ""),
                audio: audio,
                volume: 1,
                pitch: 0,
                isDefault: false,
                onSelected: false,
                onDeselected: false,
                requireds: [],
                groups: []
            });
            sfxMap.set(id, app.soundEffects[app.soundEffects.length - 1]);
            loadSfx(id, audio);

            dialog.show(id);
        }

        reader.readAsDataURL(file);
    }

    function onSliderUp() {
        (document.activeElement as HTMLElement)?.blur();
    }

    function getFileSize(str: string): number {
        const raw = str.split(',')[1];
        const padding = (raw.endsWith('==') ? 2 : raw.endsWith('=') ? 1 : 0);
        return Math.floor(raw.length * 3 / 4 - padding);
    }
</script>