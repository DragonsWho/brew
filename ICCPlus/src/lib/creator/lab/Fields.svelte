<!-- One form for every settings table (fields.ts): groups that fold, a field under the one it belongs to, a search over all of them. -->
{#each groups as { name, fields: inside, count } (name)}
    {#if flat}
        <div class="fields">{#each inside as field (field.key + field.kind + field.under)}{@render one(field)}{/each}</div>
    {:else}
        <details class="fields" open={!!wish || isOpen.has(name)} ontoggle={(e) => { if (wish) return; if (e.currentTarget.open) isOpen.add(name); else isOpen.delete(name); }}>
            <summary>{t(name)}{#if count}<b title="Set here">{count}</b>{/if}</summary>
            {#each inside as field (field.key + field.kind + field.under)}{@render one(field)}{/each}
        </details>
    {/if}
{/each}
{#if wish && !groups.length}<p>Nothing with “{query.trim()}”.</p>{/if}

{#snippet one(field: Field)}
    {@const value = of[field.key] ?? field.empty}
    {@const id = uid + field.key + (field.under ?? '')}
    {@const isShut = !!field.lock && !!isTaken}
    <div class="field is-{field.kind ?? 'check'}" style:--deep={depthOf(field)}>
        {#if field.kind === 'note'}
            <p class="warn" role="status">{field.say!(of)}</p>
        {:else if !field.kind}
            <label><input type="checkbox" disabled={isShut} checked={!!value} onchange={(e) => check(field, e.currentTarget.checked)} /><span>{t(field.name)}</span></label>
        {:else}
            <label for={id}>{t(field.name)}</label>
            {#if field.kind === 'number'}
                <span class="number"><input {id} type="number" step="any" min={field.min} disabled={isShut} {@attach numberField(() => value, (n) => put(field, Math.max(field.min ?? -Infinity, n)))} />{t(field.unit ?? '')}</span>
            {:else if field.kind === 'range'}
                <span class="number"><input {id} type="range" min={field.min} max={field.max} step={field.step ?? 1} disabled={isShut} value={value} oninput={(e) => put(field, e.currentTarget.valueAsNumber)} /><output for={id}>{value} {t(field.unit ?? '')}</output></span>
            {:else if field.kind === 'text'}
                <input {id} disabled={isShut} value={value ?? ''} oninput={(e) => put(field, e.currentTarget.value)} />
            {:else if field.kind === 'long' || field.kind === 'code'}
                <textarea {id} rows="3" disabled={isShut} value={value ?? ''} oninput={(e) => put(field, e.currentTarget.value)}></textarea>
            {:else if field.kind === 'select' || field.kind === 'one'}
                {@const options = field.options!()}
                {@const at = options.findIndex((option) => option.value === value)}
                <select {id} disabled={isShut} value={at} onchange={(e) => put(field, options[Number(e.currentTarget.value)]?.value ?? '')}>
                    {#if field.kind === 'one' || at < 0}<option value={-1}>{value && at < 0 ? value : 'None'}</option>{/if}
                    {#each options as option, i (i)}<option value={i}>{t(option.text)}</option>{/each}
                </select>
            {:else if field.kind === 'many'}
                {@const options = field.options!()}
                {@const chosen = (value ?? []) as string[]}
                <span class="many">
                    {#each chosen as item (item)}<span class="chip">{options.find((option) => option.value === item)?.text ?? item}<button disabled={isShut} aria-label="Remove" onclick={() => put(field, chosen.filter((other) => other !== item))}><Icon name="x" /></button></span>{/each}
                    <select {id} disabled={isShut} value="" onchange={(e) => { put(field, [...chosen, e.currentTarget.value]); e.currentTarget.value = ''; }}>
                        <option value="" hidden>+ Add</option>
                        {#each options.filter((option) => !chosen.includes(option.value)) as option (option.value)}<option value={option.value}>{t(option.text)}</option>{/each}
                    </select>
                </span>
            {:else if field.kind === 'color'}
                <button {id} class="swatch" disabled={isShut} style:--swatch={value} aria-label="{t(field.name)}: {value}" aria-expanded={picking === field.key} onclick={() => picking = picking === field.key ? '' : field.key}></button>
                {#if picking === field.key}<div class="whole"><ColorPick value={String(value).slice(0, 7)} label={t(field.name)} hues={huesOf(recipe())} onpick={(hex) => put(field, hex + String(value).slice(7))} /></div>{/if}
            {:else if field.kind === 'picture'}
                <span class="number">
                    <label class="file">{#if value}<img src={value} alt="" />Change{:else}Choose{/if}<input {id} type="file" accept="image/*" disabled={isShut} onchange={(e) => { void take(field, e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
                    {#if value}<button class="no" disabled={isShut} aria-label="No picture" title="No picture" onclick={() => put(field, '')}><Icon name="x" /></button>{/if}
                </span>
            {/if}
        {/if}
        {#if field.help}<small>{t(field.help)}</small>{/if}
    </div>
{/snippet}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { untrack } from 'svelte';
    import { SvelteSet } from 'svelte/reactivity';
    import { huesOf, recipe } from '$lib/store/editor/palette';
    import ColorPick from './ColorPick.svelte';
    import type { Field, Item } from './fields';
    import { numberField } from './number-field.svelte';

    let { of, fields, isTaken = false, query = '', flat = false, isAllOpen = false, isFolded = false, write }: {
        of: Item; fields: Field[]; /** The card is taken now: what the engine counts on is shut. */ isTaken?: boolean;
        query?: string; /** No groups. */ flat?: boolean; isAllOpen?: boolean; isFolded?: boolean;
        /** Where changes go, if not into `of` itself: a look has its own rules (paint.svelte.ts). */ write?: (values: Item) => void;
    } = $props();
    const uid = $props.id();
    const wish = $derived(query.trim().toLowerCase());
    let picking = $state('');

    const parentOf = (field: Field) => fields.find((other) => other.key === field.under && (!other.kind || other.kind === 'picture'));
    const isThere = (field: Field): boolean => {
        if (field.when && !field.when(of)) return false;
        if (!field.under) return true;
        const parent = parentOf(field);
        return !!of[field.under] && (!parent || isThere(parent));
    };
    const depthOf = (field: Field): number => { const parent = field.under ? parentOf(field) : undefined; return field.under ? 1 + (parent ? depthOf(parent) : 0) : 0; };
    /** The ones that belong to what is found come along, and so do those above it. */
    const has = (field: Field): boolean => {
        if (!wish) return true;
        const says = (one: Field) => `${one.name} ${one.group} ${one.help ?? ''} ${t(one.name)} ${t(one.group ?? '')} ${t(one.help ?? '')} ${one.key}`.toLowerCase().includes(wish);
        for (let at: Field | undefined = field; at; at = at.under ? parentOf(at) : undefined) if (says(at)) return true;
        return fields.some((other) => other.under === field.key && says(other));
    };
    const isSet = (field: Field) => !field.kind && !field.under && !!of[field.key];
    const groups = $derived([...new Set(fields.map(({ group }) => group))].map((name) => {
        const inside = fields.filter((field) => field.group === name && isThere(field) && has(field));
        return { name, fields: inside, count: inside.filter(isSet).length };
    }).filter((group) => group.fields.length));
    // What is set stands open: the reason to come here is mostly to change it.
    const isOpen = new SvelteSet(untrack(() => isFolded ? [] : isAllOpen ? fields.map(({ group }) => group) : fields.filter((field) => isSet(field) && isThere(field)).map(({ group }) => group)));

    const save = (values: Item) => write ? write(values) : Object.assign(of, values);
    function put(field: Field, value: unknown) {
        save({ [field.key]: value, ...field.also?.(value) });
        field.after?.(of, value);
    }
    function check(field: Field, isOn: boolean) {
        save({ [field.key]: isOn, ...field.also?.(isOn) });
        if (isOn) Object.assign(of, field.on?.());
        else if (field.clear) for (const key of [field.key, ...(field.clear === true ? [] : field.clear)]) delete of[key];
        field.after?.(of, isOn);
    }
    async function take(field: Field, file?: File) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => put(field, reader.result);
        reader.readAsDataURL(file);
    }
</script>

<style>
    .warn { margin:4px 0; padding:7px 10px; border-radius:8px; background:#d9930030; font-size:13px; }
    * { box-sizing:border-box; }
    select { appearance:auto; }
    .fields { font:14px/1.4 system-ui; }
    p { margin:14px 0; opacity:.75; }
    details { border-top:1px solid #8883; }
    summary { display:flex; align-items:center; gap:8px; min-height:42px; font-weight:600; cursor:pointer; list-style:none; }
    summary::-webkit-details-marker { display:none; }
    summary::before { content:''; width:7px; height:7px; margin:0 4px 0 2px; border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(-45deg); transition:transform .12s; opacity:.7; }
    details[open] > summary::before { transform:rotate(45deg); }
    summary b { padding:0 8px; border-radius:10px; background:var(--action); color:#fff; font-size:12px; line-height:19px; }
    details[open] { padding-bottom:10px; }
    .field { display:grid; grid-template-columns:minmax(0, 128px) minmax(0, 1fr); align-items:center; gap:2px 10px; margin-left:calc(var(--deep) * 14px); padding:4px 0; }
    .is-check, .is-long, .is-code { grid-template-columns:minmax(0, 1fr); }
    .is-check label { display:flex; align-items:flex-start; gap:10px; min-height:26px; padding-top:3px; }
    .is-check input { flex:none; width:18px; height:18px; margin:1px 0 0; accent-color:var(--action); }
    small { grid-column:1 / -1; font-size:12.5px; opacity:.72; }
    .is-check small { margin-left:28px; }
    input:not([type=checkbox], [type=file], [type=range]), select, textarea { width:100%; min-width:0; min-height:34px; padding:0 9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    textarea { padding:7px 9px; resize:vertical; }
    .number { display:flex; align-items:center; gap:7px; }
    .number input:not([type=file], [type=range]) { width:96px; }
    [type=range] { flex:1; min-width:0; min-height:34px; accent-color:var(--action); }
    output { min-width:46px; text-align:right; font-variant-numeric:tabular-nums; opacity:.8; }
    .many { display:flex; flex-wrap:wrap; gap:5px; }
    .many select { width:auto; max-width:100%; flex:0 1 92px; }
    .chip { display:inline-flex; align-items:center; max-width:100%; min-height:30px; padding-left:11px; border-radius:15px; background:var(--action); color:#fff; }
    button { border:0; background:transparent; color:inherit; font:inherit; }
    .chip button { padding:0 10px 0 7px; }
    .swatch { width:52px; height:32px; border-radius:8px; background:var(--swatch); box-shadow:inset 0 0 0 1px #8889; }
    .whole { grid-column:1 / -1; padding:6px 0; }
    .file { display:flex; align-items:center; gap:8px; min-height:34px; padding:0 13px; border-radius:8px; background:var(--input); cursor:pointer; }
    .file img { max-width:44px; height:26px; object-fit:cover; border-radius:4px; }
    .file input { display:none; }
    .no { width:32px; height:32px; }
    :disabled, .file:has(:disabled) { opacity:.5; }
    @media (max-width:650px) {
        .field { padding:6px 0; }
        input:not([type=checkbox], [type=file], [type=range]), select, textarea, .file { min-height:42px; font-size:16px; }
        .is-check label { min-height:34px; padding-top:7px; } .is-check input { width:21px; height:21px; }
        summary { min-height:48px; }
    }
</style>
