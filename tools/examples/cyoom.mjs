#!/usr/bin/env node
// CYOOM: a small first-person shooter in turns, made of cards alone. It shows what scenes can do and tests them.
//   node tools/examples/cyoom.mjs <project.json>
// The view is one card with a scene; every wall, monster and thing is a layer whose picture depends on where the player stands. A turn is a
// click on a card of the second row: its prices are formulas that count the whole turn, one after another.
import fs from 'node:fs';
import * as art from './cyoom-art.mjs';

// ---- the level ----
// # wall, . floor, @ start, A door, S secret door, R red door, i imp, B brute; + medkit, b shells, v vest, k red key, O orb, X exit
const MAP = `
################
#O.S...#....v###
####.@.A.i..i.##
####...#....#.##
###########.#.##
##b+..i.....#i##
##.########.#.##
##.i....b##b#k##
#######.########
#######R########
###.i...b..#####
###.+B...i.#####
###......X.#####
################`.trim().split('\n');
const PAD = art.DEPTH + 2, W = MAP[0].length + PAD * 2;
const rows = [...Array(PAD).fill(''), ...MAP, ...Array(PAD).fill('')].map((line) => (line ? '#'.repeat(PAD) + line + '#'.repeat(PAD) : '#'.repeat(W)));
const cells = rows.join(''), find = (mark) => [...cells].flatMap((c, i) => (c === mark ? [i] : []));
const LEVEL = [...cells].map((c) => (c === '#' ? '#' : '.')).join('');
const DOORS = [{ mark: 'A', open: 'doorA', look: 'door' }, { mark: 'S', open: 'doorS', look: 'secret' }, { mark: 'R', open: 'doorR', look: 'red' }].map((x) => ({ ...x, at: find(x.mark)[0] }));
const MONSTERS = [...find('i').map((at) => ({ at, look: 'imp', hp: 4, hits: 1 })), ...find('B').map((at) => ({ at, look: 'brute', hp: 14, hits: 2 }))].map((x, i) => ({ ...x, m: `m${i}`, h: `h${i}` }));
const THINGS = [['+', 'medkit'], ['b', 'shells'], ['v', 'vest'], ['k', 'key'], ['O', 'orb']].flatMap(([mark, look]) => find(mark).map((at) => ({ at, look }))).map((x, i) => ({ ...x, got: `t${i}` }));
const EXIT = find('X')[0], START = find('@')[0];
// Every cell can be reached: the key without the red door, the exit with it.
{
  const reach = (closed) => { const seen = new Set([START]); for (const at of seen) for (const by of [1, -1, W, -W]) if (cells[at + by] !== '#' && !closed.includes(cells[at + by])) seen.add(at + by); return seen; };
  const first = reach('SR'), all = reach('');
  if (!first.has(find('k')[0]) || first.has(EXIT) || [...cells].some((c, i) => c !== '#' && !all.has(i))) throw new Error('The level cannot be finished');
}

