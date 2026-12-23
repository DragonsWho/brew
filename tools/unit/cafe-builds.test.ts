// Builds of players from cyoa.cafe: the game by its link, page after page, nothing but the codes.
import { expect, it } from 'vitest';
import { cafeBuilds, codeOf } from '$lib/compat/cafe-builds';

const post = (code: string) => `Look!\n\`\`\`cyoa-build\n${JSON.stringify({ cyoaBuild: 1, code, summary: {} })}\n\`\`\`\nbye`;
it('reads the code out of a post', () => {
    expect(codeOf(post('elf,bow/ON#2'))).toBe('elf,bow/ON#2');
    expect(codeOf('```cyoa-build\n{broken\n```')).toBe('');
    expect(codeOf('nothing')).toBe('');
});
it('asks for the game, then for all pages', async () => {
    const asked: string[] = [], pages = [[post('a'), post('b')], ['no build', post('c')]];
    const fetcher = (async (url: string) => {
        asked.push(decodeURIComponent(url));
        const page = Number(/[?&]page=(\d+)/.exec(url)?.[1]);
        return { ok: true, json: async () => page ? { totalItems: 4, totalPages: 2, items: pages[page - 1].map((content) => ({ content })) } : { items: [{ id: 'g1', title: 'Game' }] } };
    }) as unknown as typeof fetch;
    expect(await cafeBuilds('https://cyoa.cafe/game/my-game', fetcher)).toEqual({ title: 'Game', total: 4, codes: ['a', 'b', 'c'] });
    expect(asked[0]).toContain('slug="my-game"');
    expect(asked[1]).toContain('game="g1"');
    expect(asked[1]).toContain('fields=content&');
    await cafeBuilds('https://somebody.cyoa.cafe/game/index.html', fetcher);
    expect(asked[3]).toContain('iframe_url~"https://somebody.cyoa.cafe/game/"');
    await expect(cafeBuilds('hello', fetcher)).rejects.toThrow('not a link');
});
