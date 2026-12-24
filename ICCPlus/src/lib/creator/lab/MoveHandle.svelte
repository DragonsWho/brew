<script lang="ts">
    let { kind, number }: { kind: 'row' | 'choice'; number: number } = $props();
</script>

<button type="button" class="move-{kind}" title={kind === 'row' ? 'Drag or click to move this row' : 'Drag or click to move this card'}
    aria-label={kind === 'row' ? `Move row ${number}` : `Move choice ${number}`}>
    <svg width="18" height="24" viewBox="0 0 18 24" fill="currentColor" aria-hidden="true">
        {#each [5, 12, 19] as y}
            <circle cx="5" cy={y} r="1.9"/><circle cx="13" cy={y} r="1.9"/>
        {/each}
    </svg>
</button>
