<Sheet title="Backpack" width={app.styling.backPackWidth ?? 1200} bare {onclose}>
    {#snippet tools()}<button onclick={() => downloadAsImage(printDiv)}><Icon name="picture" size={18} />Save as a picture</button>{/snippet}
    <div id="backpackDialog">
        <div bind:this={printDiv} bind:clientWidth={width} class="container-fluid p-0 h-100" style={background}>
            <div class="row gx-0">
                {#each app.backpack as row}
                    <div class={row.width ? 'col-6': 'col-12'}>
                        <AppRow row={row} windowWidth={width} preloadImages={app.preloadImages} isBackpack={true} />
                    </div>
                {/each}
            </div>
        </div>
    </div>
</Sheet>
<script lang="ts">
    import Icon from '../player/Icon.svelte';
    import Sheet from '../player/Sheet.svelte';
    import { app } from '../store/state/app.svelte';
    import { downloadAsImage } from '../store/export/image';
    import { hexToRgba } from '../store/styling/styling';
    import AppRow from './AppRow.svelte';
    
    let { onclose }: { onclose: () => void } = $props();
    let width = $state(0);
    let printDiv = $state<HTMLDivElement>();

    let background = $derived.by(() => {
        const styles: string[] = [];

        styles.push(`overflow-wrap: break-word;`);
        styles.push(`white-space: normal;`);
        
        if (app.styling.useBackpackDesign) {
            if (app.styling.backpackBgImage) {
                styles.push(`background-image: url('${app.styling.backpackBgImage}');`);
            }
            styles.push(`background-color: ${hexToRgba(app.styling.backpackBgColor)};`);
            if (app.styling.isBackpackBgRepeat) {
                styles.push(`background-repeat: repeat;`);
            } else if (app.styling.isBackpackBgFitIn) {
                styles.push(`background-size: 100% 100%;`);
            } else {
                styles.push(`background-size: cover;`);
            }
        } else {
            if (app.styling.backgroundImage) {
                styles.push(`background-image: url('${app.styling.backgroundImage}');`);
            }
            styles.push(`background-color: ${hexToRgba(app.styling.backgroundColor)};`);
            if (app.styling.isBackgroundRepeat) {
                styles.push(`background-repeat: repeat;`);
            } else if (app.styling.isBackgroundFitIn) {
                styles.push(`background-size: 100% 100%;`);
            } else {
                styles.push(`background-size: cover;`);
            }
        }
        
        return styles.join(' '); 
    });
    
</script>