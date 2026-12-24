// Pictures for cyoom.mjs, all computed: walls, monsters and things as the eye sees them from the middle of a cell. PNG with a palette.
import { crc32, deflateSync } from 'node:zlib';

export const W = 320, H = 200;
const WIDE = .8, BACK = .35; // half of the view at distance 1; how far behind the middle of its cell the eye is
export const DEPTH = 4;

// ---- colors: ramps from dark to light, 14 steps each ----
const STEPS = 14;
const RAMPS = { brown: ['#120a07', '#7a4a30', '#c9986a'], steel: ['#0a0c10', '#5a636e', '#b9c4cc'], floor: ['#070607', '#3f3a38', '#7d746c'], skin: ['#160906', '#8a4a26', '#e0a060'], brute: ['#170508', '#a03a3c', '#f0a088'], fur: ['#0a0606', '#4a2c20', '#8a6040'],
  bone: ['#1c1610', '#a89878', '#fff4d8'], red: ['#1a0202', '#c01810', '#ff7050'], green: ['#021402', '#1c9030', '#90ff80'], blue: ['#02061c', '#2858d0', '#a0d8ff'], gold: ['#1a0c00', '#d08010', '#fff080'], white: ['#202020', '#a8a8a8', '#ffffff'], hand: ['#1c0f0a', '#b07850', '#f0c49c'] };
const NAMES = Object.keys(RAMPS), hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const PALETTE = [[0, 0, 0, 0], ...NAMES.flatMap((name) => { const [a, b, c] = RAMPS[name].map(hex); return Array.from({ length: STEPS }, (_, i) => { const t = i / (STEPS - 1) * 2, [p, q, k] = t < 1 ? [a, b, t] : [b, c, t - 1]; return [...p.map((v, n) => Math.round(v + (q[n] - v) * k)), 255]; }); })];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const index = ([name, level], x, y) => 1 + NAMES.indexOf(name) * STEPS + Math.max(0, Math.min(STEPS - 1, Math.floor(level * (STEPS - 1) + (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16)));

const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
/** at(x, y) → [ramp, level] or nothing. */
export function png(w, h, at) {
  const raw = Buffer.alloc((w + 1) * h), head = Buffer.alloc(13);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = at(x, y); raw[y * (w + 1) + 1 + x] = c ? index(c, x, y) : 0; }
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('PLTE', Buffer.from(PALETTE.flatMap((c) => c.slice(0, 3)))), chunk('tRNS', Buffer.from([0])), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}

const noise = (x, y, n = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };
const grain = (u, v, size, n) => noise(Math.floor(u * size), Math.floor(v * size), n);

