// The loading screens of a game. Each is a drawing and its CSS, driven by one number: `--part`, 0 to 1, of the game that is here.
// Used by the export (`html`, `css`), by the preview in the editor and by the viewer's build. Node reads this file as it is: no enums, no imports.
//
// Colors are the old fields of `viewerConfig`: --circle (what is loaded), --track (what is not yet), --color (words), --shadow (glow), --bg.
// Two layers and an opacity instead of color-mix(): the viewer runs in old browsers too.

export type LoaderColors = { bg: string; track: string; circle: string; color: string; shadow: string };
/** What stands under the drawing: nothing, the name of the game, words of the author. */
export type Words = 'none' | 'title' | 'own';
export type Loader = {
    id: string; name: string; what: string; colors: LoaderColors; font: string;
    /** What it says until the author says otherwise; `type`: which number, as in ICC, and ind0 for none. */ words: Words; type: string;
    /** In the colors of a game: what `shadow` is, if not the accent. */ glow?: 'second' | 'none'; isCat?: boolean;
    /** The drawing; none: the words are the drawing. */ art: string;
    css: string;
};

const svg = (inside: string, more = '') => `<svg viewBox="0 0 200 200" aria-hidden="true"${more}>${inside}</svg>`;
const times = (n: number, make: (i: number) => string) => Array.from({ length: n }, (_, i) => make(i)).join('');
const round = (n: number) => Math.round(n * 100) / 100;
const at = (r: number, degrees: number, x = 100, y = 100) => [round(x + r * Math.sin(degrees * Math.PI / 180)), round(y - r * Math.cos(degrees * Math.PI / 180))];

const MARK = 'M42 53C27 41 19 33 24 22Q29 13 42 22Q55 13 60 22C65 33 57 41 42 53M20 28Q9 20 1 25Q6 9 21 7Q14 14 24 17ZM64 28Q75 20 83 25Q78 9 63 7Q70 14 60 17ZM29 15Q22 11 27 1Q28 10 39 17ZM55 15Q62 11 57 1Q56 10 45 17Z';

/** Of `count` things the one with `--i` is lit when its turn comes. */
const lit = (count: number, more = 'var(--i)') => `opacity:clamp(0, calc(var(--part) * ${count} - ${more}), 1)`;

// The dots of cyoa.cafe: a wave runs through five of them. How high one is follows cos^6, so it is written down in steps; only transform and
// opacity move, which goes on while the browser is busy reading a large project (a canvas would stand still).
const WAVE = 2 * Math.PI / 3.9, LAG = .74 / 3.9, STEPS = 32;
const high = (step: number) => (.5 + .5 * Math.cos(step / STEPS * 2 * Math.PI)) ** 6;
const wave = (name: string, css: (f: number) => string) => {
    const at = Array.from({ length: STEPS + 1 }, (_, i) => high(i));
    const isFlat = (i: number) => [i - 1, i, i + 1].every((n) => at[n] < .001);
    return `@keyframes loader-${name} { ${at.map((f, i) => isFlat(i) ? '' : `${round(i / STEPS * 100)}% { ${css(f)} }`).filter(Boolean).join(' ')} }`;
};
const fine = (n: number) => Math.round(n * 1000) / 1000;

/** The wheel is drawn by its settings (`viewerConfig.loadingWheel`). */
export const SHAPES = ['petals', 'strokes', 'dots', 'cat'] as const;
export type Wheel = {
    shape: (typeof SHAPES)[number]; count: number;
    /** Percent: of the room one has, of the radius, of the turn. */ width: number; length: number; tail: number;
    /** Seconds for one turn. */ speed: number; isFilling: boolean;
};
export const WHEEL: Wheel = { shape: 'petals', count: 12, width: 80, length: 46, tail: 100, speed: 1.2, isFilling: false };
export const LIMITS = { count: [4, 24], width: [15, 100], length: [10, 90], tail: [10, 100], speed: [.4, 6] } as const;
export const CAT_COLORS: LoaderColors = { bg: '#e2dad8', track: '#492f35', circle: '#ffb768', color: '#492f35', shadow: '#ffe9c0' };

