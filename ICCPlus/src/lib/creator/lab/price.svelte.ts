// The price that is being changed on its card (PriceEditor.svelte).
import type { Choice, Score } from '$core/store/types';

type Open = { score: Score; choice: Choice; at: HTMLElement };
export const price = $state<{ open: Open | undefined; fresh: Score | undefined }>({ open: undefined, fresh: undefined });

/** Random, calculated and conditional scores have more to them than a number: they are changed in the form. */
export const isSimple = (score: Score) => !score.isRandom && !score.useExpression;
