export const rt = {
    isActivating: false,
    tempEffectTimer: 0,
    delayAbortController: new AbortController(),
    requestId: 0,
    audioContext: null as AudioContext | null,
    initPromise: null as Promise<void> | null,
};
