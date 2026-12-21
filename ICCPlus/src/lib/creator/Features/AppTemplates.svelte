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
                    <div class="lab-tpl-grid">
                        {#each styleTemplates as t, i (i)}
                            {@const st = t as Record<string, any>}
                            <button type="button" class="lab-tpl" onclickcapture={() => changeStyling(i)} style="background:{st.backgroundColor}">
                                <span class="lab-tpl-row" style="background:{st.rowBgColor}">
                                    <span class="lab-tpl-card" style="background:{st.objectBgColor}; border:{st.objectBorderIsOn ? `${st.objectBorderWidth ?? 2}px solid ${st.objectBorderColor}` : '1px solid transparent'}">
                                        <b style="font-family:{st.objectTitle}; color:{st.objectTitleColor}">Choice</b>
                                        <span style="font-family:{st.objectText}; color:{st.objectTextColor}">Some text of the choice</span>
                                    </span>
                                </span>
                                <span class="lab-tpl-bar" style="background:{st.barBackgroundColor}; color:{st.barTextColor}; font-family:{st.barTextFont}">Points: 10</span>
                                <span class="lab-tpl-name">{TEMPLATE_NAMES[i]}</span>
                            </button>
                        {/each}
                    </div>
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

    // Lab 'templates-preview': names as on the upstream buttons, same order as styleTemplates().
    const TEMPLATE_NAMES = ['Fall', 'Book', 'Bone', 'Dark', 'Hello 2021', 'Black & Gold', 'Rainbow', 'Seeing Greens'];
    
    let { open, onclose }: { open: boolean; onclose: () => void } = $props();
    const styleTemplates = makeStyleTemplates();
    
    function changeStyling(num: number) {
        Object.assign(app.styling, styleTemplates[num]);
    }
</script>
<style>
    .lab-tpl-note { margin: 0 0 12px; opacity: .8; }
    .lab-tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    .lab-tpl { display: flex; flex-direction: column; padding: 10px 10px 0; border: 1px solid rgba(0,0,0,.25); border-radius: 6px; cursor: pointer; text-align: center; overflow: hidden; }
    .lab-tpl:hover { outline: 3px solid #6b2fb3; }
    .lab-tpl-row { display: block; padding: 8px; }
    .lab-tpl-card { display: flex; flex-direction: column; gap: 4px; padding: 10px 8px; border-radius: 8px; font-size: 13px; }
    .lab-tpl-card b { font-size: 17px; }
    .lab-tpl-bar { display: block; margin: 8px -10px 0; padding: 4px; font-size: 13px; }
    .lab-tpl-name { display: block; margin: 0 -10px; padding: 6px; background: #fff; color: #222; font-weight: 600; font-family: system-ui, sans-serif; }
</style>
