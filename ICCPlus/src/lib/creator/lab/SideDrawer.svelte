<!-- A panel at the side of the page: the game stays where it is, narrower, and shows every change. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && !document.querySelector('.mdc-dialog--open, .side-panel, .price-editor, .point-editor, .rule-editor')) (onback ?? onclose)(); }} />
<svelte:element this={'style'}>{`@media(min-width:1000px){.ab-0{margin-right:${width}px}.ab-0 .pointBar{width:calc(100% - ${width}px) !important;right:${width}px !important}aside[aria-label="Insert tools"]{right:${width + 20}px !important}}`}</svelte:element>
<aside class="drawer studio-main" aria-label={label ?? title} style:--width="{width}px">
    <header>
        {#if onback}<button class="back" aria-label="Back" onclick={onback}>←</button>{/if}
        <b>{title}</b><button class="done" onclick={onclose}>Done</button>
    </header>
    <div class="body">{@render children()}</div>
</aside>

<script lang="ts">
    import type { Snippet } from 'svelte';

    let { title, label, width = 440, onback, onclose, children }: { title: string; label?: string; width?: number; /** Escape goes there first. */ onback?: () => void; onclose: () => void; children: Snippet } = $props();
</script>

<style>
    .drawer { position:fixed; z-index:59; top:0; right:0; bottom:0; width:min(var(--width), 100vw); display:flex; flex-direction:column; color:var(--ink); background:var(--panel); box-shadow:-3px 0 18px #0003; }
    header { display:flex; align-items:center; gap:10px; padding:12px 16px 10px; font:16px/1.4 system-ui; }
    b { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
    button { height:34px; padding:0 16px; border:0; border-radius:8px; font:14px system-ui; }
    .done { background:var(--action); color:#fff; }
    .back { padding:0 10px; margin-left:-8px; background:transparent; color:inherit; font-size:18px; }
    .back:hover { background:#85889438; }
    .body { flex:1; overflow:auto; }
    @media (prefers-reduced-motion:no-preference) {
        .drawer { animation:slide .2s ease-out; }
        @keyframes slide { from { transform:translateX(40px); opacity:0; } }
    }
</style>
