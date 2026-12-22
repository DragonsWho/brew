<!-- "Are you sure?". Stands next to the dialog that asks, not inside it: closing this one would close that one too. -->
{#if question}
    <DlgCommon open onclose={() => question = null} title="Warning" context={question.text} closeHandler={(e) => {
        if (e.detail.action === 'accept') question?.action();
    }}/>
{/if}

<script lang="ts">
    import DlgCommon from '../viewer/DlgCommon.svelte';

    let question = $state<{ text: string; action: () => void } | null>(null);
    export const ask = (text: string, action: () => void) => { question = { text, action }; };
</script>
