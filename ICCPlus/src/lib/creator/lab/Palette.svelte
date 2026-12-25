<!-- The colors of the whole game: a wheel with the hues, how loud, who wears which; eight roles that can be changed by hand. How it was
     made is kept in the project (app.editorPalette), so the panel opens as it was left. -->
<div class="top">
    <div class="wheel" bind:this={wheel} role="slider" aria-label="Main color" aria-valuenow={Math.round(hue)} aria-valuemin={0} aria-valuemax={360} tabindex="0"
        onpointerdown={take} onpointermove={(e) => { if (held !== undefined) spin(e); }} onpointerup={() => held = undefined} onpointercancel={() => held = undefined}
        onkeydown={(e) => { const turn = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (turn) { e.preventDefault(); aimAt(chroma, hue + turn); } }}>
        {#each [...how.turns.map((turn, i) => [turn, i + 1]), [0, 0]] as [turn, i] (i)}
            {@const a = (hue + turn - 90) * Math.PI / 180}
            <i class:main={i === 0} title={i ? 'Drag it to a hue of your own' : undefined} style:left={50 + Math.cos(a) * reach + '%'} style:top={50 + Math.sin(a) * reach + '%'} style:background={hexFrom([.68, Math.max(chroma, .03), hue + turn])}></i>
        {/each}
    </div>
    <div class="side">
        <div class="tone" role="group" aria-label="Background">
            <button aria-pressed={!how.isDark} onclick={() => make({ isDark: false })}>Light</button>
            <button aria-pressed={how.isDark} onclick={() => make({ isDark: true })}>Dark</button>
        </div>
        <label class="rich">Pale – strong <input type="range" aria-label="Strength" min="0" max="1.6" step=".05" value={how.strength} oninput={(e) => make({ strength: e.currentTarget.valueAsNumber })} /></label>
        <button class="deal" title="Page, cards and what is taken change hues with each other" disabled={!how.turns.length} onclick={() => make({ order: (how.order + 1) % (how.turns.length + 1) })}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11l-3-3M20 17H9l3 3" stroke-linecap="round" stroke-linejoin="round"/></svg>Swap colors</button>
    </div>
</div>
<div class="harmonies" role="group" aria-label="Harmony">
    {#each HARMONIES as { name, hint, turns } (name)}
        <button title={t(hint)} aria-pressed={isMade && String(how.turns) === String(turns)} onclick={() => make({ turns: [...turns], order: 0 })}>
            <span>{#each [0, ...turns] as turn (turn)}<i style:background={hexFrom([.68, Math.max(chroma, .03), hue + turn])}></i>{/each}</span>{t(name)}
        </button>
    {/each}
</div>
<div class="moods" role="group" aria-label="Mood">
    {#each MOODS as { name, hint } (name)}
        {@const p = makePalette({ ...how, mood: name })}
        <button title={t(hint)} aria-pressed={isMade && how.mood === name} onclick={() => make({ mood: name })}>
            <span style:background={p.page}><b style="background:{p.card}; color:{p.title}">Aa</b><b style="background:{p.taken}"></b></span>{t(name)}
        </button>
    {/each}
</div>
{#if isMade}<p class="hint">{t(MOODS.find((x) => x.name === how.mood)?.hint ?? '')}</p>{/if}
<div class="roles">
    {#each ROLES as role (role)}
        <div class="role">
            <button class="chip" style:background={now[role]} title="Change by hand" aria-label={t(ROLE_NAMES[role])} aria-expanded={open === role} onclick={() => open = open === role ? undefined : role}></button>
            {#if how.kept[role]}<button class="lock" title="Stays while you try others. Click to let it follow again" aria-label="{t(ROLE_NAMES[role])}: let it follow" onclick={() => { const { [role]: _, ...kept } = how.kept; make({ kept }); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg></button>{/if}
            <span>{t(ROLE_NAMES[role])}</span>
        </div>
    {/each}
</div>
{#if open}
    {@const role = open}
    {#key role}
        <ColorPick value={now[role]} label={t(ROLE_NAMES[role])} hues={huesOf(how)} least={role === 'text' ? 4.5 : 3}
            against={ON[role]?.filter((x) => how.kept[x]).map((x) => now[x]) ?? (BEHIND[role] && [now[BEHIND[role]]])} onpick={(hex) => keep({ [role]: hex })} />
    {/key}
{/if}
{#each problems(now) as { text, fix } (text)}
    <div class="problem"><span>{text}</span><button onclick={() => keep(fix)}>Fix</button></div>
{:else}
    <div class="fine"><Icon name="check" /> Everything can be read</div>
{/each}

<h4>Cards</h4>
{#each SHAPES as { label, max, read, values } (label)}
    <label class="shape"><span>{t(label)}</span><input type="range" aria-label={t(label)} min="0" {max} value={read()} oninput={(e) => paintOver('all', {}, values(e.currentTarget.valueAsNumber))} /><output>{read() || '–'}</output></label>
{/each}

<h4>Fonts</h4>
<Fonts />

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { hexFrom, lchOf } from '$lib/store/editor/color';
    import { paintOver, type Values } from '$lib/store/editor/paint.svelte';
    import { BEHIND, HARMONIES, huesOf, makePalette, MOODS, ON, problems, readPalette, recipe, ROLE_NAMES, ROLES, wearPalette, withKept, type Palette, type Recipe, type Role } from '$lib/store/editor/palette';
    import ColorPick from './ColorPick.svelte';
    import Fonts from './Fonts.svelte';

    const now = $derived(readPalette(app.styling));
    const how = $derived(recipe());
    const isMade = $derived(!!app.editorPalette);
    let open = $state<Role>();
    let wheel: HTMLElement;
    /** Which point is dragged: 0 the main one. */
    let held: number | undefined;
    let waiting = 0;

    // Where the main point was put, not as the screen can show it; a grey has no hue at all.
    let aimed = $state.raw<{ main: string; chroma: number; hue: number }>();
    const [chroma, hue] = $derived.by(() => {
        const [, c, h] = lchOf(how.main);
        return aimed?.main === how.main ? [aimed.chroma, aimed.hue] : [c, h];
    });
    const LARGEST = .2;
    const reach = $derived(Math.min(1, chroma / LARGEST) * 41);

    function make(change: Partial<Recipe>) {
        const next = { ...$state.snapshot(how), ...change };
        wearPalette(withKept(makePalette(next), next.kept), next);
    }
    /** Colors set by hand; they stay while others are tried. */
    function keep(colors: Partial<Palette>) {
        const next = $state.snapshot(how), kept = { ...next.kept, ...colors };
        // Before anything was made here the colors of the game are the author's: only this one changes, and what stands on it.
        wearPalette(withKept(isMade ? makePalette(next) : colors.title ? { ...now, rowTitle: undefined } : now, kept), { ...next, kept });
    }

    const angle = (e: PointerEvent) => {
        const { left, top, width } = wheel.getBoundingClientRect();
        const x = (e.clientX - left) / width - .5, y = (e.clientY - top) / width - .5;
        return { chroma: Math.min(1, Math.hypot(x, y) / .41) * LARGEST, hue: (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360 };
    };
    function take(e: PointerEvent) {
        if (e.button) return;
        e.preventDefault();
        wheel.focus({ preventScroll: true });
        wheel.setPointerCapture(e.pointerId);
        // A point close to the pointer, else the main one comes here.
        const { left, top, width } = wheel.getBoundingClientRect();
        const away = [0, ...how.turns].map((turn) => { const a = (hue + turn - 90) * Math.PI / 180; return Math.hypot(e.clientX - left - width * (.5 + Math.cos(a) * reach / 100), e.clientY - top - width * (.5 + Math.sin(a) * reach / 100)); });
        const nearest = away.indexOf(Math.min(...away));
        held = away[nearest] < 14 ? nearest : 0;
        if (away[nearest] >= 14) spin(e);
    }
    function spin(e: PointerEvent) {
        const to = angle(e);
        // A long game takes a while to repaint: once a frame is enough.
        cancelAnimationFrame(waiting);
        waiting = requestAnimationFrame(() => {
            if (held) make({ turns: how.turns.map((turn, i) => i + 1 === held ? Math.round(to.hue - hue + 360) % 360 : turn) });
            else aimAt(to.chroma, to.hue);
        });
    }
    function aimAt(c: number, h: number) {
        const l = lchOf(how.main)[0], main = hexFrom([l < .4 || l > .85 ? .66 : l, c, h]);
        aimed = { main, chroma: c, hue: (h + 360) % 360 };
        make({ main });
    }

    const corners = (n: number) => Object.fromEntries(['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => [`objectBorderRadius${corner}`, n]));
    const SHAPES: { label: string; max: number; read: () => number; values: (n: number) => Values }[] = [
        { label: 'Border', max: 12, read: () => app.styling.objectBorderIsOn ? Number(app.styling.objectBorderWidth) || 0 : 0, values: (n) => ({ objectBorderIsOn: n > 0, ...(n ? { objectBorderWidth: n } : {}), ...(!app.styling.objectBorderStyle || app.styling.objectBorderStyle === 'none' ? { objectBorderStyle: 'solid' } : {}) }) },
        { label: 'Corners', max: 50, read: () => Number(app.styling.objectBorderRadiusTopLeft) || 0, values: (n) => ({ objectBorderRadiusIsPixels: true, ...corners(n) }) },
        { label: 'Shadow', max: 40, read: () => app.styling.objectDropShadowIsOn ? Number(app.styling.objectDropShadowBlur) || 0 : 0, values: (n) => ({ objectDropShadowIsOn: n > 0, objectUseBoxShadowIsOn: true, objectDropShadowBlur: n, ...(app.styling.objectDropShadowIsOn ? {} : { objectDropShadowColor: '#00000066', objectDropShadowV: 3 }) }) },
    ];
</script>

<style>
    .top { display:flex; gap:16px; align-items:center; }
    .wheel { position:relative; flex:none; width:148px; height:148px; border-radius:50%; cursor:crosshair; touch-action:none; box-shadow:0 1px 5px #0004;
        background:radial-gradient(circle, oklch(.72 0 0) 0%, #0000 72%), conic-gradient(oklch(.72 .17 0), oklch(.72 .17 30), oklch(.72 .17 60), oklch(.72 .17 90), oklch(.72 .17 120), oklch(.72 .17 150), oklch(.72 .17 180), oklch(.72 .17 210), oklch(.72 .17 240), oklch(.72 .17 270), oklch(.72 .17 300), oklch(.72 .17 330), oklch(.72 .17 360)); }
    .wheel i { position:absolute; width:17px; height:17px; translate:-50% -50%; border-radius:50%; border:2px solid #fff; box-shadow:0 0 0 1px #0007; cursor:grab; }
    .wheel .main { width:24px; height:24px; border-width:3px; }
    .side { flex:1; display:grid; gap:9px; min-width:0; }
    button { color:inherit; background:transparent; border:0; border-radius:7px; font:inherit; }
    button:hover:not(:disabled) { background:#85889438; }
    button:disabled { opacity:.4; }
    .tone { display:flex; padding:3px; border-radius:9px; background:#85889433; }
    .tone button { flex:1; padding:4px 0; }
    .tone [aria-pressed=true] { background:var(--action); color:#fff; }
    .rich { font-size:13px; }
    .rich input { display:block; width:100%; accent-color:var(--action); }
    .deal { display:flex; align-items:center; justify-content:center; gap:7px; padding:5px 0; background:var(--input); font-size:13px; }
    .harmonies { display:grid; grid-template-columns:repeat(6, 1fr); gap:4px; margin-top:14px; }
    .harmonies button { padding:7px 0 5px; background:var(--input); font-size:11px; }
    .harmonies [aria-pressed=true], .moods [aria-pressed=true] { box-shadow:0 0 0 2px var(--action); }
    .harmonies span { display:flex; justify-content:center; margin-bottom:3px; }
    .harmonies i { width:13px; height:13px; border-radius:50%; margin:0 -2px; box-shadow:0 0 0 1px var(--input); }
    .moods { display:grid; grid-template-columns:repeat(5, 1fr); gap:6px; margin-top:8px; }
    .moods button { padding:3px 3px 5px; background:var(--input); font-size:11px; }
    .moods span { display:flex; gap:3px; padding:8px 5px; margin-bottom:4px; border-radius:5px; }
    .moods b { flex:1; height:22px; border-radius:3px; font:12px/22px Georgia, serif; }
    .hint { min-height:36px; margin:9px 0 6px; font-size:13px; line-height:1.4; opacity:.85; }
    .roles { display:grid; grid-template-columns:repeat(4, 1fr); gap:10px 8px; }
    .role { position:relative; text-align:center; font-size:12px; }
    .chip { display:block; width:100%; height:38px; border-radius:9px; box-shadow:inset 0 0 0 1px #8889, 0 1px 3px #0003; transition:transform .12s; }
    .chip:hover { transform:translateY(-2px); }
    .chip[aria-expanded=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .lock { position:absolute; top:-5px; right:-5px; width:20px; height:20px; padding:2px; border-radius:50%; background:var(--action) !important; color:#fff; }
    svg { display:block; width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2.4; }
    .problem, .fine { margin-top:8px; padding:7px 8px 7px 11px; border-radius:8px; font-size:13px; line-height:1.35; }
    .problem { display:flex; align-items:center; gap:8px; background:#a1132722; box-shadow:inset 3px 0 #b3203a; }
    .problem span { flex:1; }
    .problem button { padding:4px 12px; background:var(--action); color:#fff; }
    .fine { opacity:.75; padding-left:2px; }
    h4 { margin:16px 0 4px; font:600 14px system-ui; }
    .shape { display:grid; grid-template-columns:62px 1fr 28px; align-items:center; gap:8px; padding:4px 0; }
    .shape input { min-width:0; accent-color:var(--action); }
    output { text-align:right; }
    @media (prefers-reduced-motion:reduce) { .chip { transition:none; } }
</style>
