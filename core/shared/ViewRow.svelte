{#if open || isEnabled}
    <div class="row gx-0 row-{row.id} row-header row-{row.id}-header row-header-{row.id}{backgroundStyle.isRowBackgroundOverlay ? ' bg-overlay' : ''}" style={row.title !== '' || isBlank ? rowBackground : ''}>
        {#if row.template >= 4 || row.template === 1 || (app.minimizeTemplate && windowWidth <= app.smallerScreenPx)}
            <div class="col-12 m-0 p-0">
                {#if (row.template === 1 || (app.minimizeTemplate && windowWidth <= app.smallerScreenPx))}
                    {@render media()}
                {/if}
                {@render title()}
                {#if row.template === 5 && (!app.minimizeTemplate || windowWidth > app.smallerScreenPx)}
                    {@render media()}
                {/if}
                {@render text()}
                {#if row.template === 4 && (!app.minimizeTemplate || windowWidth > app.smallerScreenPx)}
                    {@render media()}
                {/if}
            </div>
        {:else}
            {#if row.template === 2}
                <div class="col p-0 text-center" style="max-width: {100 - rowImageBoxWidth}%">
                    {@render title()}
                    {@render text()}
                </div>
                <div class="col p-0 text-center" style="max-width: {rowImageBoxWidth}%">
                    {@render media()}
                </div>
            {:else if row.template === 3}
                <div class="col p-0 text-center" style="max-width: {rowImageBoxWidth}%">
                    {@render media()}
                </div>
                <div class="col p-0 text-center" style="max-width: {100 - rowImageBoxWidth}%">
                    {@render title()}
                    {@render text()}
                </div>
            {/if}
        {/if}
    </div>
{/if}

{#snippet media()}
    {#if row.isButtonRow}
        <Button class="row-button" onclickcapture={buttonActivate} disabled={!row.buttonType && (typeof row.buttonId !== 'undefined' && activatedMap.has(row.buttonId)) || isButtonPressable} style={rowButton} variant="raised" >
            <Label>{@html clean(row.buttonText ?? 'Click')}</Label>
        </Button>
    {:else if row.image}
        {#if row.imageSourceTooltip}
            <img use:tooltip={row.imageSourceTooltip} oncontextmenu={() => copyTooltip(row.imageSourceTooltip)} src={row.image} style={rowImage} alt="" loading={preloadImages ? 'eager' : 'lazy'}>
        {:else}
            <img src={row.image} style={rowImage} alt="" loading={preloadImages ? 'eager' : 'lazy'}>
        {/if}
    {/if}
{/snippet}

{#snippet title()}
    {#if edit}
        <h2 class="mb-0" style={rowTitle}>{@render edit('title')}</h2>
    {:else if row.title !== ''}
        {#key rowTitleKey}<h2 class="mb-0" style={rowTitle}>{@html clean(rowTitleKey)}</h2>{/key}
    {/if}
{/snippet}

{#snippet text()}
    {#if edit}
        <p class="mb-0" style={rowText}>{@render edit('titleText')}</p>
    {:else if row.titleText !== ''}
        {#key rowTextKey}
            <p class="mb-0" style={rowText}>
                {@html clean(rowTextKey)}
            </p>
        {/key}
    {/if}
    {#if row.talk}<div style={rowText}><Talk of={row} {isEnabled} isRow /></div>{/if}
{/snippet}

<script module lang="ts">
    import type { Snippet } from 'svelte';
    export type RowEdit = Snippet<['title' | 'titleText']>;
</script>

<script lang="ts">
    import { clean } from '../store/text/html';
    import Button, { Label } from '@smui/button';
    import { backgroundImage, border, borderImage, boxShadow, copyTooltip, corners, css, dropShadow, filterCss, gradient, imageCss, textCss } from './item-style';
    import { playSet } from '../store/engine/play-state';
    import { app, pointTypeMap, choiceMap, activatedMap, variableMap, tmpActivatedMap } from '../store/state/app.svelte';
    import { getStyling, hexToRgba } from '../store/styling/styling';
    import { checkRequirements } from '../store/engine/requirements';
    import { replaceText } from '../store/text/words';
    import { shownText } from '$core/store/text/living';
    import { selectUpdateScore } from '../store/engine/recalculate';
    import { selectedOneMore, selectedOneLess, deselectObject, selectObject } from '../store/engine/select';
    import { activateTempChoices } from '../store/engine/selection-queue';
    import Talk from './Talk.svelte';
    import { tooltip } from '../custom/tooltip/store.svelte';
    import { SvelteMap } from 'svelte/reactivity';
    import type { Row, ChoiceOptions } from '../store/types';

    const { row, windowWidth, preloadImages = false, open = false, edit }: { row: Row, windowWidth: number, preloadImages?: boolean, /** Editor only: shown even when its requirements are not met. */ open?: boolean, /** The editor's own title and text. */ edit?: RowEdit } = $props();

    const blankOptions: ChoiceOptions = {linkedObjects: []};
    const deselectOptions: ChoiceOptions = {linkedObjects: [], isOverImg: true, isOverDlg: true};
    
    let backgroundStyle = $derived(getStyling('privateBackgroundIsOn', row));
    let rowImageStyle = $derived(getStyling('privateRowImageIsOn', row));
    let rowStyle = $derived(getStyling('privateRowIsOn', row));
    let textStyle = $derived(getStyling('privateTextIsOn', row));

    let rowImageBoxWidth = $derived(typeof rowImageStyle.rowImageBoxWidth !== 'undefined' ? rowImageStyle.rowImageBoxWidth : 50);
    let isEnabled = $derived(checkRequirements(row.requireds));
    let isButtonPressable = $derived(row.onlyIfNoChoices && row.currentChoices !== 0);
    // In a game started in this editor an empty heading shows where it will be.
    let isBlank = $derived(!!edit && !!app.editorReadableIds && row.titleText === '' && !row.image && !row.isButtonRow);
    let rowTitleKey = $derived(shownText(replaceText(row.title), row.textRules));
    let rowTextKey = $derived(shownText(replaceText(row.titleText), row.textRules));

    let rowBackground = $derived.by(() => {
        const s = rowStyle;
        const bg = backgroundStyle;

        return css({
            borderImage: s.rowBorderImage ? borderImage(s, 'row') : '',
            bgImage: bg.rowBackgroundImage ? backgroundImage(bg.rowBackgroundImage, bg.isRowBackgroundRepeat, bg.isRowBackgroundFitIn) : '',
            bgColor: bg.rowBgColorIsOn ? `background-color: ${hexToRgba(bg.rowBgColor)};` : '',
            margin: `margin-left: ${s.rowMargin}%; margin-right: ${s.rowMargin}%;`,
            gradient: s.rowGradientIsOn ? gradient(s.rowGradient) : '',
            radius: corners(s, 'row'),
            overflow: s.rowOverflowIsOn ? 'overflow: hidden;' : '',
            border: s.rowBorderIsOn ? border(s, 'row') : '',
            shadow: !s.rowDropShadowIsOn ? '' : s.rowUseBoxShadowIsOn ? boxShadow(s, 'row') : filterCss([dropShadow(s, 'row')]),
            marginBottom: `margin-bottom: ${s.rowHeaderMarginBottom}px;`,
        });
    });
    let rowTitle = $derived(css(textCss(textStyle, 'rowTitle')));
    let rowText = $derived(css({
        ...textCss(textStyle, 'rowText'),
        padding: `padding: ${rowStyle.rowTextPaddingX}px ${rowStyle.rowTextPaddingY}%;`,
    }));
    let rowImage = $derived(imageCss(rowImageStyle, 'row'));
    let rowButton = $derived(`padding-left: ${rowStyle.rowButtonYPadding}px; padding-right: ${rowStyle.rowButtonYPadding}px; padding-top: ${rowStyle.rowButtonXPadding}px; padding-bottom: ${rowStyle.rowButtonXPadding}px;`);

    $effect(() => {
        async function deselectAll() {
            for (let i = 0; i < row.objects.length; i++) {
                const choice = row.objects[i];

                if (choice.isActive) {
                    if (choice.isSelectableMultiple) {
                        if (choice.isMultipleUseVariable) {
                            const mul = choice.multipleUseVariable;
                            if (mul > 0) {
                                for (let j = 0; j < mul; j++) {
                                    await selectedOneLess(choice, row, deselectOptions);
                                }
                            } else if (mul < 0) {
                                for (let j = mul; j < 0; j++) {
                                    await selectedOneMore(choice, row, deselectOptions);
                                }
                            }
                        }
                    } else {
                        await deselectObject(choice, row, deselectOptions);
                    }
                }
            }
        }
        if (row.deselectChoices && !isEnabled) {
            deselectAll();
        }
    });

    function buttonActivate() {
        if (row.btnPointAddon && row.buttonTypeRadio === 'sumaddon' && typeof row.pointTypeRandom !== 'undefined') {
            const rndMax = row.randomMax || 0;
            const rndMin = row.randomMin || 0;
            const rnd = Math.floor(Math.random() * (rndMax - rndMin) + rndMin);
            const tmpScores = new SvelteMap<string, number>();
            const point = pointTypeMap.get(row.pointTypeRandom);

            if (typeof point !== 'undefined') {
                if (point.belowZeroNotAllowed && point.startingSum + rnd < 0) {
                    return;
                }

                const actRow = activatedMap.get(row.id);
                let pNum = 0;

                point.startingSum += rnd;

                if (typeof actRow !== 'undefined' && actRow.pointNum) {
                    pNum = actRow.pointNum;
                }

                for (const [id, val] of activatedMap) {
                    const cMap = choiceMap.get(id);
                    if (typeof cMap !== 'undefined') {
                        const aRow = cMap.row;
                        const aChoice = cMap.choice;
                        if (!checkRequirements(aChoice.requireds)) {
                            if (aChoice.forcedActivated) {
                                delete aChoice.forcedActivated;
                                if (!aChoice.isAllowDeselect) tmpActivatedMap.set(aChoice.id, {multiple: val.multiple});
                            }
                            if (val.multiple === 0) {
                                if (aChoice.isActive) {
                                    deselectObject(aChoice, aRow, deselectOptions);
                                }
                            } else if (val.multiple > 0) {
                                const mul = val.multiple;
                                for (let i = 0; i < mul; i++) {
                                    if (aChoice.isActive) {
                                        selectedOneLess(aChoice, aRow, deselectOptions);
                                    }
                                }
                            }
                        }
                    }
                }

                activatedMap.set(row.id, {multiple: 0, isRowButton: true, rndPoint: row.pointTypeRandom, pointNum: pNum + rnd});
                tmpScores.set(point.id, rnd);

                selectUpdateScore(null, row, tmpScores, 0, undefined, undefined, blankOptions);
                activateTempChoices(blankOptions);
            }
            return;
        }

        if (row.buttonRandom) {
            if (row.isWeightedRandom) {
                const validChoices = row.objects.filter(choice => checkRequirements(choice.requireds) && (!choice.isNotSelectable || row.allowActivateUnselectable) && (!choice.isActive || !row.onlyUnselectedChoices));
                if (validChoices.length === 0) return;
                let totalWeight = 0;

                for (let i = 0; i < validChoices.length; i++) {
                    const vChoice = validChoices[i];
                    const weight = vChoice.randomWeight || 100;

                    totalWeight += weight;
                }

                if (typeof row.buttonRandomNumber !== 'undefined') {
                    for (let i = 0; i < row.buttonRandomNumber; i++) {
                        const rnd = Math.floor(Math.random() * totalWeight);
                        let runningTotal = 0;

                        for (let j = 0; j < validChoices.length; j++) {
                            const vChoice = validChoices[j];
                            const weight = vChoice.randomWeight || 100;

                            runningTotal += weight;

                            if (rnd < runningTotal) {
                                if (vChoice.isSelectableMultiple && vChoice.isMultipleUseVariable && vChoice.numMultipleTimesPluss) {
                                    if (vChoice.numMultipleTimesPluss > vChoice.multipleUseVariable) {
                                        selectedOneMore(vChoice, row, blankOptions);
                                    } else {
                                        selectedOneLess(vChoice, row, deselectOptions);
                                    }
                                } else {
                                    if (vChoice.isActive) {
                                        deselectObject(vChoice, row, deselectOptions);
                                    } else {
                                        selectObject(vChoice, row, blankOptions);
                                    }
                                }
                                break;
                            }
                        }
                    }
                }
            } else {
                if (typeof row.buttonRandomNumber !== 'undefined') {
                    const selectedIndexes: number[] = [];
                    for (let i = 0; i < row.buttonRandomNumber; i++) {
                        const validChoices = row.objects.filter(choice => checkRequirements(choice.requireds) && (!choice.isNotSelectable || row.allowActivateUnselectable) && (!choice.isActive || !row.onlyUnselectedChoices));
                        if (validChoices.length === 0) return;

                        const index = Math.floor(Math.random() * validChoices.length);
                        const choice = validChoices[index];

                        if (choice && selectedIndexes.indexOf(index) === -1) {
                            selectedIndexes.push(index);

                            if (choice.isSelectableMultiple && choice.isMultipleUseVariable && choice.numMultipleTimesPluss) {
                                if (choice.numMultipleTimesPluss > choice.multipleUseVariable) {
                                    selectedOneMore(choice, row, blankOptions);
                                } else {
                                    selectedOneLess(choice, row, deselectOptions);
                                }
                            } else {
                                if (choice.isActive) {
                                    deselectObject(choice, row, deselectOptions);
                                } else {
                                    selectObject(choice, row, blankOptions);
                                }
                            }
                        }
                    }
                }
            }
        } else if (typeof row.buttonId !== 'undefined') {
            const variable = variableMap.get(row.buttonId);

            if (typeof variable !== 'undefined') {
                if (activatedMap.has(variable.id)) {
                    if (row.buttonType) {
                        playSet('variables', variable, 'isTrue', false);
                        activatedMap.delete(variable.id);
                    }
                } else {
                    playSet('variables', variable, 'isTrue', true);
                    activatedMap.set(variable.id, {multiple: 0, isVariable: true});
                }
            }
        }
    }
</script>
