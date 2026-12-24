<!-- What the first button of the bar opens: a short list beside it. -->
<svelte:window onkeydowncapture={(e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    onclose();
}} onpointerdown={(e) => { if (!menu.contains(e.target as Node) && !(e.target as Element).closest?.('.pointbar-icons')) onclose(); }} />
<div class="menu" class:dark={look.isDark} class:top={isTop} style:--tint={look.tint} role="menu" tabindex="-1" bind:this={menu}>
    {#if app.enableSearch}{@render item('search', 'Find a card', () => onopen('search'))}{/if}
    {@render item('swap', isTop ? 'Points at the bottom' : 'Points at the top', () => { isTop = !isTop; onclose(); })}
    {#if canFill}{@render item(isFull ? 'leave' : 'full', isFull ? 'Leave full screen' : 'Full screen', () => { void (isFull ? document.exitFullscreen() : document.documentElement.requestFullscreen()); onclose(); })}{/if}
    {@render item('settings', 'Settings', () => onopen('settings'))}
    <hr />
    {@render item('restart', isSure ? 'Press again: all choices go' : 'Start over', () => {
        if (!isSure) return void (isSure = true);
        void cleanActivated();
        onclose();
    }, isSure)}
</div>

{#snippet item(icon: IconName, text: string, act: () => void, isRed = false)}
    <button role="menuitem" class:red={isRed} onclick={act}><Icon name={icon} />{text}</button>
{/snippet}

<script lang="ts">
    import { onMount } from 'svelte';
    import Icon, { type IconName } from './Icon.svelte';
    import { app } from '../store/state/app.svelte';
    import { cleanActivated } from '../store/engine/activation';
    import { cafe } from './cafe.svelte';
    import { windowLook } from './look';

    let { isTop = $bindable(), onopen, onclose }: { isTop: boolean; onopen: (window: 'search' | 'settings') => void; onclose: () => void } = $props();
    const look = $derived(windowLook());
    const canFill = document.fullscreenEnabled && !cafe.isHere, isFull = !!document.fullscreenElement; // the cafe has a button of its own
    let isSure = $state(false);
    let menu: HTMLElement;
    onMount(() => menu.focus({ preventScroll: true }));
</script>

<style>
    .menu { position:absolute; bottom:calc(100% + 6px); left:max(8px,env(safe-area-inset-left,0px)); min-width:230px; padding:6px; border:1px solid var(--line); border-radius:12px; background:var(--panel); color:var(--ink); box-shadow:0 10px 34px #0006; outline:0; --panel:color-mix(in srgb,#fff 94%,var(--tint)); --ink:#1b1c21; --line:#0000001f; }
    .top { bottom:auto; top:calc(100% + 6px); }
    .dark { --panel:color-mix(in srgb,#1d1e23 88%,var(--tint)); --ink:#f1f1f3; --line:#ffffff24; }
    button { display:flex; align-items:center; gap:12px; width:100%; min-height:42px; padding:6px 12px; border:0; border-radius:8px; background:none; color:inherit; font:500 15px/1.3 system-ui,sans-serif; text-align:left; cursor:pointer; }
    button:hover, button:focus-visible { background:color-mix(in srgb,var(--ink) 11%,transparent); outline:0; }
    button :global(svg) { opacity:.8; }
    hr { height:1px; margin:6px 0; border:0; background:var(--line); }
    .red { background:#c22f3d !important; color:#fff; }
</style>
