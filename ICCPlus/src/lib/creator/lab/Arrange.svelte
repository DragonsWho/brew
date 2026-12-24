<!-- The author arranges the editor (lab own-bar): the toolbar, the menu, the side of the panels. bar.svelte.ts keeps it. -->
<SideDrawer title="Arrange the editor" {onclose}>
    <div class="arrange">
        <section>
            <h3>Toolbar</h3>
            <div class="choice" role="group" aria-label="Where the toolbar stands">
                {#each PLACES as [id, name] (id)}<button aria-pressed={bar.place === id} onclick={() => arrange({ place: id })}>{t(name)}</button>{/each}
            </div>
            <p>Or drag it by its handle to any edge. At the bottom it is a part of the bar with the points: there the tools and the points can each be pulled along the bar. The player sees only the points.</p>
            {#if bar.place === 'free'}<label class="check"><input type="checkbox" checked={bar.isFlat} onchange={() => arrange({ isFlat: !bar.isFlat })} />Lying, not upright</label>{/if}
            {#if bar.place !== 'bottom'}<label class="check"><input type="checkbox" checked={bar.isNamed} onchange={() => arrange({ isNamed: !bar.isNamed })} />Words under the icons</label>{/if}
        </section>
        <section>
            <h3>Its tools</h3>
            <OrderList label="Tools of the toolbar" ids={bar.tools} all={TOOL_IDS} nameOf={nameOfTool} change={(tools) => arrange({ tools })} />
        </section>
        <section>
            <h3>Menu</h3>
            <OrderList label="What the menu has" ids={bar.menu} all={MENU_IDS} nameOf={nameOfTool} change={(menu) => arrange({ menu })} />
        </section>
        <section>
            <h3>The menu and the panels open</h3>
            <div class="choice" role="group" aria-label="Where the panels open">
                {#each SIDES as [id, name] (id)}<button aria-pressed={bar.panels === id} onclick={() => arrange({ panels: id })}>{t(name)}</button>{/each}
            </div>
        </section>
        <section>
            <h3>Keys</h3>
            <Keys />
        </section>
        <section class="end">
            <button onclick={startAgain}>As it was at first</button>
            <button onclick={copy}>{isCopied ? 'Copied' : 'Copy this setup'}</button>
            <input aria-label="Paste a setup" placeholder="Paste a setup…" onpaste={(e) => { e.preventDefault(); const text = e.clipboardData?.getData('text') ?? ''; if (text.trim()[0] === '{') arrange(readSetup(text)); }} />
        </section>
    </div>
</SideDrawer>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { arrange, bar, MENU_IDS, nameOfTool, readSetup, startAgain, TOOL_IDS, type Place, type Side } from './bar.svelte';
    import Keys from './Keys.svelte';
    import OrderList from './OrderList.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
    const PLACES: [Place, string][] = [['left', 'Left'], ['top', 'Top'], ['right', 'Right'], ['bottom', 'With the points'], ['free', 'Anywhere']];
    const SIDES: [Side, string][] = [['left', 'Left'], ['top', 'Top'], ['right', 'Right']];
    let isCopied = $state(false);
    async function copy() {
        await navigator.clipboard.writeText(JSON.stringify(bar));
        isCopied = true;
        setTimeout(() => isCopied = false, 1500);
    }
</script>

<style>
    * { box-sizing:border-box; }
    .arrange { padding:2px 16px 24px; font:14px/1.4 system-ui; }
    section { break-inside:avoid; margin-bottom:18px; }
    h3 { margin:0 0 7px; font:600 14px system-ui; }
    p { margin:7px 0; font-size:13px; opacity:.75; }
    .choice { display:flex; flex-wrap:wrap; gap:4px; }
    button { min-height:34px; padding:0 12px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button[aria-pressed=true] { background:var(--action); color:#fff; }
    .check { display:flex; align-items:center; gap:9px; min-height:34px; }
    .check input { width:16px; height:16px; margin:0; accent-color:var(--action); }
    .end { display:flex; flex-wrap:wrap; gap:6px; }
    .end input { flex:1 1 100%; height:34px; padding:0 11px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
</style>
