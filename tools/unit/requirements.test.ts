// @vitest-environment happy-dom
// Characterisation of the requirement engine (core/store/engine/requirements.ts) as it is today,
// so plan 2.3/2.4 rewrites can prove they changed nothing. Pins current behaviour, including the
// oddities listed in docs/known-issues.md #6 – a fix must update the marked expectations on purpose.
import { beforeEach, describe, expect, it } from 'vitest';
import { checkReq, checkRequirements, checkActivated } from '$core/store/engine/requirements';
import { activatedMap, pointTypeMap, choiceMap, rowMap, groupMap, wordMap, globalReqMap, variableMap, app } from '$core/store/state/app.svelte';
import { NUMBER, POINT, GROUP, ROW } from '$core/store/constants';

const base = { requireds: [], orRequired: [], orRequireds: [], more: [], reqId: '', reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: false, afterText: '', beforeText: '', orNum: 1 };
const req = (r: Record<string, unknown>) => ({ ...base, required: true, ...r }) as any;

beforeEach(() => {
    for (const m of [activatedMap, pointTypeMap, choiceMap, rowMap, groupMap, wordMap, globalReqMap, variableMap]) (m as Map<string, unknown>).clear();
    variableMap.set('v', { id: 'v', isTrue: true } as any);
    // gold = 10, gems = 3; choices a (selected), b (not), m (multi, taken 2); rows r1 (2 picked), r2 (1)
    pointTypeMap.set('gold', { id: 'gold', name: 'Gold', startingSum: 10 } as any);
    pointTypeMap.set('gems', { id: 'gems', name: 'Gems', startingSum: 3 } as any);
    choiceMap.set('a', { choice: { id: 'a', isActive: true }, row: {} } as any);
    choiceMap.set('b', { choice: { id: 'b', isActive: false }, row: {} } as any);
    choiceMap.set('m', { choice: { id: 'm', isActive: true, isSelectableMultiple: true, isMultipleUseVariable: true, multipleUseVariable: 2 }, row: {} } as any);
    activatedMap.set('a', { multiple: 0 } as any);
    activatedMap.set('m', { multiple: 2 } as any);
    rowMap.set('r1', { id: 'r1', currentChoices: 2 } as any);
    rowMap.set('r2', { id: 'r2', currentChoices: 1 } as any);
    groupMap.set('g', { id: 'g', name: 'G', elements: ['a', 'b', 'm'] } as any);
    wordMap.set('w', { id: 'w', replaceText: 'elf' } as any);
    (app as any).rows = [rowMap.get('r1'), rowMap.get('r2')];
    (app as any).globalRequirements = [];
    globalReqMap.set('gr', { id: 'gr', name: 'GR', requireds: [req({ type: 'id', reqId: 'a' })] } as any);
});

describe('checkActivated', () => {
    it('plain id = selected; id/ON#n = taken at least n times', () => {
        expect(checkActivated('a')).toBe(true);
        expect(checkActivated('b')).toBe(false);
        expect(checkActivated('m/ON#2')).toBe(true);
        expect(checkActivated('m/ON#3')).toBe(false);
    });
});

describe('checkReq – required (ticked)', () => {
    it('id', () => {
        expect(checkReq(req({ type: 'id', reqId: 'a' }))).toBe(true);
        expect(checkReq(req({ type: 'id', reqId: 'b' }))).toBe(false);
    });
    it('points vs number, all six operators (1 > 2 >= 3 == 4 <= 5 < 6 !=)', () => {
        const r = (operator: string, reqPoints: number) => checkReq(req({ type: 'points', reqId: 'gold', cmpType: NUMBER, operator, reqPoints }));
        expect([r('1', 9), r('1', 10), r('2', 10), r('3', 10), r('4', 10), r('5', 11), r('6', 10)]).toEqual([true, false, true, true, true, true, false]);
    });
    it('points vs another point type, with a "more" term', () => {
        expect(checkReq(req({ type: 'points', reqId: 'gold', cmpType: POINT, reqId1: 'gems', operator: '1' }))).toBe(true);
        expect(checkReq(req({ type: 'points', reqId: 'gold', cmpType: POINT, reqId1: 'gems', operator: '3', more: [{ cmpType: NUMBER, operator: '1', points: 7 }] }))).toBe(true);
    });
    it('choice: multi-select count, else 0/1', () => {
        expect(checkReq(req({ type: 'choice', reqId: 'm', cmpType: NUMBER, operator: '3', reqPoints: 2 }))).toBe(true);
        expect(checkReq(req({ type: 'choice', reqId: 'a', cmpType: NUMBER, operator: '3', reqPoints: 1 }))).toBe(true);
    });
    it('selFromGroups / selFromRows / selFromWhole', () => {
        expect(checkReq(req({ type: 'selFromGroups', selGroups: ['g'], cmpType: NUMBER, operator: '3', reqPoints: 2 }))).toBe(true);
        expect(checkReq(req({ type: 'selFromRows', selRows: ['r1'], cmpType: NUMBER, operator: '3', reqPoints: 2 }))).toBe(true);
        expect(checkReq(req({ type: 'selFromWhole', cmpType: NUMBER, operator: '3', reqPoints: 3 }))).toBe(true);
        expect(checkReq(req({ type: 'selFromRows', selRows: ['r1'], cmpType: ROW, selTargets: ['r2'], operator: '1' }))).toBe(true);
        expect(checkReq(req({ type: 'selFromRows', selRows: ['r2'], cmpType: GROUP, selTargets: ['g'], operator: '5' }))).toBe(true);
    });
    it('or: at least orNum of the list', () => {
        const ors = [req({ type: 'id', reqId: 'a' }), req({ type: 'id', reqId: 'b' })];
        expect(checkReq(req({ type: 'or', orRequireds: ors, orNum: 1 }))).toBe(true);
        expect(checkReq(req({ type: 'or', orRequireds: ors, orNum: 2 }))).toBe(false);
    });
    it('gid and word', () => {
        expect(checkReq(req({ type: 'gid', reqId: 'gr' }))).toBe(true);
        expect(checkReq(req({ type: 'word', reqId: 'w', orRequired: [{ req: 'dwarf' }, { req: 'elf' }] }))).toBe(true);
        expect(checkReq(req({ type: 'word', reqId: 'w', orRequired: [{ req: 'dwarf' }] }))).toBe(false);
    });
});

