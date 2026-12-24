<!-- Floating, collapsible panel of UI lab flags (only mounted when labEnabled). Plain HTML: it must not
     depend on the SMUI components it is used to evaluate. -->
{#if labEnabled && (isNext || labPanel.isOpen || !lab('studio'))}
    <div class="lab-panel" class:next={isNext} class:aside={isOwn()} class:lab-panel--open={labPanel.isOpen}>
        <button type="button" class="lab-panel__toggle" onclick={() => (labPanel.isOpen = !labPanel.isOpen)} title="UI lab">
            {labPanel.isOpen ? '×' : `Lab ${onCount}/${SHOWN.length}`}
        </button>
        {#if labPanel.isOpen}
            <div class="lab-panel__body">
                {#if isNext}
                <div class="lab-panel__presets">
                    <button type="button" onclick={() => setAll(false)}>As it is now</button>
                    <button type="button" class="recommended" onclick={() => setAll(true)}>What I would take</button>
                </div>
                {:else}
                <div class="lab-panel__presets">
                    <button type="button" onclick={() => setAll(false)}>Original</button>
                    <button type="button" class="recommended" onclick={studioPreset}>Studio</button>
                    <button type="button" onclick={() => setAll(true)}>All new</button>
                </div>
                <label class="advanced">
                    <input type="checkbox" checked={!labFlags['simple-fields'] && !labFlags['functions-common-first']}
                        indeterminate={!!labFlags['simple-fields'] !== !!labFlags['functions-common-first']}
                        onchange={(e) => {
                            const fold = !e.currentTarget.checked;
                            setFlag('simple-fields', fold);
                            setFlag('functions-common-first', fold);
                        }} />
                    Show advanced settings
                </label>
                {/if}
                {#if SHOWN.length === 0}
                    <p class="lab-panel__empty">No lab changes yet.</p>
                {/if}
                {#each groups as g (g)}
                    <div class="lab-panel__group">
                        <label class="lab-panel__group-title">
                            <input type="checkbox" checked={groupState(g) === 'all'} indeterminate={groupState(g) === 'some'}
                                onchange={(e) => { for (const n of SHOWN.filter((x) => x.group === g)) setFlag(n.id, (e.currentTarget as HTMLInputElement).checked); }} />
                            {t(g)}
                        </label>
                        {#each SHOWN.filter((n) => n.group === g) as n (n.id)}
                            <div class="lab-panel__item">
                                <label>
                                    <input type="checkbox" checked={!!labFlags[n.id]} onchange={(e) => setFlag(n.id, (e.currentTarget as HTMLInputElement).checked)} />
                                    {t(n.title)}{#if isNext && n.startOff}<em> · another way</em>{/if}
                                </label>
                                <button type="button" class="lab-panel__more" onclick={() => (expanded[n.id] = !expanded[n.id])}>{expanded[n.id] ? '−' : '?'}</button>
                                {#if expanded[n.id]}
                                    <div class="lab-panel__note"><b>What:</b> {t(n.what)}<br /><b>Why:</b> {t(n.why)}</div>
                                {/if}
                            </div>
                        {/each}
                    </div>
                {/each}
            </div>
        {/if}
    </div>
{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { isOwn } from './bar.svelte';
    import { NOTES } from './notes';
    import { isNext, lab, labEnabled, labFlags, labPanel, setFlag, setAll, SHOWN, studioPreset } from './flags.svelte';
    import './lab.css';

    // Each flag that is on puts body.lab-<id>: CSS-only proposals in lab.css hang on it.
    $effect(() => {
        for (const n of NOTES) document.body.classList.toggle(`lab-${n.id}`, !!labFlags[n.id]);
    });

    let expanded = $state<Record<string, boolean>>({});
    const groups = [...new Set(SHOWN.map((n) => n.group))];
    let onCount = $derived(SHOWN.filter((n) => labFlags[n.id]).length);

    function groupState(g: string): 'all' | 'some' | 'none' {
        const items = SHOWN.filter((n) => n.group === g);
        const on = items.filter((n) => labFlags[n.id]).length;
        return on === 0 ? 'none' : on === items.length ? 'all' : 'some';
    }
</script>

<style>
    .next { left:8px; right:auto !important; bottom:68px !important; }
    .next.aside { left:auto; right:26px !important; }
    .next.aside .lab-panel__toggle { float:right; }
    .next .lab-panel__toggle { float:left; }
    em { font-style:normal; opacity:.6; }
    .advanced { display: block; padding: 9px; background: #ebebef; border-radius: 8px; }
    .lab-panel input { accent-color: #484951; }
    .lab-panel .lab-panel__presets button { background: #fff; border: 1px solid #cdd6d5; border-radius: 7px; padding: 8px; }
    .lab-panel .lab-panel__presets .recommended { background: #484951; color: white; }
    .lab-panel .lab-panel__body { border-radius: 14px; padding: 14px; text-align: left; }
    .lab-panel .lab-panel__item { margin-block: 8px; }
    .lab-panel { position: fixed; right: 12px; bottom: 72px; z-index: 100000; font: 13px/1.35 system-ui, sans-serif; color: #222; }
    .lab-panel__toggle { background: #484951; color: #fff; border: 0; border-radius: 16px; padding: 6px 12px; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,.3); float: right; }
    .lab-panel__body { clear: both; margin-top: 6px; width: min(370px, calc(100vw - 28px)); max-height: 70vh; overflow: auto; background: #fff; border: 1px solid #ccc; border-radius: 8px; padding: 8px; box-shadow: 0 4px 16px rgba(0,0,0,.25); }
    .lab-panel__presets { display: flex; gap: 6px; margin-bottom: 8px; }
    .lab-panel__presets button { flex: 1; padding: 4px; cursor: pointer; }
    .lab-panel__group { border-top: 1px solid #eee; padding-top: 6px; margin-top: 6px; }
    .lab-panel__group-title { font-weight: 600; display: block; }
    .lab-panel__item { margin: 4px 0 4px 18px; }
    .lab-panel__more { border: 0; background: #eee; border-radius: 50%; width: 18px; height: 18px; font-size: 11px; cursor: pointer; margin-left: 4px; }
    .lab-panel__note { background: #f6f2fb; border-radius: 6px; padding: 6px; margin-top: 4px; }
    .lab-panel__empty { color: #888; margin: 4px 0; }
</style>
