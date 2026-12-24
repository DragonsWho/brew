<!-- The language of the editor; players and the game do not see it. Each language is called by its own name. -->
<label class="language" title="Language of the editor" translate="no">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.500 4 5.500 4 9s-1 6.500-4 9c-3-2.500-4-5.500-4-9s1-6.500 4-9z"/></svg>
    <select aria-label="Language" value={language()} onchange={(e) => speak(e.currentTarget.value)}>
        {#each LANGUAGES as [id, name] (id)}<option value={id} lang={id}>{name}</option>{/each}
    </select>
</label>

<script lang="ts">
    import { language, LANGUAGES, speak } from '$lib/store/editor/words.svelte';
</script>

<style>
    .language { display:inline-flex; align-items:center; gap:6px; min-height:36px; color:inherit; }
    svg { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.5; }
    select { min-height:36px; padding:0 4px; border:0; border-radius:8px; background:transparent; color:inherit; font:inherit; font-size:13px; cursor:pointer; }
    select:hover { background:#8882; }
    option { background:var(--panel, Canvas); color:var(--ink, CanvasText); }
    select:focus-visible { outline:2px solid currentColor; }
</style>
