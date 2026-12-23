<Dialog
    bind:open
    surface$style="width: 1200px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Title class="dialog-title" tabindex={0} autofocus>
        Id / Title List
    </Title>
    <Content>
        <Card class="no-shadow">
            <CardContent>
                <div class="container-fluid p-0">
                    <div class="row">
                        You can use CTRL + F to find ID or Title.
                        {#if lab('readable-ids') && !compatSource.value}
                            <div class="col-12 p-2 names">
                                <Button variant="outlined" onclickcapture={makeReadable}><Label>{isSure ? 'Yes, change them' : 'Make ids readable'}</Label></Button>
                                {done ?? (isSure ? 'Is the game already published? Builds its players have saved will not find the renamed choices.' : 'Random ids become short titles: choice-k3f9 → the-forest. Requirements and groups follow.')}
                            </div>
                        {/if}
                        {#each app.rows as row}
                            <div class="col-12 p-2 break-text">
                                <b>{@html clean(`${row.debugTitle || ''} ${removeParagraph(row.title)} / ${row.id}`)}</b>
                                <div class="row g-0">
                                    {#each row.objects as choice}
                                        <div class="col-lg-2 col-sm-4 p-2">
                                            <div class="row g-0">
                                                <div class="col-12 p-0">
                                                    {@html clean(`${choice.debugTitle || ''} ${removeParagraph(choice.title)} / ${choice.id}`)}
                                                </div>
                                                {#if choice.addons}
                                                    {#each choice.addons as addon}
                                                        {#if addon.isSelectable}
                                                            <div class="col-12 p-2">
                                                                {@html clean(`${removeParagraph(addon.title)} / ${addon.id}`)}
                                                            </div>
                                                        {/if}
                                                    {/each}
                                                {/if}
                                            </div>
                                        </div>
                                    {/each}
                                </div>
                            </div>
                        {/each}
                    </div>
                </div>
            </CardContent>
        </Card>
    </Content>
    <Actions>
        <div class="container-fluid">
            <div class="row p-0">
                <div class="col-sm-6">
                    <Button action="" onclickcapture={idsAsCsv} >
                        <Label class="dialog-actions--btn">Export as a CSV File</Label>
                    </Button>
                </div>
                <div class="col-sm-6">
                    <Button action="close">
                        <Label class="dialog-actions--btn">Close</Label>
                    </Button>
                </div>
            </div>
        </div>
    </Actions>
</Dialog>
<script lang="ts">
    import { clean } from '$core/store/text/html';
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import { app } from '$core/store/state/app.svelte';
    import { compatSource } from '$lib/compat/session.svelte';
    import { idsAsCsv, nameIds } from '$lib/store/editor/readable-ids';
    import { lab } from '../lab/flags.svelte';
    
    let { open, onclose }: { open: boolean; onclose: () => void } = $props();

    let isSure = $state(false);
    let done = $state<string>();
    function makeReadable() {
        if (isSure) {
            const count = nameIds(true);
            done = count ? `${count} ids changed.` : 'All ids are readable already.';
        }
        isSure = !isSure;
    }


    function removeParagraph(str: string) {
        if (/^<p>[\s\S]*<\/p>$/.test(str)) {
            return str.slice(3, -4);
        }

        return str;
    }
</script>