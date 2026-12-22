<TopAppBar class="music-player" {style} variant="fixed">
    <AppBarRow class="music-player--row">
        <AppBarSection class="px-2 justify-left">
            <IconButton class="music-player--button" onclickcapture={playOrPause} size="button" aria-label="Play">
                <i class={bgmVariables.bgmIsPlaying ? 'mdi mdi-pause' : 'mdi mdi-play'}></i>
            </IconButton>
            <IconButton class="music-player--button" onclickcapture={stop} size="button" aria-label="Stop">
                <i class="mdi mdi-stop"></i>
            </IconButton>
            <IconButton class="music-player--button" onclickcapture={() => muteBgm(!app.isMute)} size="button" aria-label="Mute">
                <i class={app.isMute ? 'mdi mdi-volume-off' : 'mdi mdi-volume-high'}></i>
            </IconButton>
            <div class="px-1 music-player--volume" style="max-width: 104px; width: 100%">
                <Slider bind:value={curVolume} min={0} max={100} step={1} class="mx-2" onpointerdown={() => isChangingVol = true} onpointerup={setVolume} disabled={app.isMute} />
            </div>
            <div class="ps-1" style="max-width:150px; overflow: hidden;">
                <span class="scrolling-text">
                    {bgmVariables.bgmTitle}
                </span>
            </div>
            <div class="px-1 col music-player--progress-bar">
                <Slider bind:value={curBgmTime} min={0} max={bgmVariables.curBgmLength || 1} step={1} class="mx-2" onpointerdown={() => { if (bgmVariables.bgmIsPlaying) bgmVariables.isSeeking = true; }} onpointerup={seek} />
            </div>
            <div class="text-center" style="width: 180px">
                {clock(bgmVariables.curBgmTime)} | {clock(bgmVariables.curBgmLength)}
            </div>
        </AppBarSection>
    </AppBarRow>
</TopAppBar>

<script lang="ts">
    // The bar of the background music (Settings, "Show Background Music Player"), in the viewer and in the editor.
    import IconButton from '@smui/icon-button';
    import Slider from '@smui/slider';
    import TopAppBar, { Row as AppBarRow, Section as AppBarSection } from '@smui/top-app-bar';
    import { get } from 'svelte/store';
    import { app } from '../store/state/app.svelte';
    import { bgmVariables, followTime, musicPlayer, muteBgm, stopTimer } from '../store/media/bgm.svelte';

    let { style }: { style?: string } = $props();

    // The sliders have their own values while they are being dragged.
    let curBgmTime = $state(0);
    let curVolume = $state(100);
    let isChangingVol = $state(false);

    $effect(() => {
        if (!bgmVariables.isSeeking) curBgmTime = bgmVariables.curBgmTime;
    });
    $effect(() => {
        if (!isChangingVol) curVolume = app.curVolume;
    });

    function clock(num: number) {
        const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
        const h = Math.floor(num / 3600);
        return `${h > 0 ? `${h}:` : ''}${two((num % 3600) / 60)}:${two(num % 60)}`;
    }

    function playOrPause() {
        const player = get(musicPlayer);
        if (!player) return;
        if (bgmVariables.bgmIsPlaying) {
            player.pause();
            stopTimer('bgmPlayInterval');
        } else {
            player.play();
            followTime(() => player);
        }
        bgmVariables.bgmIsPlaying = !bgmVariables.bgmIsPlaying;
    }

    function stop() {
        const player = get(musicPlayer);
        if (!player || !bgmVariables.bgmIsPlaying) return;
        player.stop();
        bgmVariables.bgmIsPlaying = false;
        bgmVariables.curBgmTime = 0;
        stopTimer('bgmPlayInterval');
    }

    function seek() {
        if (bgmVariables.bgmIsPlaying) {
            if (get(musicPlayer)?.seekTo?.(curBgmTime)) bgmVariables.curBgmTime = curBgmTime;
            bgmVariables.isSeeking = false;
        }
        (document.activeElement as HTMLElement)?.blur();
    }

    function setVolume() {
        app.curVolume = curVolume;
        get(musicPlayer)?.setVolume(curVolume);
        isChangingVol = false;
        (document.activeElement as HTMLElement)?.blur();
    }
</script>
