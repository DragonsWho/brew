/** A picture from the computer, no larger than it is shown, as WebP. `isSquare`: with room added around it. */
export async function shrink(file: File, most: number, isSquare = false) {
    const from = await createImageBitmap(file), longest = Math.max(from.width, from.height), share = Math.min(1, most / longest), [w, h] = [from.width * share, from.height * share], side = longest * share;
    const canvas = Object.assign(document.createElement('canvas'), isSquare ? { width: side, height: side } : { width: w, height: h });
    canvas.getContext('2d')!.drawImage(from, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    return canvas.toDataURL('image/webp', .88);
}
