import { writable, get } from 'svelte/store';
import { type MusicPlayer, type BgmPlayer, type Choice, type SelectableAddon } from '../types';
import { app, choiceMap } from '../state/app.svelte';
import { rt } from '../state/runtime';

export const musicPlayer = writable<MusicPlayer | null>(null);
export const bgmPlayer = writable<YT.Player | null>(null);
export const bgmVariables = $state<BgmPlayer>({
    isBgmInit: 0,
    bgmIsPlaying: false,
    bgmPlayInterval: 0,
    bgmTitleInterval: 0,
    bgmFadeInterval: 0,
    bgmFadeTimer: 0,
    bgmWaitTimer: 0,
    bgmTitle: 'No Audio Title',
    curBgmTime: 0,
    curBgmLength: 0,
    isSeeking: false,
    lastFadeTime: 0,
    isFadingOut: false,
    bgmObjectId: '',
    noCors: false
});
export const waitingBgmList: string[] = [];
export function stopTimer(name: 'bgmPlayInterval' | 'bgmTitleInterval' | 'bgmFadeInterval' | 'bgmFadeTimer' | 'bgmWaitTimer') {
    window.clearInterval(bgmVariables[name]); // the same as clearTimeout
    bgmVariables[name] = 0;
}
export function muteBgm(mute: boolean) {
    app.isMute = mute;
    const player = get(musicPlayer);
    try {
        if (mute) player?.mute?.();
        else player?.unMute?.();
    } catch (err) {
        console.error(err);
    }
}
/** Shows the title and the length as soon as `playing` gives the player with the wanted track loaded. */
export function followTitle(playing: () => MusicPlayer | null) {
    stopTimer('bgmTitleInterval');
    bgmVariables.bgmTitleInterval = window.setInterval(() => {
        const player = playing();
        const title = player?.getTitle();
        if (!player || !title) return;
        bgmVariables.bgmTitle = title;
        bgmVariables.curBgmLength = player.getDuration();
        stopTimer('bgmTitleInterval');
    }, 1000);
}
/** Moves the progress bar every second; a stream that does not tell its time is counted instead. */
export function followTime(playing: () => MusicPlayer) {
    let stuckAt = 0, counted = 0;
    stopTimer('bgmPlayInterval');
    bgmVariables.bgmPlayInterval = window.setInterval(() => {
        const player = playing();
        if (bgmVariables.isSeeking || !player.isPlaying()) return;
        const time = Math.floor(player.getCurrentTime());
        if (time === bgmVariables.curBgmTime) {
            stuckAt = time;
            counted = time + 1;
        } else if (time !== stuckAt) {
            bgmVariables.curBgmTime = time;
            return;
        } else if (++counted > bgmVariables.curBgmLength) {
            counted = 1;
        }
        bgmVariables.curBgmTime = counted;
    }, 1000);
}
/** "Show Background Music Player" was switched. */
export function toggleMusicBar(on: boolean) {
    const player = get(musicPlayer);
    if (on && player) {
        followTitle(() => player.getId() === choiceMap.get(bgmVariables.bgmObjectId)?.choice.bgmId ? player : null);
        followTime(() => player);
    } else if (!on && bgmVariables.bgmIsPlaying) {
        stopTimer('bgmTitleInterval');
        stopTimer('bgmPlayInterval');
    }
}
export function wrapYoutubePlayer(player: YT.Player): MusicPlayer {
    return {
        type: 'youtube',
        load(id, options) {
            if (options?.loop) {
                player.loadPlaylist(id);
                player.setLoop(true);
            } else {
                player.loadVideoById(id);
                player.setLoop(false);
            }
        },
        play: () => player.playVideo(),
        pause: () => player.pauseVideo(),
        stop: () => player.stopVideo(),
        mute: () => player.mute(),
        unMute: () => player.unMute(),

        setVolume: (v) => player.setVolume(v),

        isPlaying: () => player.getPlayerState() === 1,
        isStopped: () => player.getPlayerState() === 2,
        isMuted: () => player.isMuted(),

        seekTo: (sec: number) => {
            player.seekTo(sec, true);
            return true;
        },

        getCurrentTime: () => player.getCurrentTime(),
        getDuration: () => player.getDuration(),
        getPlayerState: () => player.getPlayerState(),

        getTitle: () => player.playerInfo?.videoData?.title ?? '',

        getId: () => player.playerInfo?.videoData?.video_id ?? ''
    }
}
export function wrapAudioPlayer(audio: HTMLAudioElement): MusicPlayer {
    let muted = false;
    let lastVolume = 1;
    let canSeek = false;
    let stopped = true;

    audio.addEventListener('loadedmetadata', () => {
        canSeek = Number.isFinite(audio.duration) && audio.seekable && audio.seekable.length > 0;
        if (canSeek) bgmVariables.curBgmLength = audio.duration;
    });

    audio.addEventListener('play', () => {
        stopped = false;
    });

    audio.addEventListener('ended', () => {
        stopped = true;
    });

    return {
        type: 'audio',
        load(url, options) {
            audio.src = url;
            audio.loop = !!options?.loop;
            audio.load();

            stopped = true;
            canSeek = false;
        },
        play: () => audio.play().catch((e) => {
            stopped = true;
            console.warn(e);
            throw e;
        }),
        pause: () => audio.pause(),
        stop: () => {
            audio.pause();
            if (canSeek) audio.currentTime = 0;
            stopped = true;
        },
        mute: () => {
            muted = true;
            audio.muted = true;
        },
        unMute: () => {
            muted = false;
            audio.muted = false;
        },

        setVolume: (v) => {
            lastVolume = v / 100;
            if (!muted) {
                audio.volume = lastVolume;
            }
        },

        isPlaying: () => !audio.paused && !stopped,
        isStopped: () => stopped,
        isMuted: () => muted,

        seekTo: (sec: number) => {
            if (!canSeek) return false;

            try {
                audio.currentTime = sec;
                return true;
            } catch {
                return false;
            }
        },

        getCurrentTime: () => canSeek ? audio.currentTime : 0,
        getDuration: () => canSeek ? audio.duration : 0,
        getPlayerState: () => audio.paused ? 2 : 1,

        getTitle: () => audio.src.split('/').pop() ?? '',
        getId: () => audio.src
    }
}
function createAudioPlayer(useCors: boolean): MusicPlayer {
    const audio = new Audio();

    audio.controls = false;
    audio.preload = 'metadata';

    if (useCors) {
        audio.crossOrigin = 'anonymous';
    }

    return wrapAudioPlayer(audio);
}
function retryAudioPlayer(bgmId: string, loop: boolean) {
    const newPlayer = createAudioPlayer(false);
    
    newPlayer.load(bgmId, { loop });
    newPlayer.play();
    musicPlayer.set(newPlayer);
    bgmVariables.noCors = true;

    return newPlayer;
}
const fadeTime = (isOn: boolean | undefined, ms: number | undefined) => isOn && ms !== undefined && ms > 0 ? ms : 0;

