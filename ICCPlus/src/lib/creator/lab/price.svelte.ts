// What is open next to the cards and the point bar: a price (PriceEditor.svelte), a point type (PointEditor.svelte).
import type { Choice, PointType, Score } from '$core/store/types';

type Open = { score: Score; choice: Choice; at: HTMLElement };
export const price = $state<{ open: Open | undefined; fresh: Score | undefined; lastPoint: string | undefined }>({ open: undefined, fresh: undefined, lastPoint: undefined });

/** Random and calculated scores have more to them than a number: they are changed in the form. */
export const isSimple = (score: Score) => !score.isRandom && !score.useExpression;

/** `at`: where it was opened; a point in the pocket is gone from the page by then. */
export const pointEdit = $state<{ open: { point: PointType; at: DOMRect; isNew?: boolean } | undefined; advanced: PointType | undefined }>({ open: undefined, advanced: undefined });
