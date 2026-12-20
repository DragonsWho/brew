import { writable, get } from 'svelte/store';
import { type MusicPlayer, type BgmPlayer, type Choice, type SelectableAddon } from '../types';
import { DISABLED } from '../constants';
import { app } from '../state/app.svelte';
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
function bgmFadeIn(localChoice: Choice | SelectableAddon, bgmId: string, isFirst: boolean, player: MusicPlayer) {
    function bgmPlay() {
        const result = player.play();

        bgmVariables.noCors = false;
        Promise.resolve(result).catch(() => {
            player = retryAudioPlayer(bgmId, !localChoice.bgmNoLoop);
        });
    }
    function playProc () {
        let vol = 0;
        let bgmTime = 0;
        let checkTime = 0;

        if (isFirst) {
            player.load(bgmId, { loop: !localChoice.bgmNoLoop });
        }

        if (localChoice.bgmFadeIn && typeof localChoice.bgmFadeInSec !== 'undefined' && localChoice.bgmFadeInSec > 0) {
            const stepSec = localChoice.bgmFadeInSec / 20;

            bgmVariables.lastFadeTime = localChoice.bgmFadeInSec;
            player.setVolume(0);
            bgmPlay();
            
            if (bgmVariables.bgmFadeInterval !== 0) {
                window.clearInterval(bgmVariables.bgmFadeInterval);
                bgmVariables.bgmFadeInterval = 0;
            }
            
            if (bgmVariables.bgmPlayInterval !== 0) {
                window.clearInterval(bgmVariables.bgmPlayInterval);
                bgmVariables.bgmPlayInterval = 0;
            }
            
            if (bgmVariables.isFadingOut) {
                bgmVariables.isFadingOut = false;
            }

            bgmVariables.bgmFadeInterval = window.setInterval(() => {
                if (player.isPlaying()) {
                    if (vol < app.curVolume) {
                        vol += 5;
                        player.setVolume(vol);
                        bgmVariables.lastFadeTime = bgmVariables.lastFadeTime - stepSec;
                    } else {
                        player.setVolume(app.curVolume);
                        window.clearInterval(bgmVariables.bgmFadeInterval);
                        bgmVariables.bgmFadeInterval = 0;
                        bgmVariables.lastFadeTime = 0;
                    }
                }
            }, stepSec);
        } else {
            if (bgmVariables.isFadingOut) {
                bgmVariables.isFadingOut = false;
                window.clearInterval(bgmVariables.bgmFadeInterval);
                bgmVariables.bgmFadeInterval = 0;
            }
            bgmPlay();
            player.setVolume(app.curVolume);
        }
        bgmVariables.bgmObjectId = localChoice.id;
        if (app.showMusicPlayer) {
            if (bgmVariables.bgmTitleInterval !== 0) {
                window.clearInterval(bgmVariables.bgmTitleInterval);
                bgmVariables.bgmTitleInterval = 0;
            }

            bgmVariables.bgmTitleInterval = window.setInterval(() => {
                if (player.getId() === bgmId && player.getTitle() !== '' && (player.getDuration() !== 0 || bgmVariables.noCors)) {
                    bgmVariables.bgmTitle = player.getTitle();
                    bgmVariables.curBgmLength = player.getDuration();
                    window.clearInterval(bgmVariables.bgmTitleInterval);
                    bgmVariables.bgmTitleInterval = 0;
                }
            }, 1000);

            if (bgmVariables.bgmPlayInterval !== 0) {
                window.clearInterval(bgmVariables.bgmPlayInterval);
                bgmVariables.bgmPlayInterval = 0;
            }

            bgmVariables.bgmPlayInterval = window.setInterval(() => {
                if (!bgmVariables.isSeeking && player.isPlaying()) {
                    const curTime = Math.floor(player.getCurrentTime());

                    if (curTime !== bgmVariables.curBgmTime) {
                        if (bgmTime !== curTime) {
                            bgmVariables.curBgmTime = curTime
                        } else {
                            checkTime++;
                            if (checkTime > bgmVariables.curBgmLength) checkTime = 1;
                            bgmVariables.curBgmTime = checkTime;
                        }
                    } else {
                        bgmTime = curTime;
                        checkTime = curTime + 1;
                        bgmVariables.curBgmTime = checkTime;
                    }
                }
            }, 1000);
        }
    }

    if (bgmVariables.isFadingOut) {
        const lastTime = bgmVariables.lastFadeTime;

        if (bgmVariables.bgmFadeTimer !== 0) {
            window.clearTimeout(bgmVariables.bgmFadeTimer);
            bgmVariables.bgmFadeTimer = 0;
        }

        bgmVariables.bgmFadeTimer = window.setTimeout(() => {
            playProc();
        }, lastTime);
    } else {
        playProc();
    }
}
function bgmFadeOut(localChoice: Choice | SelectableAddon, player: MusicPlayer) {
    const steps = app.curVolume / 5;

    if (localChoice.bgmFadeOut && typeof localChoice.bgmFadeOutSec !== 'undefined' && localChoice.bgmFadeOutSec > 0 && steps > 0) {
        const stepSec = localChoice.bgmFadeOutSec / steps;
        let vol = app.curVolume;

        bgmVariables.lastFadeTime = localChoice.bgmFadeOutSec;
        bgmVariables.isFadingOut = true;

        if (bgmVariables.bgmFadeInterval !== 0) {
            window.clearInterval(bgmVariables.bgmFadeInterval);
            bgmVariables.bgmFadeInterval = 0;
        }

        bgmVariables.bgmFadeInterval = window.setInterval(() => {
            if (typeof player.setVolume !== 'undefined') {
                if (vol > 0) {
                    vol -= 5;
                    player.setVolume(vol);
                    bgmVariables.lastFadeTime -= stepSec;
                } else {
                    if (bgmVariables.isFadingOut) {
                        player.pause();
                        player.setVolume(app.curVolume);
                        window.clearInterval(bgmVariables.bgmFadeInterval);
                        bgmVariables.bgmFadeInterval = 0;
                        bgmVariables.lastFadeTime = 0;
                        bgmVariables.isFadingOut = false;

                        if (bgmVariables.bgmTitleInterval !== 0) {
                            window.clearInterval(bgmVariables.bgmTitleInterval);
                            bgmVariables.bgmTitleInterval = 0;
                        }

                        if (bgmVariables.bgmPlayInterval !== 0) {
                            window.clearInterval(bgmVariables.bgmPlayInterval);
                            bgmVariables.bgmPlayInterval = 0;
                        }

                        bgmVariables.bgmTitle = 'No Audio Title';
                        bgmVariables.curBgmTime = 0;
                        bgmVariables.curBgmLength = 0;
                    }
                }
            }
        }, stepSec);
    } else {
        player.pause();

        if (bgmVariables.bgmTitleInterval !== 0) {
            window.clearInterval(bgmVariables.bgmTitleInterval);
            bgmVariables.bgmTitleInterval = 0;
        }

        if (bgmVariables.bgmPlayInterval !== 0) {
            window.clearInterval(bgmVariables.bgmPlayInterval);
            bgmVariables.bgmPlayInterval = 0;
        }

        bgmVariables.bgmTitle = 'No Audio Title';
        bgmVariables.curBgmTime = 0;
        bgmVariables.curBgmLength = 0;
    }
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

    if (player) {
        const curId = player.getId();
        if (curId === bgmId) {
            if (bgmVariables.bgmObjectId === localChoice.id) {
                if (isSel) {
                    if (player.isStopped()) {
                        bgmFadeIn(localChoice, bgmId, false, player);
                    } else {
                        player.stop();
                        bgmFadeIn(localChoice, bgmId, false, player);
                    }
                    bgmVariables.bgmIsPlaying = true;
                } else {
                    bgmFadeOut(localChoice, player);
                    bgmVariables.bgmIsPlaying = false;
                }
            } else {
                if (isSel) {
                    player.stop();
                    bgmFadeIn(localChoice, bgmId, false, player);
                    bgmVariables.bgmIsPlaying = true;
                } else {
                    bgmFadeOut(localChoice, player);
                    bgmVariables.bgmIsPlaying = false;
                }
            }
        } else {
            if (isSel) {
                if (bgmVariables.bgmIsPlaying && bgmVariables.bgmObjectId && waitingBgmList.indexOf(bgmVariables.bgmObjectId) === DISABLED) {
                    waitingBgmList.push(bgmVariables.bgmObjectId);
                }

                if (bgmVariables.bgmWaitTimer !== 0) {
                    window.clearTimeout(bgmVariables.bgmWaitTimer);
                    bgmVariables.bgmWaitTimer = 0;
                }
                bgmFadeIn(localChoice, bgmId, true, player);
                bgmVariables.bgmIsPlaying = true;
            }
        }
    } else {
        if (count < 10) {
            window.setTimeout(() => {
                const curPlayer = get(musicPlayer);

                if (curPlayer) {
                    const state = curPlayer.getPlayerState();

                    if (state === 1) return;
                }
                playBgm(localChoice, bgmId, ++count, isSel, currentId);
            }, 1000);
        } else {
            console.log('Failed to play bgm');
        }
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
                        if (waitingBgmList.indexOf(localChoice.id) === DISABLED) waitingBgmList.push(localChoice.id);
                        return;
                    }
                }
                playBgm(localChoice, localChoice.bgmId || '', 0, true, ++rt.requestId);
            }
        }
    });
}