// ---- what the game remembers: points the player does not see. c: the cell, f and r: one step ahead and to the right ----
const points = [];
// For whoever opens it in the editor: names, and all of them in the pocket of the point bar.
const NAMES = { c: 'Where the player stands (number of the cell)', f: 'One step ahead', r: 'One step to the right', gun: 'Has the shotgun', peace: 'Is a pacifist', key: 'Has the red key', won: 'Is out', secret: 'Has found the secret', turns: 'Turns', shots: 'Shots', hurts: 'Times hurt (red flash)', gains: 'Things found (gold flash)', msg: 'Which line stands under the view', say: 'Which answer the demon gets', sight: 'How far one sees ahead', near: 'How far the first demon is', dice: 'Dice: what the demon does', luck: 'Dice: how hard', harm: 'Damage of this turn', soak: 'What the armor takes of it', ok: 'Helper: did it work', was: 'Helper: value before', talks: 'Demons talked to' };
const nameOf = (id) => NAMES[id] ?? id.replace(/^door(.)$/, (_, x) => ({ A: 'Blue door is open', S: 'Secret wall is open', R: 'Red door is open' })[x]).replace(/^m(\d+)$/, (_, n) => `Demon ${+n + 1}: its cell`).replace(/^h(\d+)$/, (_, n) => `Demon ${+n + 1}: health`).replace(/^t(\d+)$/, (_, n) => `Thing ${+n + 1} is taken`);
const point = (id, start = 0, more = {}) => { points.push({ id, name: nameOf(id), editorHidden: true, editorHiddenOnCards: true, startingSum: start, initValue: start, activatedId: '', beforeText: '', afterText: '', isNotShownPointBar: true, isNotShownObjects: true, category: -1, ...more }); return id; };
const seen = (name) => ({ name, editorHidden: false, editorHiddenOnCards: false, beforeText: `${name}:`, isNotShownPointBar: false });
point('nerve', 5, { ...seen('Nerve'), belowZeroNotAllowed: true, isNotShownObjects: false });
point('health', 100, seen('HP')); point('armor', 0, seen('Armor')); point('ammo', 12, seen('Shells')); point('kills', 0, seen('Kills'));
point('c', START); point('f', 1); point('r', W);
for (const id of ['gun', 'peace', 'key', 'won', 'secret', 'turns', 'shots', 'hurts', 'gains', 'msg', 'say', 'sight', 'near', 'dice', 'luck', 'harm', 'soak', 'ok', 'was', 'talks', ...DOORS.map((d) => d.open), ...THINGS.map((t) => t.got)]) point(id);
for (const { m, h, at, hp } of MONSTERS) { point(m, at); point(h, hp); }

