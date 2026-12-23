// Which piece of a frame is under the pointer: by geometry, for on the page a frame is only a background.
import { reachOf, shoulder, sidesOf } from './lines';
import { isOn, ornamentsOf, ROOM, type Piece } from './pieces';
import { LARGE, type Skin } from './skin';

/** A card on the page: its size, how large its frame is drawn (--k), its number in the row, `x` and `y` of the pointer from its corner. */
export type Spot = { width: number; height: number; k: number; index: number; isSmall?: boolean; isTaken?: boolean; isLocked?: boolean; x: number; y: number };

/** The version and the number of the piece in it. */
export function pieceAt(skin: Skin, { width, height, k, index, isSmall, isTaken, isLocked, x, y }: Spot): [version: number, piece: number] | undefined {
    const sets: Piece[][] = [skin.pieces ?? [], ...skin.variants ?? []], turn = sets.length > 1 || skin.isVaried ? index % 7 : 0, version = turn % sets.length;
    const size = isSmall ? 'small' : width >= LARGE ? 'large' : 'usual', drop = skin.corner ? shoulder(skin.corner) * k : 0;
    const pieces = sets[version].map((piece, i) => ({ piece, i })).filter(({ piece }) => isOn(piece, size)).reverse();
    for (const { piece, i } of pieces) {
        if (piece.kind !== 'sticker' && piece.kind !== 'sprinkle') continue;
        for (const one of ornamentsOf(piece, skin.isVaried ? turn : 0)) {
            if (one.when === 'taken' && !isTaken || one.when === 'locked' && !isLocked) continue;
            const half = Math.max(5, one.size / ROOM / 2 * k), [dx, dy] = [(one.x ?? 0) * k, (one.y ?? 0) * k], middle = (one.along ?? 50) / 100;
            const cx = one.at.includes('left') ? dx : one.at.includes('right') ? width - dx : width * middle + dx;
            const cy = one.at.includes('top') ? dy + (one.at.includes('left') ? 0 : drop) : one.at.includes('bottom') ? height - dy : height * middle + dy;
            if (Math.abs(x - cx) <= half && Math.abs(y - cy) <= half) return [version, i];
        }
    }
    let found: [number, number] | undefined, nearest = Infinity;
    for (const { piece, i } of pieces) {
        if (piece.kind !== 'line') continue;
        const hangs = piece.style === 'drips' || piece.style === 'icicles', thick = Math.max(2, piece.width / 2 * k);
        for (const side of sidesOf(piece)) {
            const along = side === 'top' || side === 'bottom' ? x : y, long = side === 'top' || side === 'bottom' ? width : height, out = reachOf(piece) * k + 3;
            if (along < -out || along > long + out) continue;
            const inwards = { top: y - drop, bottom: height - y, left: x, right: width - x }[side], middle = (piece.at + (hangs ? (side === 'top' ? 1 : -1) * piece.width / 2 : 0)) * k;
            // Of lines on each other the thin one is on top, and the hardest to hit.
            const away = Math.abs(inwards - middle);
            if (away <= thick + 1 && away + thick / 4 < nearest) [found, nearest] = [[version, i], away + thick / 4];
        }
    }
    return found;
}

/** The same for a card of the page under a click, or close to one: stickers stand out over the edge. */
export function pieceUnder(skin: Skin, { clientX, clientY }: { clientX: number; clientY: number }): [version: number, piece: number] | undefined {
    for (const card of document.querySelectorAll<HTMLElement>('[data-card]')) {
        const box = card.getBoundingClientRect(), column = card.parentElement?.parentElement;
        if (!column?.parentElement || clientX < box.left - 40 || clientX > box.right + 40 || clientY < box.top - 40 || clientY > box.bottom + 40) continue;
        const has = (name: string) => card.classList.contains(name);
        const hit = pieceAt(skin, { width: box.width, height: box.height, k: Number(getComputedStyle(card.parentElement!).getPropertyValue('--k')) || 1, index: [...column.parentElement.children].indexOf(column), isSmall: has('choice-small'), isTaken: has('choice-selected'), isLocked: has('choice-disabled'), x: clientX - box.left, y: clientY - box.top });
        if (hit) return hit;
    }
}
