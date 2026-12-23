// Takes builds in the open game, away from the page. docs/analysis.md
//
//   const [one] = await follow(authorProject(), [[{ id: 'elf', uses: 1 }]]);   // what can be had of a build, and what not
//   const [two] = await reload(authorProject(), ['elf,bow/ON#2']);     // the build of a player
export * from './types';
export { authorProject } from './project';
export { follow, reload } from './play';
export { isOnBar } from './money';
