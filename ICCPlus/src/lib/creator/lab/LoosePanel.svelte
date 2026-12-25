<!-- In the settings of a card: let it loose from the grid; once it is, how it stands. -->
<section>
    {#if !free}
        <button class="all" onclick={() => letLoose(row, [choice])}>Place it anywhere</button>
        <small>Out of the grid: drag it, size it, turn it. Its rules stay.</small>
    {:else}
        <h4>Placed freely</h4>
        <div class="line" role="group" aria-label="Layer" title="Which card lies over which, where they overlap">
            <span class="layer">Layer <b>{at + 1} of {pile.length}</b></span>
            {#each LAYERS as [name, sign, isDown, isWhole] (name)}<button aria-label={t(name)} title={t(name)} disabled={isDown ? at < 1 : at >= pile.length - 1} onclick={() => { moveLayer(row, choice, isDown, isWhole); void look(); }}><Icon name={sign} /></button>{/each}
        </div>
        <small>{pile.length < 2 ? 'It overlaps nothing now.' : [at && `Over ${names(pile.slice(0, at))}`, at < pile.length - 1 && `${at ? 'under' : 'Under'} ${names(pile.slice(at + 1))}`].filter(Boolean).join(', ') + '.'}</small>
        {#if !isPicture(choice)}<label class="line"><input class="check" type="checkbox" checked={!!free.isBare} onchange={(e) => set({ isBare: e.currentTarget.checked })} /> No frame, no background</label>{/if}
        {#if free.isBare && choice.requireds.length}<small>It appears when its requirement is met.</small>{:else if free.isBare}<small>With a requirement it appears only when that is met.</small>{/if}
        <details>
            <summary>Form, motion, blending</summary>
            {#if !isPicture(choice)}<label class="line"><span>Text</span><input type="range" min="5" max="50" value={size} oninput={(e) => set({ text: e.currentTarget.valueAsNumber * unit() })} /><output>{Math.round(size)}</output></label>{/if}
            <label class="line"><span>Form</span><select value={isOwn ? 'own' : free.form ?? ''} onchange={(e) => set({ form: e.currentTarget.value === 'own' ? '0 0, 100 0, 100 100, 0 100' : e.currentTarget.value || undefined })}>
                <option value="">As it is</option>{#each Object.keys(FORMS) as form (form)}<option value={form}>{t(form[0].toUpperCase() + form.slice(1))}</option>{/each}<option value="own">By points…</option></select></label>
            {#if isOwn}<textarea rows="2" aria-label="Points of the form" title="Percent from the left and from the top, point by point" value={free.form} onchange={(e) => { if (isForm(e.currentTarget.value)) set({ form: e.currentTarget.value }); else e.currentTarget.value = free.form!; }}></textarea>{/if}
            <label class="line"><span>Moves</span><select value={free.move ?? 'none'} onchange={(e) => set({ move: e.currentTarget.value as Free['move'] })}>{@render options(MOVES)}</select></label>
            {#if free.move === 'own'}
                <textarea rows="4" aria-label="Steps of the motion" placeholder="50% {'{'} translate: 0 -10px {'}'}" value={free.motion ?? ''} onchange={(e) => set({ motion: readMotion(e.currentTarget.value) })}></textarea>
                <label class="line"><span>Seconds</span><input type="range" min="0.5" max="30" step="0.5" value={free.seconds ?? 5} oninput={(e) => set({ seconds: e.currentTarget.valueAsNumber })} /><output>{free.seconds ?? 5}</output></label>
            {/if}
            <label class="line"><span>Opacity</span><input type="range" min="5" max="100" value={free.opacity ?? 100} oninput={(e) => set({ opacity: e.currentTarget.valueAsNumber })} /><output>{free.opacity ?? 100}</output></label>
            <label class="line"><span>Blends</span><select value={free.blend ?? 'normal'} onchange={(e) => set({ blend: e.currentTarget.value as Free['blend'] })}>{@render options(BLENDS)}</select></label>
            <label class="line"><span>On phones</span><select value={free.phone ?? (free.isBare ? 'hide' : 'list')} onchange={(e) => set({ phone: e.currentTarget.value as Free['phone'] })}><option value="list">Among the others</option><option value="same">The same place</option><option value="hide">Hidden</option></select></label>
        </details>
        {#if !isPicture(choice)}<button class="all" onclick={() => putBack(row, [choice])}>Back into the row</button>{/if}
    {/if}
</section>
{#snippet options(list: readonly string[])}{#each list as name (name)}<option value={name}>{t(name[0].toUpperCase() + name.slice(1))}</option>{/each}{/snippet}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { readMotion } from '$core/store/layout/motion';
    import { BLENDS, FORMS, freeOf, isForm, isPicture, MOVES, type Free } from '$lib/store/editor/free';
    import { tick } from 'svelte';
    import Icon from './Icon.svelte';
    import { choiceName } from '$lib/store/editor/labels';
    import { moveLayer, pileOf, type Thing } from './layers';
    import { fieldOf, fitHeight, letLoose, putBack } from './loose.svelte';

    let { row, choice }: { row: Row; choice: Choice } = $props();
    const free = $derived(freeOf(choice)), isOwn = $derived(!!free?.form && !(free.form in FORMS));
    const LAYERS = [['Under all it overlaps', 'bottom', true, true], ['One lower', 'down', true, false], ['One higher', 'up', false, false], ['Over all it overlaps', 'top', false, true]] as const;
    let pile = $state.raw<Thing[]>([]);
    const at = $derived(Math.max(0, pile.findIndex((one) => one.choice === choice)));
    const names = (list: Thing[]) => list.slice(0, 3).map(({ row: of, choice }) => (!choice ? (of === row ? t('the heading') : t('another heading')) : isPicture(choice) ? t('a picture') : `“${choiceName(choice)}”`)).join(', ') + (list.length > 3 ? ' ' + t('and {} more', list.length - 3) : '');
    async function look() {
        await tick();
        pile = pileOf(row, choice);
    }
    $effect(() => { if (free) void look(); });
    /** Percent of the row's width that one px is now. */
    const unit = () => 1 / (fieldOf(row)?.unit ?? 12);
    const size = $derived(free ? free.text / unit() : 16);
    function set(part: Partial<Free>) {
        const next = { ...$state.snapshot(free!), ...part } as Free;
        for (const [key, value] of Object.entries(part)) if (value === undefined) delete next[key as keyof Free];
        choice.editorFree = next;
        void fitHeight(row);
    }
</script>

<style>
    label { gap:8px; margin-top:7px; }
    label span { width:74px; flex:none; }
    input[type=range] { flex:1; min-width:0; accent-color:var(--action); }
    .layer { flex:2.6; }
    .line button:disabled { opacity:.35; }
    .check { width:18px !important; height:18px !important; accent-color:var(--action); }
    output { width:28px; text-align:right; }
    select { flex:1; min-width:0; padding:0 8px; }
    textarea { box-sizing:border-box; width:100%; margin-top:6px; padding:6px 8px; border:0; border-radius:8px; background:var(--input); color:inherit; font:12px/1.4 ui-monospace, monospace; }
    .all { margin-top:9px; }
    summary { margin-top:9px; cursor:pointer; }
</style>
