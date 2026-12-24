// Texts of the UI lab: one entry per flag. what = the change, why = the reason (data behind it).
// Group = where in the editor. startOff = not included by the "All new" preset (disputed ideas).
export type LabNote = {
    id: string;
    group: string;
    title: string;
    what: string;
    why: string;
    startOff?: boolean;
    /** A proposal: off until the author of Brew decides, switched in ?lab=next. */
    isNext?: boolean;
};

export const NOTES: LabNote[] = [
    {
        id: 'inline-settings', group: 'Row editor', title: 'Inline row settings',
        what: 'Use one Row settings button to expand advanced fields, sorting, copying, grouping and private styling.',
        why: 'Stay in the row while adjusting its layout and behaviour.',
    },
    {
        id: 'floating-tools', group: 'Row editor', title: 'Floating insert tools',
        what: 'Click or drag a tool to insert a row or choice. Use the six-dot handle to move a card. Escape cancels. Apply copied requirements from the clipboard.',
        why: 'Reach any insertion point without permanent gaps between rows.',
    },
    {
        id: 'compact-rules', group: 'Row editor', title: 'Compact requirement fields',
        what: 'In the folding list, put related fields side by side and keep actions in the summary.',
        why: 'Read comparisons in one line while keeping the full editor available.',
    },
    {
        id: 'row-width', group: 'Row editor', title: 'Comfortable row width',
        what: 'Center the editor header and form at up to 1280 px. Choice cards and player rows keep their own widths.',
        why: 'Shorter lines are easier to follow on a wide monitor.',
    },
    {
        id: 'row-conditions', group: 'Row editor', title: 'Fold row requirements',
        what: 'The count opens the list. The adjacent plus creates a requirement. Open individual summaries to edit them.',
        why: 'Review a rule without scrolling through every input in the row.',
    },
    {
        id: 'in-place-text', group: 'Choice card', title: 'Write on the card',
        what: 'Double-click the title or the text of a card and type, the row stays as the player sees it. Enter goes from the title to the text, Ctrl+B / I / U format, Esc ends. One click selects the card as before; the wrench opens the full form.',
        why: 'Fixing one word in a long row should not turn the page into a form.',
    },
    {
        id: 'quick-prices', group: 'Choice card', title: 'Prices to drag onto cards',
        what: 'Drag the tag from the palette, or the points themselves from the point bar, onto a card and type the amount: -4 takes, +4 gives. Double-click a price on a card to change the amount or the points. Random and calculated scores open the form.',
        why: 'Nine games in ten use points, and most prices are just a number.',
    },
    {
        id: 'new-page', group: 'Workspace', title: 'A new game starts as a page, not as a form',
        what: 'New project: pick a look, then a page with a title, a text and three cards, all empty and ready to be written on. The round + under a row adds a card. Titles and texts of rows are written in place too.',
        why: 'The first thing a newcomer saw was a form with nine controls and a paragraph of explanations that had to be deleted.',
    },
    {
        id: 'demo-game', group: 'Workspace', title: 'The demo is a cheat sheet',
        what: 'Try the demo is one page of small cards without pictures: prices, only one, requirements, a row that waits, effects, text and parts, what was taken. Each card says what it does and does it; the line under a heading says where that is set. Examples in the menu opens it in a new tab: the copy button of a row there, Clipboard here; points and words come along.',
        why: 'The old demo was one row of two cards. How a thing is made is seen fastest in a game that has it.',
    },
    {
        id: 'stamps', group: 'Choice card', title: 'Mark cards from the toolbar',
        what: 'Mark cards on the toolbar: Several times, Only a text, and your groups. Drag one onto a card, or click it and then click cards one after another; the cards that have it are marked, a second click takes it off. In paint mode a ready look can be dragged onto one card or row.',
        why: 'Counted in 146 real games: 67 % have cards taken several times, 53 % cards that are only a text, 47 % groups with 18 800 cards in them, each put there through a form.',
    },
    {
        id: 'scroll-map', group: 'Workspace', title: 'The scroll bar shows the rows',
        what: 'Instead of the scroll bar: colored pieces, one for every row and as long as the row, under an ordinary thumb.',
        why: 'A game has dozens of rows of very different length; the plain bar says nothing about where they are.',
    },
    {
        id: 'picture-edges', group: 'Look', title: 'Pictures: drag the edges',
        what: 'Point at the picture of a row or a card: its edges can be dragged. Above or below the text this is its width, beside the text the share between the two. Point at a heading: its own width. Ctrl+Z takes it back.',
        why: 'A picture of a row takes the whole width by default, or exactly half beside the text; both can be changed, but only by a number in the design menu.',
    },
    {
        id: 'picture-frame', group: 'Look', title: 'Pictures: fit in a frame, on the page',
        what: 'Fit over a picture (or a double click on it, or its lower edge) opens it in its frame at its place: drag it, make it larger, turn it, choose the shape – 1:1, 4:3… – for one card or for all of the row.',
        why: 'The cropper of the image dialog shows the cut in a window of its own, one picture at a time, and the page only afterwards.',
    },
    {
        id: 'picture-drop', group: 'Look', title: 'Pictures: drop a file on the page',
        what: 'Drag a picture from a folder onto a card or a heading, or copy one anywhere, point at the card and press Ctrl+V. If most pictures of the row have one shape, the new one gets it.',
        why: 'A picture took four steps: edit, change image, choose the file, close.',
    },
    {
        id: 'page-tools', group: 'Workspace', title: 'Tools lie on the page, no bars between rows',
        what: 'An open row has no bar: a small panel on its upper border holds the grip, the key, settings, note; each card has one on its corner. The pencil, or a right click anywhere on the card or the row, opens a small window with the everyday settings, copy and delete; a right click on the empty page adds a row; "All settings" is a panel at the side of the page. A collapsed row is its title with tiny cards under it; dashed ones wait for a requirement, a click looks at them all the same.',
        why: 'Bars and forms took the place of the game. Now the game always stays in sight and shows every change.',
    },
    {
        id: 'features-panel', group: 'Menus', title: 'Features as a panel, not windows over windows',
        what: 'Features opens at the side of the page: points, groups, words, sounds, backpack, shared requirements and switches as short lists that are changed where they stand; each says how often it is used. A group takes its cards by clicks on the page, a shared requirement opens the same panel as the key of a card. Defaults, design groups and symbols are below, in their old windows.',
        why: 'Every list was a window of nine empty category slots, then a window of large cards, over the window with the buttons. Most games have two kinds of points and three groups.',
    },
    {
        id: 'design-in-paint', group: 'Menus', title: 'Design is the brush',
        what: 'Design in the menu opens the brush. A card also has the space between and inside cards and "same height", the page has its margins and the space around rows. "Every detail" lists the twelve old dialogs for the whole game and saves or loads a look as a file.',
        why: 'Two places changed the same things, and the window of fifteen dark buttons asked to guess what is a box.',
    },
    {
        id: 'paint', group: 'Look', title: 'Paint by clicking',
        what: 'The brush on the toolbar: click a title, a price, a card, the page or the bar and change its color, font, corners – for all cards, for the row or only for that card. A taken and a locked card have their own colors. With nothing chosen: the colors of the whole game – a wheel, harmonies, moods, eight roles, borders and corners, fonts, warnings about what cannot be read. Ready looks and a task for your own AI are behind buttons. Ctrl+Z takes a step back.',
        why: 'The same settings are spread over 12 dialogs of the Design menu, and a card that should differ is set up in other places than the rest. A newcomer starts from a page that already looks good.',
    },
    {
        id: 'rules', group: 'Choice card', title: 'Requirements by clicking cards',
        what: 'The key on a card opens "can be taken when…": click the choices it needs, any of which it needs, or which it cannot go with. Points on the bar can be clicked too. The gear has everything else.',
        why: '95 % of all requirement lists in 146 real games are only these. Two of three bans stood on one side, so taking the choices in the other order went around them: now both sides are set.',
    },
    {
        id: 'readable-ids', group: 'Project', title: 'Ids made of the titles',
        what: 'In a new game rows and choices get ids like the-forest when you save the file, once and for good. For an older game: IDs & titles, Make ids readable.',
        why: 'Builds players share are lists of ids. In 100 of 146 real games these are random letters.',
    },
    {
        id: 'point-bar', group: 'Choice card', title: 'Points live on the point bar',
        what: 'Double-click points on the bar for their name, start, texts and visibility; the gear opens all settings. + adds new ones. Points you rarely need wait in a pocket at the end of the bar.',
        why: 'Points were two menus deep. Half of the games have two kinds of points or fewer; the few with dozens keep Features, Points.',
    },
    {
        id: 'insert-choice', group: 'Choice card', title: 'Insert after a choice',
        what: 'Use + on any card to insert a blank choice after it. Clone stays separate. The oversized empty card disappears.',
        why: 'A full line of choices should not create another line just to hold an add button.',
    },
    {
        id: 'row-controls', group: 'Row editor', title: 'Compact layout & choice actions',
        what: 'Image, Template, Choices per row and Allowed Choices stay together. Add and organise choices below the text. Right-click actions still work.',
        why: 'Separate the number of cards on a line from how many the player can pick. Keep choice actions next to the cards without a second header.',
    },
    {
        id: 'row-heading', group: 'Row editor', title: 'Edit titles in the row header',
        what: 'Click the title to edit it. Add a note in the middle or fold the row with the arrow. Notes are saved in the project file.',
        why: 'Keep the title in sight and the row ID stable so renaming a scene does not break references. Notes stay separate from Debug Title, which some games display.',
    },
    {
        id: 'compact-format', group: 'Row editor', title: 'Formatting on demand',
        what: 'Use Aa to show formatting for a single field. HTML and keyboard shortcuts remain available.',
        why: 'Repeated toolbars take space from the story. Turn this off to keep every toolbar visible.',
    },
    {
        id: 'studio', group: 'Workspace', title: 'Welcome screen & overlay menu',
        what: 'Move to the left edge or tap the tab. Preview game shows all rows as a player. Focus mode hides row tools while writing. Escape returns to editing. Turn off Alternate Menu to use the sidebar.',
        why: 'The canvas keeps its full width so opening the menu never changes the number of choices per line.',
    },
    {
        id: 'first-row', group: 'Workspace', title: 'Offer a playable demo',
        what: 'Offer a playable two-choice scene on the welcome screen. Open blank rows for editing.',
        why: 'A small working scene teaches the difference between row, choice and selection limit. The example is only inserted on request.',
    },
    {
        id: 'simple-fields', group: 'Workspace', title: 'Essentials first',
        what: 'Fold IDs, templates, debug fields and special row behaviour under Advanced. Expand individual cards or show everything here.',
        why: 'The first draft needs text, images and a choice limit. Folding controls keeps their values intact.',
    },
    {
        id: 'quiet-tools', group: 'Workspace', title: 'Compact row controls',
        what: 'Use slim insertion lines, named Edit and Preview buttons and quieter toolbars.',
        why: 'Large empty drop zones separate each row from its neighbours and make long stories hard to scan.',
    },
    {
        id: 'drawer-labels',
        group: 'Menus',
        title: 'Side menu with labels (classic ICC)',
        what: 'The left menu is always 230 px wide and shows its labels ("Create New Row", "Open Features", …) instead of icons that only explain themselves on hover.',
        why: 'Classic ICC had a labelled menu; 2.11 hides the labels until the mouse is over the bar, so a newcomer sees ten unexplained icons. The labels already exist in the markup.',
    },
    {
        id: 'features-grouped',
        group: 'Menus',
        title: 'Features menu: grouped, short labels',
        what: 'The 12 Features buttons are grouped (Points and logic / Look / For the player / Project tools), ordered by use, with a one-line hint next to each instead of a paragraph above it. Same dialogs open.',
        why: 'Today it is a wall of 12 equal buttons with long texts. Usage in 95 real 2.x games: points 93%, groups 63%, words 24%, variables 10%, design groups 7%, shared requirements 4% – the common ones should come first.',
    },
    {
        id: 'design-grouped',
        group: 'Menus',
        title: 'Design menu: table instead of 12 buttons',
        what: 'Rows / Choices / Addons × Box / Images as a small table, then "Whole project" (text, backgrounds, selected/locked look, point bar, counters, backpack) with the explanation visible, then import/export at the bottom. Same dialogs open.',
        why: 'Today 12 same-looking buttons, and what they do is only in hover tooltips ("Hover over the buttons to see what they do"). Classic ICC showed a one-line explanation in every design dialog.',
    },
    {
        id: 'row-toolbar-labels',
        group: 'Row editor',
        title: 'Row toolbar: words next to icons',
        what: 'The row editor toolbar shows "New choice", "Several choices", "Choice list", "Requirement", "Row settings" next to its icons. Right-click actions and tooltips stay.',
        why: 'Five unlabelled icons (two of them look alike: one file vs. several files). Classic ICC used words: "Create New Object", "Create Requirement".',
    },
    {
        id: 'req-sentence',
        group: 'Requirements',
        title: 'Each requirement in one plain sentence',
        what: 'Above every requirement: what it checks, in words, with names instead of ids – "“Elf” is selected", "Points “Gold” ≥ 10", "At least 1 of 3: …". Read from the same fields the engine checks; display only.',
        why: 'A requirement is a stack of selects and ids; to know what it does you have to decode it. Requirements are in 94% of games – the most used advanced feature.',
    },
    {
        id: 'saveload-sections',
        group: 'Menus',
        title: 'Save/Load: three labelled sections',
        what: '"Save slots in this browser", "Project file" (save/load .json, save with separate images) and "Publish" (Page settings – the unlabelled cog today – and Export Playable Web Package), each with a one-line hint.',
        why: 'Browser slots, files and publishing look alike today; the viewer settings hide behind a bare cog although the tab title is set in 37% of games.',
    },
    {
        id: 'start-card',
        group: 'Newcomers',
        title: 'Getting started card on an empty project',
        what: 'A new, empty project shows a small card bottom-left: 7 steps (row → choices → points → requirements → look → test → save/publish), each naming the real button. Below: the 8 style templates as small previews – one click applies a look. Can be hidden; shows only while there are no rows.',
        why: 'An empty editor is a dashed box and a column of icons. Classic ICC had an in-app FAQ; ICC+ 2 has none. Points and requirements are in 93–94% of games, so a newcomer needs them on day one.',
    },
    {
        id: 'design-hints',
        group: 'Menus',
        title: 'Design dialogs: one line on what they change',
        what: 'Each of the 12 design dialogs starts with one plain line ("Choice cards: spacing, borders, rounded corners, shadow"). When opened for one row/choice/design group, it also says what the title checkbox does (own look vs project-wide).',
        why: 'Classic ICC opened every design dialog with such a line. In 2.x the title checkbox for private styling is labelled only with the dialog name; private styling is used in 62% of games.',
    },
    {
        id: 'choice-toolbar-labels',
        group: 'Choice card',
        title: 'Choice toolbar: a word under each icon',
        what: '"Points", "Addon", "Requirement", "Group" under the four icons of a choice in edit mode. Right-click menus and tooltips stay.',
        why: 'The "9+" icon for scores (points a choice costs or gives) is not guessable; scores are in 93% of games and requirements in 94%. Classic ICC used labelled buttons.',
    },
    {
        id: 'functions-filter',
        group: 'Choice card',
        title: 'Functions: a find box',
        what: 'A text box on top of a choice\'s Functions. Typing opens the four sub-panels and hides every option whose text does not contain the words ("deselect", "hide", "random"). Display only; nothing is changed.',
        why: 'Functions are ~130 options in four collapsed panels; 103 of them are used by almost nobody, so finding the one you need means opening and scanning all four.',
    },
    {
        id: 'functions-common-first',
        group: 'Choice card',
        title: 'Functions: common options first',
        what: 'Choices: in Functions only the 29 options used by at least 10% of real games are shown; the rest hide behind "show all (N more)". Addons: no addon option reaches 10%, so all are behind "show all". A ticked option always shows. Also gives addons the find box when functions-filter is on. List generated from corpus usage (tools/uimap/common_options.py), not hand-picked.',
        why: 'About 130 options, 85 of them used by fewer than 1 game in 10. A newcomer scanning four panels of checkboxes cannot tell the everyday ones from the rare ones.',
    },
    {
        id: 'templates-preview',
        group: 'Look',
        title: 'Style templates as small previews',
        what: 'Features → Style templates shows each of the 8 looks as a mini page (background, a choice card with its fonts and colours, the points bar) instead of a bare name, plus a line that applying replaces the current look (export it first).',
        why: '"Fall", "Bone", "Hello 2021" say nothing about the look, and a click silently overwrites the project\'s fonts and colours with no undo. For a newcomer a ready look is the fastest good start.',
    },
    {
        id: 'settings-scope',
        group: 'Menus',
        title: 'Global Settings: "game" or "editor" tag on each option',
        what: 'Every option in Global Settings gets a small tag: game (players see the change) or editor (only how the editor behaves for you, e.g. auto save, confirmations, id length). Based on which settings the viewer actually reads.',
        why: 'The 37 settings mix author preferences with things that change the published game, in tabs named General / Advanced / Display. A newcomer cannot tell which ones matter for players. Cheaper than re-sorting the tabs (settings-split), which stays open.',
    },
    {
        id: 'save-window',
        group: 'Menus',
        title: 'Save and open: drafts keep themselves',
        what: 'Save / Load is a panel at the side. The project file first; under it the drafts of this browser, one a game, kept by themselves while you work, with the earlier versions of the open one: all of the last hour, then fewer the older they are (Ctrl+S keeps at once). For players: what is wrong with the game, lighter pictures (AVIF, no larger than shown) and the web page. The old numbered slots are under More.',
        why: 'The old window was 90 empty slots and five buttons that say what kind of file comes out, not what it is for. Auto save was off, and games weigh tens of megabytes because pictures go in as they are.',
    },
    {
        id: 'living-text',
        group: 'Cards',
        title: 'Words with looks, conditions and hints; a dialogue in one card',
        what: 'Mark words while writing on the page: bold, color, a named style, "Show if…", a hint. All of it can be typed: **bold**, !!shout!!, {if Card: words | other words}, {hint word: explanation}. A card can hold a whole dialogue, written as one text.',
        why: 'A text for each case took a card or an addon for each: one game in seven has cards with three and more texts by condition, and a dialogue was spread over dozens of cards with requirements.',
    },
    {
        id: 'price-cases',
        group: 'Choice card',
        title: 'Another price when…',
        what: 'Double-click a price → "+ Another price when…", click the card it depends on, write the amount: 5 coins, but 3 with the Elf. The first case that holds counts. Pairs made by hand in older projects open the same way.',
        why: 'Three games in ten do this with two prices and opposite requirements on each, set one by one; the ready discount feature is used by one in eleven. The file still holds plain prices with requirements, so every viewer plays them.',
    },
    {
        id: 'deeds',
        group: 'Choice card',
        title: 'When it is taken',
        what: 'Pencil on a card → "+ Something happens": takes or drops other cards (clicked on the page), allows more in a row, asks for a word or changes one, scrolls, changes the background, clears all. Each is one line that can be read. The rare ones are named and open all settings.',
        why: 'A hundred switches on four tabs, with ids typed by hand. Of 361 000 cards in real games 94 % use none of them, and most of the rest use exactly one.',
    },
    {
        id: 'only-one',
        group: 'Choice card',
        title: 'Only one of these, anywhere in the game',
        what: 'Mark cards → a group → "only one": the player can take one card of the group, whatever rows they stand in. A card that joins or leaves the group takes its rule along.',
        why: 'A third of the games write three and more "not with" on a card, both ways, for every pair.',
    },
    {
        id: 'test-panel',
        group: 'Menus',
        title: 'Test and balance',
        what: 'While cards are taken in the editor, a pill at the bottom left counts them: × clears, "Bring back" takes it back. It opens Test and balance, the tab Test builds: save what is taken as a test build, load one, paste the code of a player, and go through it section by section with the points left after each. Preview starts with nothing taken and gives back what was. Check names cards nobody can take and rules that name what is not there.',
        why: 'Trying a game meant clicking through all of it again after every change of a price. Numbered slots kept whole projects, and nothing told where the points had gone.',
    },
    {
        id: 'loose-cards',
        group: 'Cards',
        title: 'Cards and pictures anywhere',
        what: 'Pencil on a card → Place it anywhere: it leaves the grid; drag it, size it by the corner, turn it by the knob, cut it to a form, take its frame off. Pencil on a row → + Picture puts one that is only looked at: beside the cards, over them, or coming with what the player takes.',
        why: 'Authors of static CYOAs stay with them for the freedom of layers. For the rules the card stays in its row; the place is CSS of the game in percents of the width, the same on every screen.',
    },
    {
        id: 'open-from-cafe',
        group: 'Compatibility',
        title: 'Open a published game by link, play it on its own engine',
        what: 'Save/Load gets an "Open a published game" field: paste a cyoa.cafe card or the game\'s address, the editor loads its project.json, tells which ICC version the game ships with (read from its viewer files), and "Play on its own engine" opens your edited project in a new tab running on that original viewer.',
        why: 'Mods and fixes of old games: 142 upstream fixes change how finished games play, and a third of hosted games ship an older viewer than their project stamp says. Playing on the game\'s own viewer keeps its rules and bugs exactly (docs/compat.md).',
    },
    // ---- Proposals (?lab=next): off until decided ----
    {
        id: 'top-bar', isNext: true, startOff: true, group: '1. The frame', title: 'One bar on top',
        what: 'Menu, name of the game and whether it is kept, undo and redo, Look / Lists / Check / Save, Play. On a phone: menu, name, undo, redo, play. The tab at the left edge goes, the menu is the new one.',
        why: 'Where every editor has it (Docs, Figma, Canva). Undo and Play are used most and took two clicks through the menu; the tab lay over the cards.',
    },
    {
        id: 'next-menu', isNext: true, group: '1. The frame', title: 'Menu in order',
        what: 'Play, four things about the whole game (Look, Points and lists, Check, Save and open), the sections with one search field for rows and cards. Settings, examples and the theme at the bottom.',
        why: 'Fourteen lines were six without the doubles: Add row is in the toolbar, Download is in Save, Row list and Find a choice are the sections, IDs are in Settings. It opens by a click: it no longer jumps out when the mouse passes the edge.',
    },
    {
        id: 'panels-left', isNext: true, startOff: true, group: '1. The frame', title: 'Panels stand where the menu was',
        what: 'Look, lists, check, save and settings open at the left, over the place of the menu, with ← back to it.',
        why: 'Design closed the left panel and opened the right one in the same moment. Another way than the bar: with the bar on, the panels at the right do not flicker either, and the toolbar moves aside for them.',
    },
    {
        id: 'tool-names', isNext: true, startOff: true, group: '2. The toolbar', title: 'Words under the icons',
        what: 'Row, Card, Price, Marks: a small word under each icon.',
        why: 'An icon alone is a riddle until the mouse waits on it. The phone has the words already.',
    },
    {
        id: 'tools-short', isNext: true, startOff: true, group: '2. The toolbar', title: 'Only what is of use now',
        what: 'The clipboard is there when something is in it. Look goes if the menu or the bar has it.',
        why: 'An empty clipboard is a button that does nothing.',
    },
    {
        id: 'tool-undo', isNext: true, startOff: true, group: '2. The toolbar', title: 'Undo in the toolbar',
        what: 'Undo and redo under the tools; on a phone in the sheet of the tools. Not with the bar on top: it has them.',
        why: 'The other place for undo, if there is no bar.',
    },
    {
        id: 'settings-panel', isNext: true, group: '3. Old windows', title: 'Settings of the game at the side',
        what: 'Nine settings that many games need, a search over all, the rest under Advanced: what new rows start with, loading, ids, CSS. Gone: what only the old forms used (toolbar button, edit button, text editor, hidden images, menu on top, cropper, auto save into slots). Fonts are in the look.',
        why: 'Four tabs with 34 switches, half of them for parts of the editor that are not there any more.',
    },
    {
        id: 'all-settings', isNext: true, group: '3. Old windows', title: 'All settings of a card, a row, points',
        what: 'One list with a search. What is set stands open, the rest is folded by what it does. Prices, parts, groups on top.',
        why: 'The old forms showed 120 switches in one column, named after the engine. The fields of the project stay the same.',
    },
    {
        id: 'design-fields', isNext: true, group: '3. Old windows', title: 'Every detail of the look, in the same panel',
        what: 'All settings and Every detail open inside the panel: a list with a search, the page beside it shows each change.',
        why: 'Twelve windows over the whole screen, and a checkbox “Preview behind dialog” to see anything.',
    },
    {
        id: 'no-forms', isNext: true, group: '3. Old windows', title: 'Without the old editing of a row',
        what: 'The button that opens a row and all its cards as forms is not in the tools of the row.',
        why: 'The last door into the old editor. What it had is in the settings of the card and of the row.',
    },
    {
        id: 'calm-cards', isNext: true, group: '4. Phone', title: 'Cards without tools at rest',
        what: 'The pencil and the grip are there only on the card whose settings are open. A long press opens them.',
        why: 'A pencil on each card is a pencil on every second line of a phone, and it is in the way of a tap.',
    },
    {
        id: 'own-bar', isNext: true, group: '5. Arranged by you', title: 'A toolbar and a menu you arrange',
        what: 'The toolbar has any tools in any order. Drag it by its handle to an edge; at the bottom it becomes a part of the bar with the points, and both can be pulled along it. The button of the menu is always in the left corner. A click on the handle, a right click on the toolbar or Arrange in the menu: which tools, what the menu has, where the menu and the panels open (left, top, right; also in the head of each panel). They lie over the game and never move it; one that would cover its own card opens at the other side. On a phone: the menu and one plus in the bar.',
        why: 'Every author works in another way, and serious editors let them. The player still sees only the points. It takes the place of the groups 1 and 2: with it on they change nothing.',
    },
    {
        id: 'quiet-page', isNext: true, group: '5. Arranged by you', title: 'Nothing on the page until the mouse is there',
        what: 'The handle, the pencil and the key of a card or a section are there only while the mouse is on it. Notes stay.',
        why: 'Twenty little plates with six dots are on the page all the time, and one of them is needed. That a card needs something is written on it anyway.',
    },
    {
        id: 'calm-places', isNext: true, group: '5. Arranged by you', title: 'Small signs where a card can go',
        what: 'While a card or a section is put somewhere, a small plus marks each place; the words are only at the one under the mouse.',
        why: 'Twenty times “After choice” lay over the names of the cards one looks for.',
    },
    {
        id: 'find-window', isNext: true, group: '5. Arranged by you', title: 'Ctrl+K finds everything',
        what: 'One window for sections, cards and tools: type, arrows, Enter. Find can also be put on the toolbar and into the menu.',
        why: 'The usual shortcut (Notion, Figma, VS Code). In a long game it is faster than any list.',
    },
    {
        id: 'short-window', isNext: true, group: '3. Old windows', title: 'A short window of a card and of a row',
        what: 'The gear on top opens all settings, the key is on the button of the requirements. Width, a scene, a dialogue in a card and Place it anywhere are in all settings; what a card already has stays in its window. A row has its dialogue here: under the heading, across the page. Scene is also a tool for the toolbar (Arrange): click it, then a card or a row. All settings open at the side with it.',
        why: 'The window had grown to twelve buttons, some of them twice, and the ones for few authors scared the new ones.',
    },
    {
        id: 'shelf', isNext: true, group: '6. New', title: 'A shelf in place of the clipboard',
        what: 'The chest on the toolbar opens a tray over the bar, things lie there as small cards. Drag a card, a section (by the handle) or a price there; Copy puts it there, too, and nothing appears next to the card any more. From it: between cards a copy; onto a card a question, whether it needs that one; requirements and prices onto a card, or click them and then click cards. The pencil of a small card is for a note. This game or All games on top: the second one is the same in every tab. Ctrl while dragging leaves the card and moves a copy. Ctrl+C, X, V work with the card under the mouse. Hold Shift: a red bin on it, it deletes at once. The keys are in Arrange the editor.',
        why: 'Copy made a double beside the card at once, and a requirement needed a search through the whole game.',
    },
    {
        id: 'one-price', isNext: true, group: '6. New', title: 'One price in each kind of points',
        what: 'Drop points on a card that has a price in them already: that price flashes and opens to be changed. + Price in the window takes points the card does not have yet.',
        why: 'Three times +5 is one +15. A second price with a condition is made in the price itself: Another price when…',
    },
    {
        id: 'scenes', isNext: true, group: '6. New', title: 'Scenes: a background and somebody on it',
        what: 'All settings of a card or a row: + Scene, or the tool Scene of the toolbar (Arrange). A panel of its own with layers. Each layer has one or several pictures, and each picture its “When…”: another face, another room. How a layer comes, how many seconds it takes, how it moves while it is there. A drawing by an AI: copy the task, paste the SVG, its own motion comes with it. Drag it on the page.',
        why: 'The way of visual novels. The settings of the card get one button; everything else is in the panel.',
    },
];
