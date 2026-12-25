<!-- What is not the same in the open game and in another copy of it. -->
<SideDrawer title="What is different" isOver onback={onclose} {onclose}>
    <div class="all">
        <p class="who"><b>{openName}</b> open now<br /><b>{otherName}</b> the other one</p>
        {#if error}<p class="error" role="alert">{error}</p>
        {:else if !list}<p>Comparing…</p>
        {:else if !list.length}<p>They are the same.</p>{/if}
        {#each groups as { title, items } (title)}
            {#if items.length}
                <h4>{title} <small>{items.length}</small></h4>
                <ul>
                    {#each items.slice(0, isLong ? undefined : MANY) as it, i (i)}
                        <li>
                            <button disabled={it.kind === 'deleted' || !it.id} title={it.kind !== 'deleted' && it.id ? 'Show it on the page' : undefined} onclick={() => show(it)}>
                                <b>{it.name || t('The game itself')}</b><small>{[it.isRow && it.id && t('section'), ...it.what.map((word) => t(word))].filter(Boolean).join(' · ')}</small>
                            </button>
                            {#each it.texts as [open, other], n (n)}
                                <div class="texts">{#if open}<p><i>Here</i>{short(open)}</p>{/if}{#if other}<p><i>There</i>{short(other)}</p>{/if}</div>
                            {/each}
                        </li>
                    {/each}
                </ul>
                {#if items.length > MANY && !isLong}<button class="link" onclick={() => isLong = true}>and {items.length - MANY} more</button>{/if}
            {/if}
        {/each}
    </div>
</SideDrawer>

<script lang="ts">
    import { onMount } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { readProject } from '$core/store/format/read';
    import { projectForSlot } from '$lib/compat/session.svelte';
    import { readFromAccount } from '$lib/store/editor/account.svelte';
    import { readDraft } from '$lib/store/editor/drafts.svelte';
    import { treeOf } from '$lib/store/editor/tree';
    import { differences, type Difference } from '$lib/store/editor/what-changed';
    import { t } from '$lib/store/editor/words.svelte';
    import { showCard } from './rule.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { id, openName, otherName, onclose }: { id: string; openName: string; otherName: string; onclose: () => void } = $props();
    const MANY = 40;
    let list = $state.raw<Difference[]>(), error = $state(''), isLong = $state(false);
    // From the other one to the open one.
    const groups = $derived((['added', 'deleted', 'changed'] as const).map((kind) => ({ title: { added: t('Only in the open one'), deleted: t('Only in the other one'), changed: t('Not the same') }[kind], items: (list ?? []).filter((it) => it.kind === kind) })));
    const short = (text: string) => text.length > 300 ? text.slice(0, 299) + '…' : text;
    onMount(async () => {
        try {
            const kept = await readDraft(id), other = kept ? JSON.parse(await kept.text()) : await readFromAccount(id);
            // Both by the same road, so that what a file does not say is the same in both.
            const tree = (project: unknown) => treeOf(readProject(project).project);
            list = differences(tree(other), tree(JSON.parse(JSON.stringify(projectForSlot()))), !kept).map((it) => ({ ...it, texts: it.texts.map(([was, is]) => [is, was] as [string, string]) }));
        } catch (e) { console.error(e); error = (e as Error).message; }
    });
    function show({ id, isRow }: Difference) {
        if (!isRow) return showCard(id!);
        document.querySelector(`[data-place-row="${app.rows.findIndex((row) => row.id === id)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
</script>

<style>
    .all { padding:0 20px 34px; font:14px/1.45 system-ui; }
    p { margin:8px 0 12px; }
    .who { opacity:.85; }
    h4 { margin:20px 0 4px; font:600 15px system-ui; }
    h4 small { display:inline; margin-left:4px; }
    ul { margin:0 -8px; padding:0; list-style:none; }
    small { display:block; font-size:12.5px; font-weight:400; opacity:.75; }
    b { font-weight:600; }
    button { border:0; background:transparent; color:inherit; font:inherit; cursor:pointer; }
    li > button { display:block; width:100%; padding:6px 8px; border-radius:8px; text-align:left; }
    li > button:hover:not(:disabled) { background:#85889430; }
    li > button:disabled { cursor:default; }
    .texts { margin:0 8px 10px; font-size:13px; }
    .texts p { display:grid; grid-template-columns:44px minmax(0, 1fr); margin:3px 0; overflow-wrap:anywhere; }
    i { font-style:normal; opacity:.6; }
    .link { padding:4px 0; text-decoration:underline; }
    .error { padding:8px 11px; border-radius:8px; background:#a3263a28; }
</style>
