<!-- The requirements of a card as a closed panel; nothing when there are none. -->
<div class="row gx-0">
    <div class="col p-2">
        {#if requireds.length > 0}
            <Accordion>
                <Panel variant="unelevated">
                    <Header class="p-0">
                        Requirements: {requireds.length}
                    </Header>
                    <AcdContent>
                        <div class="row gy-4">
                            {#each requireds as required, j}
                                <div class="{(required.requireds && required.requireds.length > 0) || required.type === 'or' ? 'col-12' : 'col-sm-6 col-12'} p-2">
                                    <EditRequired required={required} />
                                    <Button onclickcapture={() => requireds.splice(j, 1)} class="mt-1" variant="raised">
                                        <Label>Delete</Label>
                                    </Button>
                                </div>
                            {/each}
                        </div>
                    </AcdContent>
                </Panel>
            </Accordion>
        {/if}
    </div>
</div>

<script lang="ts">
    import Accordion, { Panel, Header, Content as AcdContent} from '$lib/custom/accordion';
    import Button, { Label } from '@smui/button';
    import EditRequired from '../Object/EditRequired.svelte';
    import type { Requireds } from '$core/store/types';

    let { requireds }: { requireds: Requireds[] } = $props();
</script>