// ---- walls: u, v from 0 to 1, v down ----
function brick(u, v) {
  const line = Math.floor(v * 6), x = u * 3 + (line % 2) / 2, fx = x % 1, fy = v * 6 % 1;
  if (fx < .05 || fy < .1) return ['brown', .12];
  const edge = fx < .11 || fy < .2 ? .14 : fx > .93 || fy > .88 ? -.12 : 0;
  return ['brown', .42 + edge + noise(Math.floor(x) % 3, line) * .18 + (grain(u, v, 64) - .5) * .16];
}
const WALLS = {
  wall: (u, v) => (v < .07 || v > .93 ? ['steel', .3 + (grain(u, v, 64) - .5) * .12 + (u * 8 % 1 < .15 ? .2 : 0)] : brick(u, v)),
  // Looks like the wall, but for a mark.
  secret: (u, v) => { const a = Math.hypot(u - .5, (v - .42) * 1.1); return a < .13 && a > .09 || Math.abs(u - .5) < .02 && Math.abs(v - .42) < .1 ? ['brown', .1] : WALLS.wall(u, v); },
  door: (u, v, lamp = 'blue') => {
    if (u < .1 || u > .9) return v * 10 % 1 < .5 && Math.abs(u - .5) > .43 && v > .2 && v < .75 ? [lamp, .8] : ['steel', .28 + (grain(u, v, 64) - .5) * .1];
    if (v > .86) return (u * 8 + v * 5) % 1 < .5 ? ['gold', .55] : ['steel', .06];
    const rib = v * 7 % 1;
    return ['steel', (rib < .12 ? .75 : rib > .88 ? .15 : .5) + (Math.abs(u - .5) < .012 ? -.35 : 0) + (grain(u, v, 48) - .5) * .1];
  },
  red: (u, v) => WALLS.door(u, v, 'red'),
};
const eye = (x, y) => [(x + .5 - W / 2) / (W / 2) * WIDE, (H / 2 - y - .5) / (W / 2) * WIDE];
const fog = (t) => Math.max(0, 1.12 - t / (DEPTH + 1.3));
/** The block `dx` cells to the right and `dz` ahead: its front and the side that can be seen. */
export function wall(kind, dx, dz) {
  return png(W, H, (px, py) => {
    const [x, y] = eye(px, py), side = dx ? (dx - .5) / x : 0, hits = [];
    const front = dz - .5 + BACK;
    if (front > .05 && Math.abs(x * front - dx) <= .5) hits.push([front, x * front - dx + .5, 1]);
    if (side > .05 && Math.abs(side - BACK - dz) <= .5) hits.push([side, side - BACK - dz + .5, .72]);
    const hit = hits.filter(([t]) => Math.abs(y * t) <= .5).sort((a, b) => a[0] - b[0])[0];
    if (!hit) return;
    const [ramp, level] = WALLS[kind](Math.min(.999, Math.max(0, hit[1])), .5 - y * hit[0]);
    return [ramp, level * hit[2] * fog(hit[0])];
  });
}
/** Floor and ceiling. They look the same from every cell and to every side, so one picture is enough. */
export const room = () => png(W, H, (px, py) => {
  const [x, y] = eye(px, py), t = .5 / Math.abs(y), [a, b] = [x * t, t - BACK].map((n) => Math.abs((n % 1 + 1.5) % 1 - .5)), far = Math.max(a, b), near = Math.min(a, b), n = (noise(Math.floor(far * 40), Math.floor(near * 40)) - .5) * .12;
  if (t > DEPTH + 1.3) return ['floor', 0];
  if (y > 0) return far < .16 ? ['gold', (.55 + n) * fog(t)] : ['steel', (far > .46 ? .12 : .24 + n) * fog(t)];
  return ['floor', (far > .47 ? .12 : Math.abs(far - .3) < .02 ? .3 : .46 + n) * fog(t)];
});

