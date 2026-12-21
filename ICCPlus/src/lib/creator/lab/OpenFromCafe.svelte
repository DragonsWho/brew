<!-- Open a published game by link (lab flag open-from-cafe); for any game in compatibility mode: what that means
     and a way to play it on its own engine (docs/compat.md). -->
<script lang="ts">
    import { untrack } from 'svelte';
    import { openFromLink, playOnOwnEngine } from '$lib/compat/open-link';
    import { compatSource, engineName } from '$lib/compat/session.svelte';
    import { exportCopy } from '$lib/compat/paths';
    import { authorNewerFields } from '$lib/compat/newer-fields';
    import fieldVersions from '$lib/compat/field-versions.json';
    import { app } from '$core/store/state/app.svelte';
    import { lab } from './flags.svelte';

    let link = $state('');
    let busy = $state(false);
    let error = $state('');

    const src = $derived(compatSource.value);
    // Computed once per open/show (untracked): fields the game's old viewer will ignore.
    const newer = $derived.by(() => {
        const s = compatSource.value;
        if (s?.engine?.line !== '2' || !s.engine.version || !s.newerBase) return [];
        const v = s.engine.version, base = s.newerBase;
        return untrack(() => authorNewerFields(exportCopy(app), base, v, fieldVersions));
    });

    function play(source: NonNullable<typeof src>) {
        error = '';
        try { playOnOwnEngine(source); } catch (e) { error = (e as Error).message; }
    }

    async function open() {
        busy = true; error = '';
        try { await openFromLink(link); } catch (e) { error = (e as Error).message; }
        busy = false;
    }
</script>

<div class="lab-ofc">
    {#if lab('open-from-cafe')}
        <h6 class="lab-sl-title">Open a published game <span class="lab-sl-hint">– a cyoa.cafe card or the game's own address</span></h6>
        <div class="lab-ofc-row">
            <input type="url" placeholder="https://cyoa.cafe/game/…" bind:value={link}
                   onkeydown={(e) => { if (e.key === 'Enter' && link) open(); }} />
            <button disabled={!link || busy} onclick={open}>{busy ? 'Opening…' : 'Open'}</button>
        </div>
    {/if}
    {#if error}<div class="lab-ofc-error">{error}</div>{/if}
    {#if src}
        <div class="lab-ofc-info" role="status">
            <b>{src.title || src.base}</b> was made for <b>{engineName(src)}</b> and keeps it. Edit as usual:
            saving changes only what you edited, so the game still plays as it did.
            {#if src.engine}
                <button onclick={() => play(src)}>Play on its own engine</button>
            {:else}
                Its viewer was not found next to the game, so it cannot be played from here.
            {/if}
        </div>
        {#if newer.length}
            <div class="lab-ofc-info">{engineName(src)} will ignore {newer.length} newer feature{newer.length > 1 ? 's' : ''} used here:
                {newer.slice(0, 8).map((f) => `${f.field} (since ${f.since})`).join(', ')}{newer.length > 8 ? `, and ${newer.length - 8} more` : ''}.
            </div>
        {/if}
    {/if}
</div>
