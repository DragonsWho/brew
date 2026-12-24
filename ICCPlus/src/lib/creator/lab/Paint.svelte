<!-- Paint mode: click anything on the page, change its look here; or put on a ready look. -->
<svelte:window onclickcapture={pick} ondblclickcapture={hold} onmousedowncapture={hold} onpointermove={aim} onscrollcapture={() => over = undefined}
    onkeydowncapture={keys} ondragover={lookOver} ondragend={() => over = undefined} ondrop={lookDropped} />
<svelte:element this={'style'}>{marks}</svelte:element>
{#if over}
    <div class="over" style:left={over.rect.x + 'px'} style:top={over.rect.y + 'px'} style:width={over.rect.width + 'px'} style:height={over.rect.height + 'px'}><span>{t(NAME[over.part])}</span></div>
{/if}

<aside bind:this={node} class="paint" class:left={isLeft()} class:top={panelSide() === 'top'} style:--width="{widthOf(330)}px" aria-label="Paint">
    <header>
        {#if part}
            <button aria-label="Back to the palette" title="Look of the game" onclick={() => at = undefined}>←</button>
            <b>{t(NAME[part])}</b>
        {:else if room !== 'palette'}
            <button aria-label="Back to the palette" title="Look of the game" onclick={() => room = 'palette'}>←</button>
            <b>{room === 'looks' ? 'Ready looks' : room === 'agent' ? 'Ask your AI' : room === 'frames' ? 'Frames and effects' : 'Every detail'}</b>
        {:else}
            {#if hasBack()}<button aria-label="Back to the menu" onclick={() => { paint.on = false; shell.isMenu = true; }}>←</button>{/if}
            <b>Look of the game</b>
        {/if}
        {#if !lab('top-bar')}<button class="undo" class:twice={isOwn() && bar.tools.includes('undo')} disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo" onclick={undo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L4 11L9 16M4 11H14a6 6 0 0 1 0 12" transform="translate(0 -3)"/></svg></button>
        <button class="undo" class:twice={isOwn() && bar.tools.includes('redo')} disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo" onclick={redo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6L20 11L15 16M20 11H10a6 6 0 0 0 0 12" transform="translate(0 -3)"/></svg></button>{/if}
        <PanelSide />
        <button class="done" onclick={() => paint.on = false}>Done</button>
    </header>
    <div class="body">
        {#if part && at}
            {#if scopes.length > 1}
                <div class="scopes" role="group" aria-label="What to paint">
                    {#each scopes as [name, label] (name)}
                        <button aria-pressed={scope === name} onclick={() => { scope = name; pulse++; }}>{t(label)}</button>
                    {/each}
                </div>
            {/if}
            {#if states}
                <div class="states" role="group" aria-label="Which look of the card">
                    {#each [['', 'Usual'], ['sel', 'Taken'], ['req', 'Locked']] as [name, label] (name)}
                        <button aria-pressed={look === name} onclick={() => look = name}>
                            <span class="mini" style={mini(name)}><span style="color:{lookValue(name, 'title')}">Title</span><small style="color:{lookValue(name, 'text')}">text</small></span>
                            {t(label)}
                        </button>
                    {/each}
                </div>
            {/if}
            {#each controls as c (c.field)}
                {@const value = read(c.field)}
                <div class="line" role="group" aria-label={t(c.label)}>
                    <span>{t(c.label)}</span>
                    {#if c.kind === 'color'}
                        {@const isOn = !c.on || !!read(c.on)}
                        {@const [hex, alpha] = hexOf(isOn ? value as string : fallback(c))}
                        <span class="color">
                            <button class="chip" class:unset={!isOn} style:background={hex} aria-label={t(c.label)} aria-expanded={picking === c.field} onclick={() => picking = picking === c.field ? '' : c.field}></button>
                            <output class="code">{isOn ? hex : 'none'}</output>
                            {#if c.on && isOn}<button aria-label="None: {t(c.label)}" title="None" onclick={() => set({ [c.on!]: false })}>×</button>{/if}
                        </span>
                        <span class="swatches">{#each swatches as color (color)}<button style="background:{color}" aria-label={color} title={color} aria-pressed={isOn && hex.toLowerCase() === color} onclick={() => setColor(c, color)}></button>{/each}</span>
                        {#if picking === c.field}<div class="wide-line"><ColorPick value={hex} label={t(c.label)} {hues} against={c.behind ? [hexOf(c.behind)[0]] : part === 'card' && c.label === 'Fill' ? [lookValue(look, 'title'), lookValue(look, 'text')].map((x) => hexOf(x)[0]) : undefined} onpick={(color) => setColor(c, color + (isOn ? alpha : ''))} /></div>
                        {:else if isOn && c.behind && contrast(hex, hexOf(c.behind)[0]) < 3}<em>Hard to read on this background</em>{/if}
                    {:else if c.kind === 'font'}
                        <select aria-label="Font" value={value} style="font-family:'{value}'" onchange={(e) => setFont(c.field, e.currentTarget.value)}>
                            {#each fonts as name (name)}<option value={name} style="font-family:'{name}'">{name}</option>{/each}
                        </select>
                    {:else if c.kind === 'align'}
                        <span class="align">
                            {#each ['left', 'center', 'right'] as side (side)}
                                <button aria-label={t(side)} aria-pressed={value === side} onclick={() => set({ [c.field]: side })}><i class="mdi mdi-format-align-{side}"></i></button>
                            {/each}
                        </span>
                    {:else if c.kind === 'switch'}
                        <input class="switch" type="checkbox" aria-label={t(c.label)} checked={!!value} onchange={(e) => set({ [c.field]: e.currentTarget.checked })} />
                    {:else if c.kind === 'fit'}
                        <span class="color">
                            <button class="wide" onclick={() => { set({ [c.field]: value ?? '' }); picture = c.field; }}>{value ? 'Change' : 'Choose'}</button>
                            {#if value}<button aria-label="No picture" title="None" onclick={() => set({ [c.field]: '' })}>×</button>{/if}
                        </span>
                    {:else}
                        {@const shown = c.show ? c.show(value) : Number(value)}
                        <span class="amount">
                            <input type="range" aria-label={t(c.label)} min={c.min ?? 0} max={Math.max(c.max!, shown)} value={shown} oninput={(e) => set(c.values!(e.currentTarget.valueAsNumber))} />
                            <output>{shown}{t(c.unit ?? '')}</output>
                        </span>
                    {/if}
                </div>
            {/each}
            {#if scope !== 'all' && ownHere}
                <p>{scope === 'one' ? 'This card has' : 'This row has'} a look of its own. <button onclick={() => { dropOwn([scope === 'one' ? at!.choice! : at!.row!], fields); scope = scopeOf(fields[0], at!); }}>Make it like the others</button></p>
            {:else if others.length}
                <p>{others.length === 1 ? 'One place has a look' : `${others.length} places have looks`} of their own and stay as they are. <button onclick={() => dropOwn(others, fields)}>Make them the same</button></p>
            {/if}
            {#if framed}<button class="all" onclick={() => { at = undefined; room = 'frames'; }}>Frame: {(app.editorSkin as Skin).name}</button>{/if}
            {#if lab('design-fields')}
                {#if isWhole}<div class="whole-part">{#key `${part}${look}${scope}`}<Fields of={design} fields={DETAIL.filter(({ group }) => DETAIL_OF[look && part !== 'image' ? look : part!].includes(group))} write={set} isAllOpen />{/key}</div>{/if}
                <button class="all" aria-expanded={isWhole} onclick={() => isWhole = !isWhole}>{isWhole ? 'Fewer settings' : 'All settings'}</button>
            {:else}<button class="all" onclick={() => dialog = part}>All settings</button>{/if}
        {:else}
            {#if app.rows.some((row) => row.isPrivateStyling || row.objects.some((choice) => choice.isPrivateStyling)) && history.canUndo}
                <p class="own">Some rows or cards keep a look of their own. <button onclick={() => dropOwn(app.rows.flatMap((row) => [row, ...row.objects]).filter((item) => item.isPrivateStyling))}>Repaint them too</button></p>
            {/if}
            {#if room === 'looks'}
                <p class="lead">A click repaints the game. Dragged onto a card or a row, a look goes only there.</p>
                <Looks onpick={wear} current={worn} />
            {:else if room === 'frames'}
                <Skins />
            {:else if room === 'agent'}
                <AskAgent />
            {:else if room === 'details'}
                <p class="lead">Most is one click away on the page itself. Here is all of it, for the whole game.</p>
                {#if lab('design-fields')}
                    <input class="find" type="search" placeholder="Find a setting…" aria-label="Find a setting" bind:value={query} />
                    <Fields of={app.styling} fields={DETAIL} {query} isFolded />
                {:else}<div class="details">
                    {#each DETAILS as [name, what, all, picture] (name)}
                        <span class="detail"><button onclick={() => whole = all}>{t(name)}<small>{t(what)}</small></button>{#if picture}<button onclick={() => whole = picture}>Pictures</button>{/if}</span>
                    {/each}
                </div>{/if}
                <h4>Take the look with you</h4>
                <div class="doors">
                    <button onclick={() => exportDesignFile(app.styling)}>Save to a file</button>
                    <label class="file">Load from a file<input type="file" accept="application/json" onchange={(e) => { importDesignFile(e.currentTarget.files, (styling) => paintOver('all', {}, styling as Values)); e.currentTarget.value = ''; }} /></label>
                </div>
            {:else}
                <Palette />
                <div class="doors">
                    <button onclick={() => room = 'looks'}>Ready looks</button>
                    <button onclick={() => room = 'frames'}>Frames and effects</button>
                    <button onclick={() => room = 'agent'}>Ask your AI</button>
                    {#if lab('design-in-paint')}<button onclick={() => room = 'details'}>Every detail</button>{/if}
                </div>
            {/if}
        {/if}
    </div>
</aside>
{#if picture && at}
    <ImageUpload open={true} onclose={() => picture = ''} imgObject={styleFor(picture, scope, at)} imgProp={picture} canHaveURL={true} />
{/if}
{#if whole}
    {@const Whole = whole}
    <Whole open={true} onclose={() => whole = undefined} />
{/if}
{#if Dialog && at}
    <Dialog open={true} onclose={() => dialog = undefined} data={scope === 'one' ? at.choice : scope === 'row' ? at.row : undefined} />
{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { tick, type Component } from 'svelte';
    import ImageUpload from '$core/store/ImageUpload.svelte';
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import { checkRequirements } from '$core/store/engine/requirements';
    import type { Choice, Row } from '$core/store/types';
    import { contrast, hexOf } from '$lib/store/editor/color';
    import { history, redo, undo } from '$lib/store/editor/history.svelte';
    import { dropOwn, exceptions, paintOver, scopeOf, styleFor, type Place, type Scope, type Values } from '$lib/store/editor/paint.svelte';
    import { textFonts } from '$lib/store/editor/state.svelte';
    import { bar, isOwn } from './bar.svelte';
    import PanelSide from './PanelSide.svelte';
    import { hasBack, isLeft, panelSide, roomFor, shell, widthOf } from './shell.svelte';
    import AppBackground from '../Design/AppBackground.svelte';
    import AppChoiceDesign from '../Design/AppChoiceDesign.svelte';
    import AppChoiceImage from '../Design/AppChoiceImage.svelte';
    import AppFilter from '../Design/AppFilter.svelte';
    import AppPointbar from '../Design/AppPointbar.svelte';
    import AppAddonDesign from '../Design/AppAddonDesign.svelte';
    import AppAddonImage from '../Design/AppAddonImage.svelte';
    import AppBackpack from '../Design/AppBackpack.svelte';
    import AppMultiChoice from '../Design/AppMultiChoice.svelte';
    import AppRowDesign from '../Design/AppRowDesign.svelte';
    import AppRowImage from '../Design/AppRowImage.svelte';
    import AppText from '../Design/AppText.svelte';
    import { exportDesignFile, importDesignFile } from '../design-io';
    import type { Item } from './fields';
    import Fields from './Fields.svelte';
    import { DETAIL, DETAIL_OF } from './look-fields';
    import { isNext, lab } from './flags.svelte';
    import { FONTS, useFonts } from '$lib/store/editor/fonts';
    import { huesOf, recipe } from '$lib/store/editor/palette';
    import { isPicture, LOOKS, styleOf, type Look } from './looks';
    import ColorPick from './ColorPick.svelte';
    import AskAgent from './AskAgent.svelte';
    import type { Skin } from '$lib/store/editor/skin';
    import { pieceUnder } from '$lib/store/editor/piece-at';
    import { showPiece } from './made-of.svelte';
    import Skins from './Skins.svelte';
    import Palette from './Palette.svelte';
    import Looks, { LOOK } from './Looks.svelte';
    import { paint } from './paint.svelte';

    type Part = 'page' | 'head' | 'rowTitle' | 'rowText' | 'rowImage' | 'card' | 'title' | 'text' | 'price' | 'image' | 'addonTitle' | 'addonText' | 'bar';
    type At = { part: Part; row?: Row; choice?: Choice };
    type Control = { kind: 'color' | 'font' | 'align' | 'fit' | 'range' | 'switch'; field: string; label: string; on?: string; with?: Values; behind?: string; min?: number; max?: number; unit?: string; show?: (value: unknown) => number; values?: (n: number) => Values };
    const NAME: Record<Part, string> = { page: 'Page', head: 'Row heading', rowTitle: 'Row title', rowText: 'Row text', rowImage: 'Row picture', card: 'Card', title: 'Card title', text: 'Card text', price: 'Price', image: 'Card picture', addonTitle: 'Addon title', addonText: 'Addon text', bar: 'Point bar' };
    const TEXT: Partial<Record<Part, [field: string, looks: string]>> = { rowTitle: ['rowTitle', ''], rowText: ['rowText', ''], title: ['objectTitle', 'CTitle'], text: ['objectText', 'CText'], price: ['scoreText', 'SText'], addonTitle: ['addonTitle', 'ATitle'], addonText: ['addonText', 'AText'] };
    const DIALOG: Record<Part, Component<any>> = { page: AppBackground, head: AppRowDesign, rowTitle: AppText, rowText: AppText, rowImage: AppRowImage, card: AppChoiceDesign, title: AppText, text: AppText, price: AppText, image: AppChoiceImage, addonTitle: AppText, addonText: AppText, bar: AppPointbar };

    const DETAILS: [string, string, Component<any>, Component<any>?][] = [['Cards', 'Spacing, border, shadow, gradient', AppChoiceDesign, AppChoiceImage], ['Rows', 'Spacing, border, shadow, gradient', AppRowDesign, AppRowImage], ['Addons', 'The small parts inside a card', AppAddonDesign, AppAddonImage],
        ['Texts', 'Every font, size and color', AppText], ['Backdrops', 'Behind the page, rows and cards', AppBackground], ['Taken and locked', 'What changes on such cards', AppFilter], ['Point bar', '', AppPointbar], ['Counter', '– and + of cards taken several times', AppMultiChoice], ['Backpack', '', AppBackpack]];

    let node: HTMLElement;
    let at = $state<At>();
    let scope = $state<Scope>('all');
    let look = $state('');
    let pulse = $state(0);
    let over = $state<{ part: Part; rect: DOMRect }>();
    let room = $state<'palette' | 'looks' | 'frames' | 'agent' | 'details'>('palette');
    let whole = $state.raw<Component<any>>(); // an old dialog, for the whole game
    let picture = $state('');
    let picking = $state(''); // the field whose color is being chosen
    let isWhole = $state(false), query = $state('');
    /** The design in force for what was clicked, field by field. */
    const design = new Proxy({} as Item, { get: (_, field) => typeof field === 'string' ? read(field) : undefined });
    const hues = $derived(huesOf(recipe()));
    let dialog = $state<Part>();
    const part = $derived(at?.part);
    const worn = $derived(LOOKS.find((x) => x.page === app.styling.backgroundColor && x.card.bg === app.styling.objectBgColor && x.taken.bg === app.styling.selFilterBgColor && x.fonts[0] === app.styling.objectTitle)?.name);
    const Dialog = $derived(dialog && (look && dialog !== 'image' ? AppFilter : DIALOG[dialog]));

    const isCard = $derived(!!at?.choice);
    const states = $derived(isCard && part !== 'image');
    const scopes = $derived(!part || part === 'bar' ? [] : [['all', part === 'page' ? 'Whole page' : isCard ? 'All cards' : 'All rows'], ['row', part === 'page' ? 'Behind this row' : 'This row'], ...(isCard ? [['one', 'This card']] : [])] as [Scope, string][]);

    // What can be changed on the clicked part.
    const color = (field: string, label: string, more: Partial<Control> = {}): Control => ({ kind: 'color', field, label, ...more });
    const range = (field: string, label: string, max: number, more: Partial<Control> = {}): Control => ({ kind: 'range', field, label, max, values: (n) => ({ [field]: n }), ...more });
    const corners = (prefix: string): Control => range(`${prefix}BorderRadiusTopLeft`, 'Corners', 50, { unit: 'px', values: (n) => ({ [`${prefix}BorderRadiusIsPixels`]: true, ...Object.fromEntries(['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => [`${prefix}BorderRadius${corner}`, n])) }) });
    const border = (prefix: string): Control[] => [color(`${prefix}BorderColor`, 'Border', { on: `${prefix}BorderIsOn` }), ...(read(`${prefix}BorderIsOn`) ? [range(`${prefix}BorderWidth`, 'Width', 12, { min: 1, unit: 'px' })] : [])];
    // With a frame on, its lines and corners stand where the border was: those knobs would do nothing one can see.
    const framed = $derived(!!app.editorSkin && (part === 'card' || part === 'page'));
    const controls = $derived.by(() => {
        const skin = app.editorSkin as Skin | undefined;
        if (!skin || part !== 'card') return every;
        const isDrawn = !!skin.frame || !!skin.corner || [skin.pieces, ...skin.variants ?? []].flat().some((piece) => piece?.kind === 'line');
        return every.filter(({ label }) => !(isDrawn && ['Border', 'Width', 'Corners', 'Shadow'].includes(label)) && !(look === 'sel' && label === 'Fill' && skin.fills?.length));
    });
    const every = $derived.by((): Control[] => {
        if (!part) return [];
        const text = TEXT[part];
        if (text) {
            const [field, inLook] = text;
            return [look ? color(`${look}Filter${inLook}Color`, 'Color', { on: `${look}${inLook === 'SText' ? 'ScoreText' : inLook}ColorIsOn`, behind: lookValue(look, 'bg') }) : color(`${field}Color`, 'Color', { behind: isCard ? lookValue('', 'bg') : read('rowBgColorIsOn') ? read('rowBgColor') as string : app.styling.backgroundImage ? undefined : app.styling.backgroundColor }),
                { kind: 'font', field, label: 'Font' }, range(field === 'scoreText' ? 'scoreTextSize' : `${field}TextSize`, 'Size', 300, { min: 30, unit: '%' }), { kind: 'align', field: `${field}Align`, label: 'Align' }];
        }
        if (part === 'card' && look) {
            return [color(`${look}FilterBgColor`, 'Fill', { on: `${look}BgColorIsOn` }), color(`${look}FilterBorderColor`, 'Border', { on: `${look}BorderColorIsOn` }),
                ...(look === 'sel' ? [...border('object').slice(1), corners('object')] : [range('reqFilterOpac', 'Fade', 95, { unit: '%', show: (v) => read('reqFilterOpacIsOn') ? 100 - Number(v) : 0, values: (n) => ({ reqFilterOpacIsOn: n > 0, reqFilterOpac: 100 - n }) }),
                    range('reqFilterGray', 'Grey', 100, { unit: '%', show: (v) => read('reqFilterGrayIsOn') ? Number(v) : 0, values: (n) => ({ reqFilterGrayIsOn: n > 0, reqFilterGray: n }) })])];
        }
        if (part === 'card') return [color('objectBgColor', 'Fill', { on: 'objectBgColorIsOn', with: { objectGradientIsOn: false } }), ...border('object'), corners('object'),
            range('objectDropShadowBlur', 'Shadow', 40, { show: (v) => read('objectDropShadowIsOn') ? Number(v) : 0, values: (n) => ({ objectDropShadowIsOn: n > 0, objectUseBoxShadowIsOn: true, objectDropShadowBlur: n, ...(read('objectDropShadowIsOn') ? {} : { objectDropShadowColor: '#00000055', objectDropShadowV: 3 }) }) }),
            { kind: 'fit', field: 'objectBackgroundImage', label: 'Backdrop' },
            ...(lab('design-in-paint') ? [range('objectMargin', 'Between', 40, { unit: 'px' }), range('objectTextPadding', 'Inside', 40, { unit: 'px' }), { kind: 'switch', field: 'objectHeight', label: 'Same height' } as Control] : [])];
        if (part === 'head') return [color('rowBgColor', 'Fill', { on: 'rowBgColorIsOn', with: { rowGradientIsOn: false } }), ...border('row'), corners('row'), { kind: 'fit', field: 'rowBackgroundImage', label: 'Backdrop' }];
        if (part === 'page') return [color('backgroundColor', 'Fill', scope === 'all' ? {} : { on: 'bgColorIsOn' }), { kind: 'fit', field: 'backgroundImage', label: 'Picture' },
            ...(lab('design-in-paint') ? [range('rowBodyMarginSides', 'Sides', 30, { unit: '%' }), range('rowBodyMarginTop', 'Above rows', 100, { unit: 'px' }), range('rowBodyMarginBottom', 'Below rows', 100, { unit: 'px' }), range('rowHeaderMarginBottom', 'Under titles', 60, { unit: 'px' })] : [])];
        if (part === 'image') return [range('objectImageWidth', 'Width', 100, { min: 10, unit: '%' }), corners('objectImg'), ...border('objectImg')];
        if (part === 'rowImage') return [range('rowImageWidth', 'Width', 100, { min: 10, unit: '%' }), corners('rowImg'), ...border('rowImg')];
        return [color('barBackgroundColor', 'Fill'), color('barTextColor', 'Text', { behind: app.styling.barBackgroundColor }), color('barPointPos', 'Number', { behind: app.styling.barBackgroundColor }),
            color('barPointNeg', 'Below zero', { behind: app.styling.barBackgroundColor }), color('barIconColor', 'Icons'), { kind: 'font', field: 'barTextFont', label: 'Font' }, range('barTextSize', 'Size', 40, { min: 8, unit: 'px' })];
    });
    const fields = $derived(controls.map((c) => c.field));
    const others = $derived(at ? exceptions(fields, scope, at) : []);
    const ownHere = $derived(at && scopeOf(fields[0], { row: at.row, choice: scope === 'one' ? at.choice : undefined }) === scope);

    const read = (field: string) => at ? styleFor(field, scope, at)[field] : undefined;
    const set = (values: Values) => paintOver(scope, at!, values);
    const setColor = (c: Control, value: string) => set({ [c.field]: value, ...(c.on ? { [c.on]: true } : {}), ...c.with });
    // A look that has no color of its own shows the usual one.
    const fallback = (c: Control) => (look && isCard ? lookValue('', c.label === 'Fill' ? 'bg' : c.label === 'Border' ? 'border' : part === 'title' ? 'title' : 'text') : read(c.field)) as string;
    function setFont(field: string, name: string) {
        if (FONTS.some((x) => x.name === name) || LOOKS.some((x) => x.fonts.includes(name))) useFonts([name]);
        set({ [field]: name, [`custom${field[0].toUpperCase()}${field.slice(1)}`]: false });
    }
    const fonts = $derived([...new Set([...textFonts, ...LOOKS.flatMap((x) => x.fonts), ...FONTS.map((x) => x.name)])].sort());

    // The three looks of a card, small.
    function lookValue(of: string, what: 'bg' | 'border' | 'title' | 'text') {
        const usual = { bg: read('objectBgColorIsOn') ? read('objectBgColor') : app.styling.backgroundColor, border: read('objectBorderIsOn') ? read('objectBorderColor') : 'transparent', title: read('objectTitleColor'), text: read('objectTextColor') }[what] as string;
        const name = { bg: 'Bg', border: 'Border', title: 'CTitle', text: 'CText' }[what];
        return (of && read(`${of}${name}ColorIsOn`) ? read(`${of}Filter${name}Color`) : usual) as string;
    }
    const mini = (of: string) => `background:${lookValue(of, 'bg')}; border-color:${lookValue(of, 'border')}; border-radius:${Math.min(16, Number(read('objectBorderRadiusTopLeft')) || 0)}px;`
        + (of === 'req' ? `opacity:${read('reqFilterOpacIsOn') ? Number(read('reqFilterOpac')) / 100 : 1}; filter:grayscale(${read('reqFilterGrayIsOn') ? read('reqFilterGray') : 0}%);` : '');
    const swatches = $derived.by(() => {
        const s = app.styling;
        const used = [s.backgroundColor, s.rowBgColorIsOn && s.rowBgColor, s.rowTitleColor, s.objectBgColorIsOn && s.objectBgColor, s.objectBorderIsOn && s.objectBorderColor, s.objectTitleColor, s.objectTextColor, s.scoreTextColor,
            s.selBgColorIsOn && s.selFilterBgColor, s.selBorderColorIsOn && s.selFilterBorderColor, s.barBackgroundColor, s.barTextColor];
        return [...new Set(used.filter(Boolean).map((c) => hexOf(c as string)[0].toLowerCase()))].slice(0, 9);
    });

    function wear(next: Look, to: Scope = 'all', place: Place = {}) {
        const values = styleOf(next);
        for (const [image, prefix] of [['backgroundImage', 'is'], ['rowBackgroundImage', 'isRow'], ['objectBackgroundImage', 'isObject']]) {
            if (isPicture(styleFor(image, to, place)[image])) for (const key of [image, `${prefix}BackgroundRepeat`, `${prefix}BackgroundFitIn`, `${prefix}BackgroundOverlay`]) delete values[key];
        }
        paintOver(to, place, to === 'row' ? { ...values, bgColorIsOn: true } : values);
        useFonts(next.fonts);
        if (to === 'all') delete app.editorPalette; // these colors were not made on the wheel
    }

    function lookOver(e: DragEvent) {
        if (!e.dataTransfer?.types.includes(LOOK)) return;
        const found = isMine(e.target as Element) ? undefined : find(e);
        over = found?.row && { part: found.choice ? 'card' : 'page', rect: (found.choice ? found.el.closest('[data-card]')! : found.el.closest('.row-bg') ?? found.el).getBoundingClientRect() };
        if (over) e.preventDefault();
    }
    function lookDropped(e: DragEvent) {
        const next = LOOKS.find((x) => x.name === e.dataTransfer?.getData(LOOK)), found = next && find(e);
        over = undefined;
        if (!next || !found?.row) return;
        e.preventDefault();
        wear(next, found.choice ? 'one' : 'row', { row: found.row, choice: found.choice });
    }
    // A text is hit on its letters only: beside them it is the card or the heading.
    function lettersOf(el: Element) {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range;
    }
    const isOnText = (el: Element, { clientX: x, clientY: y }: MouseEvent) => [...lettersOf(el).getClientRects()].some((r) => x > r.left - 5 && x < r.right + 5 && y > r.top - 2 && y < r.bottom + 2);
    // What is under the pointer.
    function find(e: MouseEvent): (At & { el: Element }) | undefined {
        const el = e.target as Element;
        const bar = el.closest('.pointBar');
        if (bar) return { part: 'bar', el: bar };
        const section = el.closest<HTMLElement>('[data-place-row]');
        const row = app.rows[Number(section?.dataset.placeRow)];
        if (!el.closest('.s-main') && !el.classList.contains('ab-0') || el.closest('.studio-row-head, .studio-draft, .studio-insert, .music-player')) return;
        const card = el.closest<HTMLElement>('[data-card]');
        if (card) {
            const choice = choiceMap.get(card.dataset.card!)?.choice as Choice | undefined;
            const home = choiceMap.get(card.dataset.card!)?.row ?? row;
            const addon = el.closest('.addon');
            const hit = (part: Part, found: Element | null) => found && card.contains(found) && (part === 'image' || isOnText(found, e)) ? { part, row: home, choice, el: found } : undefined;
            return hit('price', el.closest('.price')) ?? hit(addon ? 'addonTitle' : 'title', el.closest('h3')) ?? hit(addon ? 'addonText' : 'text', el.closest('p')) ?? hit('image', el.closest('img')) ?? { part: 'card', row: home, choice, el: card };
        }
        const head = el.closest('.row-header');
        if (head && row) {
            const hit = (part: Part, found: Element | null) => found && head.contains(found) && (part === 'rowImage' || isOnText(found, e)) ? { part, row, el: found } : undefined;
            return hit('rowTitle', el.closest('h2')) ?? hit('rowText', el.closest('p')) ?? hit('rowImage', el.closest('img')) ?? { part: 'head', row, el: head };
        }
        return { part: 'page', row, el: section?.querySelector('.row-bg') ?? document.querySelector('.ab-0')! };
    }
    const isMine = (el: Element) => node.contains(el) || !!el.closest('.mdc-dialog, .lab-panel, nav');
    function aim(e: PointerEvent) {
        const el = e.target as Element;
        const found = el instanceof Element && !isMine(el) && !dialog && !picture && !whole ? find(e) : undefined;
        over = found && { part: found.part, rect: (TEXT[found.part] ? lettersOf(found.el) : found.el).getBoundingClientRect() };
    }
    function hold(e: MouseEvent) {
        const el = e.target as Element;
        if (dialog || picture || whole || isMine(el) || !find(e)) return;
        e.preventDefault();
        e.stopPropagation();
    }
    function pick(e: MouseEvent) {
        const el = e.target as Element;
        const found = dialog || picture || whole || isMine(el) ? undefined : find(e);
        if (!found) return;
        hold(e);
        // With the frames open a click on a sticker or a line opens it in the list.
        const piece = room === 'frames' && !part && app.editorSkin ? pieceUnder(app.editorSkin as Skin, e) : undefined;
        if (piece) {
            showPiece(...piece);
            void tick().then(() => node.querySelector('li.open')?.scrollIntoView({ block: 'nearest' }));
            return;
        }
        at = { part: found.part, row: found.row, choice: found.choice };
        picking = '';
        look = !found.choice || found.part === 'image' ? '' : found.choice.isActive ? 'sel' : checkRequirements(found.choice.requireds) ? '' : 'req';
        scope = found.part === 'bar' || found.part === 'page' && !found.row ? 'all' : scopeOf(fields[0], at);
        pulse++;
    }
    function keys(e: KeyboardEvent) {
        if (dialog || picture || whole) return;
        if (e.key === 'Escape') {
            e.stopPropagation();
            // First what is open in the panel, then the panel.
            const opened = [...node.querySelectorAll<HTMLElement>('.dot[aria-expanded=true], .chip[aria-expanded=true]')].at(-1);
            if (opened) opened.click();
            else if (at) at = undefined;
            else if (room !== 'palette') room = 'palette';
            else paint.on = false;
        }
    }

    // Everything the next change will reach lights up for a moment.
    const WHERE: Record<Part, string> = { page: '.row-bg', head: '.row-header', rowTitle: '.row-header h2', rowText: '.row-header p', rowImage: '.row-header img', card: '', title: 'h3', text: 'p.mb-0', price: '.price p', image: 'img', addonTitle: '.addon h3', addonText: '.addon p', bar: '.pointBar' };
    const marks = $derived.by(() => {
        const base = '[data-place-row],[data-place-row] *{cursor:crosshair !important}[data-place-row] :is(.choice-edit-button,.row-edit-button,.rule-key.on-card,.add-card,.card-tools,.row-tools){display:none !important}' + roomFor(widthOf(330)) + (isNext ? '' : '@media(min-width:1000px){.lab-panel{right:342px !important}}');
        if (!at || !part) return base;
        const row = app.rows.indexOf(at.row!);
        const card = scope === 'one' ? `[data-card="${CSS.escape(at.choice!.id)}"]` : '[data-card]';
        const place = scope === 'all' ? '' : `[data-place-row="${row}"] `;
        const at_ = part === 'bar' ? WHERE.bar : part === 'page' && scope === 'all' ? '.ab-0' : `${place}${isCard ? card : ''} ${WHERE[part]}`;
        return `${base}@keyframes paint-${pulse}{0%{outline:2px solid #fff;outline-offset:9px}35%,70%{outline:3px solid #2f8be6;outline-offset:1px}100%{outline:3px solid #2f8be600;outline-offset:1px}}@media (prefers-reduced-motion:no-preference){${at_}{animation:paint-${pulse} 1s ease-out}}`;
    });
</script>

<style>
    .paint { position:fixed; z-index:63; top:var(--bar, 0px); right:0; bottom:var(--foot, 0px); width:var(--width); display:flex; flex-direction:column; color:var(--ink); background:var(--panel); box-shadow:-3px 0 18px #0003; font:14px/1.4 system-ui; }
    header { display:flex; align-items:center; gap:6px; padding:12px 14px 10px; }
    header b { flex:1; font-size:16px; }
    .body { flex:1; overflow:auto; padding:2px 14px 20px; }
    button { color:inherit; background:transparent; border:0; border-radius:7px; font:inherit; }
    button:hover:not(:disabled) { background:#85889438; }
    header button { min-width:34px; height:34px; }
    svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    button:disabled { opacity:.35; }
    .done, .done:hover { padding:0 14px; background:var(--action) !important; color:#fff; }
    .scopes { display:flex; padding:3px; margin-bottom:14px; border-radius:9px; background:#85889433; }
    .scopes button { flex:1; padding:6px 2px; }
    .scopes [aria-pressed=true], .align [aria-pressed=true] { background:var(--action) !important; color:#fff; }
    .states { display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:14px; }
    .states button { padding:7px 5px 4px; font-size:13px; }
    .states [aria-pressed=true] { background:var(--input); box-shadow:0 0 0 2px var(--action); }
    .mini { display:block; padding:6px 0; margin-bottom:4px; border:2px solid transparent; line-height:1.25; }
    .mini small { display:block; font-size:11px; }
    .line { display:grid; grid-template-columns:78px 1fr; align-items:center; gap:6px 8px; padding:7px 0; }
    .color, .amount, .align { display:flex; align-items:center; gap:6px; min-width:0; }
    .color .chip { flex:none; width:44px; height:30px; box-shadow:inset 0 0 0 1px #8889, 0 1px 3px #0003; }
    .chip.unset { opacity:.3; }
    .chip[aria-expanded=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .code { flex:1; width:auto; text-align:left; font:13px ui-monospace, monospace; opacity:.8; }
    .wide-line { grid-column:1 / -1; }
    .whole-part { margin-top:10px; }
    .find { width:100%; height:36px; margin-bottom:10px; padding:0 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    select { flex:1; min-width:0; width:100%; height:32px; padding:0 8px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    .color button { width:30px; height:30px; }
    .color .wide { width:auto; padding:0 14px; background:var(--input); }
    .swatches { grid-column:2; display:flex; gap:5px; }
    .swatches button { width:19px; height:19px; padding:0; border-radius:50%; box-shadow:0 0 0 1px #0005; transition:transform .12s; }
    .swatches button:hover { transform:scale(1.25); }
    .swatches [aria-pressed=true] { box-shadow:0 0 0 2px var(--panel), 0 0 0 4px var(--action); }
    .amount input { flex:1; min-width:0; accent-color:var(--action); }
    output { width:44px; text-align:right; }
    .align button { flex:1; height:32px; font-size:18px; background:var(--input); }
    em { grid-column:2; font-size:13px; font-style:normal; color:#a11327; }
    :global(.studio-dark) em { color:#ff8f9b; }
    p { margin:12px 0; font-size:13px; }
    .more { opacity:.85; }
    .doors { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
    .doors button { padding:9px 0; background:var(--input); }
    .doors :is(button, .file) { height:38px; padding:0; line-height:38px; text-align:center; background:var(--input); border-radius:7px; cursor:pointer; }
    .doors .file:hover { background:color-mix(in srgb, var(--input), currentColor 12%); }
    .file input { display:none; }
    .details { display:grid; gap:2px; margin:0 -8px; }
    .detail { display:flex; align-items:stretch; }
    .detail button:first-child { flex:1; padding:7px 8px; text-align:left; font-weight:600; }
    .detail button + button { padding:0 10px; opacity:.85; }
    .detail small { display:block; font-size:12.5px; font-weight:400; opacity:.75; }
    h4 { margin:20px 0 8px; font:600 13px system-ui; opacity:.75; }
    .switch { width:18px; height:18px; accent-color:var(--action); }
    .own { margin-top:0; }
    p.lead { margin-top:0; font-size:14px; }
    p button { padding:2px 6px; text-decoration:underline; }
    .all { margin:8px -6px; padding:7px 9px; }
    .over { position:fixed; z-index:61; pointer-events:none; outline:2px solid #2f8be6; outline-offset:1px; border-radius:3px; }
    .over span { position:absolute; top:-22px; left:-2px; padding:1px 8px; border-radius:4px; background:#2f8be6; color:#fff; font:12px/19px system-ui; white-space:nowrap; }
    .left { left:0; right:auto; box-shadow:3px 0 18px #0003; animation:none !important; }
    @media (max-width:999px) { .paint { top:auto; left:0; right:0; width:auto; height:46vh; } }
    @media (min-width:651px) { .twice { display:none; } } /* the toolbar has them */
    @media (min-width:651px) { .top { top:0; left:0; bottom:auto; width:auto; height:min(44vh, 400px); box-shadow:0 3px 18px #0003; animation:none !important; } .top > .body { columns:320px; column-gap:28px; } .top > .body :global(:is(h3, h4)) { break-after:avoid; } .top > .body > :global(*) { break-inside:avoid; } }
    @media (prefers-reduced-motion:no-preference) {
        .paint { animation:slide .2s ease-out; }
        .over { transition:left .1s, top .1s, width .1s, height .1s; }
        @keyframes slide { from { transform:translateX(40px); opacity:0; } }
    }
</style>
