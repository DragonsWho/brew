<!-- A task for the author's AI: copy it or save it as a file. -->
<div><button class="go" onclick={copy}>{#if isCopied}<Icon name="check" /> Copied{:else}Copy for your AI{/if}</button><button onclick={save}>Save as .md</button></div>
<small>{error || size}</small>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { gameName } from '$lib/store/editor/drafts.svelte';
    import { saveFile } from '$core/store/util/save-file';

    let { task }: { task: string } = $props();
    let isCopied = $state(false), error = $state('');
    // About four letters make a token.
    const size = $derived(task.length < 24000 ? 'Fits any chat.' : task.length < 400000 ? `About ${Math.round(task.length / 4000)} thousand tokens: a long message, some free chats cut it.` : `About ${Math.round(task.length / 4000)} thousand tokens: too long for most chats. Take less of the texts.`);

    async function copy() {
        try {
            await navigator.clipboard.writeText(task);
            isCopied = true;
            setTimeout(() => isCopied = false, 2000);
        } catch { error = 'The browser does not allow copying: save it as a file.'; }
    }
    const save = () => saveFile(task, `${gameName().replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'game'}.md`);
</script>

<style>
    div { display:flex; gap:6px; margin-top:6px; }
    button { flex:1; min-height:34px; padding:0 12px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .go { background:var(--action); color:#fff; }
    small { display:block; margin-top:5px; opacity:.75; }
</style>
