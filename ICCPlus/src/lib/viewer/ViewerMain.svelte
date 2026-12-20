<ViewerMain>
    {#snippet menuBar(root, topPointBar)}
        <EditorViewerBar {root} {topPointBar} />
    {/snippet}
</ViewerMain>

<script lang="ts">
    // The editor's viewer mode = the shared viewer + the editor's top bar.
    import ViewerMain from '$core/viewer/ViewerMain.svelte';
    import EditorViewerBar from './EditorViewerBar.svelte';
</script>
