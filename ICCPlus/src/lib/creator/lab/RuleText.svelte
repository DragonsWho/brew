<!-- The same requirements as text (store/editor/rule-text.ts). Every valid text is taken at once. -->
<div class="rule-text">
    <textarea bind:this={field} aria-label="Requirements as text" spellcheck="false" autocomplete="off" rows={Math.min(9, Math.max(3, text.split('\n').length + 1))}
        placeholder={'"The forest"   or   gold >= 10'} bind:value={text} {oninput} {onkeydown} onclick={() => names = []} use:focus></textarea>
    {#if names.length}
        <div class="names" role="listbox" aria-label="Names">
            {#each names as name, i}
                <button role="option" aria-selected={i === picked} class:picked={i === picked} onclick={() => complete(i)}>{name.text}<small>{t(name.kind)}</small></button>
            {/each}
        </div>
    {/if}
    {#if error && !names.length}
        <p class="error" role="alert">{text.includes('\n') && error.line ? `Line ${error.line}: ` : ''}{error.message}</p>
    {:else}
        <p>Each line is needed. Click a card or points on the page to put in the name.</p>
    {/if}
    <div class="samples">
        {#each SAMPLES as [sample, title]}<button title={t(title)} onclick={() => insert(sample)}>{sample}</button>{/each}
    </div>
</div>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { tick, untrack } from 'svelte';
    import type { Choice, Requireds } from '$core/store/types';
    import { idOf, isTakeable, type Target } from '$lib/store/editor/requirements';
    import { readRules, RuleError, suggest, writeRules } from '$lib/store/editor/rule-text';

    let { data }: { data: Target } = $props();
    const SAMPLES = [['not ', 'not "The river"'], [' or ', '"Lake" or "Mill"'], ['2 of ()', 'At least two of them: 2 of ("Lake", "Mill", "Town")'], [' >= ', 'gold >= 10, gold >= mana * 2 + 5'],
        ['taken() >= 2', 'How many are taken: taken(row "Places") >= 2, taken(group "Magic") = 0, taken() for the whole game'], ['uses() >= 2', 'How often one choice is taken: uses("Apple") >= 2'], ['if : ', 'The second part counts only while the first is true: if "The forest": gold > 3']];
    // What stood here when the text was opened: a line that comes back is the old requirement with all its settings.
    const { old, start } = untrack(() => ({ old: [...data.requireds], start: writeRules(data.requireds) }));
    let text = $state(start.text);
    let error = $state.raw<RuleError>();
    let field: HTMLTextAreaElement;

    const namesItself = (req: Requireds): boolean => req.type === 'id' && idOf(req) === (data as Choice).id || [...req.requireds ?? [], ...req.orRequireds ?? []].some(namesItself);
    function take() {
        try {
            const list = readRules(text, old, start.kept);
            if (isTakeable(data) && list.some((req) => !old.includes(req) && namesItself(req))) throw new RuleError('A choice cannot depend on itself: nobody could take it');
            data.requireds.splice(0, data.requireds.length, ...list);
            error = undefined;
        } catch (e) {
            if (!(e instanceof RuleError)) throw e;
            error = e;
        }
    }

    let names = $state.raw<ReturnType<typeof suggest>>([]);
    let picked = $state(0);
    const typed = () => /(?:"[^"\n]*|[\p{L}\p{N}_-]+)$/u.exec(field.value.slice(0, field.selectionStart))?.[0] ?? '';
    function oninput() {
        const word = typed();
        // An odd number of quotes before the cursor: inside a name; otherwise a closed one needs no help.
        const isInside = (field.value.slice(0, field.selectionStart).split('\n').pop()!.split('"').length - 1) % 2 === 1;
        names = word.startsWith('"') !== isInside || word.replace('"', '').length < 2 ? [] : suggest(word);
        picked = 0;
        take();
    }
    async function put(from: number, to: number, piece: string) {
        const hole = piece.indexOf('()');
        const cursor = from + (hole >= 0 ? hole + 1 : piece.startsWith('if ') ? 3 : piece.length);
        text = text.slice(0, from) + piece + text.slice(to);
        names = [];
        await tick();
        field.focus();
        field.setSelectionRange(cursor, cursor);
        take();
    }
    /** At the cursor. */
    export function insert(piece: string) {
        void put(field.selectionStart, field.selectionEnd, piece);
    }
    function complete(i: number) {
        void put(field.selectionStart - typed().length, field.selectionStart, names[i].text);
    }
    function onkeydown(e: KeyboardEvent) {
        if (!names.length) return;
        if (e.key === 'ArrowDown') picked = (picked + 1) % names.length;
        else if (e.key === 'ArrowUp') picked = (picked + names.length - 1) % names.length;
        else if (e.key === 'Enter' || e.key === 'Tab') complete(picked);
        else return;
        e.preventDefault();
    }
    function focus(input: HTMLTextAreaElement) {
        input.focus({ preventScroll: true });
        input.setSelectionRange(input.value.length, input.value.length);
    }
</script>

<style>
    .rule-text { position:relative; }
    textarea { width:100%; padding:9px 11px; border:0; border-radius:9px; background:var(--input, #fff); color:inherit; font:15px/1.55 ui-monospace, monospace; resize:vertical; }
    p { margin:4px 2px; font-size:13px; }
    .error { color:#b3192e; font-weight:600; }
    .samples { display:flex; flex-wrap:wrap; gap:5px; }
    button { border:0; border-radius:7px; background:#85889426; color:inherit; font:13px/1.4 ui-monospace, monospace; padding:4px 9px; white-space:pre; }
    button:hover, .picked { background:#85889460; }
    .names { display:grid; gap:2px; margin:4px 0; padding:4px; border-radius:9px; box-shadow:0 2px 12px #0003; }
    .names button { display:flex; justify-content:space-between; gap:20px; text-align:left; background:none; }
    .names .picked { background:#85889448; }
    small { opacity:.65; font-family:system-ui; }
</style>
