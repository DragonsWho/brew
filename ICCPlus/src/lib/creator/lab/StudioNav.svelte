<script lang="ts">
    import { app, currentComponent } from '$core/store/state/app.svelte';
    import { lab, labEnabled, labPanel } from './flags.svelte';
    import { saveToDisk } from '../../store/editor/download';
    import { rowName } from '../../store/editor/labels';
    import { history, redo, undo } from '../../store/editor/history.svelte';

    type Action = { text: string; icon: string; action: () => void };
    let { primary, secondary, focus = $bindable(), onpreview, ontest }: {
        primary: Action[]; secondary: Action[]; focus: boolean; onpreview: () => void; ontest?: () => void;
    } = $props();
    let expanded = $state(false);
    let root: HTMLElement;
    let trigger: HTMLButtonElement;
    const labels = ['Add row', 'Row list', 'Features', 'Design', 'Save / Load'];
    const tools = ['Find a choice', 'Switch theme', 'Settings', 'Clear selections', 'IDs & titles'];

    function run(action: () => void) {
        expanded = false;
        action();
    }
    function outside(event: Event) {
        if (expanded && !root.contains(event.target as Node)) expanded = false;
    }
</script>

<svelte:window onpointerdown={outside} onfocusin={outside} onkeydown={(event) => {
    if (event.key === 'Escape' && expanded) {
        expanded = false;
        trigger.focus();
    }
}} />

<nav bind:this={root} class="studio-nav" aria-label="Project" class:expanded class:focus
    onpointerenter={(event) => { if (event.pointerType === 'mouse' && !event.buttons) expanded = true; }}
    onpointerleave={(event) => { if (event.pointerType === 'mouse') expanded = false; }}>
    <button class="toggle" bind:this={trigger} aria-label="Menu" aria-expanded={expanded}
        onclick={(event) => expanded = (event.detail > 0 && matchMedia('(hover: hover)').matches) || !expanded}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2 5H18M2 10H18M2 15H18" fill="none" stroke="currentColor" stroke-width="2"/>
        </svg>
    </button>
    <div class="items" inert={!expanded}>
        <div class="top">
            <button class="brand" onclick={() => run(() => currentComponent.value = 'appMain')}>CYOA Brew · Home</button>
            <button class="back" disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo" onclick={undo}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3L4 8L9 13M4 8H14a6 6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
            <button class="back" disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo" onclick={redo}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3L20 8L15 13M20 8H10a6 6 0 0 0 0 12" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
        </div>
        {#each primary as item, i}
            <button title={item.text} onclick={() => run(item.action)}>
                <i class={item.icon}></i>{labels[i]}
            </button>
        {/each}
        {#if lab('demo-game')}<button title="The demo in a new tab: copy a row there, insert it here" onclick={() => run(() => open(location.pathname + '?demo', '_blank'))}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 14C7 11 4.500 10.500 4.500 7A5.500 5.500 0 0 1 15.500 7C15.500 10.500 13 11 13 14ZM7.500 17H12.500" stroke="currentColor" stroke-width="1.6" fill="none"/></svg> Examples</button>{/if}
        <button onclick={() => run(saveToDisk)}><i class="mdi mdi-download"></i> Download JSON</button>
        <hr/>
        <button onclick={() => run(onpreview)}><i class="mdi mdi-play"></i>Preview game</button>
        {#if ontest}<button onclick={() => run(ontest)}><i class="mdi mdi-target"></i>Test and balance</button>{/if}
        <button aria-pressed={focus} onclick={() => run(() => focus = !focus)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 7V3H7M13 3H17V7M17 13V17H13M7 17H3V13" stroke="currentColor" stroke-width="1.6" fill="none"/>
            </svg>
            {focus ? 'Exit focus' : 'Focus mode'}
        </button>
        {#if app.rows.length}
            <h3>Outline · {app.rows.length}</h3>
            <div class="outline">
                {#each app.rows as row, i}
                    <button onclick={() => run(() => document.getElementById('studio-row-' + i)?.scrollIntoView())}>
                        <small>{i + 1}</small><span>{rowName(row)}</span>
                    </button>
                {/each}
            </div>
        {/if}
        <div class="rest">
            {#each secondary as item, i}
                <button title={item.text} onclick={() => run(item.action)}>
                    <i class={item.icon}></i>{tools[i]}
                </button>
            {/each}
            {#if labEnabled}<button onclick={() => run(() => labPanel.isOpen = true)}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.500 3H12.500M8.500 3V8L4 16Q4 17.500 5.500 17.500H14.500Q16 17.500 16 16L11.500 8V3M6.500 13H13.500" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>UI lab</button>{/if}
        </div>
    </div>
</nav>

<style>
    nav { position:fixed; inset:0 auto 0 0; z-index:50; width:3px; color:var(--ink); font:500 14px/1.4 system-ui; }
    .expanded { width:min(270px,90vw); }
    .items { width:min(270px,90vw); height:100%; display:flex; flex-direction:column; padding:10px 10px 10px 34px; background:var(--panel); transform:translateX(-102%); transition:transform .16s ease-out; overflow:auto; overscroll-behavior:contain; }
    .expanded .items { transform:none; box-shadow:4px 0 18px #0003; }
    button { display:flex; align-items:center; gap:12px; background:none; border:none; color:inherit; padding:0 12px; min-height:38px; border-radius:7px; font:inherit; width:100%; }
    button:hover { background:#84848f36; }
    i, small { width:20px; font-size:19px; }
    small { font-size:12px; opacity:.75; }
    .top { display:flex; margin:0 0 12px; }
    .brand { flex:1; font-weight:700; font-size:16px; width:auto; white-space:nowrap; color:var(--accent); }
    .top .brand { padding-right:0; }
    .back { flex:none; justify-content:center; width:30px; padding:0; }
    .back:disabled { opacity:.35; background:none; }
    h3 { margin:17px 12px 6px; font:650 11px system-ui; letter-spacing:1.3px; text-transform:uppercase; opacity:.8; }
    .outline { overflow:auto; min-height:42px; }
    span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .rest { margin-top:auto; border-top:1px solid #8885; padding-top:8px; }
    hr { margin:8px; }
    .toggle { position:absolute; left:0; top:calc(50% - 22px); z-index:1; width:33px; min-height:44px; justify-content:center; padding:0; background:var(--panel); border-radius:0 9px 9px 0; box-shadow:1px 1px 6px #0003; }
    .focus:not(.expanded) .toggle { opacity:.4; }
    .expanded .toggle { background:var(--header); box-shadow:none; }
    @media(max-width:650px) { .expanded { z-index:65; } .items { padding-bottom:calc(20px + env(safe-area-inset-bottom)); } .outline { flex:none; } }
    @media(prefers-reduced-motion:reduce) { .items { transition:none; } }
</style>
