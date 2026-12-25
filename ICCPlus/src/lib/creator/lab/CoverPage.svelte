<!-- The game from its start as the players see it on a wide screen, for a photo of it (cover.ts). It stands in a frame of its own: there the
     page is as wide as it has to be, also on a phone, and no id is twice in one page. -->
<div class="ab-0{app.styling.isBackgroundOverlay ? ' bg-overlay' : ''}" bind:this={node} style="{pageStyle()}position:relative;width:{PAGE.width}px;min-height:{PAGE.height}px;">
    <div class="s-main"><div class="container-fluid p-0"><div bind:this={mainDiv} class="row gx-0">
        {#each app.rows.slice(0, count) as row (row)}
            <div class={rowWidthClass(row, PAGE.width)}><PlayerRow {row} windowWidth={PAGE.width} {mainDiv} preloadImages /></div>
        {/each}
    </div></div></div>
</div>

<script module lang="ts">
    import { mount, tick, unmount } from 'svelte';
    import { toCanvas } from 'html-to-image';
    import CoverPage from './CoverPage.svelte';

    const HIGHEST = PAGE.height * 2; // the start of the game and as much again to choose from
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
    /** The address of a picture; whoever takes it lets it go. */
    export async function photoOfGame(): Promise<string> {
        const frame = Object.assign(document.createElement('iframe'), { srcdoc: '<!doctype html><body style="margin:0"></body>', tabIndex: -1 });
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = `position:fixed; left:0; top:0; z-index:-1; width:${PAGE.width}px; height:${PAGE.height}px; border:0; opacity:0; pointer-events:none`;
        await new Promise((done) => { frame.onload = done; document.body.append(frame); });
        const page = frame.contentDocument!;
        page.documentElement.className = document.documentElement.className;
        await Promise.all([...document.querySelectorAll<HTMLElement>('style, link[rel=stylesheet]')].map((from) => new Promise<void>((done) => {
            const to = page.importNode(from, true);
            // Light, as the tools of the site see a game, whatever the editor is.
            if (/^theme-(light|dark)$/.test(from.id)) (to as HTMLLinkElement).media = from.id === 'theme-light' ? 'all' : 'not all';
            if (to.tagName === 'LINK') { to.onload = to.onerror = () => done(); setTimeout(done, 4000); } else done();
            page.head.append(to);
        })));
        const it = mount(CoverPage, { target: page.body }) as { picture: () => HTMLElement; more: () => boolean };
        try {
            await tick();
            const node = it.picture();
            while (node.offsetHeight < HIGHEST && it.more()) await tick();
            await Promise.race([page.fonts.ready, wait(4000)]);
            await Promise.race([Promise.all([...node.querySelectorAll('img')].map((img) => { img.loading = 'eager'; return img.decode().catch(() => {}); })), wait(8000)]);
            await wait(300);
            const drawn = await toCanvas(node, { width: PAGE.width, height: Math.min(HIGHEST, node.offsetHeight), pixelRatio: 1, imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=' });
            const blob = await new Promise<Blob | null>((done) => drawn.toBlob(done, 'image/webp', .95));
            if (!blob) throw new Error('The browser could not draw the picture.');
            return URL.createObjectURL(blob);
        } finally {
            void unmount(it);
            frame.remove();
        }
    }
</script>

<script lang="ts">
    import PlayerRow from '$core/viewer/AppRow.svelte';
    import { pageStyle, rowWidthClass } from '$core/shared/page-style';
    import { app, setPageWidth } from '$core/store/state/app.svelte';
    import { PAGE } from '$lib/store/editor/cover';

    setPageWidth(PAGE.width);
    let node: HTMLElement, mainDiv = $state<HTMLDivElement>(), count = $state(3);
    export const picture = () => node;
    /** False: that was all of it. */
    export function more() {
        if (count >= app.rows.length) return false;
        count += 2;
        return true;
    }
</script>
