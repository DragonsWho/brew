<!-- An image of the project: the picture (none while it is empty) and "Change Image", both open the upload dialog. -->
{#if image}
    <button type="button" onclickcapture={pick} class="btn--image-background">
        <img src={image} {alt} loading="lazy" class="btn--image" style={size}/>
    </button>
{/if}
<Button onclickcapture={pick} variant="raised">
    <Label>{label}</Label>
</Button>

<script lang="ts">
    import Button, { Label } from '@smui/button';

    let { image, pick, alt = '', label = 'Change Image', size = 'max-height: 140px;' }: {
        image?: string | false;
        pick: () => void;
        alt?: string;
        label?: string;
        size?: string;
    } = $props();
</script>
