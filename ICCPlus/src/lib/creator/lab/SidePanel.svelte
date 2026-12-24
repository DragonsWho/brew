<!-- A small window beside what it changes: a row or a card. The game stays in sight and shows every change at once. -->
<svelte:window onscrollcapture={place} onresize={place} onpointerdowncapture={outside} onkeydown={(e) => { if (e.key === 'Escape' && !isBusy()) onclose(); }} />
<div bind:this={node} bind:clientHeight={height} class="side-panel" role="dialog" aria-label={t(label)} style:left={x + 'px'} style:top={y + 'px'}>
    <header><b>{title}</b>{#each tools as { name, act, isOn } (name)}<button aria-label={t(name)} title={t(name)} aria-pressed={isOn} onclick={act}><svg class="tool" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]}/></svg></button>{/each}<button aria-label="Close" onclick={onclose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    {@render children()}
</div>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import type { Snippet } from 'svelte';
    import { endEditingWithClick } from './card-click';
    import { lab } from './flags.svelte';
    import { isNarrow, showAbove } from './phone.svelte';

    import { GEAR, KEY } from './icons';

    type Tool = { name: 'All settings' | 'Requirements' | 'Copy' | 'Delete'; act: () => void; isOn?: boolean };
    let { at, by, side, tools = [], label, title, onclose, children }: { at: HTMLElement; /** A point, from the corner of `at`: opens there. */ by?: { x: number; y: number }; /** Beside it, not below. */ side?: boolean; tools?: Tool[]; label: string; title: string; onclose: () => void; children: Snippet } = $props();
    let node: HTMLElement;
    let height = $state(0);
    let x = $state(0);
    let y = $state(0);
    const GAP = 10;
    const ICONS = { 'All settings': GEAR, Requirements: KEY, Copy: 'M8 8h12v12H8zM16 8V4H4v12h4', Delete: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5' };
    const isBusy = () => !!document.querySelector('.mdc-dialog--open, .price-editor');

    function place() {
        if (!at.isConnected) return onclose();
        const it = at.getBoundingClientRect(), { width, height } = node.getBoundingClientRect();
        const fit = (n: number, size: number, room: number, from = GAP) => Math.max(from, Math.min(room - size - GAP, n));
        const top = lab('top-bar') ? 44 + GAP : GAP;
        if (by) {
            x = fit(it.left + by.x + 4, width, innerWidth - 60);
            y = fit(it.top + by.y + 4, height, innerHeight - 56, top);
        } else if (side) {
            x = it.right + GAP + width < innerWidth - 60 ? it.right + GAP : it.left - GAP - width > 0 ? it.left - GAP - width : fit(it.right - width, width, innerWidth);
            y = fit(it.top, height, innerHeight - 56, top);
        } else {
            x = fit(it.left, width, innerWidth - 60);
            y = it.bottom + GAP + height < innerHeight - 56 || it.top - GAP - height < 0 ? fit(it.bottom + GAP, height, innerHeight - 56, top) : it.top - GAP - height;
        }
    }
    $effect(() => {
        if (isNarrow()) showAbove(at, node);
    });
    $effect(() => {
        void height;
        place();
    });
    function outside(e: PointerEvent) {
        const to = e.target as Element;
        if (node.contains(to) || at.contains(to) && !side || to.closest('.price-editor, .mdc-dialog, .card-tools, .around, .scrim, .offered')) return;
        endEditingWithClick();
        onclose();
    }
</script>

<style>
    .side-panel { position:fixed; z-index:60; width:min(330px, calc(100vw - 20px)); max-height:calc(100vh - 76px - var(--bar, 0px)); overflow:auto; padding:6px 14px 14px; border-radius:14px; color:var(--ink); background:var(--panel); border:1px solid #80838b66; box-shadow:0 8px 28px #0005; font:14px/1.4 system-ui; text-align:left; }
    header { display:flex; align-items:center; gap:8px; margin-right:-6px; }
    b { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; font-size:15px; }
    header button { display:grid; place-items:center; width:32px; height:32px; border:0; border-radius:8px; background:transparent; color:inherit; }
    header button:hover { background:#85889438; }
    header button[aria-pressed=true] { background:#85889450; }
    .tool { width:19px; height:19px; stroke-width:1.8; stroke-linejoin:round; }
    svg { fill:none; stroke:currentColor; stroke-linecap:round; }
    svg:not(.tool) { width:16px; height:16px; stroke-width:2; }
    .side-panel :global(section) { padding:9px 0; }
    .side-panel :global(section + section) { border-top:1px solid #8883; }
    .side-panel :global(h4) { margin:0 0 6px; font:600 13px/1.4 system-ui; opacity:.85; }
    .side-panel :global(section button), .side-panel :global(section select), .side-panel :global(section input) { height:34px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .side-panel :global(section button:hover:not(:disabled)) { background:color-mix(in srgb, var(--input), currentColor 12%); }
    .side-panel :global(section [aria-pressed=true]), .side-panel :global(section [aria-pressed=true]:hover:not(:disabled)) { background:var(--action); color:#fff; }
    .side-panel :global(.line) { display:flex; align-items:center; gap:5px; }
    .side-panel :global(.line > button) { flex:1; min-width:0; padding:0 6px; }
    .side-panel :global(.picture) { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; margin-bottom:6px; }
    .side-panel :global(.picture img) { width:44px; height:28px; object-fit:cover; border-radius:4px; }
    .side-panel :global(.all) { width:100%; }
    .side-panel :global(svg.sign) { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .side-panel :global(small) { display:block; margin-top:5px; font-size:12.5px; opacity:.8; }
    .side-panel :global(:disabled) { opacity:.5; }
    @media (prefers-reduced-motion:no-preference) {
        .side-panel { animation:grow .15s ease-out; }
        @keyframes grow { from { opacity:0; transform:translateY(-6px) scale(.97); } }
    }
</style>
