<!-- "When it is taken": what a card does, as phrases. The cards it takes or drops are clicked on the page (PickCards.svelte). -->
<section>
    <h4>When it is taken</h4>
    {#if choice.isActive && (deeds.length || isAdding)}<small>It is taken now: click the card first, then change this.</small>{/if}
    <fieldset disabled={choice.isActive}>
    {#each deeds as kind (kind)}
        <div class="deed">
            <div class="what">
                {#if kind === 'takes' || kind === 'drops'}
                    {@const key = kind === 'takes' ? 'activateThisChoice' : 'deactivateThisChoice'}
                    <span>{kind === 'takes' ? 'Takes' : 'Drops'}</span>
                    {#if kind === 'takes' && choice.isActivateRandom}<input type="number" min="1" aria-label="How many at random" bind:value={choice.numActivateRandom} /><span>at random of</span>{/if}
                    {#each cardsOf(choice, key) as card (card.id)}
                        <span class="chip">{card.name}{#if card.isMany}&nbsp;×<input type="number" min="1" aria-label="How many times" value={card.uses ?? 1} oninput={(e) => { const n = Math.trunc(e.currentTarget.valueAsNumber); if (n > 0) setUses(choice, key, card.id, n); }} />{/if}<button aria-label="Remove {card.name}" onclick={() => toggleCard(choice, key, card.id)}><Icon name="x" /></button></span>
                    {/each}
                    <button class="pick" onclick={() => pickFor(key)}>{choice[key] ? '+' : 'Choose cards'}</button>
                    {#if kind === 'takes' && cardsOf(choice, key).length > 1}<label><input type="checkbox" checked={!!choice.isActivateRandom} onchange={(e) => { if (e.currentTarget.checked) Object.assign(choice, { isActivateRandom: true, numActivateRandom: 1 }); else { delete choice.isActivateRandom; delete choice.numActivateRandom; } }} /> at random</label>{/if}
                {:else if kind === 'more'}
                    <span>Allows</span><input type="number" aria-label="How many more" bind:value={choice.numbAddToAllowChoice} /><span>more in</span>
                    {#each choice.idOfAllowChoice ?? [] as id (id)}<span class="chip">{rowTitle(id)}<button aria-label="Remove {rowTitle(id)}" onclick={() => choice.idOfAllowChoice = choice.idOfAllowChoice!.filter((one) => one !== id)}><Icon name="x" /></button></span>{/each}
                    {@render rows('+ Row', '', (id) => { if (!choice.idOfAllowChoice?.includes(id)) choice.idOfAllowChoice = [...choice.idOfAllowChoice ?? [], id]; })}
                {:else if kind === 'ask'}
                    <span>Asks</span><input class="wide" placeholder="Your name?" aria-label="Question" bind:value={choice.wordPromptText} /><span>for the word</span>{@render words()}
                {:else if kind === 'word'}
                    <span>Turns</span>{@render words()}<span>into</span><input class="wide" aria-label="New word" bind:value={choice.wordChangeSelect} />
                {:else if kind === 'scroll'}
                    <span>Scrolls to</span>
                    {#if choice.scrollToObject}<span class="chip">{plainText(choiceMap.get(choice.scrollObjectId ?? '')?.choice.title ?? '') || choice.scrollObjectId}</span>
                    {:else}{@render rows('Choose a row', choice.scrollRowId ?? '', (id) => choice.scrollRowId = id)}{/if}
                {:else if kind === 'back'}
                    <span>Background</span>
                    <button class="swatch" style:--swatch={(choice.changedBgColorCode ?? '#223355').slice(0, 7)} aria-label="Color" aria-expanded={isPicking} onclick={() => isPicking = !isPicking}></button>
                    <button class="pick" onclick={() => { choice.changeBgImage = true; pickImage(choice, 'bgImage'); }}>{#if choice.changeBgImage && choice.bgImage}<img src={choice.bgImage} alt="" />{:else}Picture{/if}</button>
                    {#if isPicking}<div class="whole"><ColorPick value={(choice.changedBgColorCode ?? '#223355').slice(0, 7)} label="Background" hues={huesOf(recipe())} against={app.styling.rowBgColorIsOn ? undefined : [hexOf(app.styling.rowTitleColor)[0], hexOf(app.styling.rowTextColor)[0]]}
                        onpick={(color) => { choice.changedBgColorCode = color; delete choice.changeBgImage; delete choice.bgImage; }} /></div>{/if}
                {:else}<span>Clears all choices</span>{/if}
            </div>
            <button class="off" aria-label="Remove this" title="Remove" onclick={() => dropDeed(choice, kind)}><Icon name="x" /></button>
        </div>
    {/each}
    {#each remembered(choice) as score (score.idx)}
        <div class="deed">
            <div class="what">
                <span>{score.value > 0 ? 'Forgets' : 'Remembers'}</span><span class="chip name">{pointTypeMap.get(score.id)?.name}</span>
                {#if Math.abs(score.value) !== 1}<span>×{Math.abs(score.value)}</span>{/if}
            </div>
            <button class="off" aria-label="Remove this" title="Remove" onclick={() => forgetMemory(choice, score)}><Icon name="x" /></button>
        </div>
    {/each}
    {#each othersOf(choice) as text (text)}<button class="deed other" onclick={openAll}>{t(text[0].toUpperCase() + text.slice(1))}<span>…</span></button>{/each}
    {#if isAdding}
        <div class="all-of-them">{#each canAdd(choice) as { kind, name } (kind)}<button onclick={() => { isAdding = false; addDeed(choice, kind); if (kind === 'takes') pickFor('activateThisChoice'); else if (kind === 'drops') pickFor('deactivateThisChoice'); }}>{t(name)}</button>{/each}<button onclick={() => { isAdding = false; isNaming = true; }}>Remember it</button></div>
    {:else if isNaming}
        <form class="deed" onsubmit={(e) => { e.preventDefault(); if (memory.trim()) remember(choice, memory.trim()); memory = ''; isNaming = false; }}>
            <div class="what"><span>Remembers</span><input class="wide" list="memories" aria-label="What to remember" placeholder="met the witch" bind:value={memory} {@attach (input) => input.focus()} /><button>OK</button></div>
            <button type="button" class="off" aria-label="Cancel" onclick={() => { isNaming = false; memory = ''; }}><Icon name="x" /></button>
            <datalist id="memories">{#each memories() as point (point.id)}<option value={point.name}></option>{/each}</datalist>
        </form>
    {:else}<button class="add" onclick={() => isAdding = true}>+ Something happens</button>{/if}
    </fieldset>
</section>
{#snippet rows(label: string, value: string, onpick: (id: string) => void)}
    <select aria-label={t(label)} {value} onchange={(e) => { onpick(e.currentTarget.value); if (!value) e.currentTarget.value = ''; }}>
        <option value="" hidden>{t(label)}</option>
        {#each app.rows as row (row.id)}<option value={row.id}>{rowName(row)}</option>{/each}
    </select>
{/snippet}
{#snippet words()}
    <select aria-label="Word" title="Write it in any text: the player reads the word that stands for it" value={choice.idOfTheTextfieldWord} onchange={(e) => choice.idOfTheTextfieldWord = e.currentTarget.value === '+' ? addWord().id : e.currentTarget.value}>
        {#each app.words as word (word.id)}<option value={word.id}>{word.id}</option>{/each}
        <option value="+">+ New word</option>
    </select>
{/snippet}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app, choiceMap, pointTypeMap } from '$core/store/state/app.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Choice } from '$core/store/types';
    import { addDeed, canAdd, cardsOf, deedsOf, dropDeed, forgetMemory, memories, othersOf, remember, remembered, setUses, toggleCard, type CardList } from '$lib/store/editor/deeds';
    import { hexOf } from '$lib/store/editor/color';
    import { huesOf, recipe } from '$lib/store/editor/palette';
    import { rowName } from '$lib/store/editor/labels';
    import { addWord } from '$lib/store/editor/lists';
    import { pickImage } from '$lib/store/editor/ui-misc';

    import ColorPick from './ColorPick.svelte';

    let { choice, openAll, pickFor }: { choice: Choice; openAll: () => void; pickFor: (key: CardList) => void } = $props();
    const deeds = $derived(deedsOf(choice));
    let isAdding = $state(false), isNaming = $state(false), isPicking = $state(false), memory = $state('');
    const rowTitle = (id: string) => { const row = app.rows.find((one) => one.id === id); return row ? rowName(row) : id; };
</script>

<style>
    fieldset { margin:0; padding:0; border:0; min-width:0; }
    .deed { display:flex; align-items:flex-start; gap:4px; margin-bottom:5px; padding:4px 4px 4px 10px; border-radius:8px; background:var(--input); }
    .what { flex:1; min-width:0; display:flex; flex-wrap:wrap; align-items:center; gap:4px 6px; }
    .what > span { line-height:26px; }
    .what .swatch { width:40px; height:26px !important; border-radius:6px !important; background:var(--swatch) !important; box-shadow:inset 0 0 0 1px #8889; }
    .what :is(input, select, button) { height:26px !important; padding:0 6px; border-radius:6px !important; background:#85889430 !important; }
    .what select { max-width:170px; }
    input[type=number] { width:44px; text-align:center; }
    .whole { flex:1 0 100%; min-width:0; }
    input[type=checkbox] { height:auto !important; }
    .wide { flex:1 1 110px; min-width:0; }
    .chip { display:inline-flex; align-items:center; gap:3px; max-width:100%; padding-left:9px; border-radius:13px; background:var(--action); color:#fff; }
    .chip.name { padding-right:9px; }
    .chip button { padding:0 8px 0 3px; background:transparent !important; color:inherit !important; }
    .chip input { width:32px; height:20px !important; padding:0; background:#fff3 !important; color:inherit; }
    .pick img { height:20px; vertical-align:middle; border-radius:3px; }
    .off { width:28px; height:26px !important; background:transparent !important; opacity:.7; }
    .other { width:100%; height:auto !important; padding:6px 10px !important; justify-content:space-between; text-align:left; }
    .add { width:100%; background:transparent !important; box-shadow:inset 0 0 0 1px #8886; }
    .all-of-them { display:grid; grid-template-columns:1fr 1fr; gap:5px; }
</style>
