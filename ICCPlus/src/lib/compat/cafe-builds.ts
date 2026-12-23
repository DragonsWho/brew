// Builds that players have posted under a game on cyoa.cafe. Public comments; who wrote them is not even asked for.
import { cardQuery, CAFE_API, parseLink } from './detect';

const COMMENTS = 'https://cyoa.cafe/api/collections/comments/records';
const PAGE = 50, MOST = 100;

const quoted = (value: string) => value.replace(/["\\]/g, '');
async function get(url: string, fetcher: typeof fetch): Promise<any> {
    const answer = await fetcher(url);
    if (!answer.ok) throw new Error(`cyoa.cafe does not answer (${answer.status}).`);
    return answer.json();
}

/** The code inside the post: cards by id, as the engine writes a build. */
export function codeOf(comment: string): string {
    const block = /```cyoa-build\s*\n([\s\S]*?)\n```/.exec(comment);
    if (!block) return '';
    try { const { code } = JSON.parse(block[1]); return typeof code === 'string' ? code : ''; } catch { return ''; }
}

/** `link`: the card of the game on cyoa.cafe, or the game's own address. The newest builds first, `total`: how many there are. */
export async function cafeBuilds(link: string, fetcher: typeof fetch = fetch): Promise<{ title: string; total: number; codes: string[] }> {
    const parsed = parseLink(link);
    if (!parsed) throw new Error('This is not a link to a game.');
    const query = parsed.kind === 'card' ? cardQuery(parsed.key) : `${CAFE_API}?perPage=1&fields=id,slug,title,iframe_url&filter=${encodeURIComponent(`iframe_url~"${quoted(parsed.base)}"`)}`;
    const [game] = (await get(query, fetcher)).items ?? [];
    if (!game) throw new Error('There is no such game on cyoa.cafe.');
    const filter = encodeURIComponent(`game="${quoted(game.id)}"&&content~"cyoaBuild"&&deleted!=true`), codes: string[] = [];
    let total = 0;
    for (let page = 1; codes.length < MOST; page++) {
        const { items = [], totalItems = 0, totalPages = 0 } = await get(`${COMMENTS}?page=${page}&perPage=${PAGE}&sort=-created&fields=content&filter=${filter}`, fetcher);
        total = totalItems;
        codes.push(...items.map((one: { content: string }) => codeOf(one.content)).filter(Boolean));
        if (page >= totalPages) break;
    }
    return { title: game.title, total, codes: codes.slice(0, MOST) };
}
