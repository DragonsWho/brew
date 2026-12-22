{#if isShowReq}
    {#if required.type === 'gid'}
        {#each globalRequireds as globalRequired}
            {#if globalRequired.showRequired}
                {#key replaceText(getChoiceTitle(globalRequired))}
                    <div class="req text-prewrap" style={scoreText}>
                        {@html clean(replaceText(getChoiceTitle(globalRequired)))}
                    </div>
                {/key}
            {/if}
        {/each}
    {:else}
        {#key reqTitle}
            <div class="req text-prewrap" style={scoreText}>
                {@html clean(reqTitle)}
            </div>
        {/key}
    {/if}
{/if}

<script lang="ts">
    import { clean } from '../store/text/html';
    import type { Requireds } from '../store/types';
    import { app, globalReqMap } from '../store/state/app.svelte';
    import { replaceText } from '../store/text/words';
    import { getChoiceTitle } from '../store/text/labels';
    import { checkRequirements, checkReq } from '../store/engine/requirements';
    
    let { required, scoreText }: { required: Requireds; scoreText?: string; } = $props();

    let globalRequireds = $derived.by(() => {
        let globalReq = globalReqMap.get(required.reqId);
        if (typeof globalReq !== 'undefined' && typeof app.globalRequirements !== 'undefined') {
            return globalReq.requireds;
        }
        return [];
    });
    let reqTitle = $derived(replaceText(getChoiceTitle(required)));

    let isShowReq = $derived.by(() => {
        let result = false;
        if (required.showRequired) {
            result = true;
            if (required.hideRequired2) {
                result = checkRequirements(required.requireds);
            }
            if (required.hideRequired) {
                if (required.requireds.length > 0) {
                    result = checkRequirements(required.requireds) && !checkReq(required);
                } else {
                    result = !checkReq(required);
                }
            }
        }
        return result;
    });
</script>