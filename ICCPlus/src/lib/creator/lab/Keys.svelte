<!-- The keys of the editor: which there are, and others in their place (Arrange). -->
<svelte:window onkeydowncapture={hear} onpointerdowncapture={(e) => { if (!(e.target as Element).closest('.keys')) keys.asked = undefined; }} />
<div class="keys">
    {#each DEEDS as [id, name] (id)}
        <button aria-pressed={keys.asked === id} title="Click, then press the new keys" onclick={() => { keys.asked = keys.asked === id ? undefined : id; isBad = false; }}><span>{t(name)}</span>
            {#if keys.asked === id}<em>{isBad ? 'with Ctrl or Alt' : 'press the keys…'}</em>{:else}<b>{#each keys.of[id] as combo (combo)}<kbd>{showKey(combo)}</kbd>{:else}–{/each}</b>{/if}</button>
    {/each}
    <p><kbd>Ctrl</kbd> while dragging by the handle: a copy</p>
    <p><kbd>Shift</kbd> held: the bin on the card under the mouse, it deletes at once</p>
    {#if areChanged()}<button class="again" onclick={startKeys}>The keys as they were at first</button>{/if}
</div>

<script lang="ts">
    import { onDestroy } from 'svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { areChanged, canBe, comboOf, DEEDS, keys, setKey, showKey, startKeys } from './keys.svelte';

    let isBad = $state(false);
    function hear(e: KeyboardEvent) {
        const id = keys.asked;
        if (!id) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const combo = comboOf(e);
        if (!combo) return;
        if (combo === 'Escape') return void (keys.asked = undefined);
        isBad = !canBe(combo);
        if (isBad) return;
        setKey(id, combo);
        keys.asked = undefined;
    }
    onDestroy(() => keys.asked = undefined);
</script>

<style>
    button { display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:36px; margin-bottom:4px; padding:4px 11px; border:0; border-radius:8px; background:var(--input); color:inherit; font:14px/1.3 system-ui; text-align:left; }
    button[aria-pressed=true] { background:var(--action); color:#fff; }
    b { flex:none; display:flex; gap:4px; font-weight:400; }
    em { flex:none; font-style:normal; opacity:.85; }
    kbd { padding:2px 7px; border-radius:5px; background:#8883; color:inherit; font:12.5px system-ui; }
    p { margin:7px 0; font-size:13px; opacity:.85; }
    .again { justify-content:center; background:transparent; box-shadow:inset 0 0 0 1px #8886; }
</style>
