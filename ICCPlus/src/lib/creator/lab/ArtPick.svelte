<!-- Which drawing: one of the ready ones, a sign or an emoji, a picture of one's own. `value` with several: each click adds or takes one. -->
<div class="arts" role="group" aria-label={t(label)}>
    {#if none}<button aria-pressed={!value} onclick={() => onpick('')}>None</button>{/if}
    {#each own as art (art)}<button aria-label="Your own" aria-pressed="true" title={several ? 'Take it off' : 'Your own'} onclick={() => { if (several) onpick(art); }}><img alt="" src={isOwnPicture(art) ? art : signOf(art)} /></button>{/each}
    {#each [...more, ...Object.keys(ARTS)] as name (name)}
        <button aria-label={t(name)} title={t(name)} aria-pressed={list.includes(name)} onclick={() => onpick(name)}><img alt="" src={sheet[name] ?? blockOf(name)} loading="lazy" /></button>
    {/each}
</div>
<div class="own"><input type="text" maxlength="8" aria-label="A sign or an emoji" placeholder="Or type: ★ 💖 Aa" oninput={several ? undefined : live} onchange={typed} />
    <label>Upload your own<input type="file" accept="image/*" onchange={async (e) => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (file) onpick(await shrink(file, 160, true)); }} /></label></div>

<script module lang="ts">
    import { artOf, isOwnPicture, textureOf } from '$lib/store/editor/pieces';
    import { ARTS } from '$lib/store/editor/stickers';

    const GREY = '#c3c9dc', asImage = (inner: string) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 44 44">${inner}</svg>`);
    const sheet = Object.fromEntries(Object.keys(ARTS).map((name) => [name, asImage(artOf(name, GREY))]));
    /** Two of its tiles. */
    function blockOf(name: string) {
        const drawn = textureOf({ kind: 'pattern', art: name, size: 14, gap: 6, color: GREY, opacity: 100 });
        if (!drawn) return '';
        const { svg, size } = drawn;
        return asImage(`<defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${svg}</pattern></defs><rect width="40" height="40" fill="url(#p)"/>`);
    }
    const signOf = (art: string) => asImage(artOf(art, GREY));
</script>
<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { shrink } from './shrink';

    let { label = 'Drawings', value, more = [], none = false, onpick }: { label?: string; value: string | string[] | undefined; /** Names beside the drawings: patterns. */ more?: readonly string[]; none?: boolean; onpick: (art: string) => void } = $props();
    /** Seen while it is typed. */
    function live(e: Event & { currentTarget: HTMLInputElement }) {
        const text = e.currentTarget.value.replace(/[<>&"]/g, '').trim();
        if (text) onpick('text:' + text);
    }
    function typed(e: Event & { currentTarget: HTMLInputElement }) {
        const text = e.currentTarget.value.replace(/[<>&"]/g, '').trim();
        e.currentTarget.value = '';
        if (text) onpick('text:' + text);
    }
    const several = $derived(Array.isArray(value)), list = $derived([value ?? ''].flat());
    const own = $derived(list.filter((art) => art.startsWith('text:') || isOwnPicture(art)));
</script>

<style>
    .arts { display:grid; grid-template-columns:repeat(8, 1fr); gap:3px; max-height:172px; margin:4px 0; overflow:auto; }
    button { height:34px; padding:3px; border:0; border-radius:7px; background:var(--input); color:inherit; font:10px system-ui; overflow:hidden; }
    .arts button { background:#2c2e38; color:#e6e8f0; }
    button:hover { background:#454958; }
    img { width:100%; height:100%; object-fit:contain; }
    [aria-pressed=true], [aria-pressed=true]:hover { outline:2px solid var(--action); outline-offset:-1px; background:color-mix(in srgb, var(--action), transparent 70%); }
    .own { display:grid; grid-template-columns:1fr 1fr; gap:6px; padding:3px 0 5px; }
    input[type=text], label { box-sizing:border-box; width:100%; min-width:0; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; line-height:32px; text-align:center; }
    label { cursor:pointer; }
    label input { display:none; }
</style>
