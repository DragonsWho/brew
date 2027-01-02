<!-- A conversation in a card or under the heading of a row (engine/talk.ts): what was said stays, what can be said now stands below it. -->
<div class="talk" class:is-row={isRow}>
    {#if now.start.text}<div class="talk-reply">{@html show(now.start.text)}</div>{/if}
    {#each now.said as line (line.n)}
        <div class="talk-you">{@html show(line.say)}</div>
        {#if line.text}<div class="talk-reply">{@html show(line.text)}</div>{/if}
    {/each}
    {#if now.answers.length}
        <div class="talk-answers">
            {#each now.answers as line (line.n)}<button type="button" class:is-asked={asked.has(line.n)} disabled={!isEnabled} onclick={() => say(of, line, { linkedObjects: [] })}>{@html show(line.say)}</button>{/each}
        </div>
    {/if}
    {#if now.said.length}<button type="button" class="talk-again" disabled={!isEnabled} onclick={() => startOver(of, { linkedObjects: [] })}>Start over</button>{/if}
</div>

<script lang="ts">
    import { say, startOver, talkNow, type Talker } from '../store/engine/talk';
    import { clean } from '../store/text/html';
    import { shownText } from '../store/text/living';
    import { replaceText } from '../store/text/words';

    let { of, isEnabled, isRow = false }: { of: Talker; isEnabled: boolean; isRow?: boolean } = $props();
    const now = $derived(talkNow(of)), asked = $derived(new Set(now.said.map(({ n }) => n)));
    const show = (html: string) => clean(shownText(replaceText(html), of.textRules));
</script>

<style>
    /* The text around it keeps line breaks: here only those of the author count. */
    .talk { text-indent:0; white-space:normal; width:100%; padding:4px 10px 10px; text-align:left; }
    .is-row { max-width:46em; margin:0 auto; }
    .talk-you, .talk-reply { margin:0 0 8px; white-space:pre-line; }
    .talk-you { width:fit-content; max-width:88%; margin-left:auto; padding:4px 11px; border-radius:12px 12px 2px 12px; background:color-mix(in srgb, currentColor 14%, transparent); }
    .talk-answers { display:flex; flex-direction:column; align-items:flex-start; gap:6px; margin-top:4px; }
    button { padding:5px 12px; border:1px solid color-mix(in srgb, currentColor 45%, transparent); border-radius:9px; background:none; color:inherit; font:inherit; text-align:left; cursor:pointer; }
    button:hover:not(:disabled) { background:color-mix(in srgb, currentColor 14%, transparent); }
    button:disabled { cursor:default; opacity:.6; }
    .is-asked { opacity:.6; }
    .talk-again { margin-top:8px; padding:0; border:0; font-size:.85em; opacity:.6; text-decoration:underline; }
    .talk-again:hover:not(:disabled) { background:none; opacity:1; }
    @media (prefers-reduced-motion: no-preference) {
        .talk-you, .talk-reply { animation:said .3s both; }
        .talk-reply { animation-delay:.12s; }
        @keyframes said { from { opacity:0; transform:translateY(5px); } }
    }
</style>
