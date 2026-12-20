import { readable } from 'svelte/store';
import { type App, type ActivatedMap, type PointType, type Row, type ChoiceMap, type Group, type GlobalRequirement, type Word, type Variable, type RowDesignGroup, type ObjectDesignGroup, type SoundEffect, type MDObject, type LastPages } from '../types';
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { filterStyling, textStyling, objectImageStyling, rowImageStyling, addonImageStyling, backgroundStyling, objectStyling, rowStyling, addonStyling, multiChoiceStyling, pointBarStyling, backpackStyling } from './styling-defaults';

export const appVersion = '2.11.4';
export const app = $state<App>({
    version: appVersion,
    isEditModeOnAll: true,
    isPointerCursor: false,
    importedChoicesIsOpen: true,
    curVolume: 100,
    isMute: false,
    showMusicPlayer: false,
    fadeTransitionColor: '#000000FF',
    fadeTransitionTime: 0.25,
    fadeTransitionIsOn: false,
    hideBackpackBtn: 0,
    btnBackpackIsOn: 0,
    showAllAddons: 0,
    tmpRow: [],
    tmpChoice: [],
    tmpRequired: [],
    tmpScore: [],
    tmpAddon: [],
    tmpGroup: [],
    tmpDesignGroup: [],
    rowIdLength: 4,
    objectIdLength: 4,
    words: [],
    groups: [],
    rowDesignGroups: [],
    objectDesignGroups: [],
    objectsPerRow: 'default',
    globalRequirements: [],
    soundEffects: [],
    googleFonts: [],
    customFonts: [],
    customCSS: '',
    compressImageAuto: false,
    useTextEditor: true,
    useToolbarBtn: false,
    useChoiceEditBtn: true,
    hideScoresUpdated: false,
    hideChoiceDT: false,
    hideImages: false,
    preloadImages: false,
    preloadExternalImages: false,
    useVW: false,
    addPrefix: true,
    activated: [],
    rows: [],
    pointTypes: [],
    variables: [],
    mdObjects: [],
    categories: [],
    printThis: false,
    autoSaveIsOn: false,
    autoSaveInterval: 10,
    buildAutoSaveIsOn: false,
    buildAutoSaveInterval: 10,
    tooltipDelay: 1000,
    checkDeleteRow: true,
    checkDeleteObject: false,
    checkSelectAll: false,
    defaultRowTitle: 'Row',
    defaultRowText: 'This is a row, and inside of it, you can place choices. On both rows and choices Requirements can be placed, which will block a row from being viewed, or make the player unable to select a choice, depending on either Point-types or the Ids of other choices. Point-types can be made in Features then Manage Points. Hovering over buttons will explain what they do. The Design of the project can be changed in \'Modify Design\' at the side navigation bar, and private styling for each row can be turned on in the rows Settings. Default text like this can be turned off in Features -> Manage Defaults.',
    defaultChoiceTitle: 'Choice',
    defaultChoiceText: 'This is a Choice, and inside of it, you can place images and text. Scores can be added to it, and have Point-types attached. Addons can be added underneath the image and text. In the Functions at the bottom of the choice, there is an array of different things that can be done. Default text like this can be turned off in Features then Manage Defaults.',
    defaultBeforePoint: 'Cost:',
    defaultAfterPoint: 'points',
    defaultBeforeReq: 'Required:',
    defaultAfterReq: 'choice',
    defaultAddonTitle: 'Addon',
    defaultAddonText: 'Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry\'s standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.',
    enableShortcut: true,
    orderOrReqText: '0',
    defaultOrReq: 'of',
    orderSelReqText: '0',
    defaultSelReq: 'choice from',
    defaultRowTemplate: 1,
    defaultRowWidth: 'col-md-3',
    defaultRowJustify: 'start',
    defaultRowAllowedChoices: 0,
    defaultChoiceTemplate: 1,
    defaultChoiceWidth: '',
    defaultChoiceMaxNum: 99,
    defaultAddonJustify: 'start',
    defaultAddonTemplate: 1,
    defaultAddonWidth: 'col-12',
    defaultUseSeperateAddon: false,
    defaultUseShowAddon: false,
    defaultUseHideAddon: false,
    defaultUseShowScore: true,
    defaultUseHideValue: false,
    defaultUseShowReq: false,
    cropperPosition: 4,
    enableSearch: true,
    useDesignGroupBtn: false,
    smallerScreenPx: 720,
    enableHalfRow: false,
    minimizeTemplate: true,
    hideRowMenu: false,
    viewerConfig: {
        title: 'CYOA Plus 2',
        favicon: '',
        loadingType: 'ind1',
        loadingBgColor: '#232428',
        loadingBgImage: '',
        loadingCircleColor: '#d5c999',
        loadingTrackColor: '#3c3c3c',
        loadingText: 'Loading',
        loadingTextColor: '#d5c999',
        loadingTextFont: 'Arial',
        loadingTextShadow: '#fff000',
        useSeparateImages: false,
        useLocalViewer: false
    },
    backpack: [{
        index: 0,
        id: 'default_backpack_row',
        isBackpack: true,
        title: 'Result',
        debugTitle: '',
        titleText: '',
        objectWidth: 'col-md-3',
        image: '',
        template: 1,
        rowJustify: 'start',
        isButtonRow: false,
        buttonType: true,
        buttonId: '',
        buttonText: 'Click',
        buttonRandom: false,
        buttonRandomNumber: 1,
        isResultRow: true,
        resultGroupId: '',
        isInfoRow: true,
        defaultAspectWidth: 1,
        defaultAspectHeight: 1,
        allowedChoices: 0,
        currentChoices: 0,
        requireds: [],
        isEditModeOn: false,
        isRequirementOpen: false,
        objects: [],
        rowDesignGroups: []
    }],
    styling: {...filterStyling, ...textStyling, ...objectImageStyling, ...rowImageStyling, ...addonImageStyling, ...backgroundStyling, ...objectStyling, ...rowStyling, ...addonStyling, ...multiChoiceStyling, ...pointBarStyling, ...backpackStyling}
});
export const defaultApp: App = {
    version: appVersion,
    isEditModeOnAll: true,
    isPointerCursor: false,
    importedChoicesIsOpen: true,
    curVolume: 100,
    isMute: false,
    showMusicPlayer: false,
    fadeTransitionColor: '#000000FF',
    fadeTransitionTime: 0.25,
    fadeTransitionIsOn: false,
    hideBackpackBtn: 0,
    btnBackpackIsOn: 0,
    showAllAddons: 0,
    tmpRow: [],
    tmpChoice: [],
    tmpRequired: [],
    tmpScore: [],
    tmpAddon: [],
    tmpGroup: [],
    tmpDesignGroup: [],
    rowIdLength: 4,
    objectIdLength: 4,
    words: [],
    groups: [],
    rowDesignGroups: [],
    objectDesignGroups: [],
    objectsPerRow: 'default',
    globalRequirements: [],
    soundEffects: [],
    googleFonts: [],
    customFonts: [],
    customCSS: '',
    compressImageAuto: false,
    useTextEditor: true,
    useToolbarBtn: false,
    useChoiceEditBtn: true,
    hideScoresUpdated: false,
    hideChoiceDT: false,
    hideImages: false,
    preloadImages: false,
    preloadExternalImages: false,
    useVW: false,
    addPrefix: true,
    activated: [],
    rows: [],
    pointTypes: [],
    variables: [],
    mdObjects: [],
    categories: [],
    printThis: false,
    autoSaveIsOn: false,
    autoSaveInterval: 10,
    buildAutoSaveIsOn: false,
    buildAutoSaveInterval: 10,
    tooltipDelay: 1000,
    checkDeleteRow: true,
    checkDeleteObject: false,
    checkSelectAll: false,
    defaultRowTitle: 'Row',
    defaultRowText: 'This is a row, and inside of it, you can place choices. On both rows and choices Requirements can be placed, which will block a row from being viewed, or make the player unable to select a choice, depending on either Point-types or the Ids of other choices. Point-types can be made in Features then Manage Points. Hovering over buttons will explain what they do. The Design of the project can be changed in \'Modify Design\' at the side navigation bar, and private styling for each row can be turned on in the rows Settings. Default text like this can be turned off in Features -> Manage Defaults.',
    defaultChoiceTitle: 'Choice',
    defaultChoiceText: 'This is a Choice, and inside of it, you can place images and text. Scores can be added to it, and have Point-types attached. Addons can be added underneath the image and text. In the Functions at the bottom of the choice, there is an array of different things that can be done. Default text like this can be turned off in Features then Manage Defaults.',
    defaultBeforePoint: 'Cost:',
    defaultAfterPoint: 'points',
    defaultBeforeReq: 'Required:',
    defaultAfterReq: 'choice',
    defaultAddonTitle: 'Addon',
    defaultAddonText: 'Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry\'s standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.',
    enableShortcut: true,
    orderOrReqText: '0',
    defaultOrReq: 'of',
    orderSelReqText: '0',
    defaultSelReq: 'choice from',
    defaultRowTemplate: 1,
    defaultRowWidth: 'col-md-3',
    defaultRowJustify: 'start',
    defaultRowAllowedChoices: 0,
    defaultChoiceTemplate: 1,
    defaultChoiceWidth: '',
    defaultChoiceMaxNum: 99,
    defaultAddonJustify: 'start',
    defaultAddonTemplate: 1,
    defaultAddonWidth: 'col-12',
    defaultUseSeperateAddon: false,
    defaultUseShowAddon: false,
    defaultUseHideAddon: false,
    defaultUseShowScore: true,
    defaultUseHideValue: false,
    defaultUseShowReq: false,
    cropperPosition: 4,
    enableSearch: true,
    useDesignGroupBtn: false,
    smallerScreenPx: 720,
    enableHalfRow: false,
    minimizeTemplate: true,
    hideRowMenu: false,
    viewerConfig: {
        title: 'CYOA Plus 2',
        favicon: '',
        loadingType: 'ind1',
        loadingBgColor: '#232428',
        loadingBgImage: '',
        loadingCircleColor: '#d5c999',
        loadingTrackColor: '#3c3c3c',
        loadingText: 'Loading',
        loadingTextColor: '#d5c999',
        loadingTextFont: 'Arial',
        loadingTextShadow: '#fff000',
        useSeparateImages: false,
        useLocalViewer: false
    },
    backpack: [{
        index: 0,
        id: 'default_backpack_row',
        isBackpack: true,
        title: 'Result',
        debugTitle: '',
        titleText: '',
        objectWidth: 'col-md-3',
        image: '',
        template: 1,
        rowJustify: 'start',
        isButtonRow: false,
        buttonType: true,
        buttonId: '',
        buttonText: 'Click',
        buttonRandom: false,
        buttonRandomNumber: 1,
        isResultRow: true,
        resultGroupId: '',
        isInfoRow: true,
        defaultAspectWidth: 1,
        defaultAspectHeight: 1,
        allowedChoices: 0,
        currentChoices: 0,
        requireds: [],
        isEditModeOn: false,
        isRequirementOpen: false,
        objects: [],
        rowDesignGroups: []
    }],
    styling: {...filterStyling, ...textStyling, ...objectImageStyling, ...rowImageStyling, ...addonImageStyling, ...backgroundStyling, ...objectStyling, ...rowStyling, ...addonStyling, ...multiChoiceStyling, ...pointBarStyling, ...backpackStyling}
}
export const objectWidths = [{
    text: 'Row',
    value: ''
}, {
    text: '1 per row',
    value: 'col-12'
}, {
    text: '11/12',
    value: 'col-sm-11'
}, {
    text: '10/12',
    value: 'col-sm-10'
}, {
    text: '9/12',
    value: 'col-sm-9'
}, {
    text: '8/12',
    value: 'col-sm-8'
}, {
    text: '7/12',
    value: 'col-sm-7'
}, {
    text: '2 per row',
    value: 'col-sm-6'
}, {
    text: '5/12',
    value: 'col-sm-5'
}, {
    text: '3 per row',
    value: 'col-md-4'
}, {
    text: '4 per row',
    value: 'col-md-3'
}, {
    text: '5 per row',
    value: 'w-20'
}, {
    text: '6 per row',
    value: 'col-lg-2'
}, {
    text: '7 per row',
    value: 'w-14'
}, {
    text: '8 per row',
    value: 'w-12'
}, {
    text: '9 per row',
    value: 'w-11'
}, {
    text: '10 per row',
    value: 'w-10'
}, {
    text: '11 per row',
    value: 'w-9'
}, {
    text: '12 per row',
    value: 'col-xl-1'
}];
export const activatedMap = new SvelteMap<string, ActivatedMap>();
export const tmpActivatedMap = new SvelteMap<string, ActivatedMap>();
export const pointTypeMap = new SvelteMap<string, PointType>();
export const rowMap = new SvelteMap<string, Row>();
export const choiceMap = new SvelteMap<string, ChoiceMap>();
export const groupMap = new SvelteMap<string, Group>();
export const globalReqMap = new SvelteMap<string, GlobalRequirement>();
export const wordMap = new SvelteMap<string, Word>();
export const variableMap = new SvelteMap<string, Variable>();
export const rowDesignMap = new SvelteMap<string, RowDesignGroup>();
export const objectDesignMap = new SvelteMap<string, ObjectDesignGroup>();
export const sfxMap = new SvelteMap<string, SoundEffect>();
export const scoreSet = new SvelteSet<string>();
export const mdObjects =  $state<MDObject[]>([]);
// Initial screen: each app sets it in main.ts before mount (editor: 'appMain', viewer: 'appCyoaViewer').
export const currentComponent = $state({ value: 'appMain'});
export const currentTheme = $state({ value: 'light' });
export const sanitizeArg = {
    ALLOWED_TAGS: ['address', 'article', 'aside', 'footer', 'header', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hgroup', 'nav', 'section', 'blockquote', 'dd', 'div', 'dl', 'dt', 'figcaption', 'figure', 'hr', 'li', 'main', 'ol', 'p', 'pre', 'ul', 'a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 'rb', 'rp', 'rt', 'rtc', 'ruby', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr', 'caption', 'col', 'colgroup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'font', 'iframe', 'img'],
    ADD_ATTR: ['href', 'target', 'style', 'class']
}
export const defaultVariables = $state({
    backgroundColor: '',
    backgroundImage: '',
    barBgColor: ''
});
export const externalImages = new Set<string>();
export const hasAvif = { value: false };
export const winWidth = readable(window.innerWidth, (set) => {
    const update = () => set(window.innerWidth);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
});
export const lastPages = $state<LastPages>({
    point: 1,
    variable: 1,
    group: 1,
    word: 1,
    rDesign: 1,
    cDesign: 1,
    isRow: true,
    globalReq: 1,
    pSave: 1,
    vSave: 1
});
