<!-- Where the picture of a row or a card is: above, left, right, between the title and the text, below. -->
<div class="places" role="group" aria-label="Place of the picture">
    {#each PLACES as [name, value, shape] (name)}
        <button aria-pressed={template === value} aria-label={t(name)} title={t(name)} onclick={() => onpick(value)}>
            <svg viewBox="0 0 26 22" aria-hidden="true"><path class="lines" d={shape[1]}/><path class="block" d={shape[0]}/></svg>
        </button>
    {/each}
</div>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    let { kind, template, onpick }: { kind: 'row' | 'choice'; template: number; onpick: (template: number) => void } = $props();
    // ICC numbers left and right of a row and of a card the other way round.
    const PLACES = $derived([
        ['Picture above', 1, ['M3 2h20v9H3z', 'M5 15h16M8 19h10']], ['Picture on the left', kind === 'row' ? 3 : 2, ['M2 3h11v16H2z', 'M16 6h8M16 11h8M16 16h6']],
        ['Picture on the right', kind === 'row' ? 2 : 3, ['M13 3h11v16H13z', 'M2 6h8M2 11h8M2 16h6']], ['Picture between title and text', 5, ['M3 6h20v9H3z', 'M7 2.500h12M5 19h16']],
        ['Picture below', 4, ['M3 11h20v9H3z', 'M8 3h10M5 7h16']],
    ] as [string, number, [string, string]][]);
</script>

<style>
    .places { display:flex; gap:5px; }
    button { flex:1; display:grid; place-items:center; height:34px; padding:0; border:0; border-radius:8px; background:var(--input); color:inherit; }
    button:hover { background:color-mix(in srgb, var(--input), currentColor 12%); }
    [aria-pressed=true], [aria-pressed=true]:hover { background:var(--action); color:#fff; }
    svg { width:26px; height:22px; }
    .block { fill:currentColor; }
    .lines { fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; opacity:.6; }
</style>
