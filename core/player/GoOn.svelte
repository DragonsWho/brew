<!-- The next visit: over the bar, until the player goes on or does anything else. -->
<div class="go-on" class:dark={look.isDark} style:--tint={look.tint} style:--above="{above}px" role="status">
    <span>You stopped here with <b>{visit.count} {visit.count === 1 ? 'card' : 'cards'}</b></span>
    <button onclick={() => void goOn(visit)}>Continue</button>
    <button class="x" aria-label="Not now" onclick={() => visits.isOffered = false}><Icon name="close" size={18} /></button>
</div>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { barOfCafe } from './cafe.svelte';
    import { windowLook } from './look';
    import { goOn, visits, type Visit } from './visit.svelte';

    let { visit, bar }: { visit: Visit; /** Height of the bar if it is below. */ bar: number } = $props();
    const look = $derived(windowLook());
    let cafeBar = $state(0);
    const above = $derived(Math.max(bar, cafeBar));
    // The bar of the page around the game comes when it comes.
    $effect(() => {
        const timer = setInterval(() => cafeBar = barOfCafe(), 300);
        return () => clearInterval(timer);
    });
</script>

<style>
    .go-on { position:fixed; bottom:calc(var(--above) + 12px); left:50%; z-index:5; display:flex; align-items:center; gap:10px; width:max-content; max-width:calc(100% - 20px); padding:7px 7px 7px 16px; border:1px solid var(--line); border-radius:12px; background:var(--panel); color:var(--ink); box-shadow:0 8px 30px #0006; font:15px/1.4 system-ui,sans-serif; transform:translateX(-50%); --panel:color-mix(in srgb,#fff 94%,var(--tint)); --ink:#1b1c21; --line:#0000001f; }
    .dark { --panel:color-mix(in srgb,#1d1e23 88%,var(--tint)); --ink:#f1f1f3; --line:#ffffff24; }
    button { min-height:36px; padding:6px 14px; border:0; border-radius:8px; background:var(--ink); color:var(--panel); font:600 15px/1.2 system-ui,sans-serif; cursor:pointer; }
    button:hover { background:color-mix(in srgb,var(--ink) 86%,var(--panel)); }
    button:focus-visible { outline:2px solid var(--ink); outline-offset:2px; }
    .x { display:grid; place-items:center; width:36px; padding:0; background:none; color:inherit; }
    .x:hover { background:color-mix(in srgb,var(--ink) 14%,transparent); }
</style>
