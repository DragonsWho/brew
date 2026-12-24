<!-- The loading screen from the Save panel; in the settings it is a tab. -->
<SideDrawer title="Loading screen and tab" isOver width={384} onback={onclose} {onclose}><LoaderSettings /></SideDrawer>

<script lang="ts">
    import LoaderSettings from './LoaderSettings.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
</script>
