<TopAppBar class="pointBar{app.styling.isBarBgOverlay ? ' bg-overlay' : ''}" style={barStyle} variant="fixed" color="secondary">
    <AppBarRow class="justify-space-around">
        <AppBarSection class="py-0 justify-center">
            {@render start(iconStyle)}
        </AppBarSection>
        <AppBarSection class="pointbar-center--{place}">
            {#each app.pointTypes as point}
                {#if checkPointEnable(point)}
                    <div class="py-0 justify-center" style={textStyle}>
                        <AppPointBar {point} />
                    </div>
                {/if}
            {/each}
        </AppBarSection>
        <AppBarSection class="py-0 justify-center">
            {#if app.backpack.length > 0 && (!app.hideBackpackBtn || app.hideBackpackBtn === app.btnBackpackIsOn)}
                <IconButton class="pointbar-icons" onclickcapture={openBackpack} aria-label="Open Backpack Window" style={iconStyle}>
                    <i class="mdi mdi-checkbox-marked-circle-outline"></i>
                </IconButton>
            {/if}
        </AppBarSection>
    </AppBarRow>
</TopAppBar>

<script lang="ts">
    // The bar with the points and the backpack button. The page draws the buttons on the left (`start`).
    import type { Snippet } from 'svelte';
    import IconButton from '@smui/icon-button';
    import TopAppBar, { Row as AppBarRow, Section as AppBarSection } from '@smui/top-app-bar';
    import AppPointBar from './AppPointBar.svelte';
    import { app } from '../store/state/app.svelte';
    import { checkPointEnable } from '../store/engine/requirements';
    import { hexToRgba } from '../store/styling/styling';

    let { place, position, openBackpack, start }: { place: 'viewer' | 'creator', position: string, openBackpack: () => void, start: Snippet<[string]> } = $props();

    const barStyle = $derived.by(() => {
        const s = app.styling;
        return [
            s.barBackgroundImage && `background-image: url('${s.barBackgroundImage}');`,
            s.isBarBgRepeat ? 'background-repeat: repeat;' : s.isBarBgFitIn && 'background-size: 100% 100%;',
            typeof s.barBackgroundColor !== 'undefined' && `background-color: ${hexToRgba(s.barBackgroundColor)};`,
            typeof s.barMargin !== 'undefined' && `margin: ${s.barMargin}px;`,
            typeof s.barPadding !== 'undefined' && `padding: ${s.barPadding}px;`,
            position,
        ].filter(Boolean).join(' ');
    });
    const textStyle = $derived(`color: ${hexToRgba(app.styling.barTextColor)}; margin: ${app.styling.barTextMargin}px; padding: ${app.styling.barTextPadding}px; font-family: '${app.styling.barTextFont}'; font-size: ${app.styling.barTextSize}px;`);
    const iconStyle = $derived(`color: ${hexToRgba(app.styling.barIconColor)};`);
</script>
