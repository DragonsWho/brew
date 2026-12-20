import { type ImageExportFailure } from '../types';
import canvasSize from '$core/utils/canvas-size.esm.min.js';
import { toBlob } from 'html-to-image';
import { app } from '../state/app.svelte';
import { snackbarVariables, viewerSettings } from '../state/ui.svelte';
import { getTimestamp } from '../text/labels';
import { hexToRgba } from '../styling/styling';

export async function waitForImagesToLoad(container: HTMLElement): Promise<void> {
    const imgs = container.querySelectorAll('img');
    const promises = Array.from(imgs).map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve;
        });
    });
    return Promise.all(promises).then(() => {});
}
function forceEagerImageLoading(container: HTMLElement) {
    const images = container.querySelectorAll('img');

    for (const img of images) {
        if (img.loading === 'lazy') {
            img.loading = 'eager';
        }
    }
}
async function waitForBorderImagesToLoad(container: HTMLElement) {
    const elements = container.querySelectorAll<HTMLElement>('*');
    const borderImageUrls: string[] = [];

    for (const el of elements) {
        const style = getComputedStyle(el);
        const urlMatch = style.borderImageSource.match(/url\(["']?(.*?)["']?\)/);
        if (urlMatch && urlMatch[1]) {
            borderImageUrls.push(urlMatch[1]);
        }
    }

    const loadPromises = borderImageUrls.map(src => {
        return new Promise(resolve => {
            const img = new Image();
            img.src = src;
            img.onload = resolve;
            img.onerror = resolve;
        });
    });

    await Promise.all(loadPromises);
}
function waitForRenderFrames(frames = 2): Promise<void> {
    return new Promise(resolve => {
        let count = 0;
        function next() {
            if (++count >= frames) return resolve();
                requestAnimationFrame(next);
        }
        requestAnimationFrame(next);
    });
}
async function findUnexportableImageUrls(container: HTMLElement): Promise<ImageExportFailure[]> {
    const urls = [...new Set(Array.from(container.querySelectorAll('img')).filter(img => img.hasAttribute('src')).flatMap(img => [img.src, img.currentSrc]).filter(src => src && !src.startsWith('data:')))];

    const results = await Promise.all(
        urls.map(async url => {
            try {
                const response = await fetch(url, {
                    mode: 'cors'
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                await response.blob();

                return null;
            } catch (error) {
                return { url, reason: error instanceof Error ? error.message : String(error) };
            }
        })
    );

    return results.filter((item): item is ImageExportFailure => item !== null);
}
export async function downloadAsImage(printDiv?: HTMLDivElement) {
    if (printDiv) {
        let tmpElements: HTMLSpanElement[] = [];
        try {
            snackbarVariables.labelText = 'Downloading image...';
            snackbarVariables.isOpen = true;
            forceEagerImageLoading(printDiv);
            await waitForImagesToLoad(printDiv);

            const imageFailures = await findUnexportableImageUrls(printDiv);
            const failedImageUrls = new Set(imageFailures.map(item => item.url));
            const TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';

            if (imageFailures.length > 0) {
                console.warn('Images excluded from export:', imageFailures);
            }

            const captureFilter = (node: HTMLElement): boolean => {
                if (node instanceof HTMLImageElement && (failedImageUrls.has(node.src) || failedImageUrls.has(node.currentSrc))) return false;
                return !node.classList?.contains('mdc-top-app-bar') && !node.classList?.contains('hidden') && node.nodeType !== Node.COMMENT_NODE;
            };

            const maxArea = await canvasSize.maxArea({ usePromise: true });
            const maxHeight = maxArea.height;
            const divHeight = printDiv.offsetHeight;
            const divWidth = printDiv.offsetWidth;

            if (!viewerSettings.isSingleFile && divHeight > maxHeight) {
                let offset = 0;
                let part = 1;
                const maxPart = Math.ceil(divHeight / maxHeight);

                while (offset < divHeight) {
                    const currentHeight = Math.min(maxHeight, divHeight - offset);
                    const wrapper = document.createElement('div');

                    snackbarVariables.labelText = `Splitting large image...(${part} / ${maxPart})`;
                    snackbarVariables.isOpen = true;

                    if (app.styling.useBackpackDesign) {
                        if (app.styling.backpackBgImage) {
                            wrapper.style.backgroundImage = app.styling.backpackBgImage;
                        }
                        if (app.styling.backpackBgColor) {
                            wrapper.style.backgroundColor = hexToRgba(app.styling.backpackBgColor);
                        }
                        if (app.styling.isBackpackBgRepeat) {
                            wrapper.style.backgroundRepeat = 'repeat';
                        } else if (app.styling.isBackpackBgFitIn) {
                            wrapper.style.backgroundSize = '100% 100%';
                        } else {
                            wrapper.style.backgroundSize = 'cover';
                        }
                    } else {
                        if (app.styling.backgroundImage) {
                            wrapper.style.backgroundImage = app.styling.backgroundImage;
                        }
                        if (app.styling.backgroundColor) {
                            wrapper.style.backgroundColor = hexToRgba(app.styling.backgroundColor);
                        }
                        if (app.styling.isBackgroundRepeat) {
                            wrapper.style.backgroundRepeat = 'repeat';
                        } else if (app.styling.isBackgroundFitIn) {
                            wrapper.style.backgroundSize = '100% 100%';
                        } else {
                            wrapper.style.backgroundSize = 'cover';
                        }
                    }
                    if (printDiv.parentElement && printDiv.parentElement.classList.contains('mdc-dialog__content')) {
                        wrapper.classList.add('backpack-wrapper');
                    }
                    wrapper.style.width = `${divWidth}px`;
                    wrapper.style.height = `${currentHeight}px`;
                    wrapper.style.overflow = 'hidden';
                    wrapper.style.position = 'absolute';
                    wrapper.style.display = 'block';
                    wrapper.style.top = '0';
                    wrapper.style.left = '0';
                    wrapper.style.zIndex = '-9999';
                    wrapper.style.pointerEvents = 'none';

                    const clone = printDiv.cloneNode(true) as HTMLElement;
                    forceEagerImageLoading(clone);
                    
                    clone.style.position = 'relative';
                    clone.style.top = `-${offset}px`;

                    wrapper.appendChild(clone);
                    document.body.appendChild(wrapper);

                    await waitForImagesToLoad(wrapper);
                    await waitForBorderImagesToLoad(wrapper);
                    await waitForRenderFrames(5);

                    try {
                        const blob = await toBlob(wrapper, { filter: captureFilter, imagePlaceholder: TRANSPARENT_PIXEL });
                        if (!blob) {
                            throw new Error('blob creation failed');
                        }

                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');

                        a.href = url;
                        a.download = `Build_${getTimestamp()}_part${part++}.png`;
                        a.target = '_blank';
                        a.click();

                        setTimeout(() => {
                            URL.revokeObjectURL(url);
                        }, 1000);
                    } catch (error) {
                        snackbarVariables.labelText = 'Download failed: Unable to generate the image.';
                        snackbarVariables.isOpen = true;
                        console.error(error);
                    } finally {
                        document.body.removeChild(wrapper);
                    }

                    offset += maxHeight;
                }
                snackbarVariables.labelText = 'Image downloads complete.';
                snackbarVariables.isOpen = true;
            } else {
                const blob = await toBlob(printDiv, { filter: captureFilter, imagePlaceholder: TRANSPARENT_PIXEL });
                if (!blob) {
                    throw new Error('blob creation failed');
                }

                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');

                a.href = url;
                a.download = `Build_${getTimestamp()}.png`;
                a.target = '_blank';
                a.click();

                setTimeout(() => {
                    URL.revokeObjectURL(url);
                }, 1000);

                snackbarVariables.labelText = 'Image download complete.';
                snackbarVariables.isOpen = true;
            }
        } catch (error) {
            snackbarVariables.labelText = 'Download failed: Unable to generate the image.';
            snackbarVariables.isOpen = true;
            console.error(error);
        } finally {
            for (let i = 0; i < tmpElements.length; i++) {
                const span = tmpElements[i];
                span.style.removeProperty('height');
                if (span.getAttribute('style')?.trim() === '') {
                    span.removeAttribute('style');
                }
            }
        }
    } else {
        snackbarVariables.labelText = 'Download failed: Cannot find window.';
        snackbarVariables.isOpen = true;
    }
}
export function isMediaSupport() {
    if (!window.matchMedia) return false;

    try {
        const mq = window.matchMedia('(prefers-color-scheme: dark)').media;
        return mq !== 'not all';
    } catch (e) {
        return false;
    }
}
