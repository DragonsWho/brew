// The interface in other languages. The source stays plain English; while it is built, every text in the markup of the Studio
// (creator/lab) is looked up in the words of the chosen language (src/lib/words, store/editor/words.svelte.ts).
//   Some text                        → {_t("Some text")}
//   {n} taken: clear                 → {_t("{} taken: clear", n)}
//   {is ? 'On' : 'Off'}              → {is ? _t("On") : _t("Off")}
//   {n === 1 ? 'card' : 'cards'}     → {_many(n, "card", "cards")}
// Also in the attributes of ATTRIBUTES. What comes from tables and scripts is wrapped by hand: {t(field.name)}. translate="no" leaves an element alone.
import { createRequire } from 'node:module';
import MagicString from 'magic-string';

const { parse } = createRequire(import.meta.url)('svelte/compiler');
const ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'label', 'data-hint'];
const LEFT_ALONE = ['script', 'style', 'code', 'pre', 'svelte:element'];
const hasWords = (text) => /\p{L}{2}/u.test(text.replaceAll('{}', ''));
export const isMine = (id) => /\/creator\/(lab\/[^/]+|CreatorMain|AppRow|AppObject)\.svelte$/.test(id);

/** `found`: called with every English text; `many`: with the two forms of a counted word. */
export function translate(code, found = () => {}, many = () => {}) {
    const ast = parse(code, { modern: true }), out = new MagicString(code);
    const said = (text) => { found(text); return JSON.stringify(text); };

    /** An expression whose value is shown: its own words are looked up, everything else is left as it is. */
    function words(e) {
        const as = (node) => words(node), raw = (node) => code.slice(node.start, node.end);
        if (e.type === 'Literal' && typeof e.value === 'string') return hasWords(e.value) ? `_t(${said(e.value)})` : raw(e);
        if (e.type === 'ConditionalExpression') {
            const { test, consequent: one, alternate: other } = e;
            if (test.type === 'BinaryExpression' && test.operator === '===' && test.right.value === 1 && [one, other].every((x) => x.type === 'Literal' && hasWords(String(x.value)))) {
                many(one.value, other.value);
                return `_many(${raw(test.left)}, ${JSON.stringify(one.value)}, ${JSON.stringify(other.value)})`;
            }
            return `(${raw(test)}) ? ${as(one)} : ${as(other)}`;
        }
        if (e.type === 'LogicalExpression') return `(${e.operator === '&&' ? raw(e.left) : as(e.left)}) ${e.operator} (${as(e.right)})`;
        if (e.type === 'TemplateLiteral') {
            const text = e.quasis.map((q) => q.value.cooked).join('{}');
            return hasWords(text) ? `_t(${[said(text), ...e.expressions.map(as)].join(', ')})` : '`' + e.quasis.map((q, i) => q.value.raw + (i < e.expressions.length ? '${' + as(e.expressions[i]) + '}' : '')).join('') + '`';
        }
        return raw(e);
    }

    /** Texts and expressions that stand next to each other are one sentence. */
    function sentence(parts, isAttribute) {
        const text = parts.map((x) => x.type === 'Text' ? x.data : '{}').join('');
        const [first, last] = [parts[0], parts.at(-1)];
        if (!hasWords(text)) {
            for (const { type, expression } of parts) if (type === 'ExpressionTag') out.overwrite(expression.start, expression.end, words(expression));
            return;
        }
        const inner = text.trim().replace(/\s+/g, ' '), [before, after] = isAttribute ? ['', ''] : [/^\s*/.exec(text)[0], /\s*$/.exec(text)[0]];
        const params = parts.filter((x) => x.type === 'ExpressionTag').map((x) => words(x.expression));
        const call = `{_t(${[said(inner), ...params].join(', ')})}`;
        out.overwrite(first.start, last.end, isAttribute ? call : before + call + after);
    }

    function go(node) {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) return node.forEach(go);
        if (node.type === 'Fragment') {
            let run = [];
            for (const one of [...node.nodes, undefined]) {
                if (one?.type === 'Text' || one?.type === 'ExpressionTag') run.push(one);
                else {
                    if (run.length) sentence(run, false);
                    run = [];
                    go(one);
                }
            }
            return;
        }
        if (node.type === 'Attribute') {
            if (!ATTRIBUTES.includes(node.name) || node.value === true) return;
            const value = [node.value].flat();
            // A quoted value becomes an expression: the quotes go.
            const isQuoted = value[0].type === 'Text' || value.length > 1;
            if (!isQuoted || value.length === 1 && value[0].type === 'ExpressionTag') return sentence(value, true);
            const text = value.map((x) => x.type === 'Text' ? x.data : '{}').join('');
            if (hasWords(text)) out.overwrite(node.start, node.end, `${node.name}={_t(${[said(text), ...value.filter((x) => x.type === 'ExpressionTag').map((x) => words(x.expression))].join(', ')})}`);
            return;
        }
        if (LEFT_ALONE.includes(node.name) || node.attributes?.some((x) => x.name === 'translate')) return;
        for (const key in node) if (!['expression', 'start', 'end', 'loc', 'name_loc', 'metadata', 'parameters', 'context', 'test'].includes(key)) go(node[key]);
    }
    go(ast.fragment);
    if (!out.hasChanged()) return;
    const scripts = ast.instance, line = `import { t as _t, many as _many } from '$lib/store/editor/words.svelte';`;
    if (scripts) out.appendLeft(scripts.content.start, `\n    ${line}`);
    else out.append(`\n<script lang="ts">\n    ${line}\n</script>\n`);
    return { code: out.toString(), map: out.generateMap({ hires: true }) };
}

/** Before the plugin of Svelte. */
export const words = () => ({ name: 'brew-words', enforce: 'pre', transform: (code, id) => isMine(id) ? translate(code) : undefined });
