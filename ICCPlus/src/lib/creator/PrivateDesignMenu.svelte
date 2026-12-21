<!-- Import/Export + design-dialog buttons of a private-styling block (no wrapper element of its own). -->
<div class="row">
    <div class="col-12 py-2">
        <div class="hide-file-ui">
            <Textfield bind:files={files} label="Import Design" type="file" input$accept="application/json" class="w-100"/>
        </div>
    </div>
    <div class="col-12 py-3">
        <Wrapper text="Here you can export your design.">
            <Button onclickcapture={onexport} variant="raised" >
                <Label>Export Design</Label>
            </Button>
        </Wrapper>
    </div>
    {#each menu as _undefined, i}
        <div class="col-sm-6 col-12 pt-2 pb-3">
            <Wrapper text={menu[i].text}>
                <Button onclickcapture={menu[i].action} variant="raised" >
                    <Label class="line-default">{menu[i].name}</Label>
                </Button>
            </Wrapper>
        </div>
    {/each}
</div>

<script lang="ts">
    import Button, { Label } from '@smui/button';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';

    let { files = $bindable(), onexport, menu }: {
        files: FileList | null;
        onexport: () => void;
        menu: { action: () => void; name: string; text: string }[];
    } = $props();
</script>
