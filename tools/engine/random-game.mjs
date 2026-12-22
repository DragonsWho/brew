// Small random projects for the engine bench: every mechanic of the engine in random combinations, most of which no
// real game of the corpus has. The same seed always makes the same project.

export function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomGame(seed) {
  const rnd = prng(seed);
  // How many mechanics meet in one game: a difference is easier to understand in a thin one.
  const density = [0.03, 0.08, 0.2][seed % 3];
  const chance = (p) => rnd() < p;
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const one = (list) => list[Math.floor(rnd() * list.length)];
  const some = (list, max) => [...new Set(Array.from({ length: int(1, max) }, () => one(list)))];
  const names = (p, n) => Array.from({ length: n }, (_, i) => `${p}${i}`);

  const points = names('p', 3), words = names('w', 2), variables = names('v', 2), groups = names('g', 3), rows = names('r', int(2, 4));
  const perRow = rows.map(() => int(2, 5));
  const plain = rows.flatMap((r, i) => names(`${r}c`, perRow[i]));
  const addons = Object.fromEntries(plain.map((id) => [id, chance(0.25) ? names(`${id}a`, int(1, 2)) : []]));
  const ids = [...plain, ...Object.values(addons).flat()];
  const inGroup = Object.fromEntries(groups.map((g) => [g, ids.filter(() => chance(0.3))]));
  const multiple = new Set(ids.filter(() => chance(0.3)));
  const withCount = (id) => (multiple.has(id) && chance(0.7) ? `${id}/ON#${int(1, 3)}` : id);

  function requirement(depth = 0, id = '') {
    const base = { required: true, reqId: '', reqId1: '', reqPoints: int(-2, 6), operator: String(int(1, 6)), cmpType: 0, more: [], requireds: [], orRequired: [], orRequireds: [], showRequired: true };
    if (depth === 0 && chance(0.1)) base.requireds = [requirement(1)];
    switch (one(['id', 'id', 'id', 'points', 'points', 'choice', 'selFromRows', 'selFromGroups', 'selFromWhole', 'pointCompare', 'word', 'or', 'custom', ...(id === 'q0' ? [] : ['gid'])])) {
      case 'id': return { ...base, type: 'id', required: chance(0.6), reqId: withCount(one(ids)) };
      case 'points': return { ...base, type: 'points', reqId: one(points) };
      case 'choice': return { ...base, type: 'choice', reqId: one(ids), reqPoints: int(0, 2) };
      case 'selFromRows': return { ...base, type: 'selFromRows', selRows: some(rows, 2), reqPoints: int(0, 3) };
      case 'selFromGroups': return { ...base, type: 'selFromGroups', selGroups: some(groups, 2), reqPoints: int(0, 3) };
      case 'selFromWhole': return { ...base, type: 'selFromWhole', reqPoints: int(0, 5) };
      case 'pointCompare': return { ...base, type: 'pointCompare', reqId: one(points), reqId1: one(points), cmpType: 1, more: [{ cmpType: 0, points: int(0, 3), operator: String(int(1, 4)) }] };
      case 'word': return { ...base, type: 'word', required: chance(0.6), reqId: one(words), orRequired: [{ req: one(['typed', 'start', 'on']) }] };
      case 'gid': return { ...base, type: 'gid', required: chance(0.6), reqId: 'q0' };
      case 'custom': return { ...base, type: 'custom', reqId: `{point:${one(points)}} > ${int(-3, 5)} || {choice:${one(ids)}} == 1 || {variable:${one(variables)}} == 1` };
      default: return depth ? { ...base, type: 'id', reqId: one(ids) } : { ...base, type: 'or', required: chance(0.7), orNum: int(1, 2), orRequireds: [requirement(1), requirement(1)] };
    }
  }
  const requirements = (p) => (chance(p) ? Array.from({ length: int(1, 2) }, () => requirement()) : []);

  function score(id, i) {
    const s = { id: one(points), idx: `s${id}${i}`, value: int(-4, 5), type: '', requireds: requirements(density + 0.1), beforeText: '', afterText: '', showScore: true };
    if (chance(density)) Object.assign(s, { isRandom: true, minValue: int(-3, 1), maxValue: int(2, 5) });
    else if (chance(density)) Object.assign(s, { useExpression: true, expValue: `{point:${one(points)}} / 2 + ${int(-2, 3)}` });
    if (multiple.has(id) && chance(0.3)) s.multiplyByTimes = true;
    for (const f of ['isNotDiscountable', 'isNotRecalculatable', 'isNotRecalculateSelf']) if (chance(density / 2)) s[f] = true;
    return s;
  }

  // One function each: a choice gets it with probability `density`.
  const mechanics = [
    () => ({ activateOtherChoice: true, activateThisChoice: some([...ids, ...groups], 3).map(withCount).join(','), isNotDeactivate: chance(0.2), isAllowDeselect: chance(0.4), ...(chance(0.3) && { isActivateRandom: true, numActivateRandom: int(1, 2) }) }),
    () => ({ deactivateOtherChoice: true, deactivateThisChoice: some([...ids, ...groups], 3).map(withCount).join(',') }),
    ...Array(3).fill(() => ({
      discountOther: true, discountOperator: String(int(1, 4)), discountValue: int(1, 3), stackableDiscount: chance(0.4), discountPointTypes: chance(0.3) ? some(points, 2) : [],
      ...(chance(0.4) && { discountLowLimitIsOn: true, discountLowLimit: int(-1, 2) }),
      ...(chance(0.5) && { useDiscountCount: true, discountCount: int(1, 3), countPerSelection: chance(0.6) }),
      ...(chance(0.5) ? { isDisChoices: true, discountChoices: some(ids, 4), discountRows: chance(0.5) ? some(rows, 2) : [] } : { discountGroups: some(groups, 2) }),
    })),
    () => ({ addToAllowChoice: true, idOfAllowChoice: some(rows, 2), numbAddToAllowChoice: int(-1, 2) }),
    () => ({ multiplyPointtypeIsOn: true, pointTypeToMultiply: [one(points)], ...(chance(0.3) ? { multiplyPointtypeIsId: true, multiplyWithThis: one(points) } : { multiplyWithThis: int(2, 3) }) }),
    () => ({ dividePointtypeIsOn: true, pointTypeToDivide: [one(points)], divideWithThis: int(2, 3) }),
    () => ({ setPointtypeIsOn: true, pointTypeToSet: [one(points)], setWithThis: int(0, 9) }),
    () => ({ isChangeVariables: true, changedVariables: some(variables, 2), changeType: String(int(1, 3)) }),
    () => ({ textfieldIsOn: true, idOfTheTextfieldWord: one(words), wordChangeSelect: 'on', wordChangeDeselect: chance(0.5) ? 'off' : undefined, customTextfieldIsOn: chance(0.4) }),
    () => ({ isContentHidden: true, hiddenContentsRow: some(rows, 2), hiddenContentsType: some(['1', '2', '3', '4', '9'], 3) }),
    () => ({ changeBackground: true, ...(chance(0.5) ? { changeBgImage: true, bgImage: 'x.png' } : { changedBgColorCode: `#00000${int(0, 9)}` }) }),
    () => ({ changePointBar: true, changeBarBgColorIsOn: true, changedBarBgColor: `#11111${int(0, 9)}`, changeBarTextColorIsOn: chance(0.5), changedBarTextColor: '#222222' }),
    () => ({ changeTemplates: true, changeTemplatesList: some(plain, 2).join(','), changeToThisTemplate: String(int(1, 4)) }),
    () => ({ changeWidth: true, changeWidthList: some(plain, 2).join(','), changeToThisWidth: 'col-md-3' }),
    () => ({ isSelectDelayed: true, selectDelayTime: int(50, 400) }),
    () => ({ isDeselectDelayed: true, deselectDelayTime: int(50, 400) }),
    () => ({ isFadeTransition: true, fadeInTransitionTime: int(50, 300), fadeOutTransitionTime: 100 }),
    // Not its own row: a copy that makes copies doubles the game with every click.
    (id) => ({ duplicateRow: id.startsWith('r0'), duplicateRowId: rows[1], duplicateRowPlace: one(rows) }),
    () => ({ confirmIsOn: true, wordPromptText: 'sure?' }),
    () => ({ isImageUpload: true }),
    () => ({ backpackBtnRequirement: true, showAllAddons: chance(0.5) }),
    () => ({ cleanACtivatedOnSelect: true, notDeselectedByClean: chance(0.5) }),
    () => ({ activateAfterReset: true }),
    () => ({ selectOnce: true }),
    () => ({ notDeselectedByReq: true }),
    () => ({ isAutoActive: true }),
  ];

  function choice(id, parentId) {
    const c = {
      id, title: `Choice ${id}`, text: '', image: '', template: '1', objectWidth: '', isActive: false, multipleUseVariable: 0, initMultipleTimesMinus: 0, selectedThisManyTimesProp: 0,
      defaultAspectWidth: 1, defaultAspectHeight: 1, groups: groups.filter((g) => inGroup[g].includes(id)), requireds: requirements(density + 0.15),
      scores: Array.from({ length: int(0, 3) }, (_, i) => score(id, i)), addons: [], objectDesignGroups: [], styling: undefined,
    };
    if (multiple.has(id)) {
      const min = chance(0.15) ? -2 : 0;
      Object.assign(c, { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesMinus: min, initMultipleTimesMinus: min, numMultipleTimesPluss: int(1, 5) });
      if (chance(0.05)) Object.assign(c, { isMultipleUseVariable: false, multipleScoreId: one(points) });
    }
    for (const make of mechanics) if (chance(density)) Object.assign(c, make(id));
    if (parentId) Object.assign(c, { parentId, isSelectable: true, countAsChoice: chance(0.4), deselectParent: chance(density) });
    else {
      c.isCountDisabled = chance(density);
      c.addons = addons[id].map((a) => choice(a, id));
      if (c.addons.length) c.deselectWhenNoAddon = chance(0.3);
    }
    return c;
  }

  return {
    version: '2.11.4', backpack: [], activated: [],
    rows: rows.map((id, i) => ({
      id, title: id, titleText: '', index: i, objects: names(`${id}c`, perRow[i]).map((c, k) => ({ index: k, ...choice(c) })),
      allowedChoices: chance(0.6) ? int(1, 3) : 0, currentChoices: 0, requireds: requirements(density), isInfoRow: false, isResultRow: false, objectWidth: 'col-md-3', rowDesignGroups: [], template: '1',
    })),
    pointTypes: points.map((id) => ({ id, name: id, startingSum: int(0, 12), initValue: 0, activatedId: '', beforeText: '', afterText: '', belowZeroNotAllowed: chance(0.4), allowFloat: chance(0.3) })),
    words: words.map((id) => ({ id, replaceText: 'start' })),
    variables: variables.map((id) => ({ id, isTrue: chance(0.3) })),
    groups: groups.map((id) => ({ id, name: id, elements: inGroup[id] })),
    globalRequirements: [{ id: 'q0', name: 'q', requireds: [requirement(1, 'q0')] }],
  };
}
