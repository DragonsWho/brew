// The frame never shows an empty corner, whatever is done to the picture in it.
import { expect, it } from 'vitest';
import { clampView, frameIn, moveView, WHOLE, type Shape, type View } from '$lib/store/editor/crop';

let seed = 7;
const random = (from: number, to: number) => from + (seed = seed * 48271 % 2147483647) / 2147483647 * (to - from);
function corners(shape: Shape, view: View) {
    const { width, height } = frameIn(shape, view), a = -view.angle * Math.PI / 180;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * width / 2, j * height / 2]).map(([x, y]) => [view.x * shape.picture.width + x * Math.cos(a) - y * Math.sin(a), view.y * shape.picture.height + x * Math.sin(a) + y * Math.cos(a)]);
}
it('keeps the corners inside the picture', () => {
    for (let n = 0; n < 3000; n++) {
        const shape = { picture: { width: random(50, 4000), height: random(50, 4000) }, ratio: random(.3, 4) };
        const view = moveView(shape, clampView(shape, { x: random(-1, 2), y: random(-1, 2), zoom: random(.2, 9), angle: random(-180, 180) }), random(-900, 900), random(-900, 900), 400);
        for (const [x, y] of corners(shape, view)) {
            expect(Math.min(x, y, shape.picture.width - x, shape.picture.height - y)).toBeGreaterThan(-1e-6);
        }
    }
});
it('fills the frame and follows the hand', () => {
    const shape = { picture: { width: 1000, height: 500 }, ratio: 1 };
    expect(frameIn(shape, WHOLE)).toEqual({ width: 500, height: 500 });
    const near = (view: View) => [view.x, view.y].map((v) => Math.round(v * 1000) / 1000);
    expect(near(moveView(shape, WHOLE, -50, 0, 250))).toEqual([.6, .5]); // 50 of 250 px of a frame that is 500 wide in the picture
    expect(near(moveView(shape, { ...WHOLE, zoom: 2, angle: 90 }, 0, -50, 250))).toEqual([.55, .5]); // turned: up on the screen is along the picture
});
