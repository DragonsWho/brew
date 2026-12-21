<!-- One yes/no option of the project: `<Toggle of={choice} key="isNotResult" clear>Label</Option>`. -->
<FormField class="{disabled ? 'disabled ' : ''}{className}">
    {#if asSwitch}
        <Switch bind:checked={get, set} onSMUISwitchChange={changed} color="secondary" class="switch-scale" />
    {:else}
        <Checkbox bind:checked={get, set} onchange={changed} />
    {/if}
    {#snippet label()}
        {@render children()}
    {/snippet}
</FormField>

<script lang="ts" generics="T extends object">
    import type { Snippet } from 'svelte';
    import Checkbox from '@smui/checkbox';
    import FormField from '@smui/form-field';
    import Switch from '@smui/switch';

    let { of, key, on, clear, onchange, switch: asSwitch = false, disabled = false, class: className = '', children }: {
        of: T;
        key: keyof T & string;
        /** Fields the option needs, set when it is switched on. */
        on?: () => Partial<T>;
        /** Switched off, the option leaves the project, with these fields. Without `clear` it stays there as `false`. */
        clear?: true | (keyof T & string)[];
        /** Anything else that has to happen. */
        onchange?: (on: boolean) => void;
        switch?: boolean;
        disabled?: boolean;
        class?: string;
        children: Snippet;
    } = $props();

    const get = () => (of[key] as boolean | undefined) ?? false;
    const set = (value: boolean) => { of[key] = value as T[typeof key]; };

    function changed() {
        const isOn = get();
        if (isOn) {
            if (on) Object.assign(of, on());
        } else if (clear) {
            delete of[key];
            if (clear !== true) for (const field of clear) delete of[field];
        }
        onchange?.(isOn);
    }
</script>
