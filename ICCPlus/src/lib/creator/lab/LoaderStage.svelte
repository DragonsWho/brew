<!-- The loading screen as the player gets it: the same element and the same CSS, in a frame of its own, so that the author's CSS stays there. No scripts run in it. -->
<iframe bind:this={frame} title="Loading screen" sandbox="allow-same-origin" tabindex="-1" aria-hidden="true" srcdoc={PAGE} onload={() => page = frame?.contentDocument ?? undefined}></iframe>

<script lang="ts">
    import { writeLoader, type GameLoader } from '$core/loader/config';
    import { loadingScreen } from '$core/loader/progress';
    import css from '../../../../../ICCPlus_Viewer/public/css/loading.css?raw';

    let { loader, part }: { loader: GameLoader; /** Of the game that is here, 0 to 1. */ part: number } = $props();
    const PAGE = '<!doctype html><html><head><style></style><style>#indicator.loader { transition:none; }</style></head><body><div id="indicator"></div></body></html>';
    const ALL = 12.4e6;
    let frame = $state<HTMLIFrameElement>(), page = $state.raw<Document>();
    let screen = $state.raw<ReturnType<typeof loadingScreen>>();
    $effect(() => {
        const element = page?.getElementById('indicator');
        if (!page || !element) return;
        page.querySelector('style')!.textContent = writeLoader(element, css, loader, '');
        screen = loadingScreen(element, ALL);
    });
    $effect(() => screen?.show(part * ALL));
</script>

<style>
    iframe { display:block; border:0; width:100%; height:100%; pointer-events:none; }
</style>
