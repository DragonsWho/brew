{#if editor}
    <div bind:this={header} class:format-folded={lab('compact-format') && !showTools} class="d-flex justify-space-between position-relative tiptap-headmenu p-1">
        {#if lab('compact-format')}
            <button type="button" class="rich-button format-toggle" aria-label="Formatting" title="Formatting"
                aria-expanded={showTools} onmousedown={(event) => event.preventDefault()} onclick={() => showTools = !showTools}>Aa</button>
        {/if}
        <div class:disabled={isRaw} class="d-flex flex-wrap p-0">
            {@render tool('bold', 'Bold (Ctrl + B)', 'mdi-format-bold', is.bold, () => run((c) => c.toggleBold()))}
            {@render tool('italic', 'Italic (Ctrl + I)', 'mdi-format-italic', is.italic, () => run((c) => c.toggleItalic()))}
            {@render tool('underline', 'Underline (Ctrl + U)', 'mdi-format-underline', is.underline, () => run((c) => c.toggleUnderline()))}
            {@render tool('strike', 'Strike (Ctrl + Shift + S)', 'mdi-format-strikethrough-variant', is.strike, () => run((c) => c.toggleStrike()))}
            {@render tool('font-size', 'Font Size', 'mdi-format-size', !!is.fontSize, toggleMenu)}
            {@render tool('text-color', 'Text Color', 'mdi-format-color-text', !!is.color, toggleMenu)}
            {@render tool('background-color', 'Background Color', 'mdi-format-color-fill', !!is.backgroundColor, toggleMenu)}
            {@render tool('line-height', 'Line Height', 'mdi-format-line-spacing', !!is.lineHeight, toggleMenu)}
            {@render tool('link', 'Link', 'mdi-link', is.link, toggleMenu)}
            {@render tool('text-align', 'Text Align', 'mdi-format-pilcrow', !!is.align, toggleMenu)}
        </div>
        <button onclick={toggleRawHTML} use:tooltip={{text: 'HTML', delay: 0}} class:tiptap-active={isRaw} class="rich-button" aria-label="html">
            <i class="mdi mdi-code-tags"></i>
        </button>
        {#if menu}
            <div class="tiptap-submenu {MENUS[menu.name].class}" use:clickOutside={menu.button} style={menu.style}>
                {#if menu.name === 'font-size'}
                    {@render sizes(FONT_SIZES.map((size) => [String(size), `${size}px`]), is.fontSize, (c, size) => size === is.fontSize ? c.extendMarkRange('textStyle').clearFontSize() : c.setFontSize(size))}
                {:else if menu.name === 'line-height'}
                    {@render sizes(LINE_HEIGHTS.map((height) => [height.toFixed(1), String(height)]), is.lineHeight, (c, height) => height === is.lineHeight ? c.extendMarkRange('textStyle').clearLineHeight() : c.toggleTextStyle({ lineHeight: height }))}
                {:else if menu.name === 'text-color'}
                    <ColorPicker bind:hex={textColor} components={ChromeVariant} sliderDirection="horizontal" isDialog={false}  --picker-height="100px"/>
                    {@render applyUnset((c) => c.setColor(textColor), (c) => c.extendMarkRange('textStyle').clearColor())}
                {:else if menu.name === 'background-color'}
                    <ColorPicker bind:hex={backgroundColor} components={ChromeVariant} sliderDirection="horizontal" isDialog={false}  --picker-height="100px"/>
                    {@render applyUnset((c) => c.setBackgroundColor(backgroundColor), (c) => c.extendMarkRange('textStyle').clearBackgroundColor())}
                {:else if menu.name === 'link'}
                    <div class="row g-0">
                        <div class="col-12 p-2">
                            <Textfield bind:value={linkText} label="URL" variant="outlined" />
                        </div>
                        <div class="col-12">
                            <Button onclick={() => run((c) => linkText ? c.extendMarkRange('link').setLink({ href: linkText }) : c.extendMarkRange('link').unsetLink())}>
                                <Label class="dialog-actions--btn">Apply</Label>
                            </Button>
                        </div>
                    </div>
                {:else}
                    <div class="d-flex flex-wrap align-item-center">
                        {#each [['left', 'L'], ['center', 'E'], ['right', 'R'], ['justify', 'J']] as [align, key] (align)}
                            {@render tool(`align-${align}`, `${align[0].toUpperCase()}${align.slice(1)} (Ctrl + Shift + ${key})`, `mdi-format-align-${align}`, is.align === align, () => run((c) => c.customToggleTextAlign(align)))}
                        {/each}
                    </div>
                {/if}
            </div>
        {/if}
    </div>
{/if}
{#if textarea}
    <Textfield textarea bind:value={data[dataProp]} class={isRaw ? '' : 'hidden'} label={label} variant="filled" input$rows={rows} />
{:else}
    <Textfield bind:value={data[dataProp]} class={isRaw ? '' : 'hidden'} label={label} variant="filled" />
{/if}
<div bind:this={element} class:hidden={isRaw} class:tiptap-wrapper--focused={isFocused} class="tiptap-wrapper" style={textarea ? `height: ${24 * (rows + 1) + 11}px; min-height: 155px;` : 'max-height: 83px; min-height: 40px;'}
    onfocusin={() => isFocused = true} onfocusout={leave}></div>

{#snippet tool(name: string, text: string, icon: string, isOn: boolean, onclick: (e: MouseEvent, name: string) => void)}
    <button onclick={(e) => onclick(e, name)} use:tooltip={{ text, delay: 0 }} class:tiptap-active={isOn && !isRaw} class="rich-button" aria-label={name}>
        <i class="mdi {icon}"></i>
    </button>
{/snippet}
{#snippet sizes(list: string[][], current: string | null, set: (c: any, value: string) => any)}
    <List class="p-0">
        {#each list as [text, value] (value)}
            <Item onclick={() => run((c) => set(c, value))} style="height: 32px;">
                <Text class="w-100 list-text text-center{current === value ? ' tiptap-active' : ''}">{text}</Text>
            </Item>
        {/each}
    </List>
{/snippet}
{#snippet applyUnset(apply: (c: any) => any, unset: (c: any) => any)}
    <div class="row g-0">
        <div class="col-6">
            <Button onclick={() => run(apply)}>
                <Label class="dialog-actions--btn">Apply</Label>
            </Button>
        </div>
        <div class="col-6">
            <Button onclick={() => run(unset)}>
                <Label>Unset</Label>
            </Button>
        </div>
    </div>
{/snippet}

<script lang="ts">
    import Button, { Label } from '@smui/button';
    import ColorPicker, { ChromeVariant } from '$lib/custom/svelte-awesome-color-picker';
    import List, { Item, Text } from '@smui/list';
    import { lab } from '../creator/lab/flags.svelte';
    import StarterKit from '@tiptap/starter-kit';
    import TextAlign from '@tiptap/extension-text-align'
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { tooltip } from '$core/custom/tooltip/store.svelte';
    import { onMount } from 'svelte';
    import { Editor } from '@tiptap/core';
    import { TableKit } from '@tiptap/extension-table'
    import { BackgroundColor, Color, FontSize, LineHeight } from '@tiptap/extension-text-style';
    import type { Addon, Choice, Row } from '$core/store/types';
    import { SanitizeExtensions, CustomParagraph, CustomImage, CustomHeading, CustomTextStyle, CustomBulletList, CustomOrderList, CustomListItem, CustomStrong, CustomItalic, CustomStrike, CustomUnderline, CustomCode, CustomDiv, LivingWords } from './SanitizeExtensions';
    import { convertBrToNewlines, convertNewlinesToBr } from './editor/rich-text';
    import { rgbToHex } from './editor/ui-misc';

    const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 30, 36, 50, 72, 96];
    const LINE_HEIGHTS = [1, 1.2, 1.4, 1.5, 1.6, 1.8, 2, 3];
    // The menus under the buttons; a menu that would not fit to the right of its button starts at the left edge.
    const MENUS: Record<string, { class: string; width: number }> = {
        'font-size': { class: 'font-size', width: 80 }, 'line-height': { class: 'line-height', width: 100 },
        'text-color': { class: 'pt-2', width: 282 }, 'background-color': { class: 'pt-2', width: 282 },
        'link': { class: 'link-menu', width: 300 }, 'text-align': { class: 'align-menu', width: 120 },
    };

    let { data, dataProp, textarea = false, rows = 5, label }: { data: Choice | Row | Addon, dataProp: string, textarea?: boolean, rows?: number, label: string } = $props();

    let showTools = $state(false);
    let element = $state<HTMLElement>();
    let header = $state<HTMLElement>();
    let editor = $state<Editor>();
    let loadedDocument: Editor['state']['doc'] | undefined;
    let menu = $state<{ name: string; button: HTMLElement; style: string } | null>(null);
    let linkText = $state('');
    let textColor = $state('#000000');
    let backgroundColor = $state('#FFFFFF');
    let isRaw = $state(false);
    let isFocused = $state(false);
    /** The formats under the cursor. */
    let is = $state({ bold: false, italic: false, underline: false, strike: false, link: false, align: '', fontSize: null as string | null, lineHeight: null as string | null, color: '', backgroundColor: '' });

    function readFormats(editor: Editor) {
        const { fontSize, lineHeight, color, backgroundColor } = editor.getAttributes('textStyle');
        is = {
            bold: editor.isActive('bold'), italic: editor.isActive('italic'), underline: editor.isActive('underline'), strike: editor.isActive('strike'),
            link: editor.isActive('link'), align: ['left', 'center', 'right', 'justify'].find((textAlign) => editor.isActive({ textAlign })) ?? '',
            fontSize, lineHeight, color, backgroundColor,
        };
    }

    function isEmpty({ content = [] }: { content?: any[] }) {
        return content.length === 0 || (content.length === 1 && content[0].type === 'paragraph' && !content[0].content?.length);
    }

    // The editor reads HTML in its own way: write back only what the author changed, never on opening a field.
    function keep() {
        if (!editor || isRaw || editor.state.doc === loadedDocument) return;
        data[dataProp] = isEmpty(editor.getJSON()) ? '' : convertBrToNewlines(editor.getHTML());
    }

    function leave(e: FocusEvent) {
        const to = e.relatedTarget as HTMLElement | null;
        if (to && (element?.contains(to) || header?.contains(to))) return;
        isFocused = false;
        keep();
    }

    onMount(() => {
        const made = new Editor({
            element,
            editorProps: { attributes: { 'aria-label': label, role: 'textbox' } },
			extensions: [
                StarterKit.configure({
                    paragraph: false,
                    heading: false,
                    bulletList: false,
                    orderedList: false,
                    listItem: false,
                    bold: false,
                    italic: false,
                    strike: false,
                    underline: false,
                    code: false,
                }),
                BackgroundColor,
                Color,
                CustomParagraph,
                CustomHeading,
                FontSize,
                CustomImage.configure({
                    inline: true,
                    allowBase64: true,
                }),
                LineHeight,
                TextAlign.configure({
                    types: ['paragraph'],
                }),
                LivingWords,
                CustomTextStyle,
                CustomBulletList,
                CustomOrderList,
                CustomListItem,
                CustomStrong,
                CustomItalic,
                CustomStrike,
                CustomUnderline,
                CustomCode,
                CustomDiv,
                TableKit.configure({
                    table: { resizable: true },
                }),
                ...SanitizeExtensions,
            ],
            content: convertNewlinesToBr(data[dataProp]),
            onTransaction: ({ editor }) => readFormats(editor),
        });
        editor = made;
        loadedDocument = made.state.doc;

        return () => {
            keep();
            made.destroy();
        };
    });

    $effect(() => {
        if (editor && !isRaw) {
            const str = convertNewlinesToBr(data[dataProp]);
            if (str !== editor.getHTML()) {
                editor.commands.setContent(str);
                loadedDocument = editor.state.doc;
            }
        }
    })

    function clickOutside(node: HTMLElement, button: HTMLElement) {
        const close = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!node.contains(target) && !button.contains(target)) menu = null;
        };
        document.addEventListener('click', close, true);
        return { destroy: () => document.removeEventListener('click', close, true) };
    }

    // `any`: our own commands (SanitizeExtensions) have no types.
    function run(change: (chain: any) => any) {
        if (editor) change(editor.chain().focus()).run();
        menu = null;
    }

    function toggleMenu(e: MouseEvent, name: string) {
        if (menu?.name === name) {
            menu = null;
            return;
        }
        const button = e.currentTarget as HTMLElement;
        const fits = window.innerWidth >= button.offsetLeft + MENUS[name].width;
        textColor = rgbToHex(is.color) || textColor;
        backgroundColor = rgbToHex(is.backgroundColor) || backgroundColor;
        linkText = editor?.getAttributes('link').href ?? '';
        menu = { name, button, style: `${fits ? `left: ${button.offsetLeft}px; ` : ''}top: ${button.offsetTop + button.offsetHeight}px;` };
    }

    function toggleRawHTML() {
        if (isRaw) {
            editor?.commands.setContent(convertNewlinesToBr(data[dataProp]));
            loadedDocument = editor?.state.doc;
        } else {
            keep();
        }
        isFocused = false;
        isRaw = !isRaw;
    }
</script>
