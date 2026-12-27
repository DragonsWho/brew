<!-- Settings of the game: what many games need first, the rest one click away. Fonts and colors are in the look. -->
<SideDrawer title="Settings" {onclose}>
    {#if !compatSource.value}<div class="tabs" role="tablist">{#each TABS as [id, name] (id)}<button role="tab" aria-selected={tab === id} onclick={() => tab = id}>{t(name)}</button>{/each}</div>{/if}
    {#if tab === 'loader' && !compatSource.value}<LoaderSettings />
    {:else}<div class="settings">
        <GameName />
        <p class="about">On the loading screen, the tab of the browser and the card on cyoa.cafe. Left empty, it is the first heading of the game.</p>
        <input type="search" placeholder="Find a setting…" aria-label="Find a setting" bind:value={query} />
        <Fields of={app} fields={query.trim() ? [...GAME, ...GAME_MORE] : GAME} {query} isAllOpen />
        {#if !query.trim()}
            <Language />
            <label class="minus">A minus typed into the price window means
                <select value={typedMinus.means} onchange={(e) => setTypedMinus(e.currentTarget.value as 'takes' | 'gives')}>
                    <option value="takes">the card takes points</option>
                    <option value="gives">the card gives points, as in All settings</option>
                </select>
            </label>
            <button class="wide" onclick={() => { onclose(); paint.on = true; }}>Colors and fonts are in the look of the game</button>
            <details bind:open={isMore}>
                <summary>Advanced</summary>
                {#if isMore}
                    <Fields of={app} fields={GAME_MORE} isFolded />
                    <details class="inner">
                        <summary>Ids</summary>
                        <p>Every row and card has an id: requirements, effects and saved builds find it by that.</p>
                        {#if !compatSource.value}
                            <button class="wide" onclick={readable}>{isSure ? 'Yes, change them' : 'Make ids readable'}</button>
                            <p>{done || (isSure ? 'Is the game published? Saved builds will not find the renamed cards.' : 'Random ids become short titles.')}</p>
                        {/if}
                        <button class="wide" onclick={idsAsCsv}>Save a list of ids and titles (.csv)</button>
                    </details>
                    {#if ownLooks.length}
                        <details class="inner">
                            <summary>Looks of their own</summary>
                            <p>{ownLooks.length} rows and cards do not follow the look of the game.</p>
                            <button class="wide" onclick={() => dropOwn(ownLooks)}>Make them like the others</button>
                        </details>
                    {/if}
                    <details class="inner">
                        <summary>CSS</summary>
                        <p>For what the look cannot do. It counts as soon as you write it.</p>
                        <textarea rows="10" spellcheck="false" aria-label="CSS" value={withSkin(app.customCSS ?? '', '')} oninput={(e) => { const css = e.currentTarget.value; clearTimeout(later); later = setTimeout(() => { app.customCSS = css; applyCustomCSS(gameCss()); }, 400); }}></textarea>
                    </details>
                {/if}
            </details>
        {/if}
    </div>{/if}
</SideDrawer>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { applyCustomCSS } from '$core/store/styling/styling';
    import { compatSource } from '$lib/compat/session.svelte';
    import { gameCss } from '$lib/store/editor/game-css';
    import { dropOwn } from '$lib/store/editor/paint.svelte';
    import { withSkin } from '$lib/store/editor/skin';
    import { idsAsCsv, nameIds } from '$lib/store/editor/readable-ids';
    import { GAME, GAME_MORE } from './fields';
    import Language from './Language.svelte';
    import Fields from './Fields.svelte';
    import GameName from './GameName.svelte';
    import LoaderSettings from './LoaderSettings.svelte';
    import { paint } from './paint.svelte';
    import { setTypedMinus, typedMinus } from './price.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
    let query = $state(''), done = $state('');
    let isMore = $state(false), isSure = $state(false);
    const TABS = [['game', 'Game'], ['loader', 'Loading screen']] as const;
    let tab = $state<'game' | 'loader'>('game');
    const ownLooks = $derived([...app.rows, ...app.backpack].flatMap((row) => [row, ...row.objects]).filter((item) => item.isPrivateStyling));
    let later: ReturnType<typeof setTimeout>;
    function readable() {
        if (isSure) {
            const count = nameIds(true);
            done = count ? t('{} ids changed.', count) : t('All ids are readable already.');
        }
        isSure = !isSure;
    }
</script>

<style>
    * { box-sizing:border-box; }
    .settings { padding:0 16px 40px; font:14px/1.4 system-ui; }
    .tabs { display:flex; gap:4px; margin:0 16px 14px; padding:3px; border-radius:10px; background:#85889430; }
    .tabs button { flex:1; min-height:30px; padding:0 8px; border:0; border-radius:8px; background:transparent; color:inherit; font:14px system-ui; }
    .tabs [aria-selected=true] { background:var(--input); font-weight:600; }
    input { width:100%; height:36px; margin-bottom:10px; padding:0 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    summary { display:flex; align-items:center; min-height:44px; font-weight:600; cursor:pointer; }
    .settings > details { margin-top:14px; border-top:1px solid #8883; }
    summary::before { content:''; width:7px; height:7px; margin:0 12px 0 2px; border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(-45deg); opacity:.7; }
    details[open] > summary::before { transform:rotate(45deg); }
    summary { list-style:none; } summary::-webkit-details-marker { display:none; }
    .settings > details > :global(:not(summary)) { margin-left:12px; }
    .inner { border-top:1px solid #8883; }
    .about { margin-bottom:16px; }
    .minus { display:block; margin:10px 0; }
    .minus select { width:100%; height:36px; margin-top:4px; padding:0 8px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    p { margin:4px 0 8px; font-size:12.5px; opacity:.75; }
    .wide { width:100%; min-height:38px; margin-top:8px; border:0; border-radius:9px; background:#85889430; color:inherit; font:inherit; }
    .wide:hover { background:#85889450; }
    textarea { width:100%; padding:9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:13px/1.5 ui-monospace, monospace; tab-size:4; }
    @media (max-width:650px) { input, textarea { font-size:16px; } input { height:42px; } }
</style>
