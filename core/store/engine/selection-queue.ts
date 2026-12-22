import { type PendingForcedSelection, type PendingForcedDeselect, type ChoiceOptions, type ActivatedMap, type Choice, type SelectableAddon } from '../types';
import { choiceMap, tmpActivatedMap } from '../state/app.svelte';
import { rt } from '../state/runtime';
import { snackbarVariables } from '../state/ui.svelte';
import { delay } from '../util/async';
import { deselectQue, selectObject, selectedOneMore } from './select';

const pendingForcedSelectionMap = new Map<string, Map<string, PendingForcedSelection[]>>();
const pendingForcedDeselectMap = new Map<string, Map<string, PendingForcedDeselect[]>>();
const pendingDeselectMap = new Map<string, AbortController>();
let isProcessingTempChoices = false;
let selectionMutationDepth = 0;
let tempActivationPending = false;
let tempActivationOptions: ChoiceOptions | undefined;
export function registerPendingDeselect(id: string): AbortController {
    const controller = new AbortController();
    pendingDeselectMap.set(id, controller);
    return controller;
}
export function cancelPendingDeselect(id: string): boolean {
    const controller = pendingDeselectMap.get(id);

    if (typeof controller === 'undefined') return false;

    pendingDeselectMap.delete(id);
    controller.abort();

    return true;
}
export function releasePendingDeselect(id: string, controller: AbortController) {
    if (pendingDeselectMap.get(id) === controller) pendingDeselectMap.delete(id);
}
export function registerPendingForcedDeselect(ownerId: string, targetId: string, requested?: number): PendingForcedDeselect {
    let targetMap = pendingForcedDeselectMap.get(ownerId);

    if (typeof targetMap === 'undefined') {
        targetMap = new Map();
        pendingForcedDeselectMap.set(ownerId, targetMap);
    }

    let tasks = targetMap.get(targetId);

    if (typeof tasks === 'undefined') {
        tasks = [];
        targetMap.set(targetId, tasks);
    }

    const pending: PendingForcedDeselect = { controller: new AbortController(), completed: 0, task: Promise.resolve(), requested, selectionCompleted: 0 };

    tasks.push(pending);

    return pending;
}
export function releasePendingForcedDeselect(ownerId: string, targetId: string, pending: PendingForcedDeselect) {
    const targetMap = pendingForcedDeselectMap.get(ownerId);
    if (typeof targetMap === 'undefined') return;

    const tasks = targetMap.get(targetId);
    if (typeof tasks === 'undefined') return;

    const index = tasks.indexOf(pending);

    if (index !== -1) {
        tasks.splice(index, 1);
    }

    if (tasks.length === 0) {
        targetMap.delete(targetId);
    }

    if (targetMap.size === 0) {
        pendingForcedDeselectMap.delete(ownerId);
    }
}
export async function cancelPendingForcedDeselect(ownerId: string, targetId: string): Promise<number | undefined> {
    const targetMap = pendingForcedDeselectMap.get(ownerId);
    if (typeof targetMap === 'undefined') return undefined;

    const tasks = targetMap.get(targetId);
    if (typeof tasks === 'undefined' || tasks.length === 0) return undefined;

    const pendingTasks = [...tasks];

    for (const pending of pendingTasks) {
        pending.controller.abort();
    }

    await Promise.all(pendingTasks.map(pending => pending.task.catch(() => {})));

    return pendingTasks.reduce((total, pending) => {
        if (typeof pending.requested === 'number') {
            const selectionCompleted = pending.selectionCompleted ?? pending.requested;
            const restoreSteps = pending.requested - selectionCompleted + pending.completed;

            return total + Math.max(0, restoreSteps);
        }

        return total + pending.completed;
    }, 0);
}
export function registerPendingForcedSelection(ownerId: string, targetId: string): PendingForcedSelection {
    let targetMap = pendingForcedSelectionMap.get(ownerId);

    if (typeof targetMap === 'undefined') {
        targetMap = new Map();
        pendingForcedSelectionMap.set(ownerId, targetMap);
    }

    let tasks = targetMap.get(targetId);

    if (typeof tasks === 'undefined') {
        tasks = [];
        targetMap.set(targetId, tasks);
    }

    const pending: PendingForcedSelection = {
        controller: new AbortController(),
        completed: 0,
        task: Promise.resolve()
    };

    tasks.push(pending);

    return pending;
}
export function releasePendingForcedSelection(ownerId: string, targetId: string, pending: PendingForcedSelection) {
    const targetMap = pendingForcedSelectionMap.get(ownerId);
    if (typeof targetMap === 'undefined') return;

    const tasks = targetMap.get(targetId);
    if (typeof tasks === 'undefined') return;

    const index = tasks.indexOf(pending);

    if (index !== -1) {
        tasks.splice(index, 1);
    }

    if (tasks.length === 0) {
        targetMap.delete(targetId);
    }

    if (targetMap.size === 0) {
        pendingForcedSelectionMap.delete(ownerId);
    }
}
export async function cancelPendingForcedSelection(ownerId: string, targetId: string ): Promise<number | undefined> {
    const targetMap = pendingForcedSelectionMap.get(ownerId);
    if (typeof targetMap === 'undefined') return undefined;

    const tasks = targetMap.get(targetId);
    if (typeof tasks === 'undefined' || tasks.length === 0) {
        return undefined;
    }

    const pendingTasks = [...tasks];

    for (const pending of pendingTasks) {
        pending.controller.abort();
    }

    await Promise.all(pendingTasks.map(pending => pending.task.catch(() => {})));

    return pendingTasks.reduce((total, pending) => total + pending.completed, 0);
}
export function runDetachedChoiceTask(task: Promise<void>, action: string, id: string) {
    void task.catch(err => {
        console.error(`Failed to ${action} forced choice: ${id}`, err);
    });
}
function isSameTempActivationRequest(aMap1: ActivatedMap, aMap2: ActivatedMap): boolean {
    const keys = Object.keys(aMap1) as (keyof ActivatedMap)[];

    if (keys.length !== Object.keys(aMap2).length) {
        return false;
    }

    return keys.every(key => aMap1[key] === aMap2[key]);
}
// Choices that select each other without end would hang the tab. The biggest chain seen in real games is 272 selections.
const MAX_CHAIN = 10_000;
let chain = 0;
/** Counts a selection; true when too many came one after another without a pause. */
export function isEndless() {
    if (chain === 0) setTimeout(() => { chain = 0; }, 0);
    if (++chain <= MAX_CHAIN) return false;
    if (chain === MAX_CHAIN + 1) {
        snackbarVariables.labelText = 'Stopped: some choices keep selecting each other.';
        snackbarVariables.isOpen = true;
    }
    return true;
}
export function beginSelectionMutation() {
    selectionMutationDepth += 1;
}
export async function waitForSelectionDelay(ms: number, signal?: AbortSignal): Promise<void> {
    const hasMutation = selectionMutationDepth > 0;
    if (hasMutation) selectionMutationDepth -= 1;

    try {
        await delayProc(ms, signal);
    } finally {
        if (hasMutation) {
            selectionMutationDepth += 1;
        }
    }
}
export async function endSelectionMutation(options: ChoiceOptions) {
    selectionMutationDepth -= 1;

    if (selectionMutationDepth < 0) {
        selectionMutationDepth = 0;
        throw new Error('Invalid selection mutation depth.');
    }

    if (selectionMutationDepth === 0 && tempActivationPending && !isProcessingTempChoices && !rt.isActivating) {
        const nextOptions = tempActivationOptions ?? options;

        tempActivationPending = false;
        tempActivationOptions = undefined;

        await activateTempChoices(nextOptions);
    }
}
export async function activateTempChoices(options: ChoiceOptions) {
    if (isProcessingTempChoices) {
        if (!options.fromTemp) {
            tempActivationPending = true;
            tempActivationOptions = options;
        }

        return;
    }

    if (selectionMutationDepth > 0 || rt.isActivating) {
        tempActivationPending = true;
        tempActivationOptions = options;
        return;
    }

    isProcessingTempChoices = true;
    tempActivationPending = false;
    tempActivationOptions = undefined;

    const processed = new Map<string, { entry: ActivatedMap, snapshot: ActivatedMap }>();
    const maxAttempts = Math.max(100, choiceMap.size * 4);
    let attempts = 0;
    let currentOptions = options;

    try {
        while (true) {
            if (tempActivationPending) {
                currentOptions = tempActivationOptions ?? currentOptions;

                tempActivationPending = false;
                tempActivationOptions = undefined;

                processed.clear();
            }

            let nextEntry: [string, ActivatedMap] | undefined;

            for (const entry of tmpActivatedMap) {
                const id = entry[0];
                const val = entry[1];

                if (deselectQue.has(id)) continue;

                const previous = processed.get(id);

                if (previous && previous.entry === val && isSameTempActivationRequest(previous.snapshot, val)) continue;

                nextEntry = entry;
                break;
            }

            if (typeof nextEntry === 'undefined') {
                if (tempActivationPending) continue;
                break;
            }

            const [id, val] = nextEntry;

            processed.set(id, { entry: val, snapshot: {...val}});

            attempts += 1;

            if (attempts > maxAttempts) {
                console.warn('Temporary activation limit exceeded.', {attempts, pending: tmpActivatedMap.size});
                break;
            }

            const cMap = choiceMap.get(id);
            if (typeof cMap === 'undefined') continue;

            const aRow = cMap.row;
            const aChoice = cMap.choice;

            const multiple = val.multiple;
            const isAllowDeselect = val.isAllowDeselect;

            const newOption: ChoiceOptions = { ...currentOptions, linkedObjects: [...currentOptions.linkedObjects], isForced: true, isAllowDeselect, fromTemp: true };

            if (multiple === 0) {
                if (!aChoice.isActive) {
                    await selectObject(aChoice, aRow, newOption);
                }
            } else {
                const num = Number.isFinite(multiple) ? Math.max(0, Math.trunc(multiple)) : 0;

                for (let i = 0; i < num; i++) {
                    const before = aChoice.multipleUseVariable;

                    await selectedOneMore(aChoice, aRow, newOption);

                    if (Object.is(aChoice.multipleUseVariable, before)) break;
                }
            }
        }
    } finally {
        isProcessingTempChoices = false;
    }
}
function delayProc(ms: number, signal?: AbortSignal) {
    const globalSignal = rt.delayAbortController.signal;

    if (!signal) return delay(ms, globalSignal);

    const controller = new AbortController();
    const abort = () => controller.abort();

    globalSignal.addEventListener('abort', abort, { once: true });
    signal.addEventListener('abort', abort, { once: true });

    if (globalSignal.aborted || signal.aborted) controller.abort();

    return delay(ms, controller.signal).finally(() => {
        globalSignal.removeEventListener('abort', abort);
        signal.removeEventListener('abort', abort);
    });
}
export function cancelDelayProc() {
    rt.delayAbortController.abort();
    rt.delayAbortController = new AbortController();
}
export function addTempActivationRequest(id: string, multiple: number, isAllowDeselect?: boolean) {
    const tmpAct = tmpActivatedMap.get(id);

    if (typeof tmpAct !== 'undefined' && typeof tmpAct.activatedFrom !== 'undefined') {
        tmpAct.multiple += multiple;
        tmpAct.activatedFrom += 1;

        return;
    }

    const newValue: ActivatedMap = { multiple, activatedFrom: 1 };

    if (typeof isAllowDeselect === 'boolean') {
        newValue.isAllowDeselect = isAllowDeselect;
    }

    tmpActivatedMap.set(id, newValue);
}
export function applyForcedActivation(localChoice: Choice | SelectableAddon, options: ChoiceOptions) {
    if (options.isForced && !options.isAllowDeselect && !options.fromAddon) {
        localChoice.forcedActivated = true;

        if (!options.isLinked && !localChoice.isAutoActive && !options.fromTemp) {
            if (typeof localChoice.activatedFrom === 'undefined') localChoice.activatedFrom = 0;
            localChoice.activatedFrom += 1;
        }
    }
}
