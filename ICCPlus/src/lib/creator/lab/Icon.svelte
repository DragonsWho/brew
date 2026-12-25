<!-- One of ICONS, as tall as the letters beside it need. -->
<svg class:full={name === 'play'} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={ICONS[name]} /></svg>

<script lang="ts">
    import { ICONS } from './icons';

    let { name, size = 18 }: { name: keyof typeof ICONS; size?: number } = $props();
</script>

<style>
    svg { flex:none; display:inline-block; vertical-align:-.25em; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .full { fill:currentColor; }
</style>
