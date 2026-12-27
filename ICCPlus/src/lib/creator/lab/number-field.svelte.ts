import type { Attachment } from 'svelte/attachments';

/** A number field that is not rewritten while it is typed in: "-0" would come back as "0" and lose its minus. The text is put right
 *  when the field is left; a value changed from outside (undo, another card) shows at once. */
export function numberField(value: () => unknown, save: (n: number) => void): Attachment<HTMLInputElement> {
    return (input) => {
        const show = () => { input.value = String(value() ?? ''); };
        const type = () => {
            const n = input.valueAsNumber;
            if (Number.isNaN(n)) return;
            save(n);
            typed.set(input, value());
        };
        const leave = () => { typed.delete(input); show(); };
        $effect(() => {
            const now = value();
            if (document.activeElement === input && typed.has(input) && typed.get(input) === now) return;
            typed.delete(input);
            show();
        });
        input.addEventListener('input', type);
        input.addEventListener('blur', leave);
        return () => { input.removeEventListener('input', type); input.removeEventListener('blur', leave); };
    };
}
/** What the typing in a field has last stored. */
const typed = new WeakMap<HTMLInputElement, unknown>();
