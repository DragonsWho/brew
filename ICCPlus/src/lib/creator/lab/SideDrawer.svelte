<!-- A panel at the side of the page: the game stays where it is, narrower, and shows every change. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented && (isOver || !document.querySelector('.drawer.over')) && !document.querySelector('.mdc-dialog--open, .aim, .veil, .side-panel, .price-editor, .point-editor, .rule-editor')) (onback ?? onclose)(); }} />
<svelte:element this={'style'}>{roomFor(widthOf(width), side)}</svelte:element>
<aside bind:this={node} class="drawer studio-main" class:tall={shell.isTall} class:left={side === 'left'} class:top={side === 'top'} class:over={isOver} aria-label={label ?? title} style:--width="{widthOf(width)}px">
    <button class="pull" aria-label={shell.isTall ? 'Lower' : 'Higher'} aria-expanded={shell.isTall} onpointerdown={(e) => from = e.clientY} onpointerup={(e) => { if (Math.abs(e.clientY - from) > 20) { shell.isTall = e.clientY < from; isPulled = true; } }} onclick={() => { if (!isPulled) shell.isTall = !shell.isTall; isPulled = false; }}><i></i></button>
    <header>
        {#if onback}<button class="back" aria-label="Back" onclick={onback}>←</button>
        {:else if hasBack()}<button class="back" aria-label="Back to the menu" onclick={() => { onclose(); shell.isMenu = true; }}>←</button>{/if}
        <b>{title}</b><PanelSide /><button class="done" onclick={onclose}>Done</button>
    </header>
    <div class="body">{@render children()}</div>
</aside>

<script lang="ts">
    import { onMount, untrack, type Snippet } from 'svelte';
    import PanelSide from './PanelSide.svelte';
    import { bar, isOwn } from './bar.svelte';
    import { isNarrow } from './phone.svelte';
    import { hasBack, panelSide, roomFor, shell, widthOf } from './shell.svelte';

    let { title, label, width = 440, onback, isOver, about, onclose, children }: { /** On top of another one. */ isOver?: boolean; title: string; label?: string; width?: number; /** What it is about: that has to stay in sight. */ about?: () => Element | null | undefined; /** Escape goes there first. */ onback?: () => void; onclose: () => void; children: Snippet } = $props();
    let node = $state<HTMLElement>(), from = 0, isPulled = false;
    // The panels lie over the game: one that would lie on its own card opens at the other side, if the card can be seen from there.
    let other = $state<'left' | 'right'>();
    const side = $derived(other ?? panelSide());
    onMount(() => {
        const it = about?.(), rect = it?.getBoundingClientRect(), panel = node?.getBoundingClientRect();
        if (!it || !rect || !panel || !isOwn()) return;
        if (isNarrow() || panelSide() === 'top') {
            const top = isNarrow() ? 10 : panel.height + 20, room = isNarrow() ? innerHeight - panel.height : innerHeight - top;
            if (rect.top < top || rect.bottom > top + room) scrollBy({ top: rect.top - top, behavior: 'smooth' });
        }
        else if (panelSide() === 'left' && rect.left < panel.width - 20 && rect.right < innerWidth - panel.width + 20) other = 'right';
        else if (panelSide() === 'right' && rect.right > innerWidth - panel.width + 20 && rect.left > panel.width - 20) other = 'left';
    });
    $effect(() => { void bar.panels; return () => untrack(() => other = undefined); }); // chosen by hand
</script>

<style>
    .drawer { position:fixed; z-index:59; top:var(--bar, 0px); right:0; bottom:var(--foot, 0px); width:min(var(--width), 100vw); display:flex; flex-direction:column; color:var(--ink); background:var(--panel); box-shadow:-3px 0 18px #0003; }
    header { display:flex; align-items:center; gap:10px; padding:12px 16px 10px; font:16px/1.4 system-ui; }
    b { flex:1; min-width:0; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; line-clamp:2; overflow:hidden; font-weight:600; line-height:1.2; }
    button { height:34px; padding:0 16px; border:0; border-radius:8px; font:14px system-ui; }
    .done { background:var(--action); color:#fff; }
    .back { padding:0 10px; margin-left:-8px; background:transparent; color:inherit; font-size:18px; }
    .back:hover { background:#85889438; }
    .body { flex:1; overflow:auto; }
    .over { z-index:60; }
    .left { left:0; right:auto; box-shadow:3px 0 18px #0003; animation:none !important; }
    .pull { display:none; }
    /* On a phone the lower half, so what is changed can be seen; the handle pulls it up. */
    @media (max-width:650px) {
        .drawer { width:100vw; top:auto; left:0; height:min(56dvh, calc(var(--seen, 100dvh) - 20px)); border-radius:16px 16px 0 0; box-shadow:0 -6px 26px #0005; transition:height .2s; }
        .drawer.tall { height:calc(var(--seen, 100dvh) - 10px); }
        .pull { flex:none; display:grid; place-items:center; width:100%; height:20px; padding:0; background:transparent; touch-action:none; }
        .pull i { width:44px; height:4px; border-radius:2px; background:currentColor; opacity:.35; }
        header { padding-top:0; }
    }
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
