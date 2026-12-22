<!-- The shell of the design dialogs: title, "own look" of a row, choice or design group, preview, image picker.
     Without `data` the dialog edits the design of the whole project. -->
<Dialog
    bind:open
    escapeKeyAction={image ? '' : 'close'}
    surface$style="width: 1200px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
    style={isTransparent ? 'opacity: 0.2' : ''}
>
    <Title class="dialog-title" tabindex={0} autofocus>
        {#if data && flag}
            <Toggle of={data as Row} key={flag} onchange={setPrivate}><span class="title--text">{title}</span></Toggle>
        {:else}
            <span class="title--text">{title}</span>
        {/if}
        <FormField>
            <Checkbox bind:checked={isTransparent} />
            {#snippet label()}
                Preview Behind Dialog
            {/snippet}
        </FormField>
    </Title>
    <Content class="p-0">
        <DesignHint {kind} {data} />
        <Card class="no-shadow">
            <CardContent>
                <div class:disabled={disabled ?? !isOwn} class="container-fluid">
                    {@render children((prop) => (image = prop))}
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
{#if image}
    <ImageUpload open={true} onclose={() => (image = '')} imgObject={styling} imgProp={image} canHaveURL={true} />
{/if}

<script lang="ts" module>
    import { app } from '$core/store/state/app.svelte';
    import type { Choice, ObjectDesignGroup, Row, RowDesignGroup, Styling } from '$core/store/types';

    export type Designed = Row | Choice | RowDesignGroup | ObjectDesignGroup;
    /** What a design dialog edits: the styling of `data`, or of the project. */
    export const stylingOf = (data: Designed | undefined, defaults: object = {}): Styling => (data ? data.styling || (defaults as Styling) : app.styling);
</script>

<script lang="ts">
    import type { Snippet } from 'svelte';
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import Checkbox from '@smui/checkbox';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import FormField from '@smui/form-field';
    import DesignHint from '../lab/DesignHint.svelte';
    import Toggle from '$core/shared/Toggle.svelte';
    import ImageUpload from '$core/store/ImageUpload.svelte';

    let { open, onclose, title, kind, styling = $bindable(), data, flag, defaults = {}, own = {}, disabled, children }: {
        open: boolean;
        onclose: () => void;
        title: string;
        /** Name of its hint (lab/DesignHint). */
        kind: string;
        /** `stylingOf(data, defaults)`; replaced when the own look is switched on. */
        styling: Styling;
        data?: Designed;
        /** `private…IsOn`: `data` has its own look. */
        flag?: keyof Row & keyof Choice & `private${string}`;
        /** The fields this dialog edits, with their default values. */
        defaults?: object;
        /** Fields that start with another value in an own look. */
        own?: Partial<Styling>;
        disabled?: boolean;
        /** Gets the function that opens the image picker for a field of `styling`. */
        children: Snippet<[(prop: string) => void]>;
    } = $props();

    let image = $state('');
    let isTransparent = $state(false);
    const isOwn = $derived(!data || !flag || !!(data as Row)[flag]);

    // An own look starts as a copy of the project's.
    function setPrivate(on: boolean) {
        if (!data) return;
        const keys = Object.keys(defaults) as (keyof Styling)[];
        if (on) {
            const used = $state.snapshot(app.styling) as Styling;
            const copy = JSON.parse(JSON.stringify(defaults));
            for (const key of keys) if (typeof used[key] !== 'undefined') copy[key] = used[key];
            data.styling = { ...(data.styling || {}), ...copy, ...own };
            styling = data.styling!;
        } else if (data.styling) {
            for (const key of keys) delete data.styling[key];
        }
    }
</script>
