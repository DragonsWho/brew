<!-- In the head of a panel (lab own-bar): at which side of the page the panels stand. -->
{#if isOwn()}
    <span role="group" aria-label="Where the panels open">
        {#each SIDES as [id, name, part] (id)}<button aria-label={t(name)} title={t(name)} aria-pressed={bar.panels === id} onclick={() => arrange({ panels: id })}><svg viewBox="0 0 20 16" aria-hidden="true"><rect x="1" y="1" width="18" height="14" rx="2.500"/><path d={part}/></svg></button>{/each}
    </span>
{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { arrange, bar, isOwn, type Side } from './bar.svelte';

    const SIDES: [Side, string, string][] = [['left', 'Panels at the left', 'M2 2h5v12H2z'], ['top', 'Panels on top', 'M2 2h16v5H2z'], ['right', 'Panels at the right', 'M13 2h5v12h-5z']];
</script>

<style>
    span { display:flex; flex:none; }
    button { display:grid; place-items:center; width:28px; height:32px; min-width:0; padding:0; border:0; border-radius:7px; background:transparent; color:inherit; opacity:.45; }
    button:hover { background:#85889438; opacity:1; }
    button[aria-pressed=true] { opacity:1; }
    svg { width:19px; height:15px; fill:none; stroke:currentColor; stroke-width:1.500; }
    path { fill:currentColor; stroke:none; }
    @media (max-width:650px) { span { display:none; } }
</style>
