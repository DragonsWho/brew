<!-- A panel at the side of the page: the game stays where it is, narrower, and shows every change. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && !document.querySelector('.mdc-dialog--open, .side-panel, .price-editor, .point-editor, .rule-editor')) (onback ?? onclose)(); }} />
<svelte:element this={'style'}>{roomFor(widthOf(width))}</svelte:element>
<aside class="drawer studio-main" class:left={isLeft()} class:top={panelSide() === 'top'} class:over={isOver} aria-label={label ?? title} style:--width="{widthOf(width)}px">
    <header>
        {#if onback}<button class="back" aria-label="Back" onclick={onback}>←</button>
        {:else if isLeft()}<button class="back" aria-label="Back to the menu" onclick={() => { onclose(); shell.isMenu = true; }}>←</button>{/if}
        <b>{title}</b><PanelSide /><button class="done" onclick={onclose}>Done</button>
    </header>
    <div class="body">{@render children()}</div>
</aside>

<script lang="ts">
    import type { Snippet } from 'svelte';
    import PanelSide from './PanelSide.svelte';
    import { isLeft, panelSide, roomFor, shell, widthOf } from './shell.svelte';

    let { title, label, width = 440, onback, isOver, onclose, children }: { /** On top of another one. */ isOver?: boolean; title: string; label?: string; width?: number; /** Escape goes there first. */ onback?: () => void; onclose: () => void; children: Snippet } = $props();
</script>

<style>
    .drawer { position:fixed; z-index:59; top:var(--bar, 0px); right:0; bottom:0; width:min(var(--width), 100vw); display:flex; flex-direction:column; color:var(--ink); background:var(--panel); box-shadow:-3px 0 18px #0003; }
    header { display:flex; align-items:center; gap:10px; padding:12px 16px 10px; font:16px/1.4 system-ui; }
    b { flex:1; min-width:0; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; line-clamp:2; overflow:hidden; font-weight:600; line-height:1.2; }
    button { height:34px; padding:0 16px; border:0; border-radius:8px; font:14px system-ui; }
    .done { background:var(--action); color:#fff; }
    .back { padding:0 10px; margin-left:-8px; background:transparent; color:inherit; font-size:18px; }
    .back:hover { background:#85889438; }
    .body { flex:1; overflow:auto; }
    .over { z-index:60; }
    .left { left:0; right:auto; box-shadow:3px 0 18px #0003; animation:none !important; }
    @media (max-width:650px) { .drawer { width:100vw; } }
    /* On top: as wide as the page, what is inside in columns. */
    @media (min-width:651px) {
        .top { left:0; width:auto; bottom:auto; height:min(44vh, 400px); box-shadow:0 3px 18px #0003; animation:none !important; }
        .top > .body > :global(:first-child:last-child) { columns:360px; column-gap:28px; }
    }
    @media (prefers-reduced-motion:no-preference) {
        .drawer { animation:slide .2s ease-out; }
        @keyframes slide { from { transform:translateX(40px); opacity:0; } }
    }
</style>
