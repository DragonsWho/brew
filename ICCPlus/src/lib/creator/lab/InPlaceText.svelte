<!-- The title or the text of a card or a row, written where the player reads it. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<span bind:this={node} class="in-place-text" class:in-place={canEdit} class:tight={canEdit && !hasBlocks} class:light-text={isLight} class:ghost={(isGhost && !isMeant || isOffered) && isOn} class:offered={isOffered} contenteditable={isWriting} role={isWriting ? 'textbox' : undefined}
    data-prop={prop === 'title' ? 'title' : 'text'} aria-label={'objects' in item ? prop === 'title' ? 'Heading title' : 'Heading text' : prop === 'title' ? 'Choice title' : 'Choice text'} data-hint={'objects' in item ? prop === 'title' ? 'Row title' : 'Row text' : prop === 'title' ? 'Choice title' : 'Choice text'}
    title={!isOn || isWriting ? undefined : canEdit ? 'Double-click to write' : 'This text has HTML of its own: open the card for editing'}
    onclick={() => { if (canEdit && !item[prop] && (isOffered || !isTouch())) { start(); if (isOffered) cardEdit.open = rowEdit.open = undefined; } }} ondblclick={start} oninput={write} onblur={(e) => { if (!inTools(e.relatedTarget)) finish(); }} onkeydown={key} onpaste={paste} oncopy={copy} oncut={copy}></span>
<svelte:window onpointerdowncapture={isWriting ? outside : undefined} />

