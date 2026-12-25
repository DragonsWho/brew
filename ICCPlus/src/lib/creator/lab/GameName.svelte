<!-- The name of the game, the same field wherever it is asked for: the settings, the saves, the loading screen. -->
<label>Name<input value={hasOwnTitle(app.viewerConfig.title) ? app.viewerConfig.title : ''} placeholder={app.rows.length ? gameName() : t('Untitled')} maxlength="150" oninput={(e) => nameGame(e.currentTarget.value)} /></label>
{#if hasNote}
    <label title="It is not shown to players. It tells this save from others of the same game.">Note<input value={gameNote()} placeholder="Only for you: “long ending”" maxlength="80" oninput={(e) => noteGame(e.currentTarget.value)} onchange={() => void keepDraft()} /></label>
{/if}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { hasOwnTitle } from '$core/loader/config';
    import { gameName, gameNote, keepDraft, nameGame, noteGame } from '$lib/store/editor/drafts.svelte';
    import { t } from '$lib/store/editor/words.svelte';

    let { hasNote = false }: { hasNote?: boolean } = $props();
</script>

<style>
    label { display:grid; grid-template-columns:52px minmax(0, 1fr); align-items:center; gap:10px; margin-bottom:8px; font:14px/1.4 system-ui; }
    input { box-sizing:border-box; width:100%; min-height:36px; padding:0 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    input::placeholder { color:inherit; opacity:.55; }
    @media (max-width:650px) { input { min-height:42px; font-size:16px; } }
</style>
