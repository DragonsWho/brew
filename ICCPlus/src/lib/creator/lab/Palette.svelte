<!-- The colors of the whole game: a main color on the wheel, a harmony, seven roles that can be changed by hand. -->
<div class="top">
    <div class="wheel" bind:this={wheel} role="slider" aria-label="Main color" aria-valuenow={Math.round(hue)} aria-valuemin={0} aria-valuemax={360} tabindex="0"
        onpointerdown={(e) => { if (e.button) return; wheel.setPointerCapture(e.pointerId); held = true; spin(e); }} onpointermove={(e) => { if (held) spin(e); }} onpointerup={() => held = false} onpointercancel={() => held = false}
        onkeydown={(e) => { const turn = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (turn) { e.preventDefault(); setMain(hexFrom([lightness, chroma, hue + turn])); } }}>
        {#each [...HARMONIES[harmony].turns, 0] as turn (turn)}
            {@const a = (hue + turn - 90) * Math.PI / 180}
            <i class:main={turn === 0} style:left={50 + Math.cos(a) * reach + '%'} style:top={50 + Math.sin(a) * reach + '%'} style:background={hexFrom([.68, Math.max(chroma, .03), hue + turn])}></i>
        {/each}
    </div>
    <div class="side">
        <label class="own"><input type="color" aria-label="Main color, exact" value={main} oninput={(e) => setMain(e.currentTarget.value)} /> Main color</label>
        <div class="tone" role="group" aria-label="Background">
            <button aria-pressed={!isDark} onclick={() => { isDark = false; make(); }}>Light</button>
            <button aria-pressed={isDark} onclick={() => { isDark = true; make(); }}>Dark</button>
        </div>
        <label class="rich">Tint of the page <input type="range" min="0" max="1" step=".05" value={rich} oninput={(e) => { rich = e.currentTarget.valueAsNumber; make(); }} /></label>
    </div>
</div>
<div class="harmonies" role="group" aria-label="Harmony">
    {#each HARMONIES as { name, hint, turns }, i (name)}
        <button title={hint} aria-pressed={isMade && harmony === i} onclick={() => { harmony = i; make(); }}>
            <span>{#each [0, ...turns] as turn (turn)}<i style:background={hexFrom([.68, Math.max(chroma, .03), hue + turn])}></i>{/each}</span>{name}
        </button>
    {/each}
</div>
<p class="hint">{isMade ? HARMONIES[harmony].hint : 'Now: the colors of your game. Turn the wheel or pick a harmony to try others.'}</p>
<div class="roles">
    {#each ROLES as role (role)}
        <div class="role">
            <label style:background={now[role]} title="Change by hand"><input type="color" aria-label={ROLE_NAMES[role]} value={now[role]} oninput={(e) => { kept[role] = e.currentTarget.value; apply({ ...now, [role]: e.currentTarget.value }); }} /></label>
            {#if kept[role]}<button class="lock" title="Stays while you try others. Click to let it follow again" aria-label="{ROLE_NAMES[role]}: let it follow" onclick={() => { delete kept[role]; if (isMade) make(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg></button>{/if}
            <span>{ROLE_NAMES[role]}</span>
        </div>
    {/each}
</div>
{#each problems(now) as { text, fix } (text)}
    <div class="problem"><span>{text}</span><button onclick={() => { for (const role of ROLES) if (kept[role] && fix[role]) kept[role] = fix[role]; apply({ ...now, ...fix }); }}>Fix</button></div>
{:else}
    <div class="fine">✓ Everything can be read</div>
{/each}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { hexFrom, lchOf } from '$lib/store/editor/color';
    import { paintOver } from '$lib/store/editor/paint.svelte';
    import { HARMONIES, isDarkColor, makePalette, paletteStyle, problems, readPalette, ROLE_NAMES, ROLES, type Palette } from '$lib/store/editor/palette';

    // The game holds the palette; here is only how it was made.
    const now = $derived(readPalette(app.styling));
    const [l0, c0, h0] = lchOf(readPalette(app.styling).accent);
    let main = $state(hexFrom(c0 < .04 ? [.62, .14, 265] : [l0, c0, h0]));
    let harmony = $state(1);
    let isDark = $state(isDarkColor(readPalette(app.styling).page));
    let rich = $state(.5);
    let isMade = $state(false);
    let kept = $state<Partial<Palette>>({});
    let wheel: HTMLElement;
    let held = false;
    let waiting = 0;

    let hue = $state(0), chroma = $state(0);
    const lightness = $derived(lchOf(main)[0]);
    const LARGEST = .2;
    const reach = $derived(Math.min(1, chroma / LARGEST) * 41);
    remember();
    function remember() {
        const [, c, h] = lchOf(main);
        chroma = c;
        if (c > .01) hue = h; // a grey has none: the wheel stays where it was
    }

    function apply(palette: Palette) {
        paintOver('all', {}, paletteStyle(palette, app.styling));
    }
    function make() {
        isMade = true;
        apply({ ...makePalette(main, HARMONIES[harmony].turns, isDark, rich), ...$state.snapshot(kept) });
    }
    function setMain(hex: string) {
        main = hex;
        remember();
        make();
    }
    function spin(e: PointerEvent) {
        const { left, top, width } = wheel.getBoundingClientRect();
        const x = (e.clientX - left) / width - .5, y = (e.clientY - top) / width - .5;
        const c = Math.min(1, Math.hypot(x, y) / .41) * LARGEST, h = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360;
        // A long game takes a while to repaint: once a frame is enough.
        cancelAnimationFrame(waiting);
        waiting = requestAnimationFrame(make);
        main = hexFrom([lightness < .4 || lightness > .85 ? .66 : lightness, c, h]);
        [chroma, hue] = [c, h]; // as pointed at, not as the screen can show it
    }
</script>

<style>
    .top { display:flex; gap:16px; align-items:center; }
    .wheel { position:relative; flex:none; width:148px; height:148px; border-radius:50%; cursor:crosshair; touch-action:none; box-shadow:0 1px 5px #0004;
        background:radial-gradient(circle, oklch(.72 0 0) 0%, #0000 72%), conic-gradient(oklch(.72 .17 0), oklch(.72 .17 30), oklch(.72 .17 60), oklch(.72 .17 90), oklch(.72 .17 120), oklch(.72 .17 150), oklch(.72 .17 180), oklch(.72 .17 210), oklch(.72 .17 240), oklch(.72 .17 270), oklch(.72 .17 300), oklch(.72 .17 330), oklch(.72 .17 360)); }
    .wheel i { position:absolute; width:15px; height:15px; translate:-50% -50%; border-radius:50%; border:2px solid #fff; box-shadow:0 0 0 1px #0007; pointer-events:none; }
    .wheel .main { width:23px; height:23px; border-width:3px; }
    .side { flex:1; display:grid; gap:10px; min-width:0; }
    .own { display:flex; align-items:center; gap:8px; }
    .own input { width:38px; height:30px; padding:2px; border:0; border-radius:7px; background:var(--input); cursor:pointer; }
    button { color:inherit; background:transparent; border:0; border-radius:7px; font:inherit; }
    button:hover { background:#85889438; }
    .tone { display:flex; padding:3px; border-radius:9px; background:#85889433; }
    .tone button { flex:1; padding:4px 0; }
    .tone [aria-pressed=true] { background:var(--action); color:#fff; }
    .rich { font-size:13px; }
    .rich input { display:block; width:100%; accent-color:var(--action); }
    .harmonies { display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-top:16px; }
    .harmonies button { padding:7px 4px 5px; background:var(--input); font-size:13px; }
    .harmonies [aria-pressed=true] { box-shadow:0 0 0 2px var(--action); }
    .harmonies span { display:flex; justify-content:center; gap:3px; margin-bottom:3px; }
    .harmonies i { width:15px; height:15px; border-radius:50%; }
    .hint { min-height:38px; margin:9px 0 6px; font-size:13px; line-height:1.4; opacity:.85; }
    .roles { display:grid; grid-template-columns:repeat(4, 1fr); gap:10px 8px; }
    .role { position:relative; text-align:center; font-size:12px; }
    .role label { display:block; height:42px; border-radius:9px; box-shadow:inset 0 0 0 1px #8889, 0 1px 3px #0003; cursor:pointer; transition:transform .12s; }
    .role label:hover { transform:translateY(-2px); }
    .role label:focus-within { outline:2px solid var(--ink); outline-offset:2px; }
    .role input { width:100%; height:100%; opacity:0; cursor:pointer; }
    .lock { position:absolute; top:-5px; right:-5px; width:20px; height:20px; padding:2px; border-radius:50%; background:var(--action) !important; color:#fff; }
    svg { display:block; width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2.4; }
    .problem, .fine { margin-top:8px; padding:7px 8px 7px 11px; border-radius:8px; font-size:13px; line-height:1.35; }
    .role + .role { margin:0; }
    .problem { display:flex; align-items:center; gap:8px; background:#a1132722; box-shadow:inset 3px 0 #b3203a; }
    .problem span { flex:1; }
    .problem button { padding:4px 12px; background:var(--action); color:#fff; }
    .roles ~ .fine { opacity:.75; padding-left:2px; }
    @media (prefers-reduced-motion:reduce) { .role label { transition:none; } }
</style>
