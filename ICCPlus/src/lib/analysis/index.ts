// Play the author's game by itself and say what is worth a look. docs/analysis.md
//
//   const project = authorProject();                 // the open game as its author has made it, a copy
//   const stats = await play(project, { runs: 300, onProgress, signal });
//   const hints = findings(stats, project);          // most useful first
//   loadActivated(stats.examples[hints[0].example!].code)   // show it on the page
//   const code = await playOn(project, getSelectedObjectId(), { style: 'random' });   // the rest at random
//   const prices = priceTable(project);              // needs no play
export * from './types';
export { authorProject } from './project';
export { follow, play, playOn } from './play';
export { findings } from './findings';
export { isOnBar, unsurePoints } from './money';
export { priceTable, type PriceTable } from './prices';
