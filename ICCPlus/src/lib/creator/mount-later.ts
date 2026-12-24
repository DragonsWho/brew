// A form of a choice takes 15-20 ms to make, a big row has hundreds of them. The first ones are made at once, then the
// ones in sight, the rest one by one while the page is idle: in the end all are there, also for the browser's search.
import { flushSync } from 'svelte';

const AT_ONCE = 6;
const waiting = new Map<HTMLElement, () => void>();
let made = 0; // in this frame

/** Whether a form may be made right now: called once per form. */
export function mayMount() {
    if (made === 0) requestAnimationFrame(() => { made = 0; });
    return made++ < AT_ONCE;
}

const whenIdle: (work: (time?: IdleDeadline) => void) => void = typeof requestIdleCallback === 'function' ? requestIdleCallback : (work) => setTimeout(work, 16);
let isWorking = false;

// The forms made above the reader change the height of the page: the browser's scroll anchoring keeps the reader in place.
// Studio switches it off for rows (studio.css), except while this attribute is there.
function setWorking(value: boolean) {
    isWorking = value;
    document.documentElement.toggleAttribute('data-forms-coming', value);
}

function mountOne(node: HTMLElement) {
    const mount = waiting.get(node);
    forget(node);
    if (mount) flushSync(mount);
}

function work(time?: IdleDeadline) {
    do {
        const [node] = waiting.keys();
        if (!node) {
            setWorking(false);
            return;
        }
        mountOne(node);
    } while ((time?.timeRemaining() ?? 0) > 20);
    whenIdle(work);
}

const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) mountOne(target as HTMLElement);
}, { rootMargin: '300px' });

function forget(node: HTMLElement) {
    waiting.delete(node);
    observer.unobserve(node);
}

/** Action on the empty place of a form: calls `mount` when its turn comes. */
export function mountLater(node: HTMLElement, mount: () => void) {
    waiting.set(node, mount);
    observer.observe(node);
    if (!isWorking) {
        setWorking(true);
        whenIdle(work);
    }
    return { destroy: () => forget(node) };
}