describe('checkReq – not required (unticked)', () => {
    it('id is negated', () => {
        expect(checkReq(req({ required: false, type: 'id', reqId: 'b' }))).toBe(true);
        expect(checkReq(req({ required: false, type: 'id', reqId: 'a' }))).toBe(false);
    });
    it('or: fewer than len - orNum + 1 hold', () => {
        const ors = [req({ type: 'id', reqId: 'b' }), req({ type: 'id', reqId: 'b' })];
        expect(checkReq(req({ required: false, type: 'or', orRequireds: ors, orNum: 1 }))).toBe(true);
    });
    it('gid is negated', () => {
        expect(checkReq(req({ required: false, type: 'gid', reqId: 'gr' }))).toBe(false);
    });
    it('word is negated (known-issues #6)', () => {
        expect(checkReq(req({ required: false, type: 'word', reqId: 'w', orRequired: [{ req: 'dwarf' }, { req: 'elf' }] }))).toBe(false);
        expect(checkReq(req({ required: false, type: 'word', reqId: 'w', orRequired: [{ req: 'dwarf' }] }))).toBe(true);
    });
    it('or without a list is not met; numeric types have no negation: never met', () => {
        expect(checkReq(req({ required: false, type: 'or', orRequireds: undefined, orNum: 1 }))).toBe(false);
        expect(checkReq(req({ required: false, type: 'points', reqId: 'gold', cmpType: NUMBER, operator: '5', reqPoints: 100 }))).toBe(false);
    });
});

describe('checkRequirements', () => {
    it('all must hold; empty or undefined list holds', () => {
        expect(checkRequirements([req({ type: 'id', reqId: 'a' }), req({ type: 'id', reqId: 'm' })])).toBe(true);
        expect(checkRequirements([req({ type: 'id', reqId: 'a' }), req({ type: 'id', reqId: 'b' })])).toBe(false);
        expect(checkRequirements([])).toBe(true);
        expect(checkRequirements(undefined as any)).toBe(true);
    });
});

describe('checkReq – custom formula (@antv/expr)', () => {
    const c = (reqId: string) => checkReq(req({ type: 'custom', reqId }));
    it('substitutes {point:} {choice:} {row:} {word:} {variable:} {req:}', () => {
        expect(c('{point:gold} + {point:gems} === 13')).toBe(true);
        expect(c('{choice:m} === 2 && {choice:a} === 1 && {choice:b} === 0')).toBe(true);
        expect(c('{row:r1} > {row:r2}')).toBe(true);
        expect(c('{word:w} === "elf"')).toBe(true);
        expect(c('{variable:v} === 1')).toBe(true);
        expect(c('{req:gr} === 1')).toBe(true);
    });
    it('unknown ids become 0; a broken formula is false, not an error', () => {
        expect(c('{point:nope} === 0')).toBe(true);
        expect(c('{point:gold} >')).toBe(false);
        expect(c('')).toBe(false);
    });
    it('== and != work like === and !== (known-issues #8), quoted text stays as written', () => {
        expect(['{point:gold} == 10', '{point:gold} === 10', '{point:gold}==9', '{point:gold} != 9', '{point:gold} !== 10', '{point:gold} >= 10', '{word:w} != "dwarf"'].map(c))
            .toEqual([true, true, false, true, false, true, true]);
        wordMap.set('w', { id: 'w', replaceText: 'a "b" == c' } as any);
        expect(c('{word:w} == {word:w}')).toBe(true);
        expect(c('{word:w} == "x"')).toBe(false);
    });
});

describe('lab req-sentence', async () => {
    const { reqSentence } = await import('../../ICCPlus/src/lib/creator/lab/req-sentence');
    it('names things', () => {
        expect(reqSentence(req({ type: 'points', reqId: 'gold', cmpType: NUMBER, operator: '2', reqPoints: 10 }))).toBe('“Gold” at least 10');
    });
});

it('a global requirement that needs itself is not met, and does not hang', () => {
    globalReqMap.set('g', { id: 'g', requireds: [req({ type: 'gid', reqId: 'h' })] } as any);
    globalReqMap.set('h', { id: 'h', requireds: [req({ type: 'custom', reqId: '{req:g} == 1' })] } as any);
    expect(checkRequirements([req({ type: 'gid', reqId: 'g' })])).toBe(false);
});