<script lang="ts">
    import type { Choice, Row } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import { clean } from '$core/store/text/html';
    import { replaceText } from '$core/store/text/words';
    import { tick } from 'svelte';
    import { isShown, RULE } from '$core/store/text/living';
    import { readMarks, tidyRules, writeMarks } from '$lib/store/editor/text-marks';
    import { endEditingWithClick } from './card-click';
    import { isTouch } from './phone.svelte';
    import { cardEdit, rowEdit } from './price.svelte';
    import { rule } from './rule.svelte';
    import { complain, writing } from './writing.svelte';

    let { item, prop, isOn }: { item: Choice | Row; prop: 'title' | 'text' | 'titleText'; isOn: boolean } = $props();
    // In a game that was started here every empty title and text shows its place; the player sees nothing there. In older games
    // what is empty is meant so: the hint comes with the mouse.
    const isBlank = $derived(app.editorReadableIds && isOn && !item[prop]);
    let isGhost = $state(false);
    $effect(() => { if (isBlank) isGhost = true; });
    // Once something is written on the cards of a row, an empty heading is meant so: no room is kept for it, the hint comes with the
    // mouse. Not while somebody writes, or the page would jump under the hands.
    let isMeant = $state(false);
    $effect(() => { if (!writing.now) isMeant = 'objects' in item && (item as Row).objects.some(({ title, text, image }) => title || text || image); });
    // Without a mouse: while the settings of the card or the row are open. One tap there closes them and writes.
    const isOffered = $derived(isTouch() && !item[prop] && (cardEdit.open?.choice === item || rowEdit.open?.row === item));
    let node: HTMLElement;
    let isWriting = $state(false);
    let isLight = $state(false);
    let written = '';
    let hadBreaks = false;
    let endsOpen = false;

    // What the HTML check takes away would be lost with the first letter typed here. Never decided while the author types.
    const canEdit = $derived(isWriting || (isOn && asParsed(item[prop]) === asParsed(clean(item[prop]))));
    // Only the words take the click, the room beside them still selects the card. Blocks may be aligned: they keep the width.
    const hasBlocks = $derived(/<(p|div|h\d|ul|ol|table|hr|section|article|blockquote|pre|center|figure)\b/i.test(item[prop]));
    function asParsed(html: string) {
        const template = document.createElement('template');
        template.innerHTML = html;
        return template.innerHTML;
    }

    $effect(() => {
        const html = clean(replaceText(item[prop])), rules = item.textRules;
        if (isWriting) return;
        if (node.innerHTML !== asParsed(html)) node.innerHTML = html;
        // The player does not see these words now; the author sees them faintly.
        for (const el of node.querySelectorAll(RULE)) if (!isShown(el, rules)) el.classList.add('is-away');
    });
    const inTools = (at: EventTarget | null) => !!(at as Element | null)?.closest?.('.text-tools, .edge, .fit');

    // Sent by the title of the same card (Enter).
    $effect(() => {
        const write = () => { start(); };
        node.addEventListener('write', write);
        return () => node.removeEventListener('write', write);
    });

    // Open for typing only now: the browser puts the caret into the nearest open field, however far from the click.
    async function start(e?: MouseEvent) {
        if (isWriting || !canEdit) return;
        const [r, g, b] = getComputedStyle(node).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
        isLight = r * .3 + g * .59 + b * .11 > 140;
        isWriting = true;
        await tick();
        hadBreaks = /<br/i.test(item[prop]);
        endsOpen = /(<br\s*\/?>|\n)$/i.test(item[prop]);
        const hasWords = replaceText(item[prop]) !== item[prop];
        if (hasWords) node.innerHTML = clean(item[prop]); // words show what they stand for: write with their ids
        for (const el of node.querySelectorAll('.is-away')) { el.classList.remove('is-away'); if (!el.className) el.removeAttribute('class'); }
        written = node.innerHTML;
        writing.now = { node, item, prop, write, finish };
        node.focus({ preventScroll: true });
        const at = e && !hasWords ? document.caretRangeFromPoint?.(e.clientX, e.clientY) : null;
        if (at && node.contains(at.startContainer)) {
            const selection = getSelection()!;
            selection.collapse(at.startContainer, at.startOffset);
            // A double click marks the word, like everywhere.
            if (e!.detail === 2 && !isTouch()) { selection.modify('move', 'backward', 'word'); selection.modify('extend', 'forward', 'word'); while (/\s$/.test(selection.toString())) selection.modify('extend', 'backward', 'character'); }
        }
        else {
            getSelection()?.selectAllChildren(node);
            // The text every new card or row comes with is only there to be replaced.
            if (![app.defaultChoiceTitle, app.defaultChoiceText, app.defaultRowTitle, app.defaultRowText].includes(item[prop])) getSelection()?.collapseToEnd();
        }
    }
    function outside(e: PointerEvent) {
        if (node.contains(e.target as Node) || inTools(e.target)) return;
        endEditingWithClick();
        node.blur();
        finish(); // the focus may be in the tools
    }
    function write() {
        if (node.innerHTML === written) return;
        written = node.innerHTML;
        const isEmpty = !node.textContent?.trim() && !node.querySelector('img, iframe, hr, table');
        // The browser holds a last empty line open with one more break, and leaves it there.
        const html = (endsOpen ? written : written.replace(/(<br>|\n)$/, '')).replaceAll(STEP, '');
        const text = hadBreaks ? html : html.replace(/<br>/g, '\n');
        item[prop] = isEmpty ? '' : text.replace(/&amp;(?!#?\w+;)/g, '&'); // a lone & needs no escape
    }
    function finish() {
        if (!isWriting) return;
        write();
        const { html, errors } = readMarks(item[prop] ?? '', item);
        if (html !== item[prop]) item[prop] = html;
        if (!rule.data) tidyRules(item);
        complain(errors);
        isWriting = false;
        writing.now = undefined;
    }
    // Behind a condition or a style at the end of the text there is no place for the cursor: one is made.
    const STEP = '\u200B';
    function stepOut() {
        const selection = getSelection()!, at = selection.focusNode;
        const span = (at instanceof Element ? at : at?.parentElement)?.closest('span, b, i, u, font');
        if (!selection.isCollapsed || !span || span === node || !node.contains(span)) return false;
        const rest = document.createRange();
        rest.setStart(at!, selection.focusOffset);
        rest.setEndAfter(node.lastChild!);
        if (rest.toString()) return false;
        let top: Node = span;
        while (top.parentNode !== node) top = top.parentNode!;
        const place = document.createTextNode(STEP);
        (top as ChildNode).after(place);
        selection.collapse(place, 1);
        return true;
    }
    function key(e: KeyboardEvent) {
        if (e.isComposing) return;
        if ((e.key === 'ArrowRight' || e.key === 'End') && !e.shiftKey && stepOut()) return e.preventDefault();
        if (e.key === 'Escape') node.blur();
        else if (e.key === 'Tab') {
            // On to the text, and from there to the next card.
            const all = [...document.querySelectorAll<HTMLElement>('.in-place-text.in-place')], next = all[all.indexOf(node) + (e.shiftKey ? -1 : 1)];
            if (!next) return;
            e.preventDefault();
            node.blur();
            next.dispatchEvent(new Event('write'));
            next.scrollIntoView({ block: 'nearest' });
        }
        else if (e.key === 'Enter') {
            e.preventDefault();
            const text = node.closest('[data-card], .row-header')?.querySelector('.in-place[data-prop="text"]');
            if (prop === 'title' && !e.shiftKey && text) {
                node.blur();
                text.dispatchEvent(new Event('write'));
            }
            else document.execCommand('insertLineBreak');
        }
    }
    // Copied words carry their marks: {if Card: …}. So they mean the same in another card, and in a dialogue.
    function copy(e: ClipboardEvent) {
        const range = getSelection()!.getRangeAt(0), box = document.createElement('div');
        box.append(range.cloneContents());
        if (!box.querySelector('span, b, i, u')) return;
        e.preventDefault();
        for (const br of box.querySelectorAll('br')) br.replaceWith('\n');
        e.clipboardData?.setData('text/plain', writeMarks(box.innerHTML, item).replaceAll(STEP, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
        if (e.type === 'cut') document.execCommand('delete');
    }
    function paste(e: ClipboardEvent) {
        e.preventDefault();
        const text = document.createElement('p');
        text.textContent = e.clipboardData?.getData('text/plain').replace(/\r/g, '') ?? '';
        const { html } = readMarks(text.innerHTML, item);
        if (html === text.innerHTML) document.execCommand('insertHTML', false, html.replace(/\n/g, '<br>'));
        else {
            // The browser would take the conditions off: put in by hand.
            const range = getSelection()!.getRangeAt(0), fresh = document.createElement('template');
            fresh.innerHTML = clean(html.replace(/\n/g, '<br>'));
            range.deleteContents();
            range.insertNode(fresh.content);
            range.collapse(false);
            write();
        }
    }
</script>

<style>
    .in-place-text { display:block; }
    .tight:not(:empty) { display:inline-block; max-width:100%; overflow-wrap:anywhere; vertical-align:top; }
    /* The line this box stands in is moved by the indent, and so is the first line in the box: once is enough. */
    :global(p) > .tight:not(:empty) { margin-left:calc(-1 * var(--indent, 0em)); }
    .in-place { border-radius:4px; min-height:1em; outline:1px solid transparent; outline-offset:-1px; transition:outline-color .12s, background-color .15s, box-shadow .15s; }
    .in-place:hover { outline-color:#8886; }
    .in-place[contenteditable=true] { cursor:text; }
    /* Marked words keep their color: that of the browser would hide the one being chosen. */
    .in-place[contenteditable=true]::selection, .in-place[contenteditable=true] :global(*)::selection { color:currentColor; background:#4a90d959; }
    /* A sheet to write on, lighter than the page. It grows by a shadow: padding would move the text. */
    .in-place:focus { --sheet:#ffffffa8; background:var(--sheet); border-radius:5px; box-shadow:0 0 0 6px var(--sheet), 0 3px 14px 6px #0002; outline:1px solid color-mix(in srgb, currentColor 30%, transparent); outline-offset:6px; }
    :global([data-card]:has(.in-place:focus)) { overflow:visible !important; }
    .in-place.light-text:focus { --sheet:#ffffff2e; }
    /* An empty one takes no room, the page stays as the player sees it. */
    .in-place:empty:not(:focus) { min-height:0; height:0; position:relative; outline:none; }
    .in-place:empty:not(:focus)::before {
        content:'+ ' attr(data-hint); position:absolute; left:50%; top:0; transform:translate(-50%, -50%); z-index:2; opacity:0; pointer-events:none;
        padding:2px 10px; border-radius:6px; background:var(--panel, #ddd); color:var(--ink, #222); font:500 13px/1.6 system-ui; white-space:nowrap; transition:opacity .12s;
    }
    /* At the foot of a card it would be cut off. */
    :global([data-card] p) > .in-place:empty:not(:focus, .ghost)::before { left:auto; right:6px; transform:translateY(-100%); }
    :global(:is(h2, h3, p):has(> .in-place-text:empty:not(:focus, .ghost))) { padding:0 !important; }
    .in-place:empty:focus::before { content:attr(data-hint); opacity:.38; pointer-events:none; }
    .ghost.in-place:empty:not(:focus) { height:auto; min-height:1.2em; }
    .ghost.in-place:empty:not(:focus)::before { content:attr(data-hint); position:static; display:block; transform:none; padding:0; background:none; color:inherit; font:inherit; opacity:.38 !important; pointer-events:auto; cursor:text; }
    @media (hover:hover) { :global(:is([data-card], .row-header):hover) .in-place:empty::before { opacity:.9; pointer-events:auto; } }
    :global(.is-away) { margin-inline:.3em; opacity:.38; text-decoration:underline dotted; }
    .in-place[contenteditable=true] :global(:is([data-if], [data-not])) { border-radius:3px; background:#4a90d92e; box-shadow:0 0 0 1px #4a90d980; }
    .in-place[contenteditable=true] :global([data-not]) { background:#d98a4a2e; box-shadow:0 0 0 1px #d98a4a80; }
</style>
