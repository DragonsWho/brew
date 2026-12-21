<Dialog
    bind:open
    surface$style="width: 1200px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Title class="dialog-title" tabindex={0} autofocus>
        Style Templates
    </Title>
    <Content>
        <Card class="no-shadow">
            <CardContent>
                {#if lab('templates-preview')}
                    <p class="lab-tpl-note">Click a look to apply it to the whole project. It replaces your fonts and colours –
                        use Design → Export Design first if you want to keep the current look.</p>
                    <TemplatePreviews onpick={changeStyling} />
                {:else}
                <div class="container-fluid p-0">
                    <div class="row gy-4">
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(0)} variant="raised">
                                <Label>Fall</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(1)} variant="raised">
                                <Label>Book</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(2)} variant="raised">
                                <Label>Bone</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(3)} variant="raised">
                                <Label>Dark</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(4)} variant="raised">
                                <Label>Hello 2021</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(5)} variant="raised">
                                <Label>Black & Gold</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(6)} variant="raised">
                                <Label>Rainbow</Label>
                            </Button>
                        </div>
                        <div class="col-md-3 col-sm-6 col-12">
                            <Button onclickcapture={() => changeStyling(7)} variant="raised">
                                <Label>Seeing Greens</Label>
                            </Button>
                        </div>
                    </div>
                </div>
                {/if}
            </CardContent>
        </Card>
    </Content>
    <Actions>
        <Button action="close">
            <Label class="dialog-actions--btn">Close</Label>
        </Button>
    </Actions>
</Dialog>
<script lang="ts">
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import { app } from '$core/store/state/app.svelte';
    import { styleTemplates as makeStyleTemplates } from './style-templates';
    import { lab } from '../lab/flags.svelte';
    import TemplatePreviews from '../lab/TemplatePreviews.svelte';
    
    let { open, onclose }: { open: boolean; onclose: () => void } = $props();
    const styleTemplates = makeStyleTemplates();
    
    function changeStyling(num: number) {
        Object.assign(app.styling, styleTemplates[num]);
    }
</script>
<style>
    .lab-tpl-note { margin: 0 0 12px; opacity: .8; }
</style>
