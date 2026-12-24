// What can be put on cards from the palette besides prices: the switches and groups most games use (of 146 real games 67 % have
// cards that can be taken several times, 53 % cards that are only a text, 47 % groups).
import { t } from './words.svelte';
import { app, groupMap, tmpActivatedMap } from '$core/store/state/app.svelte';
import { generateId } from '$core/store/text/labels';
import type { Choice, Group } from '$core/store/types';
import { joinGroup, leaveGroup } from './objects';

export type Stamp = { kind: 'many' } | { kind: 'info' } | { kind: 'group'; id: string };
export const has = (stamp: Stamp, choice: Choice) => stamp.kind === 'many' ? !!choice.isSelectableMultiple : stamp.kind === 'info' ? !!choice.isNotSelectable : !!choice.groups?.includes(stamp.id);
/** A selected choice counts by the rules it was selected with. */
export const canStamp = (stamp: Stamp, choice: Choice) => stamp.kind === 'group' || !choice.isActive;
export const nameOf = (stamp: Stamp) => stamp.kind === 'many' ? t('Several times') : stamp.kind === 'info' ? t('Only a text') : groupMap.get(stamp.id)?.name || stamp.id;

const COUNTER = ['isMultipleUseVariable', 'multipleScoreId', 'hideMultipleCounter', 'numMultipleTimesMinus', 'numMultipleTimesPluss', 'allowSelectByClick', 'useSlider', 'hideCounter', 'showMulInAddon'];
/** Puts it on the card or takes it off. */
export function toggle(stamp: Stamp, choice: Choice) {
    const isOn = has(stamp, choice);
    if (!canStamp(stamp, choice)) return;
    if (stamp.kind === 'group') {
        if (isOn) leaveGroup(choice, 'groups', choice.groups.indexOf(stamp.id));
        else joinGroup(choice, 'groups', stamp.id);
    } else if (stamp.kind === 'info') {
        if (isOn) delete choice.isNotSelectable;
        else choice.isNotSelectable = true;
    } else if (isOn) {
        for (const key of ['isSelectableMultiple', ...COUNTER]) delete choice[key];
        choice.initMultipleTimesMinus = 0;
        for (const score of choice.scores ?? []) {
            delete score.multiplyByTimes;
            delete score.displayMulScore;
        }
    } else {
        Object.assign(choice, { isSelectableMultiple: true, numMultipleTimesMinus: 0, numMultipleTimesPluss: app.defaultChoiceMaxNum, initMultipleTimesMinus: 0, isMultipleUseVariable: true });
        delete choice.isAutoActive;
        tmpActivatedMap.delete(choice.id);
    }
}
export function addGroup(name: string): Group {
    const id = generateId(0, 4, 'group');
    app.groups.push({ id, name, elements: [], rowElements: [] });
    groupMap.set(id, app.groups[app.groups.length - 1]);
    return app.groups[app.groups.length - 1];
}
