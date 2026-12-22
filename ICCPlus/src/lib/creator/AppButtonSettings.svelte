<Dialog
    bind:open
    surface$style="width: 600px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Title tabindex={0} autofocus>
        Row Button Settings
    </Title>
    <Content class="p-0">
        <Card class="no-shadow">
            <CardContent>
                <div class="container-fluid">
                    <div class="row text-center">
                        <div class="col-12 pb-4">
                            <Textfield class="mb-4" bind:value={row.buttonText} label="Button Text" variant="filled" />
                            {#each options as option}
                                <FormField class="w-100">
                                    <Radio bind:group={row.buttonTypeRadio} value={option.value} />
                                    {#snippet label()}
                                        {option.name}
                                    {/snippet}
                                </FormField>
                            {/each}
                        </div>
                        <div class="col-12">
                            {#if row.buttonTypeRadio === 'sumaddon'}
                                <Toggle of={row} key="btnPointAddon" switch class="w-100 pb-3"
                                    on={() => ({ randomMin: 0, randomMax: 0 })}
                                    clear={['pointTypeRandom', 'randomMin', 'randomMax']}
                                >Button will add a sum to a Point-type</Toggle>
                                {#if row.btnPointAddon}
                                    <Autocomplete
                                        options={getPointTypes()}
                                        getOptionLabel={getPointTypeLabel}
                                        bind:value={row.pointTypeRandom}
                                        label="Point-Type to use"
                                        toggle={true}
                                        showMenuWithNoInput={true}
                                        textfield$variant="filled"
                                        class="w-100"
                                    />
                                    <Textfield bind:value={() => row.randomMin ?? 0, (e) => row.randomMin = e} label="Random Min" type="number" variant="filled" />
                                    <Textfield bind:value={() => row.randomMax ?? 0, (e) => row.randomMax = e} label="Random Max" type="number" variant="filled" />
                                {/if}
                            {:else if row.buttonTypeRadio === 'choiceselect'}
                                <div class="col-12 pb-4">
                                    {#if !row.buttonRandom}
                                        <Autocomplete
                                            options={getVariables()}
                                            bind:value={row.buttonId}
                                            label="Variable"
                                            toggle={true}
                                            showMenuWithNoInput={true}
                                            textfield$variant="filled"
                                            class="w-100"
                                        />
                                    {:else if !row.isWeightedRandom}
                                        <Textfield bind:value={row.buttonRandomNumber} label="Number of random choices that will be selected" type="number" variant="filled" />
                                    {/if}
                                </div>
                                <Toggle of={row} key="buttonRandom" switch class="w-100 pb-3"
                                    on={() => ({ buttonRandomNumber: 1, isWeightedRandom: false })}
                                    clear={['buttonRandomNumber', 'isWeightedRandom', 'onlyUnselectedChoices', 'onlyIfNoChoices', 'allowActivateUnselectable']}
                                    onchange={(on) => {
                                        if (on) delete row.buttonId;
                                    }}
                                >Variable or Random?</Toggle>
                                {#if row.buttonRandom}
                                    <Toggle of={row} key="isWeightedRandom" switch class="w-100 pb-3" clear
                                        onchange={(on) => {
                                            if (on) {
                                                delete row.buttonRandomNumber;
                                            } else {
                                                row.buttonRandomNumber = 1;
                                            }
                                        }}
                                    >Uniform or Weighted?</Toggle>
                                    <Toggle of={row} key="onlyUnselectedChoices" switch class="w-100 pb-3" clear>Only Unselected Choices?</Toggle>
                                    <Toggle of={row} key="allowActivateUnselectable" switch class="w-100 pb-3" clear>Can Activate Unselectable Choices?</Toggle>
                                    <Toggle of={row} key="onlyIfNoChoices" switch class="w-100 pb-3" clear>Button can only be pressed if no choices is selected?</Toggle>
                                {:else}
                                    <Toggle of={row} key="buttonType" switch class="w-100 pb-3" clear>Toggleable?</Toggle>
                                {/if}
                            {/if}
                        </div>
                    </div>
                </div>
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
    import Toggle from '$core/shared/Toggle.svelte';
    import Autocomplete from '$core/custom/autocomplete/index';
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import FormField from '@smui/form-field';
    import Radio from '@smui/radio';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { getPointTypeLabel } from '$lib/store/editor/labels';
    import { getPointTypes, getVariables } from '$lib/store/editor/id-lists.svelte';
    import type { Row } from '$core/store/types';

    let { open, onclose, row }: { open: boolean; onclose: () => void; row: Row } = $props();
    let options = [{
        name: 'Point Type Sum Addon',
        value: 'sumaddon'
    }, {
        name: 'Other',
        value: 'choiceselect'
    }];
</script>