// What the loading screen says while the game comes. The element is written by config.ts; one made by ICC Plus 2 (a ring) stays as it was.

const mega = (bytes: number) => (bytes / 1e6).toFixed(1);
/** `total` is 0 where the page does not know it. */
export function loadedText(type: string, loaded: number, total: number): string {
    if (type === 'ind0') return '';
    if (type === 'ind2' && total > 0) return `${(loaded / total * 100).toFixed(1)} %`;
    if (type === 'ind3' && total > 0) return `${mega(loaded)}/${mega(total)} MB`;
    return loaded < 1e5 ? `${Math.round(loaded / 1e3)} KB` : `${mega(loaded)} MB`;
}
/** Without a total it comes nearer and nearer to the end. */
export const loadedPart = (loaded: number, total: number) => total > 0 ? Math.min(1, loaded / total) : 1 - Math.exp(-loaded / 5e6);

export function loadingScreen(element: HTMLElement | null, total: number) {
    const count = element?.querySelector('.loader-count');
    const type = element?.classList[0] ?? '', words = element?.innerHTML ?? '';
    const setPart = (part: number) => { if (count) element!.style.setProperty('--part', part.toFixed(4)); };
    return {
        show(loaded: number) {
            const text = count && type === 'ind2' && total > 0 ? `${Math.min(100, Math.round(loaded / total * 100))} %` : loadedText(type, loaded, total);
            if (count) count.textContent = text;
            else if (element) element.innerHTML = `${words}<div>${text}</div>`;
            setPart(loadedPart(loaded, total));
        },
        showImages(done: number, all: number) {
            if (count) count.textContent = `Images ${done} / ${all}`;
            else if (element) element.innerHTML = `<div>Images</div><div>${done} / ${all}</div>`;
        },
        finish: () => setPart(1),
    };
}
