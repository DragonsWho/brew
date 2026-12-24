<!-- One color, chosen among those that go with the palette: the field shows only its hues, each large. Where a text could not be read
     it is hatched – a hint, not a wall. "All colors" shows the whole circle of hues in the same way. -->
<div class="pick" role="group" aria-label={t(label)}>
    <div class="field" bind:this={field} bind:clientWidth={width} role="slider" aria-label="{t(label)}: color" aria-valuenow={Math.round(tone[0] * 100)} tabindex="0"
        onpointerdown={(e) => { if (e.button) return; e.preventDefault(); field.focus({ preventScroll: true }); field.setPointerCapture(e.pointerId); held = true; point(e); }} onpointermove={(e) => { if (held) point(e); }}
        onpointerup={() => held = false} onpointercancel={() => held = false} onkeydown={step}>
        <canvas bind:this={canvas}></canvas>
        <i style:left={spot.x + 'px'} style:top={spot.y + 'px'} style:background={value}></i>
    </div>
    <div class="tools">
        <div class="which" role="group" aria-label="Which colors">
            <button aria-pressed={!isAll} title="Only what goes with the palette" onclick={() => isAll = false}>Fitting</button>
            <button aria-pressed={isAll} onclick={() => isAll = true}>All colors</button>
        </div>
        <label>Pale <input type="range" aria-label="{t(label)}: strength" min="0" max={LOUDEST} step=".005" value={tone[1]} oninput={(e) => give([tone[0], e.currentTarget.valueAsNumber, tone[2]])} /> strong</label>
    </div>
    <div class="tools">
        <input class="hex" aria-label="{t(label)}: code" value={value} onchange={(e) => { const hex = '#' + e.currentTarget.value.trim().replace('#', '').toLowerCase(); if (/^#[0-9a-f]{6}$/.test(hex)) onpick(hex); else e.currentTarget.value = value; }} />
        {#if 'EyeDropper' in window}<button class="drop" title="Take a color from anywhere on the screen" aria-label="{t(label)}: take from the screen" onclick={drop}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L14.500 6.500l3 3L8 19zM13 5l6 6M16 8l3-3a2 2 0 0 0-3-3l-3 3"/></svg></button>{/if}
        {#if worst < least}<span class="warn">{against?.length ? 'Hard to read' : ''}</span>{/if}
    </div>
</div>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { contrast, hexFrom, lchOf, type Lch } from '$lib/store/editor/color';

    let { value, label, hues, against, least = 4.5, onpick }: {
        value: string; label: string; /** Of the palette, the main one first. */ hues: number[];
        /** What this color has to differ from: the texts on it, or what is behind it. */ against?: string[]; least?: number; onpick: (hex: string) => void;
    } = $props();
    const HEIGHT = 150, LOUDEST = .26, NEAR = 15, LIGHT = .985, DARK = .1;
    let field: HTMLElement, canvas: HTMLCanvasElement;
    let width = $state(280);
    let held = false;

    // A grey hex has no hue and a pale one a rough one: what was pointed at is kept while the color is still ours.
    let given = $state.raw<{ hex: string; tone: Lch }>();
    const tone = $derived(given?.hex === value ? given.tone : lchOf(value));
    const apart = (a: number, b: number) => (a - b + 540) % 360 - 180;
    // Bands: the hues of the palette without twins, and a narrow grey one.
    const bands = $derived(hues.filter((hue, i) => !hues.slice(0, i).some((other) => Math.abs(apart(hue, other)) < 12)));
    const greyFrom = $derived(isWide() ? 1 : bands.length * 5 / (bands.length * 5 + 1));
    const isGrey = $derived(tone[1] < .012);
    const isFitting = (hue: number) => bands.some((band) => Math.abs(apart(hue, band)) <= NEAR + 3);
    // svelte-ignore state_referenced_locally
    let isAll = $state(!isGrey && !isFitting(tone[2]));
    function isWide() { return isAll; }

    /** Hue at a place across the field; none on the grey band. */
    function hueAt(x: number) {
        if (isAll) return x * 360;
        if (x >= greyFrom) return undefined;
        const at = x / greyFrom * bands.length, i = Math.min(bands.length - 1, Math.floor(at));
        return bands[i] + (at - i - .5) * 2 * NEAR;
    }
    const lightAt = (y: number) => LIGHT + (DARK - LIGHT) * y;
    const spot = $derived.by(() => {
        const y = Math.min(1, Math.max(0, (tone[0] - LIGHT) / (DARK - LIGHT))) * HEIGHT;
        if (isAll) return { x: (tone[2] + 360) % 360 / 360 * width, y };
        if (isGrey) return { x: (1 + greyFrom) / 2 * width, y };
        const i = bands.reduce((best, band, k) => Math.abs(apart(tone[2], band)) < Math.abs(apart(tone[2], bands[best])) ? k : best, 0);
        const off = Math.min(1, Math.max(-1, apart(tone[2], bands[i]) / NEAR));
        return { x: (i + .5 + off / 2) / bands.length * greyFrom * width, y };
    });
    const worst = $derived(against?.length ? Math.min(...against.map((other) => contrast(value, other))) : 21);

    function give(next: Lch) {
        const hex = hexFrom(next);
        given = { hex, tone: next };
        onpick(hex);
    }
    function point(e: PointerEvent) {
        const box = field.getBoundingClientRect();
        const x = Math.min(.999, Math.max(0, (e.clientX - box.left) / box.width)), y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
        const hue = hueAt(x);
        // From a grey into a hue: with a strength that can be seen.
        give([lightAt(y), hue === undefined ? 0 : tone[1] < .012 ? .09 : tone[1], hue === undefined ? tone[2] : (hue + 360) % 360]);
    }
    function step(e: KeyboardEvent) {
        const [turn, up] = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, .02], ArrowDown: [0, -.02] }[e.key] ?? [];
        if (turn === undefined) return;
        e.preventDefault();
        give([Math.min(1, Math.max(0, tone[0] + up!)), tone[1], (tone[2] + turn + 360) % 360]);
    }
    async function drop() {
        try { onpick((await new (window as any).EyeDropper().open()).sRGBHex); } catch { /* closed without a choice */ }
    }

    // Drawn small and stretched; the hatching over it in full size.
    $effect(() => {
        const ctx = canvas.getContext('2d')!, across = isAll ? 60 : bands.length * 10 + 2, down = 30;
        const strength = isGrey ? .09 : tone[1];
        const small = Object.assign(document.createElement('canvas'), { width: across, height: down }), pen = small.getContext('2d')!;
        const hard: [number, number][] = [];
        for (let x = 0; x < across; x++) for (let y = 0; y < down; y++) {
            const hue = isAll || x < bands.length * 10 ? hueAt(isAll ? (x + .5) / across : (x + .5) / (bands.length * 10) * greyFrom) : undefined;
            const color = hexFrom([lightAt((y + .5) / down), hue === undefined ? 0 : strength, hue ?? 0]);
            pen.fillStyle = color;
            pen.fillRect(x, y, 1, 1);
            if (against?.some((other) => contrast(color, other) < least)) hard.push([x, y]);
        }
        const left = (x: number) => isAll ? x / across * width : x <= bands.length * 10 ? x / (bands.length * 10) * greyFrom * width : width;
        Object.assign(canvas, { width, height: HEIGHT }); // clears it too
        ctx.imageSmoothingEnabled = true;
        const parts = isAll ? [[0, across]] : [...bands.map((_, i) => [i * 10, 10]), [bands.length * 10, 2]];
        for (const [from, count] of parts) {
            const x = left(from), end = from + count >= across ? width : left(from + count);
            ctx.drawImage(small, from + .5, .5, count - 1, down - 1, x, 0, end - x, HEIGHT);
        }
        if (!hard.length) return;
        ctx.save();
        ctx.beginPath();
        for (const [x, y] of hard) ctx.rect(Math.floor(left(x)), Math.floor(y / down * HEIGHT), Math.ceil(x + 1 >= across ? width - left(x) : left(x + 1) - left(x)) + 1, Math.ceil(HEIGHT / down) + 1);
        ctx.clip();
        ctx.fillStyle = '#80808a59';
        ctx.fillRect(0, 0, width, HEIGHT);
        for (const [color, shift] of [['#0005', 0], ['#fff5', 1.5]] as const) {
            ctx.strokeStyle = color;
            ctx.beginPath();
            for (let x = -HEIGHT; x < width; x += 9) {
                ctx.moveTo(x + shift, HEIGHT);
                ctx.lineTo(x + HEIGHT + shift, 0);
            }
            ctx.stroke();
        }
        ctx.restore();
    });
</script>

<style>
    .pick { padding:10px; margin:8px 0; border-radius:10px; background:#8588941f; }
    .field { position:relative; height:150px; border-radius:8px; overflow:hidden; cursor:crosshair; touch-action:none; }
    .field:focus-visible { outline:2px solid var(--ink); outline-offset:2px; }
    canvas { display:block; width:100%; height:150px; }
    i { position:absolute; width:18px; height:18px; translate:-50% -50%; border-radius:50%; border:3px solid #fff; box-shadow:0 0 0 1px #000a, 0 1px 5px #0008; pointer-events:none; }
    .tools { display:flex; align-items:center; gap:8px; margin-top:8px; font-size:12px; }
    .which { display:flex; padding:2px; border-radius:8px; background:#85889433; }
    button { padding:4px 8px; border:0; border-radius:6px; background:transparent; color:inherit; font:inherit; white-space:nowrap; }
    button:hover { background:#85889438; }
    .which [aria-pressed=true] { background:var(--action); color:#fff; }
    label { flex:1; min-width:0; display:flex; align-items:center; gap:5px; }
    label input { flex:1; min-width:0; width:20px; accent-color:var(--action); }
    .hex { width:86px; height:28px; padding:0 8px; border:0; border-radius:6px; background:var(--input); color:inherit; font:13px ui-monospace, monospace; }
    .drop { padding:4px; }
    svg { display:block; width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linejoin:round; }
    .warn { color:#a11327; font-size:13px; }
    :global(.studio-dark) .warn { color:#ff8f9b; }
</style>
