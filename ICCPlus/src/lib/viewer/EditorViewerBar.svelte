<TopAppBar class="viewer-menu" style={viewerMenuStyle} variant="static">
    <AppBarRow>
        <AppBarSection class="py-0 justify-left">
            <div class="col-8">
                <IconButton onclick={() => currentComponent.value = 'appMain'} size="mini">
                    <i class="mdi mdi-chevron-left"></i>
                </IconButton>
            </div>
            <div class="col-2">
                <Button onclickcapture={() => downloadAsImage(root)} variant="unelevated">
                    <BtnIcon class="mdi mdi-file-image" />
                    <Label>Download Image</Label>
                </Button>
            </div>
            <div class="col-2">
                <input type="file" accept=".json, .zip" bind:this={fileInput} bind:files={valueTypeFiles} onchange={() => loadFromDisk(valueTypeFiles)} style="display: none;">
                <Button onclickcapture={() => fileInput?.click()} variant="unelevated">
                    <BtnIcon class="mdi mdi-upload" />
                    <Label>Load Project</Label>
                </Button>
            </div>
        </AppBarSection>
    </AppBarRow>
</TopAppBar>

<script lang="ts">
    import Button, { Label, Icon as BtnIcon } from '@smui/button';
    import IconButton from '@smui/icon-button';
    import TopAppBar, { Row as AppBarRow, Section as AppBarSection } from '@smui/top-app-bar';
    import { app, currentComponent } from '$core/store/state/app.svelte';
    import { downloadAsImage } from '$core/store/export/image';
    import { loadFromDisk } from '$lib/store/editor/import-export';

    // Editor's top bar in viewer mode, rendered by $core/viewer/ViewerMain.svelte through its menuBar snippet.
    let { root, topPointBar }: { root: HTMLDivElement | undefined; topPointBar: boolean } = $props();

    let viewerMenuStyle = $derived(topPointBar ? app.showMusicPlayer ? 'margin-top: 88px;' : 'margin-top: 56px;' : app.showMusicPlayer ? 'margin-top: 32px;' : '');
    let valueTypeFiles: FileList | null = $state(null);
    let fileInput = $state<HTMLInputElement>();
</script>