// ---- bodies: lit balls. x to the right, y up from the floor, z to the eye ----
const ball = (ramp, x, y, z, rx, ry = rx, rz = rx, glow = 0) => ({ ramp, x, y, z, rx, ry, rz, glow });
const limb = (ramp, [x, y, z, r], [a, b, c, q], n = 9) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), m = (p, o) => p + (o - p) * t; return ball(ramp, m(x, a), m(y, b), m(z, c), m(r, q)); });
const both = (make) => [...make(1), ...make(-1)];
function demon(skin, legs, horn) {
  return [
    ...both((s) => [...limb(legs, [s * .1, .42, 0, .085], [s * .15, .24, .06, .055]), ...limb(legs, [s * .15, .24, .06, .05], [s * .13, .05, 0, .035]), ball(legs, s * .14, .03, .05, .055, .03, .08)]),
    ball(skin, 0, .52, 0, .16, .15, .11), ball(skin, 0, .67, 0, .2, .13, .12),
    // Plates of bone down the front.
    ...[0, 1, 2, 3].map((i) => ball('bone', 0, .74 - i * .075, .1 - i * .004, .1 - i * .017, .03, .04)),
    ...both((s) => [ball(skin, s * .2, .74, 0, .075), ...limb(skin, [s * .22, .73, 0, .055], [s * .31, .55, .05, .042]), ...limb(skin, [s * .31, .55, .05, .042], [s * .26, .66, .17, .035]),
      ...[-1, 0, 1].flatMap((i) => limb('bone', [s * .26 + i * .025, .68, .18, .013], [s * .25 + i * .035, .745, .2, .005], 5)), ...limb('bone', [s * .24, .8, 0, .022], [s * .29, .87, 0, .004], 6)]),
    ball(skin, 0, .86, .05, .1, .1, .09), ball(skin, 0, .82, .13, .06, .045, .05),
    ...both((s) => [...limb('bone', [s * .07, .92, .04, .028], [s * (.1 + horn), .95 + horn * .3, .04, .018], 8), ...limb('bone', [s * (.1 + horn), .95 + horn * .3, .04, .018], [s * (.09 + horn), 1 + horn * .1, .06, .004], 8), ball('gold', s * .042, .875, .135, .02, .014, .012, 1), ...limb('bone', [s * .025, .8, .175, .008], [s * .025, .775, .18, .003], 4)]),
    ball('red', 0, .795, .16, .042, .012, .03, .35),
  ];
}
const box = (ramp, w, h, mark) => (x, y) => { if (Math.abs(x) > w || y < 0 || y > h) return; const top = y > h * .82; return mark(x / w, y / h) ?? [ramp, top ? .95 : .6 - Math.abs(x / w) * .15]; };
const balls = (list) => (x, y) => {
  let best, z = -9;
  for (const b of list) { const u = (x - b.x) / b.rx, v = (y - b.y) / b.ry, q = 1 - u * u - v * v; if (q < 0) continue; const d = b.z + Math.sqrt(q) * b.rz; if (d > z) { z = d; best = [b, u, v, Math.sqrt(q)]; } }
  if (!best) return;
  const [b, u, v, q] = best;
  return [b.ramp, b.glow || .14 + .74 * Math.max(0, u * -.45 + v * .55 + q * .7) + (noise(Math.floor(x * 90), Math.floor(y * 90)) - .5) * .1, !!b.glow];
};
const THINGS = {
  imp: balls(demon('skin', 'skin', .01)), brute: balls(demon('brute', 'fur', .06)),
  gone: balls([ball('red', 0, .02, 0, .26, .03, .1), ball('skin', -.08, .06, 0, .12, .05, .1), ball('skin', .1, .05, .04, .09, .05, .08), ...limb('bone', [.16, .07, .1, .015], [.22, .12, .1, .004], 5)]),
  medkit: box('white', .13, .17, (x, y) => (Math.abs(x) < .16 && Math.abs(y - .4) < .3 || Math.abs(x) < .4 && Math.abs(y - .4) < .11 ? ['red', .6] : undefined)),
  shells: box('gold', .11, .13, (x, y) => (y < .5 ? ['red', .45] : undefined)),
  vest: (x, y) => { const w = y < .2 ? .13 : .13 - (y - .2) * .5; return y < 0 || y > .27 || Math.abs(x) > w || y > .19 && Math.abs(x) < .045 ? undefined : Math.abs(y - .1) < .014 ? ['gold', .6] : ['green', .62 - Math.abs(x) * 2 + (y % .05 < .012 ? -.25 : 0)]; },
  key: (x, y) => (Math.hypot(x, (y - .3)) < .13 ? Math.abs(x) < .06 && Math.abs(y - .3) < .09 ? ['red', y > .33 ? .95 : .65, true] : (noise(Math.floor(x * 60), Math.floor(y * 60)) < .25 ? ['red', .4, true] : undefined) : undefined),
  orb: balls([ball('blue', 0, .4, 0, .15), ball('white', -.05, .45, .13, .03, .03, .03, .95)]),
  exit: (x, y) => { const r = Math.hypot(x / .36, (y - .48) / .47), a = Math.atan2(y - .48, x); return r > 1 ? undefined : r > .86 ? ['steel', .55 + Math.sin(a * 8) * .2] : ['green', .25 + .55 * (Math.sin(a * 3 + r * 14) * .5 + .5) * r + (1 - r) * .4, true]; },
};
/** A thing in the middle of the cell `dz` ahead. */
export const thing = (kind, dz) => png(W, H, (px, py) => {
  const [x, y] = eye(px, py), t = dz + BACK, size = kind === 'brute' ? .84 : 1, c = THINGS[kind](x * t / size * 1.08, (y * t + .5) / size * 1.08);
  return c && [c[0], c[2] ? c[1] : c[1] * (.25 + .85 * fog(t))];
});
/** How far to the side, percent of the picture, a cell `dx` to the right is. */
export const shift = (dx, dz) => 50 * dx / (dz + BACK) / WIDE;

