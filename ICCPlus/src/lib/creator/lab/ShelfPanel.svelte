<!-- A thing changed where it lies, on the shelf: the game does not notice. Everything else is changed on the page, where it is seen. -->
<SidePanel {at} label="On the shelf" title={nameOfThing({ ...it, data }, reqSentence)} onclose={leave} tools={[{ name: 'Delete', act: drop }]}>
    <section>
        {#if it.kind === 'card' || it.kind === 'row'}<label>Title <input value={plainText(data.title ?? '')} oninput={(e) => data.title = plain(e.currentTarget.value)} /></label>{/if}
        <label>{it.kind === 'rules' ? 'Name' : 'Your note'} <input {@attach (el) => { if (isNote) el.focus(); }} placeholder={it.kind === 'rules' ? 'A name…' : 'Only you see it, here'} bind:value={note} onkeydown={(e) => { if (e.key === 'Enter') leave(); }} /></label>
        {#if textKey}
            {#if isPlain(data[textKey])}<label>Text <textarea rows="3" value={plainText(data[textKey] ?? '')} oninput={(e) => data[textKey] = plain(e.currentTarget.value)}></textarea></label>
            {:else}<small>Its text is formatted: put the card into the game to change it.</small>{/if}
            <div class="line picture-line">
                {#if data.image}<img src={data.image} alt="" /><button onclick={() => file.click()}>Replace</button><button style:flex="0 0 34px" aria-label="Remove the picture" title="Remove the picture" onclick={() => data.image = ''}><Icon name="x" /></button>
                {:else}<button onclick={() => file.click()}>Add a picture</button>{/if}
            </div>
            <input type="file" accept="image/*" hidden bind:this={file} onchange={picture} />
        {/if}
    </section>
    {#if it.kind === 'card' || it.kind === 'price'}
        <section>
            {#if it.kind === 'card'}<h4>Prices</h4>{/if}
            {#each prices as score, i (score.idx)}
                <div class="line"><span>{score.beforeText}</span>
                    {#if isSimple(score)}<input class="number" type="number" min="0" aria-label="Amount" value={Math.abs(score.value)} oninput={(e) => { const n = Math.abs(e.currentTarget.valueAsNumber); if (!Number.isNaN(n)) score.value = score.value < 0 ? -n : n; }} />{:else}…{/if}
                    <span>{score.afterText}</span>{#if it.kind === 'card'}<button class="drop" aria-label="Remove" title="Remove" onclick={() => prices.splice(i, 1)}><Icon name="x" /></button>{/if}</div>
            {/each}
            {#if it.kind === 'card' && free}<button class="all" onclick={() => addPrice(data, free, 5)}>+ Price</button>{/if}
        </section>
    {/if}
    {#if it.kind !== 'price'}
        {@const list = (it.kind === 'rules' ? data : data.requireds ?? []) as Requireds[]}
        <section>
            <h4>Needs</h4>
            {#each list as req (req)}<div class="line"><span class="rule">{reqSentence(req)}</span><button class="drop" aria-label="Remove" title="Remove" onclick={() => list.splice(list.indexOf(req), 1)}><Icon name="x" /></button></div>{/each}
            {#if !isForeign(it)}<button class="all" onclick={rules}>{list.length ? 'Change' : '+ Requirement'}</button>{/if}
        </section>
    {/if}
</SidePanel>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Requireds, Score } from '$core/store/types';
    import { addPrice, copyOf } from '$lib/store/editor/objects';
    import { changeThing, isForeign, nameOfThing, takeOff, type Thing } from '$lib/store/editor/shelf.svelte';
    import { isSimple } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import SidePanel from './SidePanel.svelte';

    let { it, at, isNote, onclose, onrules }: { it: Thing; at: HTMLElement; /** Opened to write one. */ isNote?: boolean; onclose: () => void; onrules: (id: string) => void } = $props();
    // svelte-ignore state_referenced_locally
    const before = JSON.stringify(it.data);
    const data = $state(JSON.parse(before));
    // svelte-ignore state_referenced_locally
    let note = $state(it.name ?? '');
    let isGone = false, file = $state<HTMLInputElement>()!;
    const textKey = $derived(it.kind === 'card' ? 'text' : it.kind === 'row' ? 'titleText' : undefined);
    const prices = $derived((it.kind === 'price' ? data : data.scores ?? []) as Score[]);
    const free = $derived(isForeign(it) ? undefined : app.pointTypes.find(({ id }) => !prices.some((score) => score.id === id))?.id);
    const isPlain = (text: string | undefined) => !/<(?!br\b)/i.test(text ?? '');
    const plain = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>');
    function save() {
        if (!isGone && (JSON.stringify(data) !== before || note.trim() !== (it.name ?? ''))) changeThing(it, copyOf(data), note);
    }
    // Closed first; then there are no props any more.
    function drop() {
        const what = it;
        isGone = true;
        onclose();
        takeOff(what);
    }
    function rules() {
        const { id } = it, ask = onrules;
        leave();
        ask(id);
    }
    function leave() {
        save();
        onclose();
    }
    function picture() {
        const reader = new FileReader(), what = file.files?.[0];
        if (!what) return;
        reader.onload = () => { data.image = reader.result; delete data.imageLink; };
        reader.readAsDataURL(what);
    }
</script>

<style>
    label { display:block; margin-bottom:7px; font-size:12.5px; }
    label input, textarea { display:block; width:100%; margin-top:2px; padding:0 9px; font-size:14px !important; }
    textarea { padding:6px 9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; resize:vertical; }
    .line { margin-bottom:5px; }
    .line span { flex:none; }
    .line .rule { flex:1; min-width:0; }
    .number { width:74px; padding:0 8px; }
    .drop { flex:0 0 34px !important; margin-left:auto; }
    img { width:54px; height:34px; object-fit:cover; border-radius:6px; }
</style>
