// Plain data: projects, or parts of them.
export type Tree = any;
export const isList = Array.isArray;
export const isObj = (value: unknown): value is Record<string, any> => !!value && typeof value === 'object' && !isList(value);

/** Equal in content, not only the same object. */
export function equal(a: Tree, b: Tree): boolean {
    if (a === b || a !== a && b !== b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || isList(a) !== isList(b)) return false;
    if (isList(a)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && equal(a[key], b[key]));
}

/** For the project: it must not get a part of the tree itself. Texts are shared, not copied. */
export const copyTree = (tree: Tree): Tree => isList(tree) ? tree.map(copyTree) : isObj(tree) ? Object.fromEntries(Object.entries(tree).map(([key, value]) => [key, copyTree(value)])) : tree;