// ---- a turn: steps in order, each sets one point to a formula; {x} is a point as the steps before have left it ----
const set = (id, to) => ({ id, to }), roll = (id) => ({ id, dice: true });
const chance = (id, n) => `((0-{${id}})%${n})`; // 0 … n - 1
const open = (at) => `("${LEVEL}"[${at}]=="." ${DOORS.map((d) => `&& ((${at})!=${d.at} || {${d.open}}==1)`).join(' ')})`;
const ahead = (n) => `{c}+({f})*${n}`;
const inLine = ({ m, h }) => `({${h}}>0 && ({${m}}-{c})%({f})==0 && ({${m}}-{c})/({f})>0 && ({${m}}-{c})/({f})<={sight})`;
const far = ({ m }) => `(({${m}}-{c})/({f}))`;
const beside = ({ m, h }) => `({${h}}>0 && (${[1, -1, W, -W].map((by) => `{${m}}-{c}==${by}`).join(' || ')}))`;
/** How many cells the player sees straight ahead, and how far the first monster there is (9: none). */
const look = () => [
  set('sight', '0'), ...Array.from({ length: art.DEPTH }, (_, i) => set('sight', `({sight}==${i} && ${open(ahead(i + 1))}) ? ${i + 1} : {sight}`)),
  set('near', '9'), ...MONSTERS.map((one) => set('near', `(${inLine(one)} && ${far(one)}<{near}) ? ${far(one)} : {near}`)),
];
const isFirst = (one) => `(${inLine(one)} && ${far(one)}=={near})`;
/** After the player: the first one ahead throws, claws or comes nearer; whoever stands beside claws. */
const monsters = () => [
  ...look(), roll('dice'), roll('luck'), set('harm', '0'),
  ...MONSTERS.map((one) => set('harm', `${beside(one)} ? {harm}+(${chance('dice', 10)}<6 ? (6+${chance('luck', 8)})*${one.hits} : 0) : ((${isFirst(one)} && ${chance('dice', 10)}<4) ? {harm}+(4+${chance('luck', 10)})*${one.hits} : {harm})`)),
  ...MONSTERS.map((one) => set(one.m, `(${isFirst(one)} && {near}>1 && ${chance('dice', 10)}>=4) ? {${one.m}}-({f}) : {${one.m}}`)),
  set('soak', '{armor}<{harm}/2 ? {armor} : {harm}/2'), set('armor', '{armor}-{soak}'), set('health', '({health}-{harm}+{soak})<0 ? 0 : {health}-{harm}+{soak}'),
  set('hurts', '{harm}>0 ? {hurts}+1 : {hurts}'), set('turns', '{turns}+1'),
];
const MSG = { wall: 1, door: 2, locked: 3, medkit: 4, shells: 5, key: 6, vest: 7, orb: 8, hit: 9, air: 10, empty: 11, down: 12, talk: 13, alone: 14, hollow: 15, secret: 16, wait: 17, punch: 18 };
const say = (when, what) => set('msg', `${when} ? ${MSG[what]} : {msg}`);
const GIVES = { medkit: ['health', '({health}+30>100 ? ({health}>100 ? {health} : 100) : {health}+30)'], shells: ['ammo', '{ammo}+6'], key: ['key', '1'], vest: ['armor', '{armor}+40'], orb: ['health', '{health}+100'] };
const take = () => THINGS.flatMap((t) => { const here = `({${t.got}}==0 && {c}==${t.at})`, [what, to] = GIVES[t.look]; return [set(what, `${here} ? ${to} : {${what}}`), say(here, t.look), set('gains', `${here} ? {gains}+1 : {gains}`), set(t.got, `${here} ? 1 : {${t.got}}`)]; });
const step = (by) => [
  set('msg', '0'), set('ok', `(${open(`{c}+(${by})`)}${MONSTERS.map(({ m, h }) => ` && !({${h}}>0 && {${m}}=={c}+(${by}))`).join('')}) ? 1 : 0`), say('{ok}==0', 'wall'),
  set('c', `{c}+(${by})*{ok}`), ...take(), set('won', `{c}==${EXIT} ? 1 : 0`), ...monsters(),
];
const count = () => set('kills', MONSTERS.map(({ h }) => `({${h}}<=0 ? 1 : 0)`).join('+') + '-{talks}');
const ACTIONS = {
  left: ['Turn left', [set('msg', '0'), set('was', '{f}'), set('f', '0-({r})'), set('r', '{was}'), ...monsters()]],
  forward: ['Forward', step('{f}')],
  right: ['Turn right', [set('msg', '0'), set('was', '{f}'), set('f', '{r}'), set('r', '0-({was})'), ...monsters()]],
  back: ['Step back', step('0-({f})')],
  use: ['Open', [set('msg', `${MSG.wait}`), ...DOORS.flatMap((d) => {
    const here = `({${d.open}}==0 && ${ahead(1)}==${d.at})`, can = d.look === 'red' ? `(${here} && {key}==1)` : here;
    return [...(d.look === 'red' ? [say(here, 'locked')] : []), say(can, d.look === 'secret' ? 'secret' : 'door'), ...(d.look === 'secret' ? [set('secret', `${can} ? 1 : {secret}`)] : []), set(d.open, `${can} ? 1 : {${d.open}}`)];
  }), ...monsters()]],
  fire: ['Fire', [
    ...look(), roll('luck'), set('ok', '{ammo}>0 ? 1 : 0'), set('ammo', '{ammo}-{ok}'), set('shots', '{shots}+{ok}'),
    // The shotgun is best close by; without shells there are fists.
    set('ok', `{near}>${art.DEPTH} ? 0 : ({ok}==0 ? ({near}==1 ? 1 : 0) : ({gun}==1 ? ({near}<3 ? 3+${chance('luck', 2)} : 1+${chance('luck', 3)}) : ${chance('luck', 3)}))`),
    set('msg', `{near}>${art.DEPTH} ? ${MSG.air} : ({ok}>0 ? ${MSG.hit} : ${MSG.air})`), set('was', '{kills}'),
    ...MONSTERS.map((one) => set(one.h, `${isFirst(one)} ? {${one.h}}-{ok} : {${one.h}}`)), count(), say('{kills}>{was}', 'down'), ...monsters(),
  ]],
  talk: ['Talk to it', [
    ...look(), set('msg', `{near}>2 ? ${MSG.alone} : ${MSG.talk}`), set('say', '{near}>2 ? {say} : {say}+1'), set('talks', '{near}>2 ? {talks} : {talks}+1'),
    ...MONSTERS.map((one) => set(one.h, `(${isFirst(one)} && {near}<=2) ? 0 : {${one.h}}`)), ...monsters(),
  ]],
};

