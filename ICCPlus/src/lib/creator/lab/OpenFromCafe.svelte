<!-- Lab flag open-from-cafe (plan 4.4c): open a published game by link, play it on its own engine. -->
<script lang="ts">
    import { untrack } from 'svelte';
    import { openFromLink, playOnOwnEngine, compatSource } from '$lib/compat/open-link.svelte';
    import { playSupported } from '$lib/compat/play';
    import { exportCopy } from '$lib/compat/paths';
    import { authorNewerFields } from '$lib/compat/newer-fields';
    import fieldVersions from '$lib/compat/field-versions.json';
    import { app } from '$core/store/state/app.svelte';

    let link = $state('');
    let busy = $state(false);
    let error = $state('');

    const src = $derived(compatSource.value);
    const engineText = $derived(!src?.engine ? 'no viewer found next to the game'
        : src.engine.line === '2' ? `ICC Plus ${src.engine.version}`
        : src.engine.line === '1' ? 'classic ICC / ICC Plus 1.x' : 'an unknown viewer');

    // Computed once per open/show (untracked): fields the game's old viewer will ignore.
    const newer = $derived.by(() => {
        const s = compatSource.value;
        if (s?.engine?.line !== '2' || !s.engine.version || !s.newerBase) return [];
        const v = s.engine.version, base = s.newerBase;
        return untrack(() => authorNewerFields(exportCopy(app), base, v, fieldVersions));
    });

    async function open() {
        busy = true; error = '';
        try { await openFromLink(link); } catch (e) { error = (e as Error).message; }
        busy = false;
    }
</script>

<div class="lab-ofc">
    <h6 class="lab-sl-title">Open a published game <span class="lab-sl-hint">– a cyoa.cafe card or the game's own address</span></h6>
    <div class="lab-ofc-row">
        <input type="url" placeholder="https://cyoa.cafe/game/…" bind:value={link}
               onkeydown={(e) => { if (e.key === 'Enter' && link) open(); }} />
        <button disabled={!link || busy} onclick={open}>{busy ? 'Opening…' : 'Open'}</button>
    </div>
    {#if error}<div class="lab-ofc-error">{error}</div>{/if}
    {#if src}
        <div class="lab-ofc-info">
            <b>{src.title || src.base}</b> – made for <b>{engineText}</b>{#if src.stamp && src.engine?.version && src.stamp !== src.engine.version}
                (saved by editor {src.stamp}){/if}.
            {#if src.engine && playSupported()}
                <button onclick={() => playOnOwnEngine(src)}>Play on its own engine</button>
                <span class="lab-sl-hint">– your edits, its original rules and bugs</span>
            {/if}
        </div>
        {#if newer.length}
            <div class="lab-ofc-info">Uses {newer.length} feature{newer.length > 1 ? 's' : ''} newer than ICC Plus {src.engine?.version}:
                {newer.slice(0, 8).map((f) => `${f.field} (since ${f.since})`).join(', ')}{newer.length > 8 ? `, and ${newer.length - 8} more` : ''}
                <span class="lab-sl-hint">– its viewer will ignore them</span>
            </div>
        {/if}
    {/if}
</div>
