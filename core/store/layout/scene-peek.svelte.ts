// The editor shows one picture of a layer, whatever its requirements say (creator/lab/ScenePanel.svelte).
import type { Layer } from './scene';

export const peek = $state<{ layer?: Layer; n: number }>({ n: 0 });
