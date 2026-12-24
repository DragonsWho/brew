# Scenes

Pictures in layers: in place of the picture of a card (`choice.scene`), behind a row (`row.scene`), behind the whole page (`app.scene`, no
editor yet). The way of visual novels: a background and somebody on it whose face changes with the choices. Ours, not ICC's: a viewer of
ICC Plus 2 shows the picture of the card instead, so a card may keep one.

| Where | What |
|---|---|
| `core/store/layout/scene.ts` | the shape of the data, which picture of a layer is there now (`shownIn`), weather |
| `core/shared/SceneLayers.svelte`, `SceneLayer.svelte` | drawing and motion, CSS only |
| `ICCPlus/src/lib/store/editor/scenes.ts` | layers and pictures in the editor |
| `ICCPlus/src/lib/creator/lab/ScenePanel.svelte`, `SceneStage.svelte` | the panel (flag `scenes`) and the frame on the page |

- **A layer has one or several pictures**, each with common requirements; the last one whose requirements are met is seen, so the first
  one without any is "otherwise". None met: the layer goes away.
- **How it comes** (`enter`) and **how long that takes** (`time`, seconds, 0 = at once). One picture of a layer always fades into the next.
  `flash` is seen for a moment each time another picture is on: a shot, lightning.
- **Pictures are kept once** in `app.pictures`; layers name them by id. Those no scene shows go when the panel is closed (`dropUnused`).
- All pictures of a layer are in the page from the start and decoded with it (`decoding="sync"`): nothing flickers at the change.
- **How it moves** (`sway`, times as fast `pace`, times as far `reach`): CSS presets, or `own` with steps in `motion`. Steps are read again before
  each use (`core/store/layout/motion.ts`): only what moves, turns, sizes or fades.
- **Drawings** (`store/editor/scene-draw.ts`, `SceneDraw.svelte`): an SVG with motion inside, most often from the author's own AI: copy the task, paste
  the answer. It is kept as a data URL among the other pictures and shown in an `<img>`: nothing in it runs or loads. The ✎ of a picture changes it.
- `isPixel`: sharp pixels, and `lighten.ts` leaves such pictures as they are.
- `choice.isAction` (engine, no switch in the editor yet): every click on a card that can be taken several times is one time more. A button.

## CYOOM

`node tools/examples/cyoom.mjs project.json` writes a small first-person shooter in turns made of cards alone: 44 layers, the pictures are
computed (`cyoom-art.mjs`), a turn is a card whose prices are formulas run one after another. It is an example and a load test. A build
code of it does not bring the game back: dice are rolled anew.