// ---- what is in front of the eye ----
const HAND = (s) => [ball('hand', s * .1, .02, .1, .09, .1, .08), ...[0, 1, 2, 3].map((i) => ball('hand', s * (.05 + i * .035), .09 - i * .01, .16, .022, .035, .03))];
const barrel = (x) => limb('steel', [x, .02, .2, .036], [x, .34, 0, .022], 26);
const GUNS = {
  shotgun: [...barrel(-.025), ...barrel(.025), ...limb('fur', [0, .02, .22, .06], [0, .15, .16, .05], 12), ...HAND(1).map((b) => ({ ...b, x: b.x - .03, y: b.y + .02 })), ball('steel', 0, .355, .03, .008, .012, .01, .9)],
  pistol: [...limb('steel', [.01, .02, .2, .045], [.01, .24, 0, .026], 22), ...HAND(1).map((b) => ({ ...b, x: b.x - .06 })), ball('steel', .01, .262, .03, .006, .01, .01, .9)],
  wave: [...limb('hand', [.12, -.05, .1, .05], [.09, .1, .1, .042], 10), ball('hand', .08, .17, .12, .06, .065, .04), ...[-1.5, -.5, .5, 1.5].flatMap((i) => limb('hand', [.08 + i * .028, .21, .12, .018], [.08 + i * .042, .32 - Math.abs(i) * .015, .12, .013], 9)), ...limb('hand', [.03, .15, .14, .02], [-.02, .22, .14, .014], 8)],
};
export const gun = (kind) => { const at = balls(GUNS[kind]); return png(W, H, (px, py) => at((px + .5 - W / 2) / W * 1.3, (H - py - .5) / W * 1.3)); };
export const burst = (cx, cy, r, ramp) => png(W, H, (px, py) => { const x = px - cx, y = py - cy, a = Math.atan2(y, x), d = Math.hypot(x, y) / (r * (.55 + .45 * noise(Math.floor(a * 5), r))); return d < 1 ? [ramp, 1 - d * .6] : undefined; });
/** Color at the edges of the view, thinner to the middle. */
export const rim = (ramp) => png(W, H, (px, py) => { const d = Math.max(Math.abs(px / W - .5), Math.abs(py / H - .5)) * 2; return noise(px, py) < (d - .45) * 1.3 ? [ramp, .35 + d * .3] : undefined; });
/** The face, 48 x 48; `pain` from 0 to 3, 4: dead. */
export function face(pain) {
  const dead = pain > 3;
  const at = balls([ball('hand', 0, .5, 0, .34, .42, .3), ball('hand', 0, .4, .22, .06, .1, .1), ball('fur', 0, .86, -.02, .36, .16, .32), ...both((s) => [ball('hand', s * .34, .5, -.1, .06, .1, .05), ball('white', s * .14, .56, .25, .075, dead ? .012 : .05 - pain * .008, .04, .85), ...(dead ? [] : [ball('blue', s * .14 + (pain === 1 ? .03 : 0), .555, .29, .03, .03, .02, .35)]), ...limb('fur', [s * .06, .64 - pain * .012, .29, .018], [s * .22, .66 + pain * .012, .24, .018], 7)]),
    ball('red', 0, .24, .24, pain ? .12 : .1, .02 + pain * .013, .05, .3), ...Array.from({ length: pain * 4 }, (_, i) => ball('red', (noise(i, 1) - .5) * .5, .25 + noise(i, 2) * .5, .3, .02 + noise(i, 3) * .02, .03 + noise(i, 4) * .05, .03, .4))]);
  return png(48, 48, (px, py) => (px < 2 || py < 2 || px > 45 || py > 45 ? ['steel', px < 2 || py < 2 ? .7 : .25] : at((px + .5) / 48 - .5, 1 - (py + .5) / 48) ?? ['steel', .1]));
}
