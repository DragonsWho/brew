<DesignDialog {open} {onclose} title="Text" kind="text" bind:styling {data} flag="privateTextIsOn" defaults={textStyling}>
    <div class="row">
        <div class="col-lg-4 gy-2">
            <div class="col-12 px-3">Row Title</div>
            <Toggle of={styling} key="customRowTitle" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customRowTitle}
                <Textfield class="mb-4" bind:value={() => styling.rowTitle ?? '', (e) => styling.rowTitle = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.rowTitle ?? '', (e) => styling.rowTitle = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.rowTitleTextSize ?? 0, (e) => styling.rowTitleTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.rowTitleAlign ?? '', (e) => styling.rowTitleAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.rowTitleColor ?? '#000000', (e) => styling.rowTitleColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
        <div class="col-lg-4 gy-2">
            <div class="col-12 px-3">Row Text</div>
            <Toggle of={styling} key="customRowText" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customRowText}
                <Textfield class="mb-4" bind:value={() => styling.rowText ?? '', (e) => styling.rowText = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.rowText ?? '', (e) => styling.rowText = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.rowTextTextSize ?? 0, (e) => styling.rowTextTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.rowTextAlign ?? '', (e) => styling.rowTextAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.rowTextColor ?? '#000000', (e) => styling.rowTextColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
        <div class="col-lg-4 gy-2">
            <div class="col-12 px-3">Choice Title</div>
            <Toggle of={styling} key="customObjectTitle" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customObjectTitle}
                <Textfield class="mb-4" bind:value={() => styling.objectTitle ?? '', (e) => styling.objectTitle = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.objectTitle ?? '', (e) => styling.objectTitle = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.objectTitleTextSize ?? 0, (e) => styling.objectTitleTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.objectTitleAlign ?? '', (e) => styling.objectTitleAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.objectTitleColor ?? '#000000', (e) => styling.objectTitleColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
    </div>
    <div class="row">
        <div class="col-lg-4 gy-2">
            <div class="col-12 px-3">Choice Text</div>
            <Toggle of={styling} key="customObjectText" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customObjectText}
                <Textfield class="mb-4" bind:value={() => styling.objectText ?? '', (e) => styling.objectText = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.objectText ?? '', (e) => styling.objectText = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.objectTextTextSize ?? 0, (e) => styling.objectTextTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.objectTextAlign ?? '', (e) => styling.objectTextAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.objectTextColor ?? '#000000', (e) => styling.objectTextColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
        <div class="col-lg-4 gy-2">
            <div class="col-12 px-3">Addon Title</div>
            <Toggle of={styling} key="customAddonTitle" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customAddonTitle}
                <Textfield class="mb-4" bind:value={() => styling.addonTitle ?? '', (e) => styling.addonTitle = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.addonTitle ?? '', (e) => styling.addonTitle = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.addonTitleTextSize ?? 0, (e) => styling.addonTitleTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.addonTitleAlign ?? '', (e) => styling.addonTitleAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.addonTitleColor ?? '#000000', (e) => styling.addonTitleColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
        <div class="col-lg-4 gy-2">
            <div class="col-12 px-3">Addon Text</div>
            <Toggle of={styling} key="customAddonText" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customAddonText}
                <Textfield class="mb-4" bind:value={() => styling.addonText ?? '', (e) => styling.addonText = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.addonText ?? '', (e) => styling.addonText = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.addonTextTextSize ?? 0, (e) => styling.addonTextTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.addonTextAlign ?? '', (e) => styling.addonTextAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.addonTextColor ?? '#000000', (e) => styling.addonTextColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
    </div>
    <div class="row">
        <div class="col-12 gy-2">
            <div class="col-12 px-3">Score and Requirement Text</div>
            <Toggle of={styling} key="customScoreText" class="w-100">Use Local Custom Font?</Toggle>
            {#if styling.customScoreText}
                <Textfield class="mb-4" bind:value={() => styling.scoreText ?? '', (e) => styling.scoreText = e} label="Text Font" variant="filled" />
            {:else}
                <Select class="mb-4" bind:value={() => styling.scoreText ?? '', (e) => styling.scoreText = e} label="Text Font" variant="filled">
                    {#each textFonts as textFont}
                        <Option value={textFont}>{textFont}</Option>
                    {/each}
                </Select>
            {/if}
            <Textfield class="mb-4" bind:value={() => styling.scoreTextSize ?? 0, (e) => styling.scoreTextSize = e} label="Text Size" type="number" suffix="%" variant="filled" />
            <Select class="mb-4" bind:value={() => styling.scoreTextAlign ?? '', (e) => styling.scoreTextAlign = e} label="Text Alignment" variant="filled">
                {#each textAlignments as textAlignment}
                    <Option value={textAlignment}>{textAlignment}</Option>
                {/each}
            </Select>
            <div class="text-center">
                <ColorPicker bind:hex={() => styling.scoreTextColor ?? '#000000', (e) => styling.scoreTextColor = e} components={ChromeVariant} sliderDirection="horizontal" isDialog={false} />
            </div>
        </div>
    </div>
</DesignDialog>

<script lang="ts">
    import DesignDialog, { stylingOf, type Designed } from './DesignDialog.svelte';
    import Toggle from '$core/shared/Toggle.svelte';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import { textStyling } from '$core/store/state/styling-defaults';
    import { textFonts } from '$lib/store/editor/state.svelte';

    let { open, onclose, data }: { open: boolean; onclose: () => void; data?: Designed } = $props();
    const textAlignments = ['center', 'left', 'right', 'justify'];
    // svelte-ignore state_referenced_locally
    let styling = $state(stylingOf(data, textStyling));

</script>
