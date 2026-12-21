<Card class="h-100">
    <CardContent class="p-0">
        <TopAppBar class="viewer-menu" variant="static">
            <AppBarRow>
                <AppBarSection class="py-0 justify-left">
                    <div class="col-12">
                        <IconButton onclick={() => currentComponent.value = 'appMain'} size="mini">
                            <i class="mdi mdi-chevron-left"></i>
                        </IconButton>
                    </div>
                </AppBarSection>
            </AppBarRow>
        </TopAppBar>
        <TabBar tabs={['Changelog', 'QnA']} bind:active>
            {#snippet tab(tab)}
                <Tab {tab}>
                    <TabLabel>{tab}</TabLabel>
                </Tab>
            {/snippet}
        </TabBar>
        {#if active === 'Changelog'}
            <Paper role="tabpanel" variant="unelevated">
                <Content>
                    {#key logCurPage}
                        <div class="col pb-2">
                            <div class="d-row align-items-center justify-end">
                                <IconButton onclick={() => logCurPage > 1 ? logCurPage -= 1 : logCurPage = logPageLeng}><i class="mdi mdi-menu-left"></i></IconButton>
                                <span class="list-text px-2">Page {logCurPage}</span>
                                <IconButton onclick={() => logCurPage < logPageLeng ? logCurPage += 1 : logCurPage = 1}><i class="mdi mdi-menu-right"></i></IconButton>
                            </div>
                        </div>
                        <Accordion>
                            {#each logSlots as log, i}
                                <InfoPanel title={log.title} text={log.text} open={log.open} />
                            {/each}
                        </Accordion>
                    {/key}
                </Content>
            </Paper>
        {:else if active === 'QnA'}
            <Paper role="tabpanel" variant="unelevated">
                <Content>
                    {#key qnaCurPage}
                        <div class="col pb-2">
                            <div class="d-row align-items-center justify-end">
                                <IconButton onclick={() => qnaCurPage > 1 ? qnaCurPage -= 1 : qnaCurPage = qnaPageLeng}><i class="mdi mdi-menu-left"></i></IconButton>
                                <span class="list-text px-2">Page {qnaCurPage}</span>
                                <IconButton onclick={() => qnaCurPage < qnaPageLeng ? qnaCurPage += 1 : qnaCurPage = 1}><i class="mdi mdi-menu-right"></i></IconButton>
                            </div>
                        </div>
                        <Accordion>
                            {#each qnaSlots as qna}
                                <InfoPanel title={qna.title} text={qna.text} />
                            {/each}
                        </Accordion>
                    {/key}
                </Content>
            </Paper>
        {/if}
    </CardContent>
</Card>

<script lang="ts">
    import { currentComponent } from '$core/store/state/app.svelte';
    import Accordion from '$lib/custom/accordion';
    import Card, { Content as CardContent } from '@smui/card';
    import IconButton from '@smui/icon-button';
    import Paper, { Content } from '@smui/paper';
    import Tab, { Label as TabLabel } from '@smui/tab';
    import TabBar from '@smui/tab-bar';
    import TopAppBar, { Row as AppBarRow, Section as AppBarSection } from '@smui/top-app-bar';
    import InfoPanel from './InfoPanel.svelte';
    import { changelogList as makeChangelogList } from './changelog-list';
    import { qnaList as makeQnaList } from './qna-list';

    const qnaList = makeQnaList();
    const changelogList = makeChangelogList();

    let active = $state('Changelog');

    let logPageLeng = $derived(Math.ceil(changelogList.length / 6));
    let logCurPage = $state(1);
    let logPageStart = $derived((logCurPage - 1) * 6);
    let logPageEnd = $derived(Math.min(logPageStart + 6 - 1, changelogList.length - 1));
    let logSlots = $derived(changelogList.slice(logPageStart, logPageEnd + 1));

    let qnaPageLeng = $derived(Math.ceil(qnaList.length / 6));
    let qnaCurPage = $state(1);
    let qnaPageStart = $derived((qnaCurPage - 1) * 6);
    let qnaPageEnd = $derived(Math.min(qnaPageStart + 6 - 1, qnaList.length - 1));
    let qnaSlots = $derived(qnaList.slice(qnaPageStart, qnaPageEnd + 1));
    
</script>