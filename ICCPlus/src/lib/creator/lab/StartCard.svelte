<!-- Lab 'start-card': a "Getting started" card for an empty project (classic ICC had an in-app FAQ).
     Read-only guide: it points at the real controls, it does not act. Dismiss is remembered. -->
{#if show}
    <div class="lab-start" role="note">
        <div class="lab-start-head">
            <strong>Getting started</strong>
            <button type="button" class="lab-start-x" onclick={dismiss} aria-label="Hide">×</button>
        </div>
        <ol>
            {#each STEPS as s (s.title)}
                <li><i class="mdi {s.icon}"></i><div><b>{s.title}</b> – {s.text}</div></li>
            {/each}
        </ol>
        <div class="lab-start-looks">
            <b>Pick a ready look</b> (you can change it later in Design):
            <TemplatePreviews compact onpick={(i) => Object.assign(app.styling, styleTemplates()[i])} />
        </div>
        <div class="lab-start-foot">This card shows while the project has no rows.</div>
    </div>
{/if}

<script lang="ts">
    import { app, currentComponent } from '$core/store/state/app.svelte';
    import { lab } from './flags.svelte';
    import TemplatePreviews from './TemplatePreviews.svelte';
    import { styleTemplates } from '../Features/style-templates';

    const KEY = 'cafeicc-start-card-hidden';
    let hidden = $state(typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1');
    const show = $derived(lab('start-card') && !lab('first-row') && !hidden && currentComponent.value === 'appCyoaCreator' && (app.rows?.length ?? 0) === 0);
    function dismiss() { hidden = true; localStorage.setItem(KEY, '1'); }

    const STEPS = [
        { icon: 'mdi-folder-plus', title: 'Add a row', text: 'click the big + box (or "Create New Row" in the left menu). A row is a section: title, text, image and its choices.' },
        { icon: 'mdi-wrench', title: 'Add choices', text: 'the wrench on a row opens it for editing; there "New choice" adds a card. Type its title and text, add an image.' },
        { icon: 'mdi-tools', title: 'Points', text: 'Features → Points creates a currency (most CYOAs have one). On a choice, the 9+ icon (Score) sets what it costs or gives.' },
        { icon: 'mdi-key-plus', title: 'Requirements', text: 'on a choice or a row: what must be picked first. Rows also limit how many choices can be taken ("Allowed Choices").' },
        { icon: 'mdi-pencil', title: 'Look', text: 'Design changes fonts, colours, borders; Features → Style templates gives a ready look to start from.' },
        { icon: 'mdi-play', title: 'Test', text: 'outside edit mode the rows work like in the game – click choices and watch the points bar.' },
        { icon: 'mdi-content-save', title: 'Save and publish', text: 'Save/Load → Save to Disk keeps your project.json (browser slots are only on this computer). Export Playable Web Package makes the page you upload.' },
    ];
</script>

<style>
    .lab-start { position: fixed; left: 72px; bottom: 76px; z-index: 50; width: 430px; max-width: calc(100vw - 96px); max-height: calc(100vh - 120px); overflow: auto;
        background: #fff; color: #222; border-radius: 8px; box-shadow: 0 6px 24px rgba(0,0,0,.25); padding: 12px 16px; font-size: 14px; line-height: 1.4; }
    .lab-start-head { display: flex; justify-content: space-between; align-items: center; font-size: 16px; }
    .lab-start-x { border: 0; background: none; font-size: 22px; cursor: pointer; color: inherit; }
    ol { list-style: none; padding: 0; margin: 8px 0 4px; }
    li { display: flex; gap: 10px; margin: 8px 0; }
    li i { font-size: 20px; opacity: .7; }
    .lab-start-looks { margin: 4px 0 8px; }
    .lab-start-looks :global(.lab-tpl-grid) { margin-top: 6px; }
    .lab-start-foot { opacity: .6; font-size: 12px; }
</style>
