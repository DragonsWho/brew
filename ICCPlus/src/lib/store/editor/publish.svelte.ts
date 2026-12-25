// Puts the game on the author's own subdomain of cyoa.cafe. The editor only packs it: a window of the site (/publish-from-editor in the
// site repo) takes the file, shows the address and uploads it as the author who is logged in there. A project opened here may carry
// somebody else's script, so nothing in the editor can publish without that click.
import { t } from './words.svelte';
import { site } from './account.svelte';
import { coverFile } from './cover';
import { packWithViewer } from './download';
import { gameId, gameName } from './drafts.svelte';

export type Published = { hosted: string; url: string; time: number };
export const publishing = $state<{ step: string; part: number; error: string }>({ step: '', part: 0, error: '' });

const KEY = 'cafeiccPublished';
const readAll = (): Record<string, Published> => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
};
export const publishedAs = (id: string): Published | undefined => readAll()[id];

export async function publishOnCafe(isLight: boolean): Promise<Published | undefined> {
    const id = gameId(), state = crypto.randomUUID();
    Object.assign(publishing, { step: t('Packing…'), part: 0, error: '' });
    // At once: a browser opens a window only in answer to a click.
    const win = window.open(`${site}/publish-from-editor?${new URLSearchParams({ origin: location.origin, state })}`, 'publish-from-editor', 'width=600,height=720');
    if (!win) {
        Object.assign(publishing, { step: '', error: t('The browser did not open the window of cyoa.cafe. Allow it and try again.') });
        return;
    }
    const tell = (message: object) => win.postMessage({ ...message, state }, site);
    let game: object | undefined, isReady = false, timer = 0, listen: (event: MessageEvent) => void = () => {};
    try {
        const answer = new Promise<Published | undefined>((done) => {
            listen = ({ origin, source, data }) => {
                if (origin !== site || source !== win || data?.state !== state) return;
                if (data.type === 'cyoa-publish-ready') { // again after a reload of that window
                    isReady = true;
                    if (game) tell(game);
                } else if (data.type === 'cyoa-published') done({ hosted: data.id, url: data.url, time: Date.now() });
            };
            addEventListener('message', listen);
            timer = window.setInterval(() => { if (win.closed) done(undefined); }, 500);
        });
        const title = gameName();
        const { file } = await packWithViewer({ isLight, onprogress: (n, all) => {
            Object.assign(publishing, { step: t('Pictures: {} of {}', n, all), part: n / all });
            if (isReady) tell({ type: 'cyoa-publish-step', step: publishing.step });
        } });
        publishing.step = t('Go on in the window of cyoa.cafe');
        publishing.part = 1;
        game = { type: 'cyoa-publish-game', title, hosted: publishedAs(id)?.hosted ?? '', file, cover: await coverFile() };
        if (isReady) tell(game);
        const published = await answer;
        if (published) try { localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [id]: published })); } catch { /* the site lists the games */ }
        return published;
    } catch (error) {
        console.error(error);
        publishing.error = t('The game could not be packed.');
        win.close();
    } finally {
        clearInterval(timer);
        removeEventListener('message', listen);
        publishing.step = '';
    }
}
