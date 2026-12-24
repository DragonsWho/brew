<!-- One bar on top (lab top-bar), as in other editors: the menu and the name of the game, undo, the panels of the whole game, play. -->
<header class="top-bar" aria-label="Editor">
    <button aria-label="Menu" aria-expanded={shell.isMenu} title="Menu" onclick={() => shell.isMenu = !shell.isMenu}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
    <button class="name" title="Save and open" onclick={() => show('save')}><b>{gameName()}</b><small>{drafts.failed ? 'Not kept: no room' : drafts.isBusy ? 'Keeping…' : drafts.saved ? 'Kept' : ''}</small></button>
    <button disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo" onclick={undo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L4 9L9 14M4 9H14a5.500 5.500 0 0 1 0 11h-3"/></svg></button>
    <button disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo" onclick={redo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L20 9L15 14M20 9H10a5.500 5.500 0 0 0 0 11h3"/></svg></button>
    <i></i>
    {#each PANELS as { id, name, what, path } (id)}<button class="panel" aria-pressed={panel === id} title={t(what)} onclick={() => show(id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg><span>{t(SHORT[id] ?? name)}</span></button>{/each}
    <button class="play" title="Play as a reader" aria-label="Play" onclick={onplay}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg><span>Play</span></button>
</header>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { drafts, gameName } from '$lib/store/editor/drafts.svelte';
    import { history, redo, undo } from '$lib/store/editor/history.svelte';
    import { PANELS, shell, type Panel } from './shell.svelte';

    let { panel, show, onplay }: { panel?: Panel; show: (panel: Panel) => void; onplay: () => void } = $props();
    const SHORT: Partial<Record<Panel, string>> = { lists: 'Lists', save: 'Save' };
</script>

<style>
    * { box-sizing:border-box; }
    .top-bar { position:fixed; z-index:58; top:0; left:0; right:0; display:flex; align-items:center; gap:2px; height:44px; padding:0 6px; color:var(--ink); background:var(--panel); box-shadow:0 1px 5px #0004; font:500 14px system-ui; }
    button { display:flex; align-items:center; justify-content:center; gap:7px; flex:none; min-width:38px; height:36px; padding:0 9px; border:0; border-radius:8px; background:transparent; color:inherit; font:inherit; }
    button:hover:not(:disabled) { background:#85889430; }
    button:disabled { opacity:.35; }
    button[aria-pressed=true] { background:#85889455; }
    svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .name { flex:0 1 auto; min-width:0; }
    b { min-width:0; max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
    small { font-weight:400; font-size:12px; opacity:.65; white-space:nowrap; }
    i { flex:1; }
    .play, .play:hover { background:var(--action) !important; color:#fff; margin-left:4px; }
    @media (max-width:900px) { .panel span { display:none; } }
    /* On a phone the panels are in the menu: room for the name and for undo. */
    @media (max-width:650px) { .top-bar { padding:0 4px; } .panel, .name small, .play span { display:none; } button { min-width:42px; height:40px; } .name { flex:1 1 0; justify-content:flex-start; } i { display:none; } }
</style>
