// What an author should look at, said from the plays (Stats) and from the project itself. A false alarm costs more than a silence:
// each kind asks for much, and what a story does on purpose (hidden helpers, one variant shown of many) is left out.
import { choiceName, rowName } from '$lib/store/editor/labels';
import { isOnBar, itemsOf, priceOf } from './money';
import { median, priceTable } from './prices';
import type { CardStats, Finding, PointStats, Stats } from './types';

type Obj = Record<string, any>;
/** Fewer plays say nothing. */
const LEAST = 30;
const MOST = 12, MOST_OF_A_KIND = 3;

export function findings(all: Stats, project: any): Finding[] {
    if (all.runs < LEAST) return [];
    const out: Finding[] = [];
    const rows = new Map<string, Obj>((project.rows ?? []).map((row: Obj) => [row.id, row])), order = [...rows.keys()];
    const items = new Map<string, Obj>(), homes = new Map<string, Obj>();
    for (const { item, row } of itemsOf(project)) { items.set(item.id, item); homes.set(item.id, row); }
    const stats = { ...all, cards: all.cards.filter(({ id }) => items.has(id)) }; // ids the loading had to make are not known here
    const points = new Map<string, Obj>((project.pointTypes ?? []).map((point: Obj) => [point.id, point]));
    const played = new Map(stats.points.map((point) => [point.id, point]));
    const card = (id: string) => `“${short(choiceName(items.get(id) as any))}”`, row = (id: string) => `“${short(rowName(rows.get(id) as any))}”`;
    const pointName = (id: string) => (points.get(id)?.name || points.get(id)?.beforeText || points.get(id)?.afterText || 'points').replace(/<[^>]*>/g, '').replace(/[\s:]+$/, '').trim() || 'points';
    const isTold = (id: string) => { const point = points.get(id); return !!point && isOnBar(point) && !!(point.name || point.beforeText || point.afterText); };
    const list = (ids: string[], name: (id: string) => string) => ids.length < 4 ? ids.map(name).join(', ') : `${ids.slice(0, 3).map(name).join(', ')} and ${ids.length - 3} more`;
    const share = (n: number, of: number) => of ? n / of : 0;
    const prices = priceTable(project, stats);
    const guarded = new Set<string>(JSON.stringify([project.rows, project.globalRequirements], (key, value) => (typeof value === 'string' && value.startsWith('data:') ? '' : value)).match(/(?<="type":"point[^{}]*"reqId":")[^"]*/g)); // points a requirement looks at
    let text: string | undefined; // of the whole project, see isAsked

    // What the project itself says of its points.
    const mostOf = new Map<string, number>(); // all a player could ever have
    const isMoved = new Set<string>(); // by something else than plain scores: nothing can be said of the most
    for (const point of prices.points) mostOf.set(point.id, point.start + point.gives);
    for (const { item } of itemsOf(project)) {
        for (const score of item.scores ?? []) {
            if (Number.isNaN(priceOf(score)) || score.requireds?.length || (item.isSelectableMultiple && priceOf(score) < 0)) isMoved.add(score.id);
        }
        for (const key of ['pointTypeToMultiply', 'pointTypeToDivide', 'pointTypeToSet']) for (const id of item[key] ?? []) isMoved.add(id);
        if (item.multipleScoreId) isMoved.add(item.multipleScoreId);
        if (item.discountOther) for (const point of prices.points) isMoved.add(point.id);
    }
    for (const row of rows.values()) {
        if (row.pointTypeRandom) isMoved.add(row.pointTypeRandom);
        // Cards that only others take can give points too.
        for (const card of row.objects ?? []) if (card.isNotSelectable) for (const score of card.scores ?? []) if (!(priceOf(score) >= 0)) isMoved.add(score.id);
    }

    const taken = new Map(stats.cards.map((one) => [one.id, one.taken]));

    unpaid();
    unreached();
    const loose: string[] = [], still: string[] = [];
    for (const point of stats.points) if (isTold(point.id)) money(point);
    if (loose.length) out.push({ kind: 'no-floor', weight: 20, ids: loose, text: `${list(loose, (id) => `“${short(pointName(id))}”`)} can go below zero: a player may spend more than there is.`, why: 'If that is not meant, take away “Can go below zero” in the settings of the points.' });
    if (still.length) out.push({ kind: 'unused-points', weight: 30, ids: still, text: `${list(still, (id) => `“${short(pointName(id))}”`)} on the point bar never ${still.length > 1 ? 'change' : 'changes'}.`, why: 'No card gives or takes these points, and no rule asks for them.' });
    prices.cards.filter((one) => one.isOutlier && played.get(one.point)?.isMoney && isTold(one.point)).forEach(priceTag);
    freeCards();
    const barren: Record<'dear' | 'closed', { id: string; part: number; example?: number; why: string }[]> = { dear: [], closed: [] };
    for (const one of stats.rows) sections(one);
    for (const [kind, found] of Object.entries(barren)) {
        if (!found.length) continue;
        found.sort((a, b) => b.part - a.part);
        const isDear = kind === 'dear', who = found.at(-1)!.part === 1 ? 'Nobody' : 'Hardly anybody', example = found.find((one) => one.example !== undefined)?.example;
        out.push({
            kind: 'skipped-row', weight: (isDear ? 52 : 56) + Math.min(6, found.length), ids: found.map(({ id }) => id), example,
            text: `${who} can take anything in ${list(found.map(({ id }) => id), row)}${isDear ? ': the points are gone by then' : ''}.`,
            why: `${found.find(({ why }) => why)?.why ?? ''}${isDear ? 'No card there could be paid by nine of ten players who came to it.' : 'The players see the section all the same. A requirement on the section itself would hide it.'}`,
        });
    }
    rare();
    closers();
    clearing();
    for (const one of stats.cards) if (one.clicks >= LEAST / 2 && one.dead >= one.clicks * .95 && !isButton(items.get(one.id)!)) out.push({
        kind: 'dead-click', weight: 80, ids: [one.id], text: `Clicking ${card(one.id)} does nothing, although its rules are met and it can be paid.`, why: `${one.dead} of ${one.clicks} clicks changed nothing. Often the card forbids itself, or a card it takes away brings itself back.`,
    });

    // The most useful first; a game with the same trouble in ten places gets it told three times.
    const seen = new Map<string, number>();
    return out.sort((a, b) => b.weight - a.weight).filter(({ kind }) => {
        seen.set(kind, (seen.get(kind) ?? 0) + 1);
        return seen.get(kind)! <= MOST_OF_A_KIND;
    }).slice(0, MOST);

    /** Cards whose rules are met and whose price nobody has. One hint for each point type. */
    function unpaid() {
        const groups = new Map<string, CardStats[]>();
        for (const one of stats.cards) {
            if (!one.short || one.open || one.given || one.dear < LEAST || !isTold(one.short.point) || one.short.price <= 0) continue;
            if (one.short.price <= mostOf.get(one.short.point)! && (isToken(one.short.point) || one.short.left >= one.short.price)) continue;
            const key = one.short.point;
            groups.set(key, [...groups.get(key) ?? [], one]);
        }
        for (const cards of groups.values()) {
            const [{ short: worst }] = cards, { point } = worst!, most = mostOf.get(point)!, name = pointName(point);
            const never = isMoved.has(point) ? [] : cards.filter((one) => one.short!.price > most);
            const some = never.length ? never : cards, { price, left } = some.reduce((a, b) => (b.short!.price < a.short!.price ? b : a)).short!, isCertain = never.length > 0;
            const ids = some.map(({ id }) => id), which = list(ids, card), costs = some.length > 1 ? `the cheapest of them costs ${number(price)}` : `it costs ${number(price)}`;
            out.push({
                kind: 'unpaid', weight: (isCertain ? 92 : 62) - (points.get(point)!.belowZeroNotAllowed ? 0 : 15) + Math.min(6, some.length), ids: [...ids, point], example: some[0].example,
                text: isCertain ? `Nobody can ever pay for ${which}: ${costs} ${name}, and a player who takes everything that gives ${name} has ${number(most)}.`
                    : `Nobody could pay for ${which}: ${costs} ${name}, players have ${number(left)} left by then.${points.get(point)!.belowZeroNotAllowed ? '' : ' (The game would let them go below zero.)'}`,
                why: isCertain ? 'The start and all cards that give these points were added up.' : `None of the players who were allowed to take ${some.length > 1 ? 'them' : 'it'} had enough, not even those who save or who buy the most expensive cards first.`,
            });
        }
    }

    /** Cards that ask for more points than there are, or for two things that never come together. */
    function unreached() {
        for (const one of stats.cards) {
            if (one.open || one.given || one.taken || one.dear || one.there < LEAST) continue;
            const item = items.get(one.id)!;
            const wall = (item.requireds ?? []).find((req: Obj) => req.type === 'points' && req.required && !req.requireds?.length && !req.more?.length && !req.cmpType && ['1', '2', '3'].includes(req.operator)
                && points.has(req.reqId) && !isMoved.has(req.reqId) && Number(req.reqPoints) < Math.max(100, mostOf.get(req.reqId)! * 10) /* more is a way to hide a card */ && mostOf.get(req.reqId)! < Number(req.reqPoints) + (req.operator === '1' ? .001 : 0));
            if (!wall) { together(one, item); continue; }
            const name = pointName(wall.reqId);
            out.push({
                kind: 'unreached', weight: 88, ids: [one.id, wall.reqId], example: one.example,
                text: `Nobody can ever take ${card(one.id)}: it needs ${wall.operator === '1' ? 'more than ' : ''}${number(Number(wall.reqPoints))} ${name}, and all cards together give only ${number(mostOf.get(wall.reqId)!)}.`,
                why: 'The start and all cards that give these points were added up.',
            });
        }
    }

    /** Cards no player came to, though some had what they ask for. Said once: a large game has many corners. */
    function rare() {
        const told = new Set(out.flatMap(({ ids }) => ids)), found: { one: CardStats; why: string }[] = [];
        for (const one of stats.cards) {
            if (one.open || one.given || one.taken || one.dear || one.there < stats.runs * .6 || told.has(one.id) || told.has(one.row) || isNothing(items.get(one.id)!)) continue;
            const [first] = one.by;
            if (!first || first.how !== 'needs' || first.n < one.there * .9) continue;
            const had = taken.get(first.id);
            if (had) found.push({ one, why: `${card(one.id)} needs ${card(first.id)}, which ${percent(had, stats.runs)} of the players had${one.by.length > 1 ? ', and more' : ''}.` });
            else if (points.has(first.id) && isTold(first.id)) found.push({ one, why: `${card(one.id)} asks for ${pointName(first.id)}: players have ${number(played.get(first.id)!.end.left.median)} in the end.` });
        }
        if (found.length) out.push({ kind: 'unreached', weight: 44, ids: found.map(({ one }) => one.id), example: found.find(({ one }) => one.example !== undefined)?.one.example, text: `None of ${stats.runs} players could take ${list(found.map(({ one }) => one.id), card)}.`, why: found[0].why });
    }

    /** It needs two cards many players have, and nobody ever had both. */
    function together(one: CardStats, item: Obj) {
        if (one.there < 100) return;
        const needed: string[] = (item.requireds ?? []).filter((req: Obj) => req.type === 'id' && req.required && !req.requireds?.length).map((req: Obj) => req.reqId.split('/ON#')[0]);
        if (needed.length < 2 || needed.some((id) => (taken.get(id) ?? 0) < stats.runs * .1)) return;
        // By chance alone somebody would have had them all.
        if (needed.reduce((n, id) => n * share(taken.get(id)!, stats.runs), one.there) < 6) return;
        out.push({ kind: 'never-together', weight: 70 - needed.length, ids: [one.id, ...needed], example: one.example, text: `Nobody could take ${card(one.id)}: it needs ${list(needed, card)} together.`, why: `${needed.slice(0, 3).map((id) => `${card(id)} was taken by ${percent(taken.get(id)!, stats.runs)}`).join(', ')} of ${stats.runs} players, never all by one.` });
    }

    function money(point: PointStats) {
        const table = prices.points.find(({ id }) => id === point.id)!, name = pointName(point.id), asking = table.rows.filter((one) => one.count), gold = `“${short(name)}”`;
        if (point.untouched === stats.runs) {
            // With conditions or by an effect: somebody might still get it.
            if (!table.givers && !table.takers && !isMoved.has(point.id) && !isAsked(point.id)) still.push(point.id);
            return;
        }
        if (!point.isMoney || table.takers < 5) return;
        const { spender = 0, drawbacks = 0, dear = 0 } = point.end.styles, typical = median(asking.flatMap((one) => Array(one.count).fill(one.median))), kept = Math.min(spender, drawbacks, dear);
        // Players that buy whatever they can.
        if (!isMoved.has(point.id) && point.start > 0 && table.costs <= point.start) {
            out.push({ kind: 'never-short', weight: 72, ids: [point.id], text: `${gold} is never short: everything that costs it costs ${number(table.costs)} together, and a player begins with ${number(point.start)}.`, why: 'Nobody has to choose between two cards because of these points.' });
        } else if (kept >= typical * 2 && kept >= point.start * .3 && point.short < stats.runs * .15 && point.spent.median > 0) {
            out.push({
                kind: 'never-short', weight: 60, ids: [point.id], text: `${gold} is hardly ever short: players who buy all they can still have about ${number(kept)} in the end, and a typical card costs ${number(typical)}.`,
                why: `${percent(stats.runs - point.short, stats.runs)} of the players never met a card they could not pay.${table.gives > point.start ? ` They begin with ${number(point.start)}, and ${table.givers} cards give ${number(table.gives)} more.` : ''}`,
            });
        }
        // Gone although the player holds back. Points for one or two cards ("pick your race: 1") are meant to go at once.
        if (point.start >= typical * 4 && asking.length >= 5) {
            const at = point.sections.findIndex(({ styles, n }) => n >= stats.runs * .5 && Math.max(styles.random ?? Infinity, styles.theme ?? Infinity, styles.dear ?? Infinity) < typical && (styles.saver ?? Infinity) < point.start / 2);
            if (at >= 0) {
                const { row: here, styles } = point.sections[at], later = asking.filter((one) => order.indexOf(one.row) > order.indexOf(here));
                if (later.length >= asking.length / 2 && later.length >= 3) out.push({
                    kind: 'gone-early', weight: 55, ids: [point.id, here, ...later.map((one) => one.row)], example: point.example,
                    text: `After ${row(here)} most players cannot pay for a typical card any more (${number(typical)} ${name}), and ${later.length} more sections ask for it.`, why: `Players who take cards at random have ${number(styles.random!)} left there, those who save ${number(styles.saver!)}.`,
                });
            }
        }
        if (point.start > 0 && table.givers >= 4 && point.most >= point.start * 2 && !isToken(point.id)) out.push({
            kind: 'free-lunch', weight: 32, ids: [point.id], text: `Players begin with ${number(point.start)} ${gold}, and one of them got ${number(point.most)} more on the way.`, why: `${table.givers} cards give ${name}. Who takes many of them can pay for nearly everything, who takes none for little: look at your prices with both in mind.`,
        });
        if (point.start > 0 && !points.get(point.id)!.belowZeroNotAllowed && asking.length >= 2 && table.costs > point.start && !guarded.has(point.id)) loose.push(point.id);
    }

    function priceTag({ id, row: home, point, price, isOutlier }: (typeof prices.cards)[number]) {
        const others = prices.cards.filter((one) => one.row === home && one.point === point && one.id !== id && one.price > 0).map((one) => one.price), name = pointName(point);
        const isDear = isOutlier === 'dear', next = isDear ? Math.max(...others) : Math.min(...others);
        out.push({ kind: 'price', weight: isDear ? 38 : 34, ids: [id, point], text: `${card(id)} costs ${number(price)} ${name}; of the other ${others.length} in ${row(home)} the ${isDear ? 'most expensive' : 'cheapest'} costs ${number(next)}.`, why: 'If that is meant, all is well; a digit too many looks the same.' });
    }

    /** One card without a price where all others have one. */
    function freeCards() {
        for (const home of rows.values()) {
            const own = (home.objects ?? []).filter((item: Obj) => items.has(item.id) && !item.isNotSelectable && homes.get(item.id) === home);
            const free = own.filter((item: Obj) => !(item.scores ?? []).length && !(item.requireds ?? []).length && !item.isSelectableMultiple && !item.activateOtherChoice && !item.addons?.some((addon: Obj) => addon.isSelectable && addon.scores?.length));
            if (own.length < 8 || free.length !== 1 || isNothing(free[0]) || home.allowedChoices === 1 || order.indexOf(home.id) < 0) continue;
            const asked = prices.cards.filter((one) => one.row === home.id && one.price > 0 && isTold(one.point) && played.get(one.point)?.isMoney);
            if (asked.length < own.length - 1) continue;
            out.push({ kind: 'free-card', weight: 28, ids: [free[0].id], text: `${card(free[0].id)} is the only card without a price in ${row(home.id)}.`, why: `The other ${own.length - 1} cost between ${number(Math.min(...asked.map((one) => one.price)))} and ${number(Math.max(...asked.map((one) => one.price)))} ${pointName(asked[0].point)}.` });
        }
    }

    function sections({ id, there, shut, single, most, none }: Stats['rows'][number]) {
        const cards = stats.cards.filter((one) => one.row === id && !one.parent), home = rows.get(id), limit = Number(home?.allowedChoices) || 0;
        // A row without a word of its own is not seen when its cards are hidden.
        if (!home || there < LEAST || cards.length < 3 || home.isButtonRow || ![home.title, home.titleText].some((html) => `${html ?? ''}`.replace(/<[^>]*>|&nbsp;|\s/g, ''))) return;
        const dear = cards.reduce((sum, one) => sum + (one.short && isTold(one.short.point) && !isToken(one.short.point) ? one.dear : 0), 0), closed = cards.reduce((sum, one) => sum + one.closed, 0), isDear = dear > closed;
        if (!isDear && closed < cards.reduce((sum, one) => sum + one.dear, 0)) return; // spent tokens
        if (shut >= there * .9) {
            const wanted = new Map<string, number>();
            if (!isDear) for (const { by } of cards) for (const { id, how } of by) if (how === 'needs' && items.has(id)) wanted.set(id, (wanted.get(id) ?? 0) + 1);
            const [most] = [...wanted].sort((a, b) => b[1] - a[1]), lacking = most && most[1] >= cards.length / 2 && taken.has(most[0]) ? [most[0], taken.get(most[0])!] as const : undefined;
            barren[isDear ? 'dear' : 'closed'].push({ id, part: share(shut, there), example: cards.find((one) => one.example !== undefined)?.example, why: lacking ? `Most cards of ${row(id)} need ${card(lacking[0])}, which ${percent(lacking[1], stats.runs)} of the players have. ` : '' });
        } else if (single >= there * .9) {
            const only = cards.filter((one) => one.open >= one.there * .9);
            if (only.length === 1 && cards.every((one) => one === only[0] || one.open <= one.there * .05)) out.push({ kind: 'no-choice', weight: 45, ids: [id, only[0].id], text: `${row(id)} offers ${cards.length} cards, but only ${card(only[0].id)} can be taken.`, why: `The others were closed for at least 95 of 100 players.` });
        } else if (limit >= 2 && limit <= 10 && cards.length > limit && most < limit && none < there * .5 && there >= 100 && dear < there * .2) {
            out.push({ kind: 'row-limit', weight: 44, ids: [id], text: `${row(id)} allows ${limit} cards, but nobody could take more than ${most}.`, why: `${cards.length} cards stand there, and their rules shut each other out.` });
        }
    }

    /** A card that shuts a large part of the game. */
    function closers() {
        const shut = new Map<string, string[]>();
        for (const one of stats.cards) for (const { id, how, n } of one.by) if (how === 'against' && items.has(id) && homes.get(id)!.id !== one.row && n >= LEAST / 10) shut.set(id, [...shut.get(id) ?? [], one.id]);
        const size = stats.cards.length;
        for (const [id, ids] of shut) if (ids.length >= 15 && ids.length >= size * .4) {
            out.push({ kind: 'closer', weight: 35, ids: [id], text: `Who takes ${card(id)} cannot take ${ids.length} other cards, ${percent(ids.length, size)} of the game.`, why: 'Each of them has a rule against it.' });
        }
    }

    /** "Clears everything when taken" takes the card itself away too: what it gives is lost, what needs it never opens. */
    function clearing() {
        const lost: string[] = [], shut = new Set<string>();
        for (const [id, item] of items) {
            if (!item.cleanACtivatedOnSelect || item.notDeselectedByClean || item.isNotSelectable) continue;
            const needing = [...items.values(), ...rows.values()].filter((one) => (one.requireds ?? []).some((req: Obj) => req.type === 'id' && req.required && req.reqId === id));
            if (!needing.length && !(item.scores ?? []).some((score: Obj) => priceOf(score))) continue;
            lost.push(id);
            for (const one of needing) shut.add(one.id);
        }
        if (lost.length) out.push({
            kind: 'dead-click', weight: 84, ids: [...lost, ...shut], text: `${list(lost, card)} never ${lost.length > 1 ? 'stay' : 'stays'} taken: a click clears everything, the card itself too.`,
            why: `“Clear All Selected Choices” runs after the card has been taken. ${shut.size ? `${shut.size === 1 ? 'What needs it' : `${shut.size} cards and sections that need it`} can never open.` : 'The points it moves are put back.'}`,
        });
    }

    /** Points for one or two cards ("one deity", "a free level") are a rule in the shape of a price: that they are gone says nothing. */
    function isToken(id: string) {
        const { start, gained } = played.get(id)!, asked = prices.cards.filter((one) => one.point === id && one.price > 0).map((one) => one.price);
        return start + gained.median < median(asked) * 3;
    }

    /** Something looks at the points: a requirement, a formula, a text. */
    function isAsked(id: string) {
        text ??= JSON.stringify([project.rows, project.globalRequirements, project.backpack], (key, value) => (typeof value === 'string' && value.startsWith('data:') ? '' : value));
        return text.includes(JSON.stringify(id)) || text.includes(`:${id}}`);
    }
}
/** "None", "Normal": free on purpose. Without a name it is a gap in the grid. */
const isNothing = (item: Obj) => { const name = `${item.title ?? ''}`.replace(/<[^>]*>|&nbsp;/g, '').trim(); return !name || /\b(no|none|nothing|normal|default|average|human|skip|standard|basic|free|random|custom)\b/i.test(name); };
/** Takes itself back at once: scrolls, plays a sound, changes something else. */
const isButton = (item: Obj) => `${item.deactivateThisChoice ?? ''}`.split(',').some((id) => id.split('/ON#')[0] === item.id) || item.scrollToRow || item.duplicateRow;
const short = (name: string) => (name.length > 60 ? `${name.slice(0, 57).trimEnd()}…` : name);
const number = (value: number) => String(Math.round(value * 100) / 100);
const percent = (n: number, of: number) => `${Math.round((100 * n) / of)} %`;
