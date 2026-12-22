// Makes one picture smaller at a time: scaled down, then AVIF (a build of libavif, Apache-2.0; no browser writes AVIF itself).
import factory from '@jsquash/avif/codec/enc/avif_enc.js';
import wasm from '@jsquash/avif/codec/enc/avif_enc.wasm?url';

const OPTIONS = { quality: 55, qualityAlpha: -1, denoiseLevel: 0, tileColsLog2: 0, tileRowsLog2: 0, speed: 8, subsample: 1, chromaDeltaQ: false, sharpness: 0, tune: 0, enableSharpYUV: false, bitDepth: 8, lossless: false };
const encoder = factory({ noInitialRun: true, locateFile: () => new URL(wasm, self.location.href).href });

self.onmessage = async ({ data: { id, src, width } }: MessageEvent<{ id: number; src: string; width: number }>) => {
    try {
        const whole = await createImageBitmap(await (await fetch(src)).blob());
        const w = Math.min(whole.width, width), h = Math.max(1, Math.round(w * whole.height / whole.width));
        const context = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
        context.imageSmoothingQuality = 'high';
        context.drawImage(whole, 0, 0, w, h);
        whole.close();
        const { data } = context.getImageData(0, 0, w, h);
        const out = (await encoder).encode(new Uint8Array(data.buffer), w, h, OPTIONS as never);
        if (!out) throw new Error('not encoded');
        // The memory of the encoder is used again: a copy leaves.
        self.postMessage({ id, blob: new Blob([new Uint8Array(out)], { type: 'image/avif' }) });
    } catch (error) {
        self.postMessage({ id, error: String(error) });
    }
};
