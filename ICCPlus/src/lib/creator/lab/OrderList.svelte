<!-- What is taken from a list, and in which order: a tick takes, the handle (or the arrow keys on it) moves. -->
<!-- On the window: the row under the pointer is moved in the page, and would lose a capture. -->
<svelte:window onpointermove={over} onpointerup={() => held = undefined} onpointercancel={() => held = undefined} />
<div class="list" bind:this={node} role="list" aria-label={t(label)}>
    {#each [...ids, ...all.filter((id) => !ids.includes(id))] as id (id)}
        {@const at = ids.indexOf(id)}
        <div role="listitem" data-id={at < 0 ? undefined : id} class:off={at < 0} class:held={held === id} animate:flip={{ duration: 120 }}>
            <button class="hold" aria-label="Move {t(nameOf(id))}" disabled={at < 0} onkeydown={(e) => { const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (step) { e.preventDefault(); move(id, at + step); } }}
                onpointerdown={(e) => { if (!e.button) held = id; e.currentTarget.releasePointerCapture(e.pointerId); }}><i></i></button>
            <label><input type="checkbox" checked={at >= 0} onchange={() => change(at < 0 ? [...ids, id] : ids.filter((other) => other !== id))} />{t(nameOf(id))}</label>
        </div>
    {/each}
</div>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { flip } from 'svelte/animate';

    let { label, ids, all, nameOf, change }: { label: string; ids: string[]; all: string[]; nameOf: (id: string) => string; change: (ids: string[]) => void } = $props();
    let node: HTMLElement;
    let held = $state<string>();
    function move(id: string, to: number) {
        const next = ids.filter((other) => other !== id);
        next.splice(Math.max(0, to), 0, id);
        if (next.join() !== ids.join()) change(next);
    }
    function over(e: PointerEvent) {
        if (!held) return;
        // Rows of one height: the place is counted, not looked up, so nothing trembles while they move.
        const rows = node.children, top = rows[0].getBoundingClientRect().top, height = rows[0].clientHeight;
        e.preventDefault();
        move(held, Math.min(ids.length - 1, Math.max(0, Math.floor((e.clientY - top) / height))));
    }
</script>

<style>
    .list { user-select:none; }
    .list > div { display:flex; align-items:center; height:34px; border-radius:7px; }
    .list > div:hover { background:#85889424; }
    .held { background:#85889448 !important; }
    .hold { display:grid; place-items:center; width:30px; height:34px; padding:0; border:0; background:transparent; color:inherit; cursor:grab; touch-action:none; }
    .hold:disabled { visibility:hidden; }
    i { width:14px; height:6px; border:solid currentColor; border-width:2px 0; opacity:.45; }
    label { flex:1; display:flex; align-items:center; gap:9px; height:100%; }
    .off label { opacity:.6; }
    input { width:16px; height:16px; margin:0; accent-color:var(--action); }
</style>
