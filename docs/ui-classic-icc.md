# Classic ICC editor UI (reference for the 2.11 redesign)

How the classic Interactive CYOA Creator editor is laid out, so cafeicc can look familiar to
authors who learned on it. Compare with our map: `docs/map-ui.md`, `docs/map-ui-fields.md`,
usage: `docs/feature-usage.md`, `docs/feature-adoption.md`.

## Credits, sources, license

- **Interactive CYOA Creator** (ICC 1.x) by **MeanDelay** – Vue 2 + Vuetify 2 + Vuex. Its unminified
  source was never published on GitHub as far as we could find; only built bundles circulate.
- **ICC Plus 1.x** by **wahaha303** ("[Mod] Interactive CYOA Creator Plus – Created by MeanDelay /
  Modified by Wahaha303") – a mod of the MeanDelay bundle that kept its look. Built files only:
  <https://github.com/wahaha303/ICCPlus> (MIT per the GitHub API), tags `v.1.4.0-realease` …
  `v.1.5.2-release`, then the 2.x Svelte line (<https://github.com/wahaha303/ICC-Plus-Svelte>, MIT).
- Not the classic: <https://github.com/intcyoacreator/intcyoacreator.github.io> ("Interactive CYOA
  Creator 2", Vue 3/Vuetify 3/Tauri, AGPL-3.0) is an unfinished successor with only 18 components
  (Creator, Viewer, Sheet, Section, ChoiceList, PagesList, PointsBar, SaveLoad…), not the editor
  authors know. Not used below.

**Source used:** ICC Plus `v.1.4.0-realease`, file `js/app.d3103a3b.js` (1.7 MB, the Vue render
functions are compiled but label strings survive). References below are **byte offsets in that file**
(`@12k` = around byte 12 000). The 1.4 UI is MeanDelay's UI plus a few switches; where a 1.x Plus
addition is visible it is marked *(Plus 1.x)*. The changelog inside the bundle (@1580k–1631k) dates
the MeanDelay features (2020–2021) and the Plus ones (2024).

## 1. App layout

- One page. The project is rendered as in the viewer; every row has a **wrench** that toggles it
  between *Preview* and *Edit Row* (@25k "mdi-wrench", "Preview", "Edit Row"). Editing is **inline**:
  the row and all its choices turn into form cards in place.
- **Left navigation drawer** (Vuetify `v-list`, icon + text label, @12k–15k and the item array @1551k).
  Order:
  1. "Return To Menu" (`mdi-chevron-left`) – back to the start screen
  2. "Create New Row" (`mdi-file-plus`)
  3. "Open Row List" (`mdi-format-list-bulleted`)
  4. "Open Features" (`mdi-tools`)
  5. "Modify Design" (`mdi-fountain-pen`)
  6. "Save/Load Project" (`mdi-floppy`)
  7. "Configure Global Settings" (`mdi-cog`) *(Plus 1.x: auto-save, check before delete, dark mode)*
  8. "Clean Selected Choices" (`mdi-select-off`)
  9. "See ID/Title List" (`mdi-clipboard-list`)
  10. "Use Alternate Menu" (`mdi-menu`) – switches to a compact top bar with "De-select Choices",
      "New Row" (@16k–17k)
- **Labels are visible text**, not tooltip-only icons (contrast: 2.11 toolbar is icon + tooltip).
- **Dialogs:** a single `currentComponent` string selects one modal at a time
  (`appPoints`, `appDesign`, `appRowDesign`, `appFilter`, `appText`, `appBackground`, `appLoad`,
  `appStats`, `appGroups`, `appVariables`, `appWords`, `appDefaults`, `appTemplates`, `appSymbols`,
  `appIdSearch`, `appBackpack`, `appImageUpload`, `appRequirement`, `appButtonSettings`,
  `ObjectSettings`, …) – the same pattern 2.x kept as `currentDialog`.

### Row in edit mode (@25k–45k)
Toolbar buttons with text: "Preview"/"Edit Row", "Delete Row", "Clone Row", "Move Row Up",
"Move Row Down", "Create New Object", "Open Button Settings"; icon row: "List of objects",
"Create Requirement", "Open Row Settings" (@665k). Inline fields in order: switches
"Button?", "Non-activatable?", "Selected Choices?", "Half of the screen?"; "Template";
"Row Title"; "Debug Title"; "Allowed Choices"; "Objects Per Row"; "Choices Justify"; "Row Id";
"Row Text"; then checkboxes "Deselects choices when Row lack requirements?", "Choices will all be
'Template Top' and Row Width", "Remove the text of the choices.", "Show the title of the row in the
choice." Row image: "Change Image" opens the image dialog.

### Choice ("Object") card in edit mode (@46k–120k), inline
Buttons: "Change Image", "Move Left", "Delete Object", "Object Settings", "Clone Object",
"Move Right"; fields "Object Title", "Object Text", "Object Id", "Object Width" (choices per row);
then "Create Score", "Create Addon", "Create Requirement", "Add To Group" (@72k–74k) which add
sub-cards inside the same card (score: point type + value + "Show Score?" @76k; group: "Group Id"
@81k). Then one expansion panel **"Functions:"** (@82k) with three sub-panels:
- "Expand 'Manage This choice' Functions" (@83k): "The choice can be selected multiple times",
  "Press this to use a simple variable instead of a Point-type?", "Number where the minus/pluss will
  stop working", "Selecting this choice will be impossible", "Once this choice is selected, it cannot
  be canceled." *(Plus)*, "Multiply Points when activated", "Divide Points when activated".
- "Expand 'Manage Other choice' Functions" (@94k): "Selecting this choice will de-select all other
  choices", "Forces another choice active" (+ "at random" *(Plus)*), "Will make another choice
  unselected", "Discount other choices" *(Plus: groups, low limit)*.
- "Expand Miscellaneous Functions" (@103k): duplicate a row *(Plus)*, scroll to row *(Plus)*,
  change background *(Plus)*, background music (YouTube id) *(Plus)*, "Word will be changed to
  something else at select.", "Player can set word…" *(Plus)*, "Player can upload a picture…",
  "Adds or takes away a rows Allowed Choices.", backpack visibility switches *(Plus)*.

"Object Settings" opens the `ObjectSettings` dialog (@280k): "Copy this choice into…", "Use private
styling?" and the private versions of Manage Filter / Text / Choices Image / Background / Choice Design.

### Addon (@142k): "Addon Title", "Addon Text" (+ image). No functions of its own in classic.

### Requirements dialog (`appRequirement`, @162k–174k)
Sections: "Choice Requirements" ("Add selected Choice requirement", "Add non-selected Choice
requirement"); "Point Requirements" (operators "= Equal to", "+ More than", "- Less than",
"+= More or equal", "-= Less or equal"); "Point Comparison Requirements"; "'One of these'
Requirements"; "'X of these is selected' Requirement" *(Plus)*; "'One of these is not selected'
Requirement"; "'Selected X or more From' Requirements" (From Groups / From Rows / From Entire Rows
*(Plus)*); "Close". Score fields: "Text Before", "Text After", "Show Requirement" (@144k, @206k).

### Row Settings dialog (@595k–617k)
"Sort The Choices In The Row" ("Sort By…", "Sort"), "Copy Choices Into Another Row" ("Copy",
"Copy and delete"), "Group Membership" ("All choices In Row Is Members Of This Group"),
"Manage Row Image Design", "Manage Row Design", "Row Design Settings", private styling.

### Button settings (@638k–649k)
"Button Text", "Point Type Sum Addon", "Number of random choices that will be selected",
"Random or Variable?", "Button will add a sum to a Point-type", "Button Min"/"Random Max",
"Uniform or Weighted?", "Only Unselected choices?", "Toggleable?".

### Image dialog (@178k–186k)
"Uploaded Image or External URL", "External Image URL", "Tooltip That Shows When Hovering over it",
"Make This The Image", tabs "Cropper" / "Compress" ("Width/Height Aspect", "Image Scale",
"Image Quality", "Compressing will remove transparency from images.").

### Features menu (`Open Features`, @842k–848k), order
"Manage Points", "Manage Variables", "Manage Groups", "Manage Backpack and choice import",
"Manage Defaults", "Style Templates", "Words", "Symbols and Image Compression", "Id / Name list",
"Manage Design Groups" *(Plus)*. Point Types (@850k–866k): "Create new Point Type"; per type
"The Pointype Id", "The Pointtype Name", "Starting Sum", "Id Needed To Show", "Text Before Number",
"Text After Number", switches "not allowed to go under 0", "not shown in Point-Bar", "+/- in front",
"has a Icon" + image placement. Defaults (@1007k): Row / Choice / Addon / Requirement / Points text
and "change Ids to titles". Templates (@901k): "Fall", "Book", "Bone", "Dark", "Hello 2021",
"Black and Gold", "Rainbow", "Seeing Greens".

### Design menu (`Modify Design`, @825k, "Hover over the buttons to see what they do.")
"Manage Text Design" (Row Title / Row Text / Choice Title / Choice Text / Addon Title / Addon Text /
Score and Requirement Text: font, size, alignment), "Manage Filter Design" (selected / missing
requirement: blur, brightness, … "Hide The Choice Completely"), "Manage Choices Image Design",
"Manage Row Image Design", "Manage Background Design", "Manage Choice Design" ("Advanced Design?",
margin, padding, border, shadow, gradients, border image *(Plus)*), "Manage Row Design",
"Point Bar", "Backpack Design", "Multi Choice Design". Each opens one dialog; each design dialog
starts with a one-line plain-English explanation (e.g. "Here you can change the margin, padding,
borders, and drop-shadow on choices.").

### Save/Load (@777k–786k)
"Load/Save Project" dialog: "Load Project" ("Select your project"), "Local Storage", "Save Project",
"Download Finished Project with separate images" *(Plus)*, "Project Stats" (Character / Choices /
Images / Rows count, biggest/smallest picture, "Time Guesstimate"), "Downloadable Version and Project
Stats". Export to a playable site = download the Viewer and put `project.json` next to it (help
text @1632k, "How do I show off my CYOA?").

## 2. Newcomer workflow in classic (counted from the layout above)

| Step | Classic |
|---|---|
| Create row | drawer "Create New Row" – 1 click; the new row opens already in edit mode |
| Add choice | "Create New Object" on the row – 1 click |
| Text | type into "Object Title"/"Object Text" in the card – 0 dialogs |
| Image | "Change Image" → image dialog → upload → "Make This The Image" – 1 dialog |
| Points | drawer "Open Features" → "Manage Points" → "Create new Point Type" (2 dialogs, once); then "Create Score" in the card – 1 click, inline |
| Requirement | "Create Requirement" in the card → requirement dialog – 1 dialog |
| Preview | row "Preview" (wrench) – 1 click; whole page is already the viewer |
| Export | "Save/Load Project" → "Save Project" – 1 dialog; publishing = Viewer + project.json |

Everything a newcomer needs is reachable by a **text-labelled** button either in the drawer or on
the card; the help page (@1632k–1648k) answers "What is a requirement…", "What is a Pointtype…",
"What is an Addon?", "What does the three switches on a row do?".

## 3. Classic → 2.11 (ours), where things are now

| Classic | 2.11 (`docs/map-ui.md`) |
|---|---|
| Drawer with text labels | left toolbar, icon-only + tooltip (same order mostly) – **labels lost** |
| Create New Row / Row List / Features / Design / Save-Load | same place, same names |
| Configure Global Settings, Clean Selected, ID/Title List | same place; plus Search Choice, theme toggle |
| Use Alternate Menu | gone |
| Row edit: inline, text buttons | inline `EditRow`, icon toolbar; Button settings and Row settings (cog) same idea |
| Choice card: title/text/id/width + Create Score/Addon/Requirement/Group | inline `EditObject`, same buttons as icons; accordion panels Scores / Addons / Requirements / Groups / Design Groups |
| Functions: 3 sub-panels (This / Other / Misc) | **4** sub-panels (This Choice / Other Choices / Effects / Miscellaneous), 139 choice fields, 46 never used |
| Addon = title + text + image | `EditAddon` with its own scores/requirements/full Functions (120 fields, 103 unused) – **buried complexity** |
| Requirements in a dialog by type | inline `EditRequired` → recursive `EditInnerReq` (and/or trees) |
| Object Settings = copy + private design | `AppObjectSettings` (cog) – same, plus per-dialog on/off switches |
| Features menu (10 items) | Features menu + Global Requirements, Sound Effects; Points/Variables/Groups/Words/Design Groups go through a category list (`AppCategories`) – one more level |
| Design menu (~11 dialogs) | 12 dialogs, addon design/addon image added; row/choice/addon near-duplicates |
| Load/Save + Project Stats | `AppSaveLoad` + Project Stats + **Viewer config** (`AppViewerConfig`, 2.9) |
| Help/FAQ page + changelog in app | not in editor UI |

### 2.x additions by real use (`docs/feature-adoption.md`, 144 2.x games)
- Widely used: addons per row (`addon.addonWidth` 52%), viewer tab title (37%), "Will Be Automatically
  Selected" (17%), "Not Recalculated by This Choice" (17%), addon "Hide unless this choice is selected"
  (16%), selectable addons (13%), "Does Not Count as a Selected Choice in This Row" (13%), loading
  screen colours (11–13%).
- Niche (< 10%): score expressions, replace/hide score text, keep choices per row on small screens,
  hide unmet/unselected addons, build form, defaults for requirements.
- Never used: 149 behaviour fields, most of the addon Functions block, sound effects; 43 fields used
  by a single game.

## 4. Ten layout differences that matter most

1. Classic drawer shows **text labels**; 2.11 is icon + tooltip only.
2. Classic choice card is **short**: 4 fields + 4 "Create …" buttons + one collapsed "Functions:"
   panel; 2.11 card has five accordions and a four-way Functions block.
3. Classic addons are plain text blocks; 2.11 addons carry a full choice-like editor.
4. Classic requirements are one dialog with named sections ("Point Requirements", "'One of these'
   Requirements"…); 2.11 edits a nested requirement tree inline.
5. Classic dialogs open with a one-sentence explanation ("Here you can change…"); 2.11 mostly not.
6. Classic Features is a flat list of 10 buttons; 2.11 adds a category level and more items.
7. Classic has an in-app Help/FAQ written for newcomers; 2.11 has none in the editor.
8. Classic has "Use Alternate Menu" (top bar); 2.11 has one toolbar layout.
9. Classic uses "Object" in the UI for choices ("Create New Object", "Object Title"); 2.x says "Choice".
   For familiarity keep "Choice" but the button order of the classic card.
10. 2.11 adds Viewer config, search, theme toggle, sound effects, design groups and global
    requirements to the top level – useful, but they push the classic core further from first sight.

## 5. Not found

- MeanDelay's original unminified Vue source (component file names, line numbers): not on GitHub
  (searched the API for "interactive cyoa creator", "meandelay"); offsets in the ICC Plus 1.4 bundle
  are the best pointers.
- The start ("Menu") screen contents: in the bundle it is image tiles without text labels, not
  extracted.
- Pure MeanDelay 1.x (before Plus) as a separate bundle: not fetched; the *(Plus)* marks come from
  the in-app changelog, not from a diff.
