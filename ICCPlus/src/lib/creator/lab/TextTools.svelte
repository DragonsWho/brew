<!-- Above the words marked while writing on the page: how they look, when they are there, what they mean. -->
<svelte:document onselectionchange={look} />
<svelte:window onscrollcapture={() => { if (at) place(); }} onresize={() => { if (at) place(); }} onkeydowncapture={(e) => { if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); open = ''; editing = undefined; } }} />
<svelte:element this={'style'}>{allStyles().map((style) => styleCss(style, `.text-tools .look-${style.id}`)).join('\n')}</svelte:element>
{#if now && isByFinger && !isPanel}
    <div class="text-tools summon" role="presentation" onmousedown={keepFocus}><button aria-label="How the words look" onpointerdown={hold} onclick={summon}>Aa</button></div>
{/if}
{#if now && at && isPanel}
    <div bind:this={node} class="text-tools" class:docked={isByFinger} class:looks={open === 'color' || open === 'style'} role="toolbar" aria-label="Words" tabindex="-1" onmousedown={keepFocus} bind:clientWidth={width} bind:clientHeight={height} style:left="{left}px" style:top="{top}px" onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); open = ''; now?.node.focus(); } }}>
        {#if offered.length}
            <div class="offers">{#each offered as one (one.label)}<button onpointerdown={hold} onclick={() => complete(one)}>{one.label}</button>{/each}</div>
        {:else if part}
            <div class="line">
                <span class="when">{part.hasAttribute('data-not') ? 'Otherwise, not' : 'Only if'} <b>{rule && (sayCondition(rule) ?? rule.requireds.map(reqSentence).join(', ')) || 'nothing chosen yet'}</b></span>
                <button onpointerdown={hold} onclick={change}>Change</button>
                {#if part.hasAttribute('data-if') && !part.nextElementSibling?.matches(`[data-not="${ruleOf(part)}"]`)}<button onpointerdown={hold} title="Other words, there when this is not true" onclick={otherwise}>+ Otherwise</button>{/if}
                <button onpointerdown={hold} onclick={() => { unwrap(part!); part = undefined; }}>Always there</button>
            </div>
        {/if}
        {#if isMarked || tip || styled}
            <div class="line">
                {#if isMarked}
                    <button onpointerdown={hold} title="Bold: **words**" aria-label="Bold" aria-pressed={on.bold} onclick={() => run('bold')}><b>B</b></button>
                    <button onpointerdown={hold} title="Slanted: *words*" aria-label="Slanted" aria-pressed={on.italic} onclick={() => run('italic')}><i>I</i></button>
                    <button onpointerdown={hold} title="Underlined: __words__" aria-label="Underlined" aria-pressed={on.underline} onclick={() => run('underline')}><u>U</u></button>
                    <button onpointerdown={hold} aria-expanded={open === 'color'} onclick={() => toggle('color')}>Color</button>
                {/if}
                <button onpointerdown={hold} aria-expanded={open === 'style'} onclick={() => toggle('style')}>Style{styled ? `: ${styled.name}` : ''}</button>
                {#if isMarked && !part}<button onpointerdown={hold} title="These words are there only with some card, points and so on. Typed: {'{if Card: words | other words}'}" onclick={onlyIf}>Show if…</button>{/if}
                <button onpointerdown={hold} aria-expanded={open === 'hint'} title="An explanation under the mouse. Typed: {'{hint word: explanation}'}" onclick={() => toggle('hint')}>{tip ? 'Hint ✎' : 'Hint'}</button>
                {#if isMarked}<button onpointerdown={hold} title="Common words again" onclick={plain}>Plain</button>{/if}
                {#if isByFinger}<button class="away" aria-label="Close" onpointerdown={hold} onclick={() => { isAsked = false; open = ''; editing = undefined; }}>×</button>{/if}
            </div>
        {/if}
        {#if open === 'color'}
            <div class="line">{#each colors as color (color)}{@const isHard = contrast(color, behind) < 3}<button class="chip" class:hard={isHard} style:background={color} aria-label="Color {color}" title={isHard ? `${color}: hard to read here` : color} onpointerdown={hold} onclick={() => paint(color)}></button>{/each}
                <button class="chip any" title="Any color" aria-label="Any color" aria-expanded={isAny} onpointerdown={hold} onclick={() => isAny = !isAny}></button></div>
            {#if isAny}<ColorPick value={worn} label="Words" {hues} against={[behind]} onpick={tint} />{/if}
        {:else if open === 'hint'}
            <form class="line" onsubmit={(e) => { e.preventDefault(); explain(hint); }}><input class="wide" type="text" aria-label="Explanation" placeholder="What is it? The player sees this under the mouse" bind:value={hint} {@attach (el) => (el as HTMLInputElement).focus()} />
                <button>OK</button>{#if tip}<button type="button" onclick={() => explain('')}>Take it off</button>{/if}</form>
        {:else if open === 'style'}
            <div class="styles" style:--card={palette.card} style:--text={palette.text}>
                {#each allStyles() as style, i (style.id)}
                    <span class="one"><button class="name" aria-label={style.name} aria-pressed={styled?.id === style.id} onpointerdown={hold} onclick={() => dress(style)}><span class="look-{style.id}">{style.name}</span></button><code title="Type it like this">{style.mark ? `${style.mark}words${style.mark}` : `${i + 1}##words##`}</code><button class="edit" aria-label="Change {style.name}" title="Change it everywhere" onclick={() => editing = structuredClone($state.snapshot(style)) as TextStyle}>✎</button></span>
                {/each}
                <button class="new" onclick={() => editing = newStyle()}>+ New style</button>
            </div>
        {/if}
        {#if open === 'style' && editing}
            <div class="form">
                <label>Name <input type="text" bind:value={editing.name} /></label>
                <div class="line">
                    <button aria-pressed={!!editing.isBold} aria-label="Bold" onclick={() => editing!.isBold = !editing!.isBold}><b>B</b></button><button aria-pressed={!!editing.isItalic} aria-label="Slanted" onclick={() => editing!.isItalic = !editing!.isItalic}><i>I</i></button><button aria-pressed={!!editing.isCaps} aria-label="Capitals" onclick={() => editing!.isCaps = !editing!.isCaps}>AA</button>
                    {@render color('Words', 'color')}{@render color('Behind', 'back')}
                </div>
                {#if picking && editing[picking]}{@const field = picking}
                    {#key field}<ColorPick value={hexOf(editing[field])[0]} label={field === 'color' ? 'Words' : 'Behind'} {hues} against={[field === 'color' ? editing.back ? hexOf(editing.back)[0] : behind : hexOf(editing.color ?? wornBy)[0]]} onpick={(color) => editing![field] = color} />{/key}
                {/if}
                <label>Size <input type="range" min="60" max="260" step="5" value={editing.size ?? 100} oninput={(e) => editing!.size = e.currentTarget.valueAsNumber} /><output>{editing.size ?? 100}%</output></label>
                <label>Effect <select bind:value={() => editing!.effect ?? 'none', (effect) => editing!.effect = effect}>{#each EFFECTS as effect (effect)}<option value={effect}>{effect[0].toUpperCase() + effect.slice(1)}</option>{/each}</select></label>
                <label>Font <select bind:value={() => editing!.font ?? '', (font) => editing!.font = font || undefined}><option value="">As around it</option>{#each textFonts as font (font)}<option value={font}>{font}</option>{/each}</select></label>
                <svelte:element this={'style'}>{styleCss(editing, '.text-tools .try')}</svelte:element>
                <p style:background={palette.card} style:color={palette.text}><span class="try">{editing.name || 'Words'}</span></p>
                <div class="line"><button class="go" onclick={() => { const style = $state.snapshot(editing!) as TextStyle; editing = undefined; useStyle(style); open = ''; if (isMarked && styled?.id !== style.id) dress(style); }}>{isMarked ? 'Save and use' : 'Save'}</button><button onclick={() => editing = undefined}>Cancel</button></div>
            </div>
        {/if}
    </div>
{/if}

{#snippet color(label: string, field: 'color' | 'back')}
    <label class="tick"><input type="checkbox" checked={!!editing![field]} onchange={(e) => { const isOn = e.currentTarget.checked; editing![field] = isOn ? (field === 'back' ? '#ffe066' : '#ff5fa8') : undefined; picking = isOn ? field : ''; }} /> {label}</label>
    {#if editing![field]}<button class="chip" style:background={editing![field]} aria-label="{label}: color" aria-expanded={picking === field} onclick={() => picking = picking === field ? '' : field}></button>{/if}
{/snippet}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { RULE, ruleOf } from '$core/store/text/living';
    import { contrast, hexOf } from '$lib/store/editor/color';
    import { headOf, huesOf, readPalette, recipe } from '$lib/store/editor/palette';
    import { textFonts } from '$lib/store/editor/state.svelte';
    import { newRule, offers, sayCondition, type Offer } from '$lib/store/editor/text-marks';
    import { allStyles, classOf, EFFECTS, newStyle, styleCss, styleOf, useStyle, type TextStyle } from '$lib/store/editor/text-styles';
    import ColorPick from './ColorPick.svelte';
    import { isTouch, keepFocus } from './phone.svelte';
    import { reqSentence } from './req-sentence';
    import { askWhen, writing } from './writing.svelte';

    let node = $state<HTMLElement>();
    let at = $state.raw<DOMRect>(), width = $state(0), height = $state(0);
    let range: Range | undefined;
    let isMarked = $state(false), open = $state<'' | 'color' | 'style' | 'hint'>(''), hint = $state('');
    let part = $state.raw<Element>(), tip = $state.raw<Element>(), dressed = $state.raw<Element>();
    let on = $state.raw<Record<string, boolean>>({});
    let editing = $state<TextStyle>(), offered = $state.raw<Offer[]>([]);
    // Under a finger the tools wait for a tap on Aa: most often one only wants to write. Words offered while typing come by themselves.
    const isByFinger = isTouch();
    let isAsked = $state(false);
    const isPanel = $derived(!!at && (!isByFinger || isAsked || !!offered.length));
    const now = $derived(writing.now), rule = $derived(now?.item.textRules?.find((one) => one.id === ruleOf(part!)));
    const styled = $derived(dressed && styleOf(dressed));
    const palette = $derived(readPalette(app.styling));
    const colors = $derived.by(() => { const { title, text, accent } = palette; return [...new Set([title, text, accent, '#e5484d', '#f2811d', '#f5c542', '#46a758', '#3e9bff', '#9a6bff', '#ff5fa8', '#ffffff', '#111318'])]; });
    // What the words stand on: a heading or a card.
    const isHeading = $derived(!!now && 'objects' in now.item), hues = $derived(huesOf(recipe()));
    const behind = $derived(isHeading ? headOf(palette, app.styling) : palette.card), wornBy = $derived(isHeading ? palette.rowTitle ?? palette.title : palette.text);
    let isAny = $state(false), worn = $state('#000000'), picking = $state<'' | 'color' | 'back'>('');
    $effect(() => { if (open !== 'color') isAny = false; if (!editing) picking = ''; });
    // Above the words, or below when an open list would not fit there: the bar does not jump when one opens.
    const ROOM = 330;
    const left = $derived(at ? Math.max(8, Math.min(innerWidth - width - 8, at.left - 14)) : 0);
    const top = $derived(!at ? 0 : at.top > Math.max(ROOM, height + 20) ? at.top - height - 12 : Math.min(innerHeight - height - 8, at.bottom + 12));

    const hold = (e: PointerEvent) => e.preventDefault(); // the words stay marked
    function look() {
        if (!now) { at = undefined; open = ''; editing = undefined; return; }
        const selection = getSelection();
        // The focus in a field of the tools: the words are still those marked before.
        if (node?.contains(document.activeElement) || !selection?.rangeCount) return;
        const next = selection.getRangeAt(0);
        if (!now.node.contains(next.commonAncestorContainer)) return;
        range = next.cloneRange();
        isMarked = !range.collapsed && !!range.toString().trim();
        const from = range.startContainer, holder = range.commonAncestorContainer, around = (selector: string) => {
            const el = (holder instanceof Element ? holder : holder.parentElement)?.closest(selector) ?? (from.nodeType === 1 && range!.endOffset - range!.startOffset === 1 && (from as Element).childNodes[range!.startOffset] instanceof Element ? ((from as Element).childNodes[range!.startOffset] as Element).matches(selector) ? (from as Element).childNodes[range!.startOffset] as Element : undefined : undefined);
            return el && now!.node.contains(el) && el !== now!.node ? el : undefined;
        };
        part = around(RULE);
        tip = around('[data-tip]');
        dressed = around('[class*="t-"]');
        offered = range.collapsed && from.nodeType === 3 ? offers(from.textContent!.slice(0, range.startOffset), ': ') : [];
        if (!offered.length && !isMarked && !part && !tip && !(dressed && styleOf(dressed))) { at = undefined; open = ''; editing = undefined; return; }
        on = Object.fromEntries(['bold', 'italic', 'underline'].map((name) => [name, document.queryCommandState(name)]));
        place();
    }
    /** With words marked at them, else outside the text: what is being written stays in sight. */
    function place() {
        if (!now || !range) return;
        const box = range.getBoundingClientRect();
        at = isMarked && (box.width || box.height) ? box : now.node.getBoundingClientRect();
    }
    $effect(() => { if (!now) { isAsked = false; look(); } });
    function summon() {
        const selection = getSelection()!;
        if (selection.isCollapsed) { selection.modify('move', 'backward', 'word'); selection.modify('extend', 'forward', 'word'); }
        isAsked = true;
        look();
    }

    function toggle(what: typeof open) {
        open = open === what ? '' : what;
        editing = undefined;
        if (open === 'color') { const el = range?.startContainer; worn = hexOf(getComputedStyle((el instanceof Element ? el : el?.parentElement) ?? now!.node).color)[0]; }
        if (open === 'hint') hint = tip?.getAttribute('data-tip') ?? '';
    }
    /** Back to the words, as they were marked. */
    function back(over?: Node) {
        if (!now || !range) return;
        now.node.focus({ preventScroll: true });
        const selection = getSelection()!;
        if (over) range.selectNodeContents(over);
        selection.removeAllRanges();
        selection.addRange(range);
        now.write();
        look();
    }
    function complete({ insert, cut }: Offer) {
        const selection = getSelection()!;
        for (let i = 0; i < cut; i++) selection.modify('extend', 'backward', 'character');
        document.execCommand('insertText', false, insert);
    }
    function run(command: string, value?: string) {
        back();
        document.execCommand('styleWithCSS', false, String(command === 'foreColor'));
        document.execCommand(command, false, value);
        now?.write();
        look();
    }
    function paint(color: string) {
        run('foreColor', color);
        open = '';
    }
    /** While the color is still being looked for: the words show each one, the focus stays in the picker. */
    function tint(color: string) {
        const at = document.activeElement as HTMLElement | null;
        worn = color;
        run('foreColor', color);
        if (at && node?.contains(at)) at.focus({ preventScroll: true });
    }
    function wrap(set: (el: HTMLElement) => void) {
        const el = document.createElement('span');
        set(el);
        el.append(range!.extractContents());
        range!.insertNode(el);
        for (const empty of now!.node.querySelectorAll('span, b, i, u, font')) if (!empty.textContent && !empty.querySelector('img, br')) empty.remove(); // left by the cut
        return el;
    }
    function unwrap(el: Element) {
        const all = [...el.childNodes];
        el.replaceWith(...all);
        if (all.length) { range!.setStartBefore(all[0]); range!.setEndAfter(all.at(-1)!); }
        back();
    }
    function dress(style: TextStyle) {
        if (styled?.id === style.id) return unwrap(dressed!);
        useStyle(style);
        if (dressed && styled) { dressed.className = classOf(style); back(dressed); }
        else back(wrap((el) => { el.className = classOf(style); }));
        open = '';
    }
    function explain(text: string) {
        open = '';
        if (!text.trim()) { if (tip) unwrap(tip); return; }
        if (tip) { tip.setAttribute('data-tip', text.trim()); back(); }
        else back(wrap((el) => el.setAttribute('data-tip', text.trim())));
    }
    function plain() {
        run('removeFormat');
        if (!now || !range) return;
        for (const el of now.node.querySelectorAll('span, font')) if (range.intersectsNode(el) && !el.matches(RULE) && range.toString().includes(el.textContent ?? '')) el.replaceWith(...el.childNodes);
        now.write();
        look();
    }
    // The condition is chosen in the common panel, by clicking cards: the writing ends for that.
    function onlyIf() {
        const { item, finish, node: field } = now!, rule = newRule(item, {});
        // All of a styled part: the condition goes around the style, not into it.
        for (let el = range!.commonAncestorContainer as Node | null; el && el !== field; el = el.parentNode) if (el instanceof Element && el.textContent === range!.toString()) { range!.setStartBefore(el); range!.setEndAfter(el); }
        wrap((el) => el.setAttribute('data-if', rule.id));
        askWhen(item, rule);
        finish();
    }
    function change() {
        const { item, finish } = now!, it = rule;
        if (it) askWhen(item, it);
        finish();
    }
    function otherwise() {
        const el = document.createElement('span');
        el.setAttribute('data-not', ruleOf(part!));
        el.textContent = 'otherwise this';
        part!.after(el);
        back(el);
    }
</script>

<style>
    /* The blue of a selection hides the color that is being chosen. */
    :global(body:has(.text-tools.looks) .in-place::selection), :global(body:has(.text-tools.looks) .in-place *::selection) { color:currentColor; background:#80808038; }
    .text-tools { position:fixed; z-index:70; box-sizing:border-box; max-width:min(460px, calc(100vw - 16px)); padding:4px; border:1px solid #80838b66; border-radius:11px; background:var(--panel, #d5d6da); color:var(--ink, #202127); box-shadow:0 6px 24px #0007; font:14px/1.4 system-ui; text-align:left; }
    .summon { right:10px; bottom:calc(var(--under, 0px) + 10px); padding:0; border-radius:22px; }
    .summon button { width:44px; height:44px; font-weight:600; font-size:17px; }
    .docked { left:6px !important; right:6px; top:auto !important; bottom:calc(var(--under, 0px) + 6px); max-width:none; max-height:calc(var(--seen, 100dvh) * .55); overflow:auto; }
    .docked button:not(.chip) { height:40px; }
    .away { margin-left:auto; font-size:20px; }
    .line { display:flex; flex-wrap:wrap; align-items:center; gap:2px; }
    .line + .line, .styles, .form { margin-top:4px; padding-top:4px; border-top:1px solid #8884; }
    button { min-width:30px; height:30px; padding:0 9px; border:0; border-radius:7px; background:none; color:inherit; font:inherit; white-space:nowrap; }
    button:hover { background:#85889438; }
    [aria-expanded=true], [aria-pressed=true] { background:#8586; }
    .offers { display:grid; }
    .offers button { text-align:left; }
    .when { flex:1; padding:3px 8px; min-width:120px; }
    .chip { width:26px; min-width:26px; height:26px; margin:2px; padding:0; border-radius:50%; box-shadow:inset 0 0 0 1px #8889; }
    .chip.any { background:conic-gradient(red, yellow, lime, aqua, blue, magenta, red); }
    /* Hard to read on what the words stand on. */
    .hard { position:relative; opacity:.6; }
    .hard::after { content:''; position:absolute; left:3px; right:3px; top:calc(50% - 1px); height:2px; rotate:-45deg; background:#fff; box-shadow:0 0 0 .5px #000; }
    input, select { height:30px; padding:0 8px; border:0; border-radius:7px; background:var(--input, #fff8); color:inherit; font:inherit; }
    .wide { flex:1; min-width:290px; }
    .styles { display:grid; grid-template-columns:1fr 1fr; gap:2px 8px; max-height:270px; overflow:auto; }
    .one { display:flex; align-items:center; min-width:0; }
    .name { flex:1; display:grid; place-items:center start; height:36px; overflow:hidden; background:var(--card); color:var(--text); font-size:14px; }
    .name:hover { background:var(--card); box-shadow:0 0 0 2px var(--action); }
    .name :global(.look-secret) { filter:blur(.07em) !important; }
    code { padding:0 4px; background:none; color:inherit; font-size:11.5px; opacity:.75; }
    .edit { min-width:24px; padding:0 5px; }
    .new { grid-column:1 / -1; background:#8882; }
    .form { display:grid; gap:6px; padding:8px; }
    .form label { display:flex; align-items:center; gap:8px; }
    .form label > :is(input[type=text], input[type=range], select) { flex:1; min-width:0; }
    .form p { margin:4px 0; padding:8px; border-radius:7px; text-align:center; font-size:17px; }
    .form input[type=checkbox] { height:auto; }
    .tick { margin-left:8px; }
    .go { background:var(--action, #454955); color:#fff; }
    .go:hover { background:var(--action, #454955); filter:brightness(1.15); }
</style>