// ---- the project ----
const custom = (expression) => ({ required: true, requireds: [], orRequired: [], orRequireds: [], id: '', type: 'custom', reqId: expression, reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: false, operator: '1', afterText: '', beforeText: '' });
/** What anybody can set by hand: "HP at most 70", "with the Shotgun". */
const atMost = (id, reqPoints) => ({ ...custom(id), type: 'points', operator: '4', reqPoints, cmpType: 0, more: [], orNum: 1, selNum: 1, selFromOperators: '1' });
const taken = (id, required = true) => ({ ...custom(id), type: 'id', required });
const when = (expression) => [custom(spaced(expression).replace(/\{(\w+)\}/g, '{point:$1}'))];
let scores = 0;
const price = (id, value, more = {}) => ({ idx: `s${scores++}`, id, value, type: '', requireds: [], beforeText: '', afterText: '', showScore: false, ...more });
/** Counted once, when the card is taken: what changes later must not charge an old turn again. */
const once = { isNotRecalculatable: true, isNotRecalculateSelf: true };
/** The parser of formulas reads "5-3" as two numbers and drops the second: a minus needs a space behind it. */
const spaced = (formula) => formula.replaceAll('-', '- ');
const compile = (steps) => steps.map(({ id, to, dice }) => (dice ? price(id, 0, { isRandom: true, minValue: 1, maxValue: 840, ...once }) : price(id, 0, { useExpression: true, expValue: spaced(`{${id}}-(${to})`), ...once })));
const card = (id, title, text, more = {}) => ({ id, title, text, image: '', template: 1, objectWidth: '', isActive: false, multipleUseVariable: 0, requireds: [], scores: [], addons: [], groups: [], objectDesignGroups: [], ...more });
const row = (id, title, titleText, objects, more = {}) => ({ id, title, titleText, image: '', template: 1, objectWidth: 'col-md-4', allowedChoices: 0, currentChoices: 0, requireds: [], isEditModeOn: false, rowJustify: 'center', ...more, objects });

const pictures = new Map();
const picture = (id, make) => { if (!pictures.has(id)) pictures.set(id, { id, name: id, image: make() }); return id; };
const shown = (id, make, expression) => ({ picture: picture(id, make), requireds: Array.isArray(expression) ? expression : expression ? when(expression) : [] });
const cover = (name, list, more = {}) => ({ name, x: 50, y: 50, w: 100, isCover: true, time: 0, pictures: list, ...more });
const place = (dx, dz) => [dz ? `${dz} ahead` : 'beside', dx && `${Math.abs(dx)} to the ${dx < 0 ? 'left' : 'right'}`].filter(Boolean).join(', ');
function view() {
  const layers = [cover('Room', [shown('room', art.room)])], at = (dx, dz) => `{c}+({f})*${dz}+({r})*${dx}`;
  const any = (list, is) => list.map(is).join(' || ');
  for (let dz = art.DEPTH; dz >= 0; dz--) {
    // What stands in a cell is drawn before the walls beside it.
    const wide = dz > 2 ? 2 : dz - 1;
    if (dz) for (let dx = -wide; dx <= wide; dx++) {
      const here = at(dx, dz), sees = (look, expression) => shown(`${look}-${dz}`, () => art.thing(look, dz), expression);
      layers.push({ name: `Who stands ${place(dx, dz)}`, x: 50 + art.shift(dx, dz), y: 50, w: 100, time: 0, pictures: [
        sees('exit', `${here}==${EXIT}`),
        sees('gone', any(MONSTERS, ({ m, h }) => `({${h}}<=0 && ${here}=={${m}})`)),
        ...[...new Set(THINGS.map((t) => t.look))].map((look) => sees(look, any(THINGS.filter((t) => t.look === look), (t) => `({${t.got}}==0 && ${here}==${t.at})`))),
        ...['imp', 'brute'].map((look) => sees(look, any(MONSTERS.filter((one) => one.look === look), ({ m, h }) => `({${h}}>0 && ${here}=={${m}})`))),
      ] });
    }
    for (let side = dz; side >= (dz ? 0 : 1); side--) for (const dx of side ? [side, -side] : [0]) {
      const is = (look, expression) => shown(`${look}-${dz}-${side}`, () => art.wall(look, side, dz), expression);
      layers.push(cover(`Wall ${place(dx, dz)}`, [is('wall', `{word:lvl_map}[${at(dx, dz)}]=="#"`), ...DOORS.map((d) => is(d.look, `{${d.open}}==0 && ${at(dx, dz)}==${d.at}`))], dx < 0 ? { isFlipped: true } : {}));
    }
  }
  // Each time another of two equal pictures: so every shot flashes.
  const blink = (name, id, make, point, time) => cover(name, [0, 1].map((n) => shown(id, make, `{${point}}>0 && {${point}}%2==${n}`)), { enter: 'flash', time });
  layers.push(
    blink('Shot', 'burst', () => art.burst(art.W / 2, 118, 30, 'gold'), 'shots', .25),
    cover('In hand', [shown('pistol', () => art.gun('pistol')), shown('shotgun', () => art.gun('shotgun'), [taken('shotgun')]), shown('wave', () => art.gun('wave'), [taken('talker')])], { y: 100 }),
    blink('Hurt', 'pain', () => art.rim('red'), 'hurts', .7), blink('Found', 'gain', () => art.rim('gold'), 'gains', .5),
    { name: 'Face', x: 8, y: 87, w: 13, time: 0, pictures: [0, 1, 2, 3].map((n) => shown(`face-${n}`, () => art.face(n), n ? [atMost('health', [100, 70, 45, 22][n])] : undefined)) },
  );
  return { height: art.H / art.W * 100, isPixel: true, layers };
}
const LINES = { wall: 'Something is in the way.', door: 'The door goes up with a groan.', locked: 'It wants a red key.', medkit: 'A medkit. The plasters have ducks on them.', shells: 'Six shells!', key: 'The red key!', vest: 'A vest. Somebody has left it, and an arm.', orb: 'A blue orb. You feel twice as alive.', hit: 'A hit!', air: 'You have hit the scenery.', down: 'It falls over and stays there.', alone: 'Nobody is near enough to listen.', secret: 'The wall slides away. A secret!', wait: 'Nothing here to open.',
  talk: null };
