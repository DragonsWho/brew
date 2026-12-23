<!-- The rules by the author's own AI: copy the game with a question, paste the answer, look through the changes, make those you like. -->
<ol>
    <li>
        <div class="chips">{#each WISHES as [name, words] (name)}<button aria-pressed={wish === words} onclick={() => wish = wish === words ? '' : words}>{name}</button>{/each}</div>
        <textarea rows="3" aria-label="What should it look at?" bind:value={wish} placeholder="What should it look at?"></textarea>
        <div class="line">
            <select aria-label="Which rows" bind:value={from}><option value="">The whole game</option>{#each app.rows as row (row.id)}<option value={row.id}>{rowName(row)}</option>{/each}</select>
            <select aria-label="Texts" bind:value={texts}><option value="full">with all texts</option><option value="short">texts cut short</option><option value="none">rules only</option></select>
        </div>
        <div class="line"><button class="go" onclick={() => copy('task', task)}>{copied === 'task' ? '✓ Copied' : 'Copy for your AI'}</button><button onclick={save}>Save as .md</button></div>
        <small>{size}</small>
    </li>
    <li>
        <textarea rows="4" aria-label="Its answer" bind:value={answer} oninput={take} spellcheck="false" placeholder="Paste its answer here"></textarea>
        {#if error}<p class="error" role="alert">{error}</p><button onclick={() => copy('error', `The editor could not take your answer: ${error}\nSend the whole JSON again, corrected.`)}>{copied === 'error' ? '✓ Copied' : 'Copy this for the AI'}</button>{/if}
        {#if notes}<p class="notes">{notes}</p>{/if}
        {#if changes.length}
            <ul>
                {#each changes as change, i (i)}
                    <li class:off={!!change.problem}>
                        <label><input type="checkbox" disabled={!!change.problem || made.has(i)} checked={chosen.has(i)} onchange={(e) => { if (e.currentTarget.checked) chosen.add(i); else chosen.delete(i); }} />
                            <span><b>{change.where}</b> {change.what}<br />{#if change.before}<s>{change.before}</s>{' → '}{/if}{change.after}
                            {#if change.problem}<em class="error">{change.problem}</em>{:else if change.why}<em>{change.why}</em>{/if}</span></label>
                        {#if change.id}<button class="see" title="Show the card" aria-label="Show {change.where}" onclick={() => showCard(change.id!)}>↗</button>{/if}
                    </li>
                {/each}
            </ul>
            <button class="go wide" disabled={!chosen.size} onclick={make}>{made.size && !chosen.size ? '✓ Done – Ctrl+Z takes it back' : `Make ${chosen.size} ${chosen.size === 1 ? 'change' : 'changes'}`}</button>
            {#if lost.length}<button class="wide" onclick={() => copy('lost', `The editor could not take these of your changes:\n${lost.map(({ where, what, after, problem }) => `- ${where} ${what} ${after}: ${problem}`).join('\n')}\nSend them again, corrected, as one JSON object of the same form.`)}>{copied === 'lost' ? '✓ Copied' : `Copy what failed for the AI (${lost.length})`}</button>{/if}
        {/if}
    </li>
</ol>

<script lang="ts">
    import { SvelteSet } from 'svelte/reactivity';
    import { app } from '$core/store/state/app.svelte';
    import { logicTask, readAnswer, WISHES, type Change, type Shown } from '$lib/store/editor/agent-logic';
    import { gameName } from '$lib/store/editor/drafts.svelte';
    import { rowName } from '$lib/store/editor/labels';
    import { saveFile } from '$core/store/util/save-file';
    import { showCard } from './rule.svelte';

    let { hints = [] }: { /** What the editor has found by itself. */ hints?: string[] } = $props();
    let wish = $state(WISHES[0][1]), from = $state(''), texts = $state<Shown['texts']>('short');
    let answer = $state(''), error = $state(''), notes = $state(''), copied = $state('');
    let changes = $state.raw<Change[]>([]);
    const lost = $derived(changes.filter(({ problem }) => problem));
    const chosen = new SvelteSet<number>(), made = new SvelteSet<number>();
    const task = $derived(logicTask(wish, { rows: from ? app.rows.filter(({ id }) => id === from) : undefined, texts, notes: hints }));
    // About four letters make a token.
    const size = $derived(task.length < 24000 ? 'Fits any chat.' : task.length < 400000 ? `About ${Math.round(task.length / 4000)} thousand tokens: a long message, some free chats cut it.` : `About ${Math.round(task.length / 4000)} thousand tokens: too long for most chats. Take one row, or the rules only.`);

    async function copy(what: string, text: string) {
        try {
            await navigator.clipboard.writeText(text);
            copied = what;
            setTimeout(() => copied = '', 2000);
        } catch { error = 'The browser does not allow copying: save it as a file.'; }
    }
    const save = () => saveFile(task, `${gameName().replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'game'}.md`);
    function take() {
        error = notes = '';
        changes = [];
        chosen.clear();
        made.clear();
        if (!answer.trim()) return;
        try {
            const read = readAnswer(answer);
            ({ notes, changes } = read);
            changes.forEach((change, i) => { if (!change.problem) chosen.add(i); });
            if (!changes.length && !notes) error = 'There is nothing to change in it.';
        } catch (e) { error = (e as Error).message; }
    }
    function make() {
        for (const i of [...chosen].sort((a, b) => a - b)) {
            try { changes[i].make(); } catch (e) { error = `${changes[i].where}: ${(e as Error).message}`; }
            made.add(i);
        }
        chosen.clear();
    }
</script>

<style>
    ol, ul { margin:0; padding:0; list-style:none; }
    ol > li + li { margin-top:16px; padding-top:16px; border-top:1px solid #8883; }
    button, select, textarea { border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button { min-height:34px; padding:0 12px; }
    button:hover:not(:disabled) { background:color-mix(in srgb, var(--input), currentColor 12%); }
    button:disabled { opacity:.5; }
    textarea { width:100%; padding:8px 10px; resize:vertical; }
    .chips, .line { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; }
    .chips button { min-height:30px; }
    .chips [aria-pressed=true], .go, .go:hover:not(:disabled) { background:var(--action); color:#fff; }
    .line { margin:6px 0 0; }
    select { padding:0 10px; }
    .line > * { flex:1; min-width:0; height:34px; }
    small { display:block; margin-top:5px; opacity:.75; }
    .notes { margin:10px 0; white-space:pre-wrap; }
    .error { color:#a01728; }
    ul { margin:10px 0; }
    ul li { display:flex; gap:6px; padding:8px 0; border-top:1px solid #8883; }
    label { flex:1; min-width:0; display:flex; gap:9px; overflow-wrap:anywhere; }
    label input { flex:none; margin-top:4px; }
    em { display:block; opacity:.8; }
    s { opacity:.65; }
    .off { opacity:.7; }
    .see { align-self:flex-start; background:transparent; padding:0 9px; }
    .wide { width:100%; }
    .wide + .wide { margin-top:6px; }
</style>
