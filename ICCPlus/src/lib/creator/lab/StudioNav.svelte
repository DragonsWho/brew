<script lang="ts">
    import { app, currentComponent, currentTheme } from '$core/store/state/app.svelte';
    import { saveToDisk } from '../../store/editor/download';

    type Action = { text: string; icon: string; action: () => void };
    const { primary, secondary }: { primary: Action[]; secondary: Action[] } = $props();
    let expanded = $state(false);
    const labels = ['Add row', 'Row list', 'Features', 'Design', 'Save / Load'];
    const tools = ['Find a choice', 'Switch theme', 'Settings', 'Clear selections', 'IDs & titles'];
</script>

<nav class:dark={currentTheme.value === 'dark'} class:expanded aria-label="Project">
    <button class="brand" onclick={() => currentComponent.value = 'appMain'} title="Return to menu">
        <svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#bc6a33" d="M2 6h16v2h2a4 4 0 0 1 0 8h-4a8 8 0 0 1-14-5Zm16 4v1l-.5 3H20a2 2 0 0 0 0-4ZM2 20h17v2H2Z"/>
        </svg> Cafe ICC
    </button>
    <button class="toggle" aria-expanded={expanded} onclick={() => expanded = !expanded}><i class="mdi mdi-menu"></i> Menu</button>
    <div class="items">
        {#each primary as item, i}
            <button class:primary={i === 0} title={item.text} onclick={() => { expanded = false; item.action(); }}>
                <i class={item.icon}></i>{labels[i]}
            </button>
        {/each}
        <button onclick={() => { expanded = false; saveToDisk(); }}><i class="mdi mdi-download"></i> Download JSON</button>
        {#if app.rows.length}
            <h3>Outline · {app.rows.length}</h3>
            <div class="outline">
                {#each app.rows as row, i}
                    <button onclick={() => {
                        expanded = false;
                        document.getElementById('studio-row-' + i)?.scrollIntoView();
                    }}>
                        <small>{i + 1}</small><span>{row.debugTitle || row.title.replace(/<[^>]*>/g, '') || 'Untitled row'}</span>
                    </button>
                {/each}
            </div>
        {/if}
        <div class="rest">
            {#each secondary as item, i}
                <button title={item.text} onclick={() => { expanded = false; item.action(); }}>
                    <i class={item.icon}></i>{tools[i]}
                </button>
            {/each}
        </div>
    </div>
</nav>

<style>
    nav { position: fixed; inset: 0 auto 0 0; z-index: 6; background: #f5f7f7; color: #314543; border-right: 1px solid #142f3320; width: 214px; display:flex; flex-direction:column; padding: 14px; font: 500 14px/1.4 system-ui; }
    .dark { background: #202b2c; color: #edf6f5; }
    .items { display:flex; flex-direction:column; overflow:auto; flex:1; }
    button { display:flex; align-items:center; gap:12px; background:none; border:none; color:inherit; padding:0 12px; min-height:38px; border-radius:8px; font:inherit; width:100%; }
    button:hover { background:#75989026; }
    i, small { width:20px; font-size:19px; }
    small { font-size:12px; opacity:.7; }
    .brand { font: bold 23px Georgia; letter-spacing:-1px; margin-bottom:18px; }
    .primary { background:#176858; color:white; margin-bottom:8px; }
    .primary:hover { background:#125247; }
    h3 { margin:22px 12px 6px; font: 650 11px system-ui; letter-spacing:1.3px; text-transform:uppercase; opacity:.8; }
    .outline { overflow:auto; min-height:42px; }
    span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .rest { margin-top:auto; border-top:1px solid #75989044; padding-top:8px; }
    .toggle { display:none; }
    @media(max-width:760px) {
        nav { width:100%; bottom:auto; padding:5px 12px; box-shadow:0 1px 6px #102a291a; max-height:85vh; }
        .brand { margin:0; width:fit-content; }
        .toggle { display:flex; position:absolute; top:5px; right:12px; width:auto; }
        nav:not(.expanded) .items { display:none; }
        .items { flex:auto; }
    }
</style>
