<!-- A whole conversation of a card or a row as one text, at the bottom; the page above it plays every change at once. -->
<svelte:window onclickcapture={pick} onkeydown={(e) => { if (e.key === 'Escape') { if (isPicking) isPicking = false; else close(); } }} />
<div bind:this={node} class="talk-sheet" class:aside={!!rule.data} role="dialog" aria-label="Dialogue" tabindex="-1" onmousedown={keepFocus}>
    <header><b>Dialogue: {'objects' in of ? rowName(of as Row) : choiceName(of as Choice)}</b>
        {#if isPicking}<span class="ask" role="status">Click the card it takes · Esc</span>{:else}
        <span class="tools">
            <button title="What the player can say here" onclick={() => put('answer')}>+ Answer</button>
            <button title="What the player can say to this reply" onclick={() => put('deeper')}>+ Answer to this</button>
            <button title="This answer is there only with some card or points" onclick={onlyIf}>Only if…</button>
            <button title="This answer takes a card" onclick={() => isPicking = true}>Takes a card…</button>
            <button title="After this reply the answers from before are there again" onclick={() => tag('{back}')}>Back to the questions</button>
        </span>{/if}
        <button class="done" onclick={close}>Done</button></header>
    <div class="page">
        <pre aria-hidden="true" bind:this={under}>{#each text.split('\n') as line, i (i)}<span class:answer={/^\s*>/.test(line)} class:wrong={errors.some((one) => one.line === i + 1)}>{#each line.split(/(\{[^}]*\})/) as bit, n (n)}{#if n % 2}<i>{bit}</i>{:else}{bit}{/if}{/each}{'\n'}</span>{/each}{' '}</pre>
        <textarea bind:this={field} aria-label="Dialogue" spellcheck="false" bind:value={text} oninput={later} onkeydown={key} onselectionchange={offer} onscroll={() => under!.scrollTop = field!.scrollTop} onblur={take}
            placeholder={EXAMPLE}></textarea>
    </div>
    {#if errors.length}<p class="error" role="alert">Line {errors[0].line}: {errors[0].error}</p>
    {:else if offered.length}<p class="offers">{#each offered as one (one.label)}<button onpointerdown={(e) => e.preventDefault()} onclick={() => { const { selectionStart: at } = field!; write(at - one.cut, at, one.insert); }}>{one.label}</button>{/each}</p>
    {:else}<p class="help">A line with <code>&gt;</code> is an answer of the player; the reply stands below it, further to the right. Tab and Shift+Tab move a line.</p>{/if}
</div>

<script lang="ts">
    import { onDestroy, tick, untrack } from 'svelte';
    import { choiceMap } from '$core/store/state/app.svelte';
    import { talks } from '$core/store/engine/talk';
    import type { Choice, Row } from '$core/store/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { nameFor } from '$lib/store/editor/rule-text';
    import { readTalkText, writeTalk } from '$lib/store/editor/talk-text';
    import { newRule, offers, sayCondition, type Offer } from '$lib/store/editor/text-marks';
    import { keepFocus } from './phone.svelte';
    import { LIST, pickedIn, rule } from './rule.svelte';
    import { talk } from './writing.svelte';

    let { of }: { of: Choice | Row } = $props();
    const EXAMPLE = 'The merchant looks up. “What do you want?”\n> Buy a sword\n  “Five coins.”\n  > Deal\n    “A pleasure.”\n  > Too much!\n    “Then go.”\n> Leave';
    let node: HTMLElement;
    let field = $state<HTMLTextAreaElement>(), under = $state<HTMLElement>();
    // svelte-ignore state_referenced_locally
    let text = $state(writeTalk(of));
    let errors = $state.raw<{ line: number; error: string }[]>([]), isPicking = $state(false);
    let waiting: ReturnType<typeof setTimeout> | undefined;
    // The card stays in sight above the window, its last words too.
    async function show() {
        await tick();
        const card = document.querySelector('objects' in of ? `[data-place-row] .row-header-${CSS.escape(of.id)}` : `[data-place-row] [data-card="${CSS.escape(of.id)}"]`), box = card?.getBoundingClientRect(), room = node?.getBoundingClientRect().top - 14;
        if (!card || !box || rule.data) return;
        const by = box.bottom > room ? Math.min(box.bottom - room, box.top - 60) : box.top < 60 ? box.top - 60 : 0;
        if (by) window.scrollBy({ top: by, behavior: 'smooth' });
    }
    $effect(() => { void talks.get(of.id); void of.talk; void show(); });
    $effect(() => { untrack(() => { field?.focus(); field?.setSelectionRange(text.length, text.length); }); });

    let offered = $state.raw<Offer[]>([]);
    function offer() {
        const { from, cursor, isAnswer } = lineAt();
        offered = offers(text.slice(from, cursor), isAnswer ? '} ' : ': ', true);
    }
    function take() {
        clearTimeout(waiting);
        waiting = undefined;
        errors = readTalkText(text, of);
    }
    function later() {
        clearTimeout(waiting);
        waiting = setTimeout(take, 350);
    }
    onDestroy(() => { if (waiting) take(); });
    function close() {
        if (waiting) take();
        talk.open = undefined;
    }

    /** The line of the cursor: where it begins and ends, and its room on the left. */
    function lineAt() {
        const cursor = field!.selectionStart, from = text.lastIndexOf('\n', cursor - 1) + 1, next = text.indexOf('\n', cursor), to = next < 0 ? text.length : next, line = text.slice(from, to);
        return { cursor, from, to, line, indent: line.length - line.trimStart().length, isAnswer: /^\s*>/.test(line) };
    }
    async function write(from: number, to: number, what: string, cursor = from + what.length) {
        text = text.slice(0, from) + what + text.slice(to);
        await tick();
        field!.focus();
        field!.setSelectionRange(cursor, cursor);
        later();
    }
    /** A new answer: beside the one the cursor is in, or to its reply. */
    function put(where: 'answer' | 'deeper') {
        const { to, from, line, indent, isAnswer } = lineAt(), above = text.slice(0, from).split('\n').reverse().find((one) => /^\s*>/.test(one) && one.search(/\S/) < (line.trim() ? indent : Infinity));
        const own = isAnswer ? indent : above === undefined ? -2 : above.search(/\S/), room = ' '.repeat(Math.max(0, where === 'deeper' ? own + 2 : own));
        // Behind everything that is said deeper, so that no reply changes hands.
        let end = to;
        if (where === 'answer' && own >= 0) for (const next of text.slice(to + 1).split('\n')) { if (end >= text.length || next.trim() && next.search(/\S/) <= own) break; end += next.length + 1; }
        const isEmpty = !line.trim() && end === to;
        write(isEmpty ? from : end, end, `${isEmpty || !text ? '' : '\n'}${room}> `);
    }
    /** {something} at the end of the answer, or of the line. */
    function tag(what: string) {
        const { to, line } = lineAt();
        write(to, to, (line.endsWith(' ') || !line ? '' : ' ') + what);
    }
    /** The answer the cursor is in, or the one its reply belongs to. */
    function answerAt() {
        const { from, line, indent, isAnswer } = lineAt();
        if (isAnswer) return from;
        const lines = text.slice(0, from).split('\n').slice(0, -1);
        for (let i = lines.length - 1; i >= 0; i--) if (/^\s*>/.test(lines[i]) && (!line.trim() || lines[i].search(/\S/) <= indent)) return lines.slice(0, i).join('\n').length + (i ? 1 : 0);
    }
    let asked: { from: number; id: string } | undefined;
    async function onlyIf() {
        let from = answerAt();
        if (from === undefined) { put('answer'); await tick(); from = answerAt()!; }
        if (waiting) take();
        const it = newRule(of, {}), start = from + /^\s*>+\s*/.exec(text.slice(from))![0].length;
        asked = { from: start, id: it.id };
        rule.data = it as never;
    }
    // Chosen in the panel of requirements: now the condition has words.
    $effect(() => {
        if (rule.data) return;
        untrack(() => {
            const it = asked && of.textRules?.find((one) => one.id === asked!.id);
            if (it?.requireds.length) write(asked!.from, asked!.from, `{if ${sayCondition(it) ?? it.id}} `);
            asked = undefined;
        });
    });
    function pick(e: MouseEvent) {
        const to = e.target as Element;
        if (!isPicking || node.contains(to)) return;
        const id = to.closest<HTMLElement>('[data-card]')?.dataset.card ?? pickedIn(to);
        if (!id && to.closest(LIST)) return;
        e.preventDefault();
        e.stopPropagation();
        if (!id || !choiceMap.has(id)) return;
        isPicking = false;
        const from = answerAt(), end = from === undefined ? undefined : text.indexOf('\n', from);
        const last = end === undefined || end < 0 ? text.length : end;
        write(last, last, ` {take ${nameFor(id, 'choice')}}`);
    }
    function key(e: KeyboardEvent) {
        if (e.isComposing) return;
        const { cursor, from, line, indent, isAnswer } = lineAt();
        if (e.key === 'Enter' && !e.shiftKey && field!.selectionStart === field!.selectionEnd) {
            e.preventDefault();
            // Below an answer comes its reply. An empty line steps back to the left.
            if (!line.trim() && indent) write(from, from + line.length, ' '.repeat(Math.max(0, indent - 2)));
            else write(cursor, cursor, '\n' + ' '.repeat(isAnswer ? indent + 2 : indent));
        } else if (e.key === 'Tab') {
            const start = from, end = field!.selectionEnd, block = text.slice(start, end), moved = block.split('\n').map((one) => (e.shiftKey ? one.replace(/^ {1,2}/, '') : '  ' + one)).join('\n');
            if (e.shiftKey && moved === block) return; // nothing to move: the key does what it does everywhere
            e.preventDefault();
            write(start, end, moved);
        }
    }
</script>

<style>
    .talk-sheet { position:fixed; z-index:62; left:50%; bottom:66px; transform:translateX(-50%); box-sizing:border-box; width:min(880px, calc(100vw - 12px)); padding:10px 14px; border:1px solid #80838b66; border-radius:14px; color:var(--ink, #202127); background:var(--panel, #d5d6da); box-shadow:0 8px 32px #0006; font:14px/1.4 system-ui; }
    .aside { display:none; }
    header { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:8px; }
    header b { max-width:260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:15px; }
    .tools, .ask { flex:1; display:flex; flex-wrap:wrap; gap:4px; }
    .ask { padding:6px 10px; border-radius:7px; background:#4a90d940; }
    @media (max-width:700px) { .tools { order:1; flex:0 0 100%; flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; } header b { flex:1; } }
    button { flex:none; height:30px; padding:0 10px; border:0; border-radius:7px; background:#8883; color:inherit; font:inherit; }
    button:hover { background:#8586; }
    .done, .done:hover { padding:0 16px; background:var(--action, #454955); color:#fff; }
    .page { position:relative; height:min(36vh, 330px); border-radius:9px; background:var(--input, #fff8); overflow:hidden; }
    pre, textarea { position:absolute; inset:0; box-sizing:border-box; width:100%; height:100%; margin:0; padding:10px 14px; border:0; font:15px/1.55 ui-monospace, Consolas, monospace; white-space:pre-wrap; overflow-wrap:anywhere; overflow-y:scroll; scrollbar-width:thin; }
    pre { pointer-events:none; }
    pre span { display:block; }
    textarea { resize:none; background:none; color:transparent; caret-color:var(--ink, #202127); outline:none; }
    textarea::placeholder { color:var(--ink, #202127); opacity:.45; }
    .page:focus-within { box-shadow:0 0 0 2px var(--action, #454955); }
    .answer { font-weight:400; color:color-mix(in srgb, #2f7cf0 65%, currentColor); background:#4a90d91f; border-radius:4px; }
    pre i { font-style:normal; opacity:.75; background:#8883; border-radius:4px; }
    .wrong { background:#e5484d38; }
    p { margin:7px 2px 0; font-size:13px; }
    .offers { display:flex; flex-wrap:wrap; gap:4px; }
    .help { opacity:.8; }
    code { background:none; color:inherit; font-weight:700; }
    .error { color:#b3261e; font-weight:600; }
</style>