const TALKS = ['“Do you even like it here?” The demon thinks about it, and goes to look for another job.', 'You ask about its mother. It has to sit down for a while.', 'You show it pictures of your cat. It is nobody’s enemy now.', '“Have you tried Sundays off?” It has not. It will.', 'You listen. Nobody has ever listened. It leaves in tears.', '“The union meets on Thursdays.” It is gone before you finish.'];
const rules = [], part = (expression, text) => { const id = `if-${rules.length + 1}`; rules.push({ id, requireds: when(expression) }); return `<span data-if="${id}">${text}</span>`; };
const log = part('{msg}==0', 'It is quiet. Too quiet, as they say.') + Object.entries(LINES).filter(([, text]) => text).map(([key, text]) => part(`{msg}==${MSG[key]}`, text)).join('') + TALKS.map((text, i) => part(`{msg}==${MSG.talk} && {say}%${TALKS.length}==${(i + 1) % TALKS.length}`, text)).join('') + part('{harm}>0', ' <b>It hurts you.</b>');

const alive = [taken('enter'), ...when('{health}>0 && {won}==0')];
const act = (id, more = {}) => card(id, ACTIONS[id][0], '', { isSelectableMultiple: true, isMultipleUseVariable: true, isAction: true, numMultipleTimesPluss: 99999, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0, notDeselectedByReq: true, scores: compile(ACTIONS[id][1]), ...more });
const nerve = (value) => price('nerve', value, { beforeText: value < 0 ? 'Gain:' : 'Cost:', afterText: 'nerve', showScore: true });
const again = (id) => card(id, 'Once more', '', { cleanACtivatedOnSelect: true });
const game = {
  version: '2.11.4', isEditModeOnAll: false, backpack: [], groups: [], variables: [], globalRequirements: [], rowDesignGroups: [], objectDesignGroups: [], words: [{ id: 'lvl_map', replaceText: LEVEL }], pointTypes: points, pictures: [], minimizeTemplate: false,
  rows: [
    row('door', 'CYOOM', 'There is a hole in the cellar of the choice factory, and what comes out of it has horns. You have five nerve to spend. Then you go down.', [
      card('shotgun', 'Shotgun', 'Two barrels. Best close by.', { scores: [nerve(3), price('gun', -1)], requireds: [taken('talker', false)] }),
      card('vest', 'Vest', '50 armor: it takes half of every blow.', { scores: [nerve(2), price('armor', -50)] }),
      card('pockets', 'Deep pockets', '10 shells more.', { scores: [nerve(1), price('ammo', -10)], requireds: [taken('talker', false)] }),
      card('flu', 'You have a cold', 'You start with 60 health.', { scores: [nerve(-2), price('health', 40)] }),
      card('talker', 'Pacifist', 'No weapons. You <i>talk</i> to them, from two steps away.', { scores: [nerve(-1), price('peace', -1)], requireds: [taken('shotgun', false), taken('pockets', false)] }),
      card('enter', 'Go down', 'There is no way back.', { selectOnce: true }),
    ], { requireds: [taken('enter', false)] }),
    row('view', '', '', [card('eye', '', log, { scene: null, textRules: rules, isNotSelectable: true })], { objectWidth: 'col-12', requireds: alive, isInfoRow: true, debugTitle: 'The view: one card with a scene' }),
    row('do', '', '', [act('left'), act('forward'), act('right'), act('back'), act('use'), act('fire', { requireds: [taken('talker', false)] }), act('talk', { requireds: [taken('talker')] })], { objectWidth: 'col-4', preserveWidth: true, requireds: alive, debugTitle: 'The buttons: a click is a turn' }),
    row('dead', 'You are dead', 'The demons put your boots on the shelf with the others.', [again('again')], { requireds: [taken('enter'), ...when('{health}<=0')] }),
    row('won', 'You are out', `<span data-if="if-1">Not a single shot. The demons have a football team now.</span><span data-not="if-1">The green light spits you out behind the factory. It is Monday.</span> <span data-if="if-2">You have found the secret, too.</span><span data-not="if-2">There was one secret down there. You have walked past it.</span>`, [again('once-more')], { requireds: when('{won}==1 && {health}>0'), textRules: [{ id: 'if-1', requireds: when('{shots}==0 && {kills}==0') }, { id: 'if-2', requireds: when('{secret}==1') }] }),
  ],
  customCSS: '.row-view-bg, .row-do-bg { max-width:900px; margin-inline:auto !important; } :is(.choice-talk, .choice-fire).choice-disabled { display:none !important; } .row-do.choice h3 { padding:14px 4px; font-size:clamp(15px, 2.4vw, 24px); user-select:none; } .choice-eye p { min-height:3.2em; }',
};
game.rows[1].objects[0].scene = view();
game.pictures = [...pictures.values()];
game.styling = {
  backgroundColor: '#141011', rowTitle: 'Impact, Haettenschweiler, sans-serif', rowTitleColor: '#ff5a3c', rowTitleTextSize: 260, rowTitleAlign: 'center', rowText: 'Georgia, serif', rowTextColor: '#d8ccc0', rowTextTextSize: 110, rowTextAlign: 'center',
  objectTitle: 'Impact, Haettenschweiler, sans-serif', objectTitleColor: '#ffd9a0', objectTitleTextSize: 140, objectTitleAlign: 'center', objectText: 'Georgia, serif', objectTextColor: '#e4d8cc', objectTextTextSize: 100, objectTextAlign: 'center', scoreText: 'Georgia, serif', scoreTextColor: '#ff9a5c', scoreTextSize: 90, scoreTextAlign: 'center',
  objectBgColorIsOn: true, objectBgColor: '#2a1f1e', objectBorderIsOn: true, objectBorderColor: '#5c3c32', objectBorderStyle: 'solid', objectBorderWidth: 2, objectMargin: 6, objectTextPadding: 6, objectImageWidth: 100, objectImageMarginTop: 0, objectImageMarginBottom: 0, rowMargin: 3,
  selBgColorIsOn: true, selFilterBgColorIsOn: true, selFilterBgColor: '#6a2a1c', reqFilterOpacIsOn: true, reqFilterOpac: 40, barBackgroundColor: '#1d1514', barTextColor: '#ffd9a0', barTextSize: 15, barTextFont: 'Impact, sans-serif',
};
const text = JSON.stringify(game);
fs.writeFileSync(process.argv[2] ?? 'project.json', text);
console.log(`${Math.round(text.length / 1024)} KB, ${game.pictures.length} pictures (${Math.round(game.pictures.reduce((sum, one) => sum + one.image.length, 0) / 1024)} KB), ${game.rows[1].objects[0].scene.layers.length} layers, ${points.length} points`);
