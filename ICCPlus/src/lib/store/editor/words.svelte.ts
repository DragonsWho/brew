// The language of the editor. English is written in the source; other languages are files in lib/words, English text → translation. Texts in
// the markup of creator/lab are looked up by themselves (tools/words/plugin.mjs), those in scripts and tables through `t`.
// The games, what players see and the ids of the project have nothing to do with it.
type Words = Record<string, string>;
const files = import.meta.glob<Words>('../../words/*.json', { import: 'default' });
const load = (id: string) => files[`../../words/${id}.json`];
/** Each by its own name. */
export const LANGUAGES: [string, string][] = ([['en', 'English'], ['ru', 'Русский'], ['ko', '한국어'], ['ja', '日本語'], ['zh', '简体中文'], ['es', 'Español']] as [string, string][]).filter(([id]) => id === 'en' || load(id));
const KEY = 'brew-language';

let now = $state.raw<{ id: string; words: Words }>({ id: 'en', words: {} });
export const language = () => now.id;

/** `{}` in the text are the `params`, in their order; a translation that needs another order says `{2} {1}`. */
export function t(text: string, ...params: unknown[]): string {
    const said = now.words[text] ?? text;
    let at = 0;
    return params.length ? said.replace(/\{(\d?)\}/g, (_, n) => String(params[n ? n - 1 : at++] ?? '')) : said;
}
/** A counted word. In a language with several forms the translation of the plural has them all: карточка|карточки|карточек. */
export function many(n: number, one: string, other: string): string {
    const said = now.words[other];
    if (!said) return n === 1 ? one : other;
    const forms = said.split('|'), at = ['one', 'few', 'many'].indexOf(new Intl.PluralRules(now.id).select(n));
    return forms[at < 0 ? forms.length - 1 : Math.min(at, forms.length - 1)];
}

export async function speak(id: string) {
    const words = id === 'en' ? {} : await load(id)?.().catch(() => undefined);
    if (!words) return;
    now = { id, words };
    document.documentElement.lang = id; // or the browser offers to translate the page
    try { localStorage.setItem(KEY, id); } catch { /* storage off: until the page is closed */ }
}
/** Before the page is drawn: what was chosen, else the language of the browser. */
export async function startWords() {
    let id: string | null = null;
    try { id = localStorage.getItem(KEY); } catch { /* storage off */ }
    id ??= navigator.languages?.map((name) => name.slice(0, 2)).find((name) => LANGUAGES.some(([known]) => known === name)) ?? 'en';
    if (id !== 'en') await speak(id);
}
