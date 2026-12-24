// The loading screens of a game. Each is a drawing and its CSS, driven by one number: `--part`, 0 to 1, of the game that is here.
// Used by the export (`html`, `css`), by the preview in the editor and by the viewer's build. Node reads this file as it is: no enums, no imports.
//
// Colors are the old fields of `viewerConfig`: --circle (what is loaded), --track (what is not yet), --color (words), --shadow (glow), --bg.
// Two layers and an opacity instead of color-mix(): the viewer runs in old browsers too.

export type LoaderColors = { bg: string; track: string; circle: string; color: string; shadow: string };
export type Loader = {
    id: string; name: string; what: string; colors: LoaderColors; font: string;
    /** The drawing; none: the words are the drawing. */ art: string;
    css: string;
};

const svg = (inside: string, more = '') => `<svg viewBox="0 0 200 200" aria-hidden="true"${more}>${inside}</svg>`;
const times = (n: number, make: (i: number) => string) => Array.from({ length: n }, (_, i) => make(i)).join('');
const round = (n: number) => Math.round(n * 100) / 100;
const at = (r: number, degrees: number, x = 100, y = 100) => [round(x + r * Math.sin(degrees * Math.PI / 180)), round(y - r * Math.cos(degrees * Math.PI / 180))];

const MARK = 'M42 53C27 41 19 33 24 22Q29 13 42 22Q55 13 60 22C65 33 57 41 42 53M20 28Q9 20 1 25Q6 9 21 7Q14 14 24 17ZM64 28Q75 20 83 25Q78 9 63 7Q70 14 60 17ZM29 15Q22 11 27 1Q28 10 39 17ZM55 15Q62 11 57 1Q56 10 45 17Z';
const FLASK = 'M84 28V74A52 52 0 1 0 116 74V28Z';
const POT = 'M38 86C28 150 58 172 100 172S172 150 162 86Z';
const BRANCHES: [step: number, path: string, isTaken: boolean][] = [
    [0, 'M100 186V146', true],
    [1, 'M100 146C100 122 56 128 56 102', false], [1, 'M100 146C100 122 144 128 144 102', true],
    [2, 'M56 102C56 82 32 84 32 62', false], [2, 'M56 102C56 82 78 84 78 62', false],
    [2, 'M144 102C144 82 122 84 122 62', true], [2, 'M144 102C144 82 168 84 168 62', false],
    [3, 'M32 62C32 44 18 42 18 24', false], [3, 'M32 62C32 44 44 42 44 24', false], [3, 'M78 62C78 44 72 42 72 24', false],
    [3, 'M122 62C122 44 102 42 102 24', true], [3, 'M122 62C122 44 134 42 134 24', false], [3, 'M168 62C168 44 156 42 156 24', false], [3, 'M168 62C168 44 182 42 182 24', false],
];
const RUNES = ['M0-7V7M0-7L5-2', 'M-4-7V7M4-7V7M-4-2L4 2', 'M0-7V7M-5-4L0 0 5-4', 'M-4 7V-7L4-2-4 2', 'M-5-7L5 7M5-7L-5 7', 'M0-7L5 0 0 7-5 0Z', 'M4-7L-4 0 4 7', 'M0-7V7M-4 2L4-2', 'M-4 7V-7L4 0V7', 'M0-7V7M0-7L-5-1M0-7L5-1', 'M-4-7H4L-4 7H4', 'M-4-7V7L4 1-4-2'];
const SWORD: [number, number, number][] = [[42, 164, 3], [60, 144, 4], [46, 118, 3], [84, 154, 3], [98, 100, 3], [136, 58, 3], [170, 26, 5], [148, 74, 3], [108, 114, 3]];
const SWORD_LINES = [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1]];
const corner = (i: number) => at(84, i * 60), inner = [at(46, 0, 100, 104), at(46, 120, 100, 104), at(46, 240, 100, 104)];
const FACES = [
    [inner[0], inner[1], inner[2]], [corner(0), inner[0], corner(1)], [corner(1), inner[0], inner[1]], [corner(1), inner[1], corner(2)], [corner(2), inner[1], corner(3)],
    [corner(3), inner[1], inner[2]], [corner(3), inner[2], corner(4)], [corner(4), inner[2], corner(5)], [corner(5), inner[2], inner[0]], [corner(5), inner[0], corner(0)],
].map((face) => `M${face.map((p) => p.join(' ')).join('L')}Z`);
const scatter = (i: number) => round((Math.sin(i * 12.9898 + 4) * 43758.5453 % 1 + 1) % 1 * 196 + 2);
const star = (points: number, step: number, r: number) => `M${times(points, (i) => `${i ? 'L' : ''}${at(r, i * step * 360 / points).join(' ')}`)}Z`;

