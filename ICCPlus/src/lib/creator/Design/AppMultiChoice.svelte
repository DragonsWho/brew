<DesignDialog {open} {onclose} title="Multi Choice" kind="multiChoice" bind:styling {data} flag="privateMultiChoiceIsOn" defaults={multiChoiceStyling}>
    <div class="row">
        <div class="col-12 px-3 text-center">Tier number</div>
        <div class="col-sm-6 col-12 gy-2">
            <Toggle of={styling} key="customMultiTextFont" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customMultiTextFont}
                <Textfield class="mb-4" bind:value={() => styling.multiChoiceTextFont ?? '', (e) => styling.multiChoiceTextFont = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.multiChoiceTextFont ?? '', (e) => styling.multiChoiceTextFont = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
        </div>
        <div class="col-sm-6 col-12 gy-2 d-column justify-end">
            <Textfield class="mb-4" bind:value={() => styling.multiChoiceTextSize ?? 0, (e) => styling.multiChoiceTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
        </div>
        <div class="col-12 px-3 text-center">Counter</div>
        <div class="col-sm-6 col-12 gy-2">
            <Select class="mb-4" bind:value={() => styling.multiChoiceCounterPosition ?? 0, (e) => styling.multiChoiceCounterPosition = e} label="Counter Position" variant="filled" alwaysFloat={true} >
                {#each counterPositions as position}
                    <Option value={position.value}>{position.text}</Option>
                {/each}
            </Select>
        </div>
        <div class="col-sm-6 col-12 gy-2">
            <Textfield class="mb-4" bind:value={() => styling.multiChoiceCounterSize ?? 0, (e) => styling.multiChoiceCounterSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
        </div>
    </div>
</DesignDialog>

<script lang="ts">
    import DesignDialog, { stylingOf, type Designed } from './DesignDialog.svelte';
    import Toggle from '$core/shared/Toggle.svelte';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import { multiChoiceStyling } from '$core/store/state/styling-defaults';
    import { textFonts } from '$lib/store/editor/state.svelte';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    const counterPositions = [{
        text: "Bottom of Choice Title",
        value: 0
    }, {
        text: "Bottom of Choice Scores",
        value: 1
    }, {
        text: "Bottom of Choice Requirements",
        value: 2
    }, {
        text: "Bottom of Choice Text",
        value: 3
    }, {
        text: "Bottom of Choice Addons",
        value: 4
    }];
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, multiChoiceStyling));

</script>
