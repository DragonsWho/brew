// @vitest-environment happy-dom
// The shelf: what goes there stays in the game, what comes from there is a copy; one price in each kind of points.
import { beforeEach, expect, it, vi } from 'vitest';
import { app, choiceMap, groupMap, makeDefaultApp, pointTypeMap, rowMap, wordMap } from '$core/store/state/app.svelte';
import type { Choice } from '$core/store/types';
import { buildDemo } from '$lib/creator/lab/demo';
import { removeChoice, resetScores } from '$lib/store/editor/objects';
import { nameIds } from '$lib/store/editor/readable-ids';
import { askFor } from '$lib/store/editor/requirements';
import { cardThing, giveRules, givePrices, isForeign, packed, priceThing, putCard, putRow, readThing, rowThing, rulesThing, shelve, takeOff, thingsOn } from '$lib/store/editor/shelf.svelte';

vi.mock('$lib/store/editor/fonts', () => ({ useFonts: () => {} })); // no net here
function newGame() {
    for (const map of [choiceMap, pointTypeMap, rowMap, wordMap, groupMap]) map.clear();
    Object.assign(app, makeDefaultApp());
    delete app.editorShelf;
}
beforeEach(() => { newGame(); buildDemo(); });
const cards = () => app.rows.flatMap((row) => row.objects);
const priced = () => cards().find((card) => card.scores?.length)!;
const sent = (thing: Parameters<typeof packed>[0]) => ({ ...readThing(JSON.stringify(packed(thing)))!, home: 'another' });

it('keeps a thing once, the last on top, and the card stays in the game', () => {
    const count = cards().length, [a, b] = cards();
    for (const card of [a, b, a]) shelve(cardThing(card), false);
    expect(thingsOn(false).map(({ of }) => of)).toEqual([a.id, b.id]);
    expect(cards().length).toBe(count);
    takeOff(thingsOn(false)[0]);
    expect(thingsOn(false).map(({ of }) => of)).toEqual([b.id]);
});

it('a copy has an id of its own; a card that was cut out comes back as the one it was', () => {
    const row = app.rows.find(({ objects }) => objects.length > 1)!, [card] = row.objects, thing = cardThing(card);
    const copy = putCard(thing, row, 1);
    expect(copy.id).not.toBe(card.id);
    expect(row.objects.map(({ index }) => index)).toEqual(row.objects.map((_, i) => i));
    removeChoice(row, 0);
    expect(putCard(thing, row, 0).id).toBe(thing.of);
    expect(choiceMap.get(thing.of!)!.choice === row.objects[0]).toBe(true);
});

it('another game gets the points with a card, and no requirement it cannot have', () => {
    const card = priced();
    card.requireds.push({ ...rulesThing([]).data, id: '', type: 'id', reqId: cards().at(-1)!.id, required: true, requireds: [], orRequireds: [] });
    const [one, section, price] = [cardThing(card), rowThing(app.rows[0]), priceThing(card.scores)].map(sent), names = app.pointTypes.map(({ name }) => name);
    newGame();
    expect(isForeign(one)).toBe(true);
    putRow(section, 0);
    const it = putCard(one, app.rows[0]), other = app.rows[0].objects[0];
    expect(it.requireds).toEqual([]);
    expect(names).toContain(pointTypeMap.get(it.scores[0].id)!.name);
    expect(givePrices(price, it).length).toBe(it.scores.length);
    expect(other.id).not.toBe(it.id);
});

it('a price goes where there is none in its points; a taken card pays it at once', () => {
    const card = priced(), row = app.rows[0], to = putCard(cardThing(row.objects[0]), row), point = pointTypeMap.get(card.scores[0].id)!;
    to.scores = [];
    to.isActive = true;
    const before = point.startingSum, thing = priceThing([card.scores[0]]);
    expect(givePrices(thing, to)).toEqual([]);
    expect(to.scores).toMatchObject([{ id: point.id, value: card.scores[0].value, isActive: true }]);
    expect(to.scores[0].idx).not.toBe(card.scores[0].idx);
    expect(point.startingSum).toBe(before - card.scores[0].value);
    expect(givePrices(thing, to)).toEqual([to.scores[0]]);
    expect(to.scores.length).toBe(1);
    resetScores(to.scores);
});

it('requirements are added once; a card asks for another one in three ways', () => {
    const [a, b, c, d] = cards().filter((card) => !card.requireds.length);
    for (const id of [b.id, b.id]) askFor(a, 'needs', id);
    expect(a.requireds.length).toBe(1);
    for (const id of [c.id, d.id, d.id]) askFor(a, 'any', id);
    expect(a.requireds[1].orRequireds!.map(({ reqId }) => reqId)).toEqual([c.id, d.id]);
    askFor(b, 'not', c.id);
    expect([b, c].map((card) => card.requireds.at(-1)!.required)).toEqual([false, false]);
    const thing = rulesThing(a.requireds);
    expect([giveRules(thing, d as Choice), giveRules(thing, d as Choice)]).toEqual([2, 0]);
    expect(giveRules(thing, b as Choice)).toBe(1); // not itself
});

it('follows a card that gets a readable id', () => {
    app.editorReadableIds = true;
    const row = app.rows[0], card = putCard(cardThing(row.objects[0]), row);
    card.title = 'A new name';
    shelve(cardThing(card), false);
    nameIds();
    expect(card.id).toBe('a-new-name');
    expect(thingsOn(false)[0].of).toBe('a-new-name');
});

it('reads nothing that is no thing', () => {
    for (const text of ['', '{', '{}', 'null', '{"kind":"card"}', '{"kind":"rules","data":{}}', '{"kind":"row","data":{"title":"x"}}']) expect(readThing(text), text).toBeUndefined();
});
