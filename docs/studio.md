# Studio lab

Open the editor with `?lab=studio` for a fresh Studio preview. Use `?lab` for the last
combination saved with the Lab buttons. Original turns off every experiment. A production
build without the lab query ignores the preferences.

## What to try

1. Open Creator and try the sample. Preview it, take the forest path, then download JSON.
   The example uses ordinary rows and choices. A blank row never adds sample text.
2. Edit the row. Change Allowed Choices, add a third choice, then open Advanced on just
   that choice. Lab → Show advanced settings reveals row fields, choice fields and uncommon
   functions across the project. Special row types keep their full controls.
3. Search Features for “sound”. Find a choice function by searching its label even when
   the common filter is on. Switch between Original and Studio without reloading.
4. Compare a long project using the outline and the full Row list. Alternate Menu keeps
   the existing top toolbar instead of the new sidebar.

## Design decisions

- Keep the classic sequence of add, list, features, design and save. Labels remove the
  need to hover. The outline uses debug titles first so authors can distinguish similar
  rows without changing player-facing text.
- Start with one decision the author can test immediately. A sample is opt-in because
  importing a project and starting from scratch should both leave the author's data alone.
- Put advanced controls next to their object. Frequency guides the existing Functions
  filter, not removal. Keep enabled functions discoverable and retain hidden values.
- Download JSON uses the same serializer as Save to Disk. Browser slots stay in Save / Load.
  A future cafe account integration should distinguish private drafts from publishing,
  show the saved revision and handle conflicting edits before replacing a draft.

## Local regression test

Run the editor locally, then run
`DIFFTEST_CHROME=/usr/bin/chromium node tools/difftest/studio.mjs http://localhost:8192/`.
The test uses a fresh browser context and a generated example. It needs no catalog data.