/** Of `count` things the one with `--i` is lit when its turn comes. */
const lit = (count: number, more = 'var(--i)') => `opacity:clamp(0, calc(var(--part) * ${count} - ${more}), 1)`;
/** A line with pathLength="1" draws itself in its turn. */
const drawn = (count: number) => `stroke-dasharray:1 1; stroke-dashoffset:calc(1 - clamp(0, calc(var(--part) * ${count} - var(--i)), 1))`;

export const LOADERS: Loader[] = [
    {
        id: 'mark', name: 'The mark', what: 'The sign of CYOA Brew fills up, embers rise',
        colors: { bg: '#17171a', track: '#303036', circle: '#e3213d', color: '#e4e4e8', shadow: '#e3213d' }, font: 'Arial',
        art: `<svg viewBox="-8 -6 100 66" aria-hidden="true"><path class="off" d="${MARK}"/></svg><svg class="on" viewBox="-8 -6 100 66" aria-hidden="true"><path d="${MARK}"/></svg><svg class="embers" viewBox="-8 -6 100 66" aria-hidden="true">${times(7, (i) => `<circle style="--i:${i}" cx="${[14, 26, 36, 45, 55, 64, 74][i]}" cy="${[30, 44, 52, 54, 50, 42, 30][i]}" r="${[.8, 1.1, .7, 1, .8, 1.2, .7][i]}"/>`)}</svg>`,
        css: `.loader-mark .loader-art { height:calc(var(--size) * .66); }
.loader-mark .off { fill:var(--track); }
.loader-mark .on path { clip-path:inset(calc((1 - var(--part)) * 100%) 0 0 0); }
.loader-mark .on { fill:var(--circle); filter:drop-shadow(0 0 9px var(--shadow)); animation:loader-breathe 2.4s ease-in-out infinite; }
.loader-mark .embers circle { fill:var(--circle); opacity:0; animation:loader-ember 2.8s calc(var(--i) * -.83s) ease-out infinite; }
@keyframes loader-ember { 0% { transform:translateY(0); opacity:0; } 20% { opacity:.9; } 100% { transform:translate(3px, -34px); opacity:0; } }`,
    },
    {
        id: 'potion', name: 'Potion', what: 'A flask fills, waves and bubbles',
        colors: { bg: '#11181b', track: '#54666c', circle: '#35c98a', color: '#dcefe8', shadow: '#0e6b4a' }, font: 'Arial',
        art: svg(`<defs><clipPath id="loader-flask"><path d="${FLASK}"/></clipPath></defs><g clip-path="url(#loader-flask)"><g class="level"><path class="back" d="M-100 176q25-12 50 0t50 0 50 0 50 0 50 0 50 0 50 0V400H-100Z"/><path class="front" d="M-100 180q25 10 50 0t50 0 50 0 50 0 50 0 50 0 50 0V400H-100Z"/></g>${times(6, (i) => `<circle class="bubble" style="--i:${i}" cx="${[78, 96, 112, 126, 88, 106][i]}" cy="166" r="${[4, 2.5, 5, 3, 2, 3.5][i]}"/>`)}</g><path class="glass" d="${FLASK}"/><path class="glass" d="M76 28H124"/><path class="shine" d="M64 104A42 42 0 0 0 62 138"/><path class="cork" d="M88 24V12H112V24Z"/>`),
        css: `.loader-potion .level { transform:translateY(calc(var(--part) * -112px)); }
.loader-potion .front, .loader-potion .back { fill:var(--circle); animation:loader-wave 3s linear infinite; }
.loader-potion .back { opacity:.45; animation-duration:4.6s; animation-direction:reverse; }
.loader-potion .bubble { fill:var(--color); opacity:0; animation:loader-bubble 2.6s calc(var(--i) * -.47s) ease-in infinite; }
.loader-potion .glass { fill:none; stroke:var(--track); stroke-width:5; stroke-linecap:round; stroke-linejoin:round; }
.loader-potion .shine { fill:none; stroke:var(--color); stroke-width:5; stroke-linecap:round; opacity:.55; }
.loader-potion .cork { fill:var(--track); }
@keyframes loader-wave { to { transform:translateX(100px); } }
@keyframes loader-bubble { 0% { transform:translateY(0) scale(.4); opacity:0; } 25% { opacity:.55; } 100% { transform:translateY(calc(var(--part) * -92px - 6px)); opacity:0; } }`,
    },
    {
        id: 'cauldron', name: 'Cauldron', what: 'It boils over the fire, its marks light up',
        colors: { bg: '#1b1512', track: '#4d4038', circle: '#f58a2a', color: '#f4e4d2', shadow: '#c2470d' }, font: 'Georgia',
        art: svg(`<g class="steam">${times(3, (i) => `<path style="--i:${i}" d="M${[72, 100, 128][i]} 66c-10-10 10-16 0-28s8-14 2-24"/>`)}</g><g class="fire">${times(5, (i) => `<path style="--i:${i}" d="M${[58, 78, 100, 122, 142][i]} 198c-13 0-13-13-5-20 1 5 4 5 4 1 0-7 2-10 6-14 0 9 9 13 9 22 0 7-6 11-14 11Z"/>`)}</g><ellipse class="brew" cx="100" cy="84" rx="60" ry="13"/>${times(5, (i) => `<circle class="pop" style="--i:${i}" cx="${[66, 86, 106, 124, 140][i]}" cy="${[82, 87, 80, 87, 82][i]}" r="${[6, 8, 5, 9, 5][i]}"/>`)}<path class="pot" d="${POT}"/><path class="rim" d="M34 84C34 104 166 104 166 84"/><path class="ear" d="M36 104c-16-2-18 22-1 22M164 104c16-2 18 22 1 22"/><g class="signs">${times(7, (i) => { const [x, y] = [58 + i * 14, round(134 + 7 * Math.sin(i / 6 * Math.PI))]; return `<path d="M${x} ${y - 6}l4 6-4 6-4-6Z"/><path class="lit" style="--i:${i}" d="M${x} ${y - 6}l4 6-4 6-4-6Z"/>`; })}</g>`),
        css: `.loader-cauldron .pot { fill:var(--track); }
.loader-cauldron .rim, .loader-cauldron .ear { fill:none; stroke:var(--track); stroke-width:10; stroke-linecap:round; }
.loader-cauldron .rim { filter:brightness(1.35); }
.loader-cauldron .ear { stroke-width:6; }
.loader-cauldron .brew, .loader-cauldron .pop { fill:var(--circle); }
.loader-cauldron .pop { transform-box:fill-box; transform-origin:50% 100%; animation:loader-pop 1.7s calc(var(--i) * -.61s) ease-out infinite; }
.loader-cauldron .steam path { fill:none; stroke:var(--color); stroke-width:4; stroke-linecap:round; opacity:0; animation:loader-steam 3.6s calc(var(--i) * -1.2s) ease-in-out infinite; }
.loader-cauldron .fire { opacity:calc(.35 + var(--part) * .65); }
.loader-cauldron .fire path { fill:var(--circle); transform-box:fill-box; transform-origin:50% 100%; animation:loader-fire .9s calc(var(--i) * -.37s) ease-in-out infinite alternate; }
.loader-cauldron .signs path { fill:var(--bg); opacity:.55; }
.loader-cauldron .signs .lit { fill:var(--circle); ${lit(7)}; filter:drop-shadow(0 0 4px var(--shadow)); }
@keyframes loader-pop { 0% { transform:scale(0); opacity:1; } 70% { transform:scale(1.1); opacity:1; } 100% { transform:scale(1.35); opacity:0; } }
@keyframes loader-steam { 0% { transform:translateY(14px); opacity:0; } 45% { opacity:.3; } 100% { transform:translateY(-12px); opacity:0; } }
@keyframes loader-fire { from { transform:scale(.9, .75); } to { transform:scale(1, 1.12); } }`,
    },
    {
        id: 'cards', name: 'Cards', what: 'A hand of cards, taken one by one',
        colors: { bg: '#222226', track: '#4b4b55', circle: '#ff4358', color: '#ececf0', shadow: '#8f1424' }, font: 'Arial',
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
    {
        id: 'paths', name: 'Paths', what: 'A tree of choices grows, one way is taken',
        colors: { bg: '#f4f1ea', track: '#d6cfc2', circle: '#b81f33', color: '#2c2723', shadow: '#f4f1ea' }, font: 'Georgia',
        art: svg(`<g class="ways">${BRANCHES.map(([, d]) => `<path d="${d}"/>`).join('')}</g><g class="grown">${[...BRANCHES].sort((a, b) => Number(a[2]) - Number(b[2])).map(([step, d, isTaken]) => `<path${isTaken ? ' class="taken"' : ''} pathLength="1" style="--i:${step}" d="${d}"/>`).join('')}</g>${BRANCHES.map(([step, d, isTaken]) => { const [x, y] = d.split(/[ VC]/).slice(-2), end = step ? [x, y] : ['100', '146']; return `<circle class="end" cx="${end[0]}" cy="${end[1]}" r="5"/><circle class="end lit${isTaken ? ' taken' : ''}" style="--i:${step + 1}" cx="${end[0]}" cy="${end[1]}" r="${isTaken ? 7 : 5}"/>`; }).join('')}<circle class="pulse" cx="100" cy="186" r="7"/><circle class="root" cx="100" cy="186" r="7"/>`),
        css: `.loader-paths path { fill:none; stroke-width:4; stroke-linecap:round; }
.loader-paths .ways path { stroke:var(--track); }
.loader-paths .grown path { stroke:var(--color); stroke-width:3; stroke-linecap:butt; opacity:.55; ${drawn(4)}; }
.loader-paths .grown .taken { stroke:var(--circle); stroke-width:6; opacity:1; }
.loader-paths .end { fill:var(--track); }
.loader-paths .lit { fill:var(--color); ${lit(5)}; }
.loader-paths .lit.taken, .loader-paths .root { fill:var(--circle); }
.loader-paths .pulse { fill:none; stroke:var(--circle); stroke-width:2; transform-origin:100px 186px; animation:loader-ripple 1.8s ease-out infinite; }
@keyframes loader-ripple { from { transform:scale(1); opacity:.9; } to { transform:scale(2.6); opacity:0; } }`,
    },
    {
        id: 'circle', name: 'Magic circle', what: 'Runes turn, the star is drawn line by line',
        colors: { bg: '#120f1e', track: '#3b3560', circle: '#b497ff', color: '#e2dafc', shadow: '#6a3df0' }, font: 'Georgia',
        art: svg(`<circle class="ring" cx="100" cy="100" r="92"/><circle class="ring thin" cx="100" cy="100" r="68"/><g class="runes">${times(12, (i) => { const [x, y] = at(80, i * 30); return `<g transform="translate(${x} ${y}) rotate(${i * 30})"><path d="${RUNES[i]}"/><path class="lit" style="--i:${i}" d="${RUNES[i]}"/></g>`; })}</g><g class="star"><path d="${star(7, 3, 66)}"/><path class="done" pathLength="1" style="--i:0" d="${star(7, 3, 66)}"/></g><circle class="done" pathLength="1" style="--i:0" cx="100" cy="100" r="92" transform="rotate(-90 100 100)"/><circle class="heart" cx="100" cy="100" r="9"/>`),
        css: `.loader-circle circle, .loader-circle path { fill:none; stroke:var(--track); stroke-width:2.5; stroke-linecap:round; stroke-linejoin:round; }
.loader-circle .thin { stroke-width:1.5; }
.loader-circle .done { stroke:var(--circle); stroke-width:3; stroke-linecap:butt; ${drawn(1)}; }
.loader-circle .runes .lit { stroke:var(--circle); stroke-width:3; ${lit(12)}; }
.loader-circle .runes, .loader-circle .star { transform-origin:100px 100px; animation:loader-turn 40s linear infinite; }
.loader-circle .star { animation-duration:60s; animation-direction:reverse; }
.loader-circle .heart { fill:var(--circle); stroke:none; transform-origin:100px 100px; transform:scale(calc(.4 + var(--part) * .8)); }
.loader-circle svg { filter:drop-shadow(0 0 7px var(--shadow)); }`,
    },
    {
        id: 'book', name: 'Book', what: 'Pages turn, the lines get written',
        colors: { bg: '#2a1e18', track: '#8a7056', circle: '#8c2f2b', color: '#f3e6cd', shadow: '#120b08' }, font: 'Georgia',
        art: svg(`<path class="cover" d="M10 52Q56 40 100 54 144 40 190 52V158Q144 146 100 160 56 146 10 158Z"/><path class="page" d="M18 48Q60 36 100 50V152Q60 138 18 150Z"/><path class="page" d="M182 48Q140 36 100 50V152Q140 138 182 150Z"/>${times(12, (i) => { const y = 60 + i % 6 * 14, x = i < 6 ? 30 : 112, end = i % 6 === 5 ? 34 : 58, bend = i < 6 ? [-4, 4] : [4, -4]; const d = `M${x} ${y + (i < 6 ? 2 : 6)}q${end / 2} ${bend[0] - 3} ${end} ${bend[1]}`; return `<path class="line" d="${d}"/><path class="line ink" pathLength="1" style="--i:${i}" d="${d}"/>`; })}<path class="leaf" d="M100 50Q140 36 182 48V150Q140 138 100 152Z"/><path class="spine" d="M100 50V156"/><path class="ribbon" d="M140 148v32l7-7 7 7v-30Z"/>`),
        css: `.loader-book .cover, .loader-book .ribbon { fill:var(--circle); }
.loader-book .page, .loader-book .leaf { fill:var(--color); }
.loader-book .line { fill:none; stroke:var(--track); stroke-width:3; stroke-linecap:round; opacity:.3; }
.loader-book .ink { opacity:1; stroke:var(--bg); stroke-linecap:butt; ${drawn(12)}; }
.loader-book .spine { fill:none; stroke:var(--track); stroke-width:2; }
.loader-book .leaf { stroke:var(--track); stroke-width:1.5; transform-origin:100px 100px; animation:loader-leaf 3.4s ease-in-out infinite; }
.loader-book svg { filter:drop-shadow(0 10px 14px var(--shadow)); }
@keyframes loader-leaf { 0%, 45% { transform:scaleX(1) skewY(0); opacity:0; } 46% { opacity:1; } 70% { transform:scaleX(0) skewY(-14deg); } 96% { transform:scaleX(-1) skewY(0); opacity:1; } 100% { transform:scaleX(-1); opacity:0; } }`,
    },
    {
        id: 'die', name: 'Die', what: 'A twenty-sided die rolls, the number is in it',
        colors: { bg: '#10211f', track: '#2f4f4b', circle: '#f0b93a', color: '#fbf1d6', shadow: '#0a1413' }, font: 'Georgia',
        art: svg(`<g class="die">${FACES.map((d, i) => `<path d="${d}"/>${i ? `<path class="lit" style="--i:${i - 1}" d="${d}"/>` : ''}`).join('')}</g>`),
        css: `.loader-die .die { transform-origin:100px 100px; animation:loader-roll 3.6s cubic-bezier(.3, 0, .2, 1) infinite; }
.loader-die path { fill:var(--track); stroke:var(--bg); stroke-width:3; stroke-linejoin:round; }
.loader-die .lit { fill:var(--circle); ${lit(9)}; }
.loader-die svg { filter:drop-shadow(0 12px 12px var(--shadow)); }
.loader-die.ind2 .loader-count { position:absolute; left:0; right:0; top:calc(var(--size) * .52); margin:0; transform:translateY(-50%); font-size:calc(var(--size) * .082); font-weight:700; opacity:1; }
@keyframes loader-roll { 0%, 48% { transform:rotate(0); } 78% { transform:rotate(380deg) scale(1.04); } 88% { transform:rotate(355deg); } 100% { transform:rotate(360deg); } }`,
    },
    {
        id: 'stars', name: 'Constellation', what: 'Stars join into a sword',
        colors: { bg: '#0b1330', track: '#3d4d80', circle: '#ffe9a8', color: '#dfe8ff', shadow: '#ffc94d' }, font: 'Georgia',
        art: svg(`<g class="sky">${times(26, (i) => `<circle style="--i:${i}" cx="${scatter(i * 2)}" cy="${scatter(i * 2 + 1)}" r="${[.8, 1.3, 1, 1.6][i % 4]}"/>`)}</g>${SWORD_LINES.map(([a, b], i) => `<path pathLength="1" style="--i:${i}" d="M${SWORD[a].slice(0, 2).join(' ')}L${SWORD[b].slice(0, 2).join(' ')}"/>`).join('')}${SWORD.map(([x, y, r], i) => { const turn = SWORD_LINES.findIndex((line) => line.includes(i)); return `<circle class="far" cx="${x}" cy="${y}" r="${r}"/><path class="near" style="--i:${turn}" d="M${x} ${y - r * 3}Q${x} ${y} ${x + r * 3} ${y} ${x} ${y} ${x} ${y + r * 3} ${x} ${y} ${x - r * 3} ${y} ${x} ${y} ${x} ${y - r * 3}Z"/>`; }).join('')}`),
        css: `.loader-stars .sky circle { fill:var(--color); animation:loader-twinkle 3s calc(var(--i) * -.7s) ease-in-out infinite alternate; }
.loader-stars .far { fill:var(--track); }
.loader-stars path { fill:none; stroke:var(--circle); stroke-width:1.5; stroke-opacity:.75; ${drawn(9)}; }
.loader-stars .near { fill:var(--circle); stroke:none; ${lit(9)}; filter:drop-shadow(0 0 5px var(--shadow)); }
@keyframes loader-twinkle { from { opacity:.12; } to { opacity:.7; } }`,
    },
    {
        id: 'title', name: 'Title', what: 'Only the name of the game, large, filling with color',
        colors: { bg: '#f7f5f1', track: '#d9d4cb', circle: '#1b1a19', color: '#5d5852', shadow: '#f7f5f1' }, font: 'Georgia',
        art: '',
        css: `.loader-title { width:min(86%, 900px); }
.loader-title .loader-text { max-width:100%; font-size:var(--title, clamp(34px, 8vmin, 84px)); line-height:1.1; font-weight:700; letter-spacing:-.02em; text-shadow:none; color:var(--circle); background:linear-gradient(90deg, var(--circle) calc(var(--part) * 100%), var(--track) calc(var(--part) * 100%)); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; box-decoration-break:clone; }
.loader-title .loader-count { margin-top:.6em; }`,
    },
];

/** The ring of ICC Plus 2, as it was: css/loading.css of the viewer. */
export const RING = 'ring';
export const FIRST_LOADER = 'mark';

/** What all of them share. `--part` is a number the browser can move smoothly. */
export const LOADER_BASE = `@property --part { syntax:'<number>'; inherits:true; initial-value:0; }
.loader { --size:min(220px, 52vmin); position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); display:flex; flex-direction:column; align-items:center; text-align:center; color:var(--color); font-family:var(--font); transition:--part .45s ease-out; }
.loader-art { position:relative; width:var(--size); height:var(--size); }
.loader-art svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
.loader-text { max-width:min(80vw, 420px); margin-top:22px; font-size:19px; line-height:1.35; overflow-wrap:break-word; }
.loader-count { min-height:1.4em; margin-top:4px; font-size:14px; line-height:1.4; font-variant-numeric:tabular-nums; opacity:.72; }
.loader-text:empty { display:none; }
@keyframes loader-breathe { 50% { opacity:.82; } }
@keyframes loader-turn { to { transform:rotate(360deg); } }
@media (prefers-reduced-motion:reduce) { .loader * { animation:none !important; } }
`;
/** Takes the ring of css/loading.css off the element, which has to keep its id. */
const NO_RING = `#indicator.loader { width:auto; height:auto; padding:0; border:0; border-radius:0; box-shadow:none; justify-content:flex-start; letter-spacing:normal; text-transform:none; text-shadow:none; }
#indicator.loader:before { content:none; }
#indicator.loader > div { max-width:none; }
#indicator.loader > .loader-text { max-width:min(80vw, 420px); }
#indicator.loader-title { width:min(86%, 900px); }
#indicator.loader-title > .loader-text { max-width:100%; }
`;
/** The inside of the element. `text` is HTML that is already clean. */
export const loaderHtml = ({ art }: Loader, text: string, count = '') => `${art ? `<div class="loader-art">${art}</div>` : ''}<div class="loader-text">${text}</div><div class="loader-count">${count}</div>`;
export const loaderClass = ({ id }: Loader, type: string) => `${type} loader loader-${id}`;
export const loaderById = (id: string | undefined) => LOADERS.find((loader) => loader.id === id);

const OURS = '/* loader */';
/** css/loading.css of the viewer with other colors (`vars`) and another drawing; what an earlier one added goes. */
export const loaderCss = (css: string, vars: string, loader?: Loader) =>
    css.split(OURS)[0].trimEnd().replace(/:root\s*\{[\s\S]*?\}/, () => `:root { ${vars} }`) + (loader ? `\n${OURS}\n${LOADER_BASE}${NO_RING}${loader.css}\n` : '\n');
export const loaderVars = ({ colors, font }: { colors: LoaderColors; font: string }) =>
    `--bg:${colors.bg}; --track:${colors.track}; --shadow:${colors.shadow}; --color:${colors.color}; --circle:${colors.circle}; --font:${font};`;
