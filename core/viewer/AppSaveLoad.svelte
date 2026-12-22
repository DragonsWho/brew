<Dialog
    bind:open
    surface$style="width: 700px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={beforeClosed}
    id="dialog"
>
        <Title class="text-left dialog-title" tabindex={0} autofocus>
            Save/Load Build
        </Title>
        <Content class="pt-3">
            <SlotList bind:this={slotList} slots={buildSlots} what="build" {load} ask={(text, action) => asker.ask(text, action)} bind:page list={isLegacy ? oldBuild : undefined}>
                {#snippet footer()}
                    <FormField style="height: 48px">
                        <Switch bind:checked={isLegacy} onSMUISwitchChange={() => page = 1} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Load from Legacy Version
                        {/snippet}
                    </FormField>
                {/snippet}
            </SlotList>
            <div class="row gy-2">
                <div class="col-12">
                    <Button onclickcapture={() => isFormOpen = true} variant="raised" >
                        <Label>Open Build Form</Label>
                    </Button>
                </div>
            </div>
        </Content>
        <Actions>
            <Button action="close">
                <Label class="dialog-actions--btn">Close</Label>
            </Button>
        </Actions>
</Dialog>
<AskDialog bind:this={asker} />
{#if isFormOpen}
    <AppBuildForm open onclose={() => isFormOpen = false} />
{/if}

{#snippet oldBuild(i: number)}
    {@const slot = oldSaveSlots[i]}
    {#if slot.stored}
        <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
            <IconButton onclickcapture={() => slotList.askLoad(async () => loadActivated(await loadOldBuild(slot.name)))}><i class="mdi mdi-play"></i></IconButton>
        </div>
        <div class="col-sm-10 col-8">
            <div class="col-12 pt-1">
                <div>{slot.name}</div>
                <div>{slot.time}</div>
            </div>
        </div>
        <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
            <IconButton onclickcapture={() => copyBuildCode(slot.name)}><i class="mdi mdi-clipboard-outline"></i></IconButton>
        </div>
    {:else}
        <div class="col-12" style="height: 48px">
            Empty
        </div>
    {/if}
{/snippet}

<script lang="ts">
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import FormField from '@smui/form-field';
    import IconButton from '@smui/icon-button';
    import Switch from '@smui/switch';
    import AppBuildForm from '../shared/AppBuildForm.svelte';
    import AskDialog from '../shared/AskDialog.svelte';
    import SlotList from '../shared/SlotList.svelte';
    import { buildSlots, loadOldBuild, oldSaveSlots } from '../store/persist/saves.svelte';
    import { loadActivated } from '../store/engine/load-build';
    import { snackbarVariables } from '../store/state/ui.svelte';
    import { lastPages } from '../store/state/app.svelte';

    let { open, onclose }: { open: boolean; onclose: () => void } = $props();

    let slotList: SlotList;
    let asker: AskDialog;
    let page = $state(lastPages.vSave);
    let isLegacy = $state(false);
    let isFormOpen = $state(false);

    function beforeClosed() {
        lastPages.vSave = page;
        onclose();
    }

    async function load(slot: number | 'auto') {
        const saved = await buildSlots.load(slot);
        if (saved) loadActivated(saved.app);
    }

    async function copyBuildCode(title: string) {
        try {
            await navigator.clipboard.writeText(await loadOldBuild(title));
            snackbarVariables.labelText = 'Build code copied to clipboard.';
        } catch (error) {
            snackbarVariables.labelText = 'Failed to copy build code to clipboard.';
            console.error(error);
        }
        snackbarVariables.isOpen = true;
    }
</script>
