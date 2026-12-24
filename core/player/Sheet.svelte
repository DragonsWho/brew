<!-- A window of the player: over the page on a computer, from below on a phone. -->
<svelte:window onkeydowncapture={(e) => {
    if (e.key !== 'Escape' || document.querySelector('.mdc-dialog--open')) return;
    e.stopPropagation(); // the editor leaves its play mode with this key
    onclose();
}} />
<div class="player-sheet shade" class:dark={look.isDark} style:--tint={look.tint} style:--below="{below}px" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) onclose(); }}>
    <div class="sheet" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={sheet} style:width="min({width}px, 100%)">
        <header>
            <h2>{title}</h2>
            {@render tools?.()}
            <button class="x" aria-label="Close" onclick={onclose}><Icon name="close" /></button>
        </header>
        <div class="body" class:bare>{@render children()}</div>
    </div>
</div>

<script lang="ts">
    import { onMount, type Snippet } from 'svelte';
    import Icon from './Icon.svelte';
    import { barOfCafe } from './cafe.svelte';
    import { windowLook } from './look';

    let { title, width = 540, bare = false, tools, children, onclose }: { title: string; width?: number; /** No margins: the game's own rows are in it. */ bare?: boolean; tools?: Snippet; children: Snippet; onclose: () => void } = $props();
    const look = $derived(windowLook());
    const below = barOfCafe(); // it stands over everything in the frame
    let sheet: HTMLElement;
    onMount(() => {
        const before = document.activeElement as HTMLElement | null;
        sheet.focus({ preventScroll: true });
        return () => before?.focus?.({ preventScroll: true });
    });
</script>

<style>
    .shade { position:fixed; inset:0 0 var(--below); z-index:6; display:grid; place-items:center; padding:20px; background:#0008; animation:shade .15s; --panel:color-mix(in srgb,#fff 94%,var(--tint)); --ink:#1b1c21; --soft:#565a64; --line:#0000001f; --field:#0000000d; }
    .dark { --panel:color-mix(in srgb,#1d1e23 88%,var(--tint)); --ink:#f1f1f3; --soft:#b3b5bd; --line:#ffffff24; --field:#ffffff12; color-scheme:dark; }
    .sheet { display:flex; flex-direction:column; max-height:100%; background:var(--panel); color:var(--ink); border:1px solid var(--line); border-radius:14px; box-shadow:0 18px 60px #0007; outline:0; overflow:hidden; font:15px/1.45 system-ui,sans-serif; text-align:left; animation:sheet .18s ease-out; }
    header { flex:none; display:flex; align-items:center; gap:8px; padding:10px 10px 10px 18px; border-bottom:1px solid var(--line); }
    h2 { flex:1; margin:0; font:650 17px/1.3 system-ui,sans-serif; }
    .body { overflow:auto; overscroll-behavior:contain; padding:16px 18px 18px; }
    .bare { padding:0; }
    .shade :global(:is(.sheet header, .play) button) { display:inline-flex; align-items:center; justify-content:center; gap:7px; min-height:36px; padding:6px 13px; border:1px solid var(--line); border-radius:8px; background:var(--field); color:inherit; font:550 14px/1.3 system-ui,sans-serif; cursor:pointer; }
    .shade :global(:is(.sheet header, .play) button:hover:not(:disabled)) { background:color-mix(in srgb,var(--ink) 16%,transparent); }
    .shade :global(:is(.sheet header, .play) button:disabled) { opacity:.5; cursor:default; }
    .shade :global(.play button.main) { background:var(--ink); color:var(--panel); border-color:transparent; }
    .shade :global(.play button.main:hover:not(:disabled)) { background:color-mix(in srgb,var(--ink) 86%,var(--panel)); }
    .shade :global(:is(button, input, textarea, select):focus-visible) { outline:2px solid var(--ink); outline-offset:2px; }
    .shade :global(.sheet header .x) { border:0; background:none; padding:0; width:36px; }
    @keyframes shade { from { opacity:0; } }
    @keyframes sheet { from { opacity:0; transform:translateY(10px); } }
    @media (max-width:600px) {
        .shade { place-items:end stretch; padding:32px 0 0; }
        .sheet { width:100% !important; border-radius:16px 16px 0 0; border-width:1px 0 0; padding-bottom:env(safe-area-inset-bottom,0); }
        @keyframes sheet { from { transform:translateY(40%); } }
    }
    @media (prefers-reduced-motion:reduce) { .shade, .sheet { animation:none; } }
</style>
