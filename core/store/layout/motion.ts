// The steps of a CSS animation as an author or an AI writes them. A project may come from anywhere, so they are read again before each use.
const MOVING = /^(transform|translate|rotate|scale|opacity|filter|clip-path|transform-origin|animation-timing-function)$/;
/** Only what moves, turns, sizes or fades. Nothing left: undefined. */
export function readMotion(text: string): string | undefined {
    const steps: string[] = [];
    for (const [, at, body] of text.slice(0, 6000).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/((?:from|to|[\d.]+%)(?:\s*,\s*(?:from|to|[\d.]+%))*)\s*\{([^{}]*)\}/g)) {
        const kept = body.split(';').map((x) => x.trim()).filter((x) => MOVING.test(x.split(':')[0].trim()) && !/url\(|!important|[<>\\@]/i.test(x));
        if (kept.length) steps.push(`${at.replace(/\s+/g, ' ')} { ${kept.join('; ')} }`);
    }
    return steps.length ? steps.slice(0, 40).join('\n') : undefined;
}
/** A name for the steps: the same steps, the same name. */
export const nameOfSteps = (steps: string) => 'own-' + [...steps].reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36);