function bgmFadeIn(localChoice: Choice | SelectableAddon, bgmId: string, isFirst: boolean, player: MusicPlayer) {
    const loop = !localChoice.bgmNoLoop;

    function bgmPlay() {
        const result = player.play();

        bgmVariables.noCors = false;
        Promise.resolve(result).catch(() => {
            player = retryAudioPlayer(bgmId, loop);
        });
    }
    function playProc() {
        const time = fadeTime(localChoice.bgmFadeIn, localChoice.bgmFadeInSec);

        if (isFirst) player.load(bgmId, { loop });
        if (time) {
            let vol = 0;

            bgmVariables.lastFadeTime = time;
            player.setVolume(0);
            bgmPlay();
            stopTimer('bgmPlayInterval');
            stopTimer('bgmFadeInterval');
            bgmVariables.isFadingOut = false;
            bgmVariables.bgmFadeInterval = window.setInterval(() => {
                if (!player.isPlaying()) return;
                if (vol < app.curVolume) {
                    vol += 5;
                    player.setVolume(vol);
                    bgmVariables.lastFadeTime -= time / 20;
                } else {
                    player.setVolume(app.curVolume);
                    stopTimer('bgmFadeInterval');
                    bgmVariables.lastFadeTime = 0;
                }
            }, time / 20);
        } else {
            if (bgmVariables.isFadingOut) {
                bgmVariables.isFadingOut = false;
                stopTimer('bgmFadeInterval');
            }
            bgmPlay();
            player.setVolume(app.curVolume);
        }
        bgmVariables.bgmObjectId = localChoice.id;
        if (app.showMusicPlayer) {
            followTitle(() => player.getId() === bgmId && (player.getDuration() !== 0 || bgmVariables.noCors) ? player : null);
            followTime(() => player); // bgmPlay may put another one in its place
        }
    }

    if (bgmVariables.isFadingOut) {
        stopTimer('bgmFadeTimer');
        bgmVariables.bgmFadeTimer = window.setTimeout(playProc, bgmVariables.lastFadeTime);
    } else {
        playProc();
    }
}
function clearMusicBar() {
    stopTimer('bgmTitleInterval');
    stopTimer('bgmPlayInterval');
    bgmVariables.bgmTitle = 'No Audio Title';
    bgmVariables.curBgmTime = 0;
    bgmVariables.curBgmLength = 0;
}
function bgmFadeOut(localChoice: Choice | SelectableAddon, player: MusicPlayer) {
    const steps = app.curVolume / 5;
    const time = fadeTime(localChoice.bgmFadeOut, localChoice.bgmFadeOutSec);

    if (!time || steps <= 0) {
        player.pause();
        clearMusicBar();
        return;
    }
    let vol = app.curVolume;

    bgmVariables.lastFadeTime = time;
    bgmVariables.isFadingOut = true;
    stopTimer('bgmFadeInterval');
    bgmVariables.bgmFadeInterval = window.setInterval(() => {
        if (vol > 0) {
            vol -= 5;
            player.setVolume(vol);
            bgmVariables.lastFadeTime -= time / steps;
        } else if (bgmVariables.isFadingOut) {
            player.pause();
            player.setVolume(app.curVolume);
            stopTimer('bgmFadeInterval');
            bgmVariables.lastFadeTime = 0;
            bgmVariables.isFadingOut = false;
            clearMusicBar();
        }
    }, time / steps);
}
export function playBgm(localChoice: Choice | SelectableAddon, bgmId: string, count: number, isSel: boolean, currentId: number) {
    const youPlayer = get(bgmPlayer);
    let player = get(musicPlayer);

    if (currentId !== rt.requestId) return;

    if (localChoice.useAudioURL) {
        if (!player || player.type !== 'audio' || (player.getId() !== bgmId && bgmVariables.noCors === true)) {
            player?.stop();
            player = createAudioPlayer(true);
            musicPlayer.set(player);
        }
    } else {
        if (youPlayer && (!player || player.type !== 'youtube')) {
            player?.stop();
            player = wrapYoutubePlayer(youPlayer);
            musicPlayer.set(player);
        }
    }

    if (!player) {
        if (count >= 10) {
            console.log('Failed to play bgm');
            return;
        }
        window.setTimeout(() => {
            if (get(musicPlayer)?.getPlayerState() !== 1) playBgm(localChoice, bgmId, count + 1, isSel, currentId);
        }, 1000);
        return;
    }

    const isLoaded = player.getId() === bgmId;
    if (isSel) {
        if (isLoaded) {
            // The same choice goes on where it was paused.
            if (bgmVariables.bgmObjectId !== localChoice.id || !player.isStopped()) player.stop();
        } else {
            if (bgmVariables.bgmIsPlaying && bgmVariables.bgmObjectId && !waitingBgmList.includes(bgmVariables.bgmObjectId)) {
                waitingBgmList.push(bgmVariables.bgmObjectId);
            }
            stopTimer('bgmWaitTimer');
        }
        bgmFadeIn(localChoice, bgmId, !isLoaded, player);
        bgmVariables.bgmIsPlaying = true;
    } else if (isLoaded) {
        bgmFadeOut(localChoice, player);
        bgmVariables.bgmIsPlaying = false;
    }
}
export function loadYouTubeAPI(): Promise<typeof YT> {
    return new Promise((resolve) => {
        if (window.YT && window.YT.Player) {
            resolve(window.YT);
        } else {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            document.head.appendChild(tag);
            window.onYouTubeIframeAPIReady = () => resolve(window.YT);
        }
    });
}
export async function initYoutubePlayer(localChoice: Choice | SelectableAddon) {
    bgmVariables.isBgmInit = 3;
    const currentId = rt.requestId;
    const YT = await loadYouTubeAPI();
    const player = new YT.Player('bgm-player', {
        width: 0,
        height: 0,
        events: {
            onReady: () => {
                bgmVariables.isBgmInit = 1;
                bgmPlayer.set(player);
                if (app.isMute && !player.isMuted()) {
                    player.mute();
                }
                if (currentId !== rt.requestId) {
                    const state = player.getPlayerState();
                    if (state > 0) {
                        if (!waitingBgmList.includes(localChoice.id)) waitingBgmList.push(localChoice.id);
                        return;
                    }
                }
                playBgm(localChoice, localChoice.bgmId || '', 0, true, ++rt.requestId);
            }
        }
    });
}
