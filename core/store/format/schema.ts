import z from 'zod';

export function getDataURL(str: string) {
    const match = str.match(/^data:.+;base64,(.+)$/);
    return match ? match[1] : str;
}
export function isDataURL(str: string) {
    const regex = /^data:.+;base64,/;
    return regex.test(str);
}
export function isAvif(str: string) {
    return /^data:image\/avif(?:;[^,]*)*;base64,/i.test(str);
}
const filterStylingSchema = z.looseObject({
    selFilterBlur: z.coerce.number().optional(),
    selFilterBright: z.coerce.number().optional(),
    selFilterCont: z.coerce.number().optional(),
    selFilterGray: z.coerce.number().optional(),
    selFilterHue: z.coerce.number().optional(),
    selFilterInvert: z.coerce.number().optional(),
    selFilterOpac: z.coerce.number().optional(),
    selFilterSatur: z.coerce.number().optional(),
    selFilterSepia: z.coerce.number().optional(),
    reqFilterBlur: z.coerce.number().optional(),
    reqFilterBright: z.coerce.number().optional(),
    reqFilterCont: z.coerce.number().optional(),
    reqFilterGray: z.coerce.number().optional(),
    reqFilterHue: z.coerce.number().optional(),
    reqFilterInvert: z.coerce.number().optional(),
    reqFilterOpac: z.coerce.number().optional(),
    reqFilterSatur: z.coerce.number().optional(),
    reqFilterSepia: z.coerce.number().optional(),
    unselFilterBlur: z.coerce.number().optional(),
    unselFilterBright: z.coerce.number().optional(),
    unselFilterCont: z.coerce.number().optional(),
    unselFilterGray: z.coerce.number().optional(),
    unselFilterHue: z.coerce.number().optional(),
    unselFilterInvert: z.coerce.number().optional(),
    unselFilterOpac: z.coerce.number().optional(),
    unselFilterSatur: z.coerce.number().optional(),
    unselFilterSepia: z.coerce.number().optional()
});
const textStylingSchema = z.looseObject({
    rowTitleTextSize: z.coerce.number().optional(),
    rowTextTextSize: z.coerce.number().optional(),
    objectTitleTextSize: z.coerce.number().optional(),
    objectTextTextSize: z.coerce.number().optional(),
    addonTitleTextSize: z.coerce.number().optional(),
    addonTextTextSize: z.coerce.number().optional(),
    scoreTextSize: z.coerce.number().optional(),
    rowTextIndent: z.coerce.number().optional(),
    objectTextIndent: z.coerce.number().optional(),
    addonTextIndent: z.coerce.number().optional(),
});
const objectImageStylingSchema = z.looseObject({
    objectImgBorderWidth: z.coerce.number().optional(),
    objectImageWidth: z.coerce.number().optional(),
    objectImageMarginTop: z.coerce.number().optional(),
    objectImageMarginBottom: z.coerce.number().optional(),
    objectImgBorderRadiusTopLeft: z.coerce.number().optional(),
    objectImgBorderRadiusTopRight: z.coerce.number().optional(),
    objectImgBorderRadiusBottomRight: z.coerce.number().optional(),
    objectImgBorderRadiusBottomLeft: z.coerce.number().optional(),
    objectImageBoxWidth: z.coerce.number().optional()
});
const rowImageStylingSchema = z.looseObject({
    rowImgBorderWidth: z.coerce.number().optional(),
    rowImageWidth: z.coerce.number().optional(),
    rowImageMarginTop: z.coerce.number().optional(),
    rowImageMarginBottom: z.coerce.number().optional(),
    rowImgBorderRadiusTopLeft: z.coerce.number().optional(),
    rowImgBorderRadiusTopRight: z.coerce.number().optional(),
    rowImgBorderRadiusBottomRight: z.coerce.number().optional(),
    rowImgBorderRadiusBottomLeft: z.coerce.number().optional(),
    rowImageBoxWidth: z.coerce.number().optional()
});
const addonImageStylingSchema = z.looseObject({
    addonImgBorderWidth: z.coerce.number().optional(),
    addonImageWidth: z.coerce.number().optional(),
    addonImageMarginTop: z.coerce.number().optional(),
    addonImageMarginBottom: z.coerce.number().optional(),
    addonImgBorderRadiusTopLeft: z.coerce.number().optional(),
    addonImgBorderRadiusTopRight: z.coerce.number().optional(),
    addonImgBorderRadiusBottomRight: z.coerce.number().optional(),
    addonImgBorderRadiusBottomLeft: z.coerce.number().optional(),
    addonImageBoxWidth: z.coerce.number().optional()
});
const objectStylingSchema = z.looseObject({
    objectMargin: z.coerce.number().optional(),
    objectTextPadding: z.coerce.number().optional(),
    objectBorderWidth: z.coerce.number().optional(),
    objectDropShadowH: z.coerce.number().optional(),
    objectDropShadowV: z.coerce.number().optional(),
    objectDropShadowBlur: z.coerce.number().optional(),
    objectDropShadowSpread: z.coerce.number().optional(),
    objectBorderRadiusTopLeft: z.coerce.number().optional(),
    objectBorderRadiusTopRight: z.coerce.number().optional(),
    objectBorderRadiusBottomRight: z.coerce.number().optional(),
    objectBorderRadiusBottomLeft: z.coerce.number().optional(),
    objectBorderImageWidth: z.coerce.number().optional(),
    objectBorderImageSliceTop: z.coerce.number().optional(),
    objectBorderImageSliceBottom: z.coerce.number().optional(),
    objectBorderImageSliceLeft: z.coerce.number().optional(),
    objectBorderImageSliceRight: z.coerce.number().optional(),
});
const rowStylingSchema = z.looseObject({
    rowMargin: z.coerce.number().optional(),
    rowBodyMarginSides: z.coerce.number().optional(),
    rowBodyMarginTop: z.coerce.number().optional(),
    rowBodyMarginBottom: z.coerce.number().optional(),
    rowTextPaddingY: z.coerce.number().optional(),
    rowTextPaddingX: z.coerce.number().optional(),
    rowDropShadowH: z.coerce.number().optional(),
    rowDropShadowV: z.coerce.number().optional(),
    rowDropShadowBlur: z.coerce.number().optional(),
    rowDropShadowSpread: z.coerce.number().optional(),
    rowButtonXPadding: z.coerce.number().optional(),
    rowButtonYPadding: z.coerce.number().optional(),
    rowBorderRadiusTopLeft: z.coerce.number().optional(),
    rowBorderRadiusTopRight: z.coerce.number().optional(),
    rowBorderRadiusBottomRight: z.coerce.number().optional(),
    rowBorderRadiusBottomLeft: z.coerce.number().optional(),
    rowBorderWidth: z.coerce.number().optional(),
    rowBorderImageWidth: z.coerce.number().optional(),
    rowBorderImageSliceTop: z.coerce.number().optional(),
    rowBorderImageSliceBottom: z.coerce.number().optional(),
    rowBorderImageSliceLeft: z.coerce.number().optional(),
    rowBorderImageSliceRight: z.coerce.number().optional(),
});
const addonStylingSchema = z.looseObject({
    addonMargin: z.coerce.number().optional(),
    addonTextPadding: z.coerce.number().optional(),
    addonBorderWidth: z.coerce.number().optional(),
    addonDropShadowH: z.coerce.number().optional(),
    addonDropShadowV: z.coerce.number().optional(),
    addonDropShadowBlur: z.coerce.number().optional(),
    addonDropShadowSpread: z.coerce.number().optional(),
    addonBorderRadiusTopLeft: z.coerce.number().optional(),
    addonBorderRadiusTopRight: z.coerce.number().optional(),
    addonBorderRadiusBottomRight: z.coerce.number().optional(),
    addonBorderRadiusBottomLeft: z.coerce.number().optional(),
    addonBorderImageWidth: z.coerce.number().optional(),
    addonBorderImageSliceTop: z.coerce.number().optional(),
    addonBorderImageSliceBottom: z.coerce.number().optional(),
    addonBorderImageSliceLeft: z.coerce.number().optional(),
    addonBorderImageSliceRight: z.coerce.number().optional(),
});
const multiChoiceStylingSchema = z.looseObject({
    multiChoiceCounterPosition: z.coerce.number().optional(),
    multiChoiceCounterSize: z.coerce.number().optional(),
    multiChoiceTextSize: z.coerce.number().optional()
});
const pointBarStylingSchema = z.looseObject({
    barTextPadding: z.coerce.number().optional(),
    barTextMargin: z.coerce.number().optional(),
    barPadding: z.coerce.number().optional(),
    barMargin: z.coerce.number().optional(),
    barTextSize: z.coerce.number().optional(),
});
const backpackStylingSchema = z.looseObject({
    backPackWidth: z.coerce.number().optional()
});
export const StylingSchema = z.preprocess((val) => {
    if (val === '') return {};
    return val;
}, 
    z.looseObject({
        ...filterStylingSchema.shape,
        ...textStylingSchema.shape,
        ...objectImageStylingSchema.shape,
        ...rowImageStylingSchema.shape,
        ...addonImageStylingSchema.shape,
        ...objectStylingSchema.shape,
        ...rowStylingSchema.shape,
        ...addonStylingSchema.shape,
        ...multiChoiceStylingSchema.shape,
        ...pointBarStylingSchema.shape,
        ...backpackStylingSchema.shape,
    })
);
export const RequiredSchema = z.looseObject({
    required: z.boolean().optional(),
    requireds: z.array(z.any()).optional(),
    orRequired: z.array(z.any()).optional(),
    id: z.string().optional(),
    type: z.string().optional(),
    reqId: z.string().optional(),
    reqId1: z.string().optional(),
    reqId2: z.string().optional(),
    reqId3: z.string().optional(),
    reqPoints: z.coerce.number().optional(),
    showRequired: z.boolean().optional(),
    afterText: z.string().optional(),
    beforeText: z.string().optional(),
});
export const AddonSchema = z.looseObject({
    template: z.coerce.number().optional(),
    requireds: z.array(RequiredSchema).optional(),
});
export const ScoreSchema = z.looseObject({
    value: z.coerce.number().optional(),
    minValue: z.coerce.number().optional(),
    maxValue: z.coerce.number().optional(),
    discountScore: z.coerce.number().optional(),
    discountScoreCal: z.coerce.number().optional(),
    tmpDisScore: z.coerce.number().optional(),
    requireds: z.array(RequiredSchema).optional(),
});
export const ChoiceSchema = z.looseObject({
    index: z.coerce.number().optional(),
    template: z.coerce.number().optional(),
    multipleUseVariable: z.coerce.number().optional(),
    initMultipleTimesMinus: z.coerce.number().optional(),
    selectedThisManyTimesProp: z.coerce.number().optional(),
    addons: z.array(AddonSchema).optional(),
    scores: z.array(ScoreSchema).optional(),
    styling: StylingSchema.optional(),
    numMultipleTimesMinus: z.coerce.number().optional(),
    numMultipleTimesPluss: z.coerce.number().optional(),
    numActivateRandom: z.coerce.number().optional(),
    discountLowLimit: z.coerce.number().optional(),
    discountValue: z.coerce.number().optional(),
    numbAddToAllowChoice: z.coerce.number().optional(),
    bgmFadeInSec: z.coerce.number().optional(),
    bgmFadeOutSec: z.coerce.number().optional(),
    fadeTransitionTime: z.coerce.number().optional(),
    divideWithThis: z.coerce.number().optional(),
    activatedFrom: z.coerce.number().optional(),
    requireds: z.array(RequiredSchema).optional(),
});
export const RowSchema = z.looseObject({
    index: z.coerce.number().optional(),
    template: z.coerce.number().optional(),
    buttonRandomNumber: z.coerce.number().optional(),
    defaultAspectWidth: z.coerce.number().optional(),
    defaultAspectHeight: z.coerce.number().optional(),
    allowedChoices: z.coerce.number().optional(),
    currentChoices: z.coerce.number().optional(),
    objects: z.array(ChoiceSchema).optional(),
    styling: StylingSchema.optional(),
    objectImgObjectFillHeight: z.coerce.number().optional(),
    randomMin: z.coerce.number().optional(),
    randomMax: z.coerce.number().optional(),
    requireds: z.array(RequiredSchema).optional(),
});
const PointTypeSchema = z.looseObject({
    startingSum: z.coerce.number().optional(),
    initValue: z.coerce.number().optional(),
    iconWidth: z.coerce.number().optional(),
    iconHeight: z.coerce.number().optional(),
    negativeIconWidth: z.coerce.number().optional(),
    negativeIconHeight: z.coerce.number().optional(),
});
const RowDesignGroupSchema = z.looseObject({
    styling: StylingSchema.optional()
});
const ObjectDesignGroupSchema = z.looseObject({
    styling: StylingSchema.optional()
});
const globalRequirementSchema = z.looseObject({
    requireds: z.array(RequiredSchema).optional()
});
export const AppSchema = z.looseObject({
    curVolume: z.coerce.number().optional(),
    fadeTransitionTime: z.coerce.number().optional(),
    hideBackpackBtn: z.coerce.number().optional(),
    btnBackpackIsOn: z.coerce.number().optional(),
    rowIdLength: z.coerce.number().optional(),
    objectIdLength: z.coerce.number().optional(),
    rowDesignGroups: z.array(RowDesignGroupSchema).optional(),
    objectDesignGroups: z.array(ObjectDesignGroupSchema).optional(),
    rows: z.array(RowSchema).optional(),
    pointTypes: z.array(PointTypeSchema).optional(),
    globalRequirements: z.array(globalRequirementSchema).optional(),
    backpack: z.array(RowSchema).optional(),
    styling: StylingSchema.optional()
}) as z.ZodObject<any>;
export const keysToRemove = ['autoSaveInterval', 'bgmFadeInterval', 'bgmFadeTimer', 'bgmIsPlaying', 'bgmObjectId', 'bgmPlayInterval', 'bgmTitle', 'bgmTitleInterval', 'cancelForcedActivated', 'comp', 'compG', 'compODG', 'compR', 'compRDG', 'curBgmTime', 'curBgmLength', 'isSeeking', 'isFadingOut', 'lastFadeTime', 'objectMap', 'pointTypeMap', 'wordMap'];
export function removeNulls(obj: any): any {
    if (Array.isArray(obj)) {
        return obj.map(removeNulls).filter(item => item !== null && !(typeof item === 'object' && Object.keys(item).length === 0));
    } else if (obj && typeof obj === 'object') {
        const newObj: any = {};
        const keys = Object.keys(obj);
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const val = removeNulls(obj[key]);
            if (val !== null) {
                newObj[key] = val;
            }
        }
        return Object.keys(newObj).length > 0 ? newObj : null;
    }
    return obj;
}