function pieceOf({ shape, count, width, length }: Wheel) {
    const far = 97, share = width / 100, near = far * (1 - length / 100), room = 2 * Math.sin(Math.PI / count);
    if (shape === 'dots') { const r = far * room / (2 + room) * share; return `<circle cx="100" cy="${round(100 - far + r)}" r="${round(r)}"/>`; }
    if (shape === 'strokes') { const w = Math.min((far + near) / 2 * room * share, far - near); return `<rect x="${round(100 - w / 2)}" y="${round(100 - far)}" width="${round(w)}" height="${round(far - near)}" rx="${round(w / 2)}"/>`; }
    const half = 180 / count * share, inset = Math.min(5, (far - near) / 5, near * room * share / 4), turn = (r: number) => inset / r * 180 / Math.PI;
    const [a, b, c, d] = [[far - inset, -1], [far - inset, 1], [near + inset, 1], [near + inset, -1]].map(([r, side]) => at(r, side * Math.max(.5, half - turn(r))).join(' '));
    return `<path stroke-width="${round(inset * 2)}" d="M${a}A${round(far - inset)} ${round(far - inset)} 0 0 1 ${b}L${c}A${round(near + inset)} ${round(near + inset)} 0 0 0 ${d}Z"/>`;
}
// It runs after its own tail, to the left. Its darker fur is the same color laid over itself, so one color is enough for any cat.
const CAT = `<svg viewBox="0 0 160 160" aria-hidden="true"><g class="cat" transform="translate(6 6) scale(.925)"><path class="wide" d="M17 69Q20 27 62 17"/><path class="tail" d="M17 69Q20 27 62 17"/><path class="tail dark" d="M17 69Q20 27 62 17"/><path class="tail tip" d="M51 20.5Q56 18.5 62 17"/>
<path class="fur" d="M152 80A72 72 0 0 1 8 80Q8 62 18 48C24 40 34 47 29 56L27 60L34 63L39 57C46 50 55 58 49 66Q43 74 44 80A36 36 0 0 0 116 80L112 57L143 48Z"/><path class="belly" d="M35 82A45 45 0 0 0 125 82"/><path class="stripes" d="M12 97Q30 94 15 105ZM19 114Q38 104 24 121ZM59 147Q66 128 69 149ZM77 150Q83 125 88 150ZM131 128Q118 110 137 121ZM142 113Q125 101 146 105Z"/>
<path class="fur" d="M115 56Q123 66 121 81C119 92 106 90 107 81Q108 70 109 56ZM152 80Q152 64 145 51L134 62Q139 71 138 80C137 91 151 92 152 80"/><g transform="translate(127 50) rotate(-35)"><path class="fur" d="M-22-6L-20-23Q-19-27-15-24L-6-16Q0-18 6-16L15-24Q19-27 20-23L22-6C32 25-32 25-22-6Z"/><path class="pink" d="M-18-11L-17-20L-11-15ZM18-11L17-20L11-15Z"/><path class="mark" d="M-5-12L-4-10M0-12V-8M5-12L4-10"/><ellipse class="muzzle" cy="7" rx="10" ry="6.5"/><path class="blush" d="M-16 5H-13M13 5H16"/><path class="face" d="M-18-4L-29-10M-18 1L-31-2M18-4L28-6M18 1L28 3M-5 5Q-3 9 0 5Q3 9 5 5M-1 3H1L0 4Z"/><circle class="eye" cx="-10" cy="-1" r="3.2"/><circle class="eye" cx="10" cy="-1" r="3.2"/><circle class="shine" cx="-11" cy="-2" r="1"/><circle class="shine" cx="9" cy="-2" r="1"/></g></g></svg>`;
const catCss = ({ speed, isFilling }: Wheel) => `.loader-wheel .loader-art { animation:loader-chase ${fine(speed * 1.5)}s linear infinite; }
.loader-wheel .cat { stroke:var(--track); stroke-width:4; stroke-linecap:round; stroke-linejoin:round; }
.loader-wheel .wide, .loader-wheel .tail, .loader-wheel .belly, .loader-wheel .mark, .loader-wheel .blush, .loader-wheel .face { fill:none; }
.loader-wheel .wide { stroke-width:17; }
.loader-wheel .tail { stroke:var(--circle); stroke-width:10; }
.loader-wheel .fur { fill:var(--circle); }
.loader-wheel .dark, .loader-wheel .mark { stroke:var(--circle); mix-blend-mode:multiply; opacity:.7; }
.loader-wheel .stripes { fill:var(--circle); stroke:none; mix-blend-mode:multiply; opacity:.7; }
.loader-wheel .mark { stroke-width:3.5; }
.loader-wheel .tip, .loader-wheel .belly { stroke:var(--shadow); }
.loader-wheel .belly { stroke-width:13; }
.loader-wheel .muzzle { fill:var(--shadow); stroke:none; }
.loader-wheel .pink { fill:#ff9484; stroke:none; }
.loader-wheel .blush { stroke:#ff8682; }
.loader-wheel .face { stroke-width:2.5; }
.loader-wheel .eye { fill:var(--track); stroke:none; }
.loader-wheel .shine { fill:#fff; stroke:none; }
${isFilling ? `.loader-wheel svg:first-child { opacity:.2; }
.loader-wheel svg + svg { --rest:calc((1 - var(--part)) * 342deg); -webkit-mask-image:conic-gradient(from 10deg, transparent var(--rest), #000 calc(var(--rest) + 4deg)); mask-image:conic-gradient(from 10deg, transparent var(--rest), #000 calc(var(--rest) + 4deg)); }
` : ''}@keyframes loader-chase { to { transform:rotate(-360deg); } }`;
export function wheelOf(it: Wheel): { art: string; css: string } {
    if (it.shape === 'cat') return { art: it.isFilling ? CAT + CAT : CAT, css: catCss(it) }; // twice: a pale one, and over it what is loaded, from the tail to the head
    const { count, tail, speed, isFilling } = it, piece = pieceOf(it), turned = (i: number) => `<g transform="rotate(${round(i * 360 / count)} 100 100)">${piece}</g>`;
    // Every lit one is an svg of its own: the browser fades whole elements while it is busy.
    const left = (i: number) => fine(Math.max(0, 1 - (count - i) % count / count * 100 / tail));
    return {
        art: svg(times(count, turned), ' class="off"') + times(count, (i) => svg(turned(i), ` class="on" style="--i:${i}; --o:${left(i)}"`)),
        css: `.loader-wheel .loader-art { filter:drop-shadow(0 0 6px var(--shadow)); }
.loader-wheel svg { fill:var(--circle); stroke:var(--circle); stroke-width:0; stroke-linejoin:round; }
.loader-wheel .off { fill:var(--track); stroke:var(--track); }
.loader-wheel .on { ${isFilling ? lit(count) : `opacity:var(--o); animation:loader-fade ${fine(speed)}s calc(var(--i) * ${fine(speed / count)}s - ${fine(speed)}s) linear infinite`}; }
@keyframes loader-fade { 0% { opacity:1; } ${tail < 100 ? `${tail}% { opacity:0; } ` : ''}100% { opacity:0; } }`,
    };
}

const BAR = `width:calc(var(--size) * 1.5)`;
const OVER = (id: string) => `.loader-${id} .loader-text { order:-1; margin:0 0 20px; }
.loader-${id} .loader-count { margin-top:12px; }`;

export const LOADERS: Loader[] = [
    {
        id: 'dots', name: 'Cafe', what: 'The dots of cyoa.cafe: a wave runs through them',
        colors: { bg: '#151515', track: '#3a3a3a', circle: '#fc3447', color: '#dcdcdc', shadow: '#fc3447' }, font: 'ui-monospace, monospace', words: 'none', type: 'ind1',
        art: times(5, (i) => `<i style="--i:${i}"><u></u><b><s></s></b></i>`),
        css: `.loader-dots { --size:calc(220px * var(--zoom, 1)); --u:calc(var(--size) / 220); }
.loader-dots .loader-art { width:calc(var(--u) * 160); height:calc(var(--u) * 60); }
.loader-dots i, .loader-dots b, .loader-dots s, .loader-dots u { position:absolute; display:block; border-radius:50%; animation:0s linear infinite; animation-duration:${fine(WAVE)}s; animation-delay:calc(var(--i) * ${fine(LAG)}s - ${fine(WAVE)}s); }
.loader-dots i { left:calc(var(--u) * (80 + (var(--i) - 2) * 23)); top:calc(var(--u) * 34); animation-name:loader-hop; }
.loader-dots u { inset:calc(var(--u) * -14); background:radial-gradient(closest-side, var(--shadow), transparent); opacity:0; animation-name:loader-halo; }
.loader-dots b { inset:calc(var(--u) * -3.9); background:var(--color); opacity:.28; animation-name:loader-swell; }
.loader-dots s { inset:0; background:var(--circle); opacity:0; animation-name:loader-tint; }
.loader-dots .loader-count { margin-top:6px; font-size:13px; opacity:1; }
${wave('hop', (f) => `transform:translateY(calc(var(--u) * ${fine(-14 * f)}))`)}
${wave('halo', (f) => `opacity:${fine(.23 * f)}`)}
${wave('swell', (f) => `opacity:${fine(.28 + .72 * f)}; transform:scale(${fine((3.9 + 1.4 * f) / 3.9)})`)}
${wave('tint', (f) => `opacity:${fine(f)}`)}`,
    },
    {
        id: 'line', name: 'Line', what: 'The name of the game over a thin bar',
        colors: { bg: '#16181d', track: '#30343d', circle: '#e9eaee', color: '#f2f3f5', shadow: '#8f96a6' }, font: 'Arial', words: 'title', type: 'ind2', glow: 'second',
        art: `<div class="bar"><i></i></div>`,
        css: `.loader-line .loader-art { ${BAR}; height:max(4px, calc(var(--size) * .022)); }
.loader-line .bar { height:100%; border-radius:99px; background:var(--track); overflow:hidden; }
.loader-line i { display:block; width:calc(var(--part) * 100%); height:100%; border-radius:99px; background:linear-gradient(90deg, var(--circle), var(--shadow), var(--circle)) 0 0 / 200% 100%; animation:loader-sheen 1.8s linear infinite; }
${OVER('line')}
@keyframes loader-sheen { from { background-position:200% 0; } to { background-position:0 0; } }`,
    },
    {
        id: 'blocks', name: 'Blocks', what: 'Block after block lights up',
        colors: { bg: '#0d1512', track: '#1f332b', circle: '#5fe08f', color: '#d5f5e1', shadow: '#1f9a55' }, font: 'ui-monospace, monospace', words: 'title', type: 'ind2',
        art: `<div class="bar">${times(14, (i) => `<i style="--i:${i}"><b></b></i>`)}</div>`,
        css: `.loader-blocks .loader-art { ${BAR}; height:calc(var(--size) * .1); }
.loader-blocks .bar { display:flex; gap:calc(var(--size) * .018); height:100%; }
.loader-blocks i { flex:1; background:var(--track); }
.loader-blocks b { display:block; height:100%; background:var(--circle); box-shadow:0 0 9px var(--shadow); ${lit(14)}; }
.loader-blocks .bar { animation:loader-breathe 1.6s ease-in-out infinite; }
${OVER('blocks')}`,
    },
    {
        id: 'stripes', name: 'Stripes', what: 'A thick bar, its stripes run',
        colors: { bg: '#fbf3e4', track: '#3a2a20', circle: '#e8553d', color: '#3a2a20', shadow: '#f4a340' }, font: 'Georgia', words: 'title', type: 'ind2', glow: 'second',
        art: `<div class="bar"><i></i></div>`,
        css: `.loader-stripes .loader-art { ${BAR}; height:calc(var(--size) * .12); }
.loader-stripes .bar { box-sizing:border-box; height:100%; padding:calc(var(--size) * .014); border:calc(var(--size) * .014) solid var(--track); border-radius:99px; overflow:hidden; }
.loader-stripes i { display:block; width:calc(var(--part) * 100%); height:100%; border-radius:99px; background:repeating-linear-gradient(45deg, var(--circle) 0 10px, var(--shadow) 10px 20px) 0 0 / 28.284px 28.284px; animation:loader-run .8s linear infinite; }
${OVER('stripes')}
@keyframes loader-run { to { background-position:28.284px 0; } }`,
    },
    {
        id: 'wheel', name: 'Wheel', what: 'It turns; its shape is yours to set',
        colors: { bg: '#f7f7f8', track: '#dfdfe3', circle: '#222226', color: '#55555c', shadow: '#f7f7f8' }, font: 'Arial', words: 'none', type: 'ind2', glow: 'none',
        ...wheelOf(WHEEL),
    },
    {
        id: 'title', name: 'Title', what: 'Only the name of the game, large, filling with color',
        colors: { bg: '#f7f5f1', track: '#d9d4cb', circle: '#1b1a19', color: '#5d5852', shadow: '#f7f5f1' }, font: 'Georgia', words: 'title', type: 'ind2', glow: 'none',
        art: '',
        css: `.loader-title { width:min(86%, 900px); }
.loader-title .loader-text { max-width:100%; font-size:var(--title, clamp(34px, 8vmin, 84px)); line-height:1.1; font-weight:700; letter-spacing:-.02em; text-shadow:none; color:var(--circle); background:linear-gradient(90deg, var(--circle) calc(var(--part) * 100%), var(--track) calc(var(--part) * 100%)); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; box-decoration-break:clone; }
.loader-title .loader-count { margin-top:.6em; }`,
    },
    {
        id: 'mark', name: 'The mark', what: 'The sign of CYOA Brew fills up, embers rise',
        colors: { bg: '#17171a', track: '#303036', circle: '#e3213d', color: '#e4e4e8', shadow: '#e3213d' }, font: 'Arial', words: 'own', type: 'ind2',
        art: `<svg viewBox="-8 -6 100 66" aria-hidden="true"><path class="off" d="${MARK}"/></svg><svg class="on" viewBox="-8 -6 100 66" aria-hidden="true"><path d="${MARK}"/></svg><svg class="embers" viewBox="-8 -6 100 66" aria-hidden="true">${times(7, (i) => `<circle style="--i:${i}" cx="${[14, 26, 36, 45, 55, 64, 74][i]}" cy="${[30, 44, 52, 54, 50, 42, 30][i]}" r="${[.8, 1.1, .7, 1, .8, 1.2, .7][i]}"/>`)}</svg>`,
        css: `.loader-mark .loader-art { height:calc(var(--size) * .66); }
.loader-mark .off { fill:var(--track); }
.loader-mark .on path { clip-path:inset(calc((1 - var(--part)) * 100%) 0 0 0); }
.loader-mark .on { fill:var(--circle); filter:drop-shadow(0 0 9px var(--shadow)); animation:loader-breathe 2.4s ease-in-out infinite; }
.loader-mark .embers circle { fill:var(--circle); opacity:0; animation:loader-ember 2.8s calc(var(--i) * -.83s) ease-out infinite; }
@keyframes loader-ember { 0% { transform:translateY(0); opacity:0; } 20% { opacity:.9; } 100% { transform:translate(3px, -34px); opacity:0; } }`,
    },
    {
        id: 'cards', name: 'Cards', what: 'A hand of cards, taken one by one',
        colors: { bg: '#222226', track: '#4b4b55', circle: '#ff4358', color: '#ececf0', shadow: '#8f1424' }, font: 'Arial', words: 'own', type: 'ind2',
        art: svg(times(5, (i) => `<g class="card" style="--i:${i}"><g class="up"><rect class="paper" x="68" y="50" width="64" height="92" rx="7"/><rect class="picture" x="75" y="57" width="50" height="38" rx="3"/><path class="words" d="M76 106H118M76 116H124M76 126H106"/><g class="lit"><rect class="edge" x="68" y="50" width="64" height="92" rx="7"/><rect class="scene" x="75" y="57" width="50" height="38" rx="3"/><path class="tick" d="M90 76l8 8 13-16"/></g></g></g>`)),
        css: `.loader-cards .card { transform-origin:100px 230px; transform:rotate(calc((var(--i) - 2) * 15deg)); }
.loader-cards .up { transform:translateY(calc(clamp(0, calc(var(--part) * 5 - var(--i)), 1) * -16px + 12px)); }
.loader-cards .paper { fill:var(--bg); stroke:var(--track); stroke-width:3; }
.loader-cards .picture { fill:var(--track); }
.loader-cards .words { fill:none; stroke:var(--track); stroke-width:4; stroke-linecap:round; }
.loader-cards .lit { ${lit(5)}; }
.loader-cards .edge { fill:none; stroke:var(--circle); stroke-width:4; filter:drop-shadow(0 0 5px var(--shadow)); }
.loader-cards .scene { fill:var(--circle); }
.loader-cards .tick { fill:none; stroke:var(--bg); stroke-width:6; stroke-linecap:round; stroke-linejoin:round; }
.loader-cards svg { animation:loader-sway 4s ease-in-out infinite alternate; }
@keyframes loader-sway { from { transform:rotate(-1.5deg); } to { transform:rotate(1.5deg); } }`,
    },
];

export const FIRST_LOADER = 'dots';

/** What an author starts from who wants to draw one: small, and it shows how `--part` is used. */
const EXAMPLE = `<svg viewBox="0 0 200 200">
  <circle class="off" cx="100" cy="100" r="80"/>
  <circle class="on" cx="100" cy="100" r="80" pathLength="1" transform="rotate(-90 100 100)"/>
</svg>
<style>
  circle { fill:none; stroke-width:12; }
  .off { stroke:var(--track); }
  .on { stroke:var(--circle); stroke-dasharray:var(--part) 1; }
</style>`;
/** The author's own: `art` is replaced by theirs (config.ts). */
export const OWN: Loader = {
    id: 'own', name: 'Your own', what: 'Your picture, SVG or CSS', colors: { bg: '#151515', track: '#3a3a3a', circle: '#fc3447', color: '#dcdcdc', shadow: '#fc3447' }, font: 'Arial', words: 'none', type: 'ind2',
    art: EXAMPLE,
    css: `.loader-own .loader-art:has(.pic) { width:auto; height:auto; }
.loader-own .pic { position:relative; }
.loader-own .pic img { display:block; max-width:min(86vw, calc(var(--size) * 1.7)); max-height:56vh; }
.loader-own .pic .off { opacity:.22; }
.loader-own .pic .on { position:absolute; inset:0; clip-path:inset(calc((1 - var(--part)) * 100%) 0 0 0); }`,
};
export const pictureArt = (src: string, isFilling: boolean) => {
    const img = (name: string) => `<img class="${name}" src="${src.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" alt="">`;
    return `<div class="pic">${isFilling ? img('off') + img('on') : img('all')}</div>`;
};

/** What is behind it, in `--bg` and `--bg2`. A picture is not here: it has a file (backCss). */
export const BACKS = [
    { id: 'plain', name: 'Plain', css: 'none' },
    { id: 'glow', name: 'Light', css: 'radial-gradient(circle at 50% 50%, var(--bg2), transparent 62%)' },
    { id: 'shade', name: 'Gradient', css: 'linear-gradient(155deg, transparent 10%, var(--bg2))' },
    { id: 'floor', name: 'From below', css: 'radial-gradient(120% 70% at 50% 108%, var(--bg2), transparent)' },
    { id: 'rays', name: 'Rays', css: 'repeating-conic-gradient(from 0deg at 50% 50%, var(--bg2) 0 9deg, transparent 9deg 18deg)' },
    { id: 'lines', name: 'Diagonals', css: 'repeating-linear-gradient(45deg, var(--bg2) 0 16px, transparent 16px 32px)' },
    { id: 'grain', name: 'Points', css: 'radial-gradient(var(--bg2) 2px, transparent 2.6px) 50% 50% / 26px 26px' },
];
export const PICTURE = 'picture';

/** What all of them share. `--part` is a number the browser can move smoothly. */
export const LOADER_BASE = `@property --part { syntax:'<number>'; inherits:true; initial-value:0; }
.loader { --size:calc(min(220px, 52vmin) * var(--zoom, 1)); width:max-content; max-width:92vw; position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); display:flex; flex-direction:column; align-items:center; text-align:center; color:var(--color); font-family:var(--font); transition:--part .45s ease-out; }
.loader-art { position:relative; width:var(--size); height:var(--size); }
.loader-art svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
.loader-text { max-width:min(80vw, 420px); margin-top:22px; font-size:19px; line-height:1.35; overflow-wrap:break-word; }
.loader-count { min-height:1.4em; margin-top:4px; font-size:14px; line-height:1.4; font-variant-numeric:tabular-nums; opacity:.72; }
.loader-text:empty { display:none; }
.loader-named .loader-text { font-size:clamp(24px, 5vmin, 44px); font-weight:600; line-height:1.15; }
@keyframes loader-breathe { 50% { opacity:.82; } }
@media (prefers-reduced-motion:reduce) { .loader * { animation:none !important; } }
`;
/** Takes the ring of css/loading.css off the element, which has to keep its id. */
const NO_RING = `#indicator.loader { width:max-content; height:auto; padding:0; border:0; border-radius:0; box-shadow:none; justify-content:flex-start; letter-spacing:normal; text-transform:none; text-shadow:none; }
#indicator.loader:before { content:none; }
#indicator.loader > div { max-width:none; }
#indicator.loader > .loader-text { max-width:min(80vw, 420px); }
#indicator.loader-named > .loader-text { max-width:min(88vw, 760px); }
#indicator.loader-low { top:auto; bottom:max(7vh, 28px); transform:translateX(-50%); }
#indicator.loader-title { width:min(86%, 900px); }
#indicator.loader-title > .loader-text { max-width:100%; }
`;
/** The inside of the element. `text` is HTML that is already clean. */
export const loaderHtml = ({ art }: Loader, text: string, count = '') => `${art ? `<div class="loader-art">${art}</div>` : ''}<div class="loader-text">${text}</div><div class="loader-count">${count}</div>`;
export const loaderClass = ({ id }: Loader, type: string) => `${type} loader loader-${id}`;
export const loaderById = (id: string | undefined) => LOADERS.find((loader) => loader.id === id);

const OURS = '/* loader */';
/** css/loading.css of the viewer with other colors (`vars`), another drawing and `more` after it; what an earlier one added goes. */
export const loaderCss = (css: string, vars: string, loader?: Loader, more = '') => {
    const added = (loader ? `${LOADER_BASE}${NO_RING}${loader.css}\n` : '') + more;
    return css.split(OURS)[0].trimEnd().replace(/:root\s*\{[\s\S]*?\}/, () => `:root { ${vars} }`) + (added ? `\n${OURS}\n${added}` : '\n');
};
export const loaderVars = ({ colors, font }: { colors: LoaderColors; font: string }) =>
    `--bg:${colors.bg}; --track:${colors.track}; --shadow:${colors.shadow}; --color:${colors.color}; --circle:${colors.circle}; --font:${font};`;
