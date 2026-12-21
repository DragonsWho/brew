// Lab 'settings-scope': tag each Global Settings control as "editor" (only changes how the editor works
// for the author) or "game" (changes what players see). Checked against which settings the viewer reads.
// Display only: sets data-lab-scope on the control; lab.css draws the tag.
const EDITOR_ONLY = new Set([
    'Enable Auto Save', 'Auto Save Interval', 'Enable Mode Switch Shortcuts', 'Enable Edit Button for Choice',
    'Confirm Before Deleting a Row', 'Confirm Before Deleting a Choice', 'Confirm Before Select/Deselect All',
    'Image Cropper Position', 'Enable Auto Image Compression', 'Enable Text Editor', 'Add Prefix to ID on Creation',
    'Length of Row Id to be generated', 'Length of Choice Id to be generated', 'Enable Toolbar Button to Add Row',
    'Enable Design Group Button in Choice', 'Hide Debug Title of Choices', 'Hide Images in the Edit Mode',
    'Hide Row Menu When Requirements Are Not Met', 'Show Menu on Top',
]);
const CONTROLS = '.mdc-form-field, .mdc-text-field, .mdc-select';

function tag(root: HTMLElement) {
    root.querySelectorAll(CONTROLS).forEach((el) => {
        const label = (el.querySelector('label, .mdc-floating-label')?.textContent ?? '').trim();
        if (!label) return;
        const scope = EDITOR_ONLY.has(label) ? 'editor' : 'game';
        if ((el as HTMLElement).dataset.labScope !== scope) (el as HTMLElement).dataset.labScope = scope;
    });
}

export function watchSettingsScope(root: HTMLElement): () => void {
    let t: ReturnType<typeof setTimeout> | undefined;
    const later = () => { clearTimeout(t); t = setTimeout(() => tag(root), 60); };
    const mo = new MutationObserver(later);
    mo.observe(root, { childList: true, subtree: true });
    later();
    return () => { mo.disconnect(); clearTimeout(t); root.querySelectorAll('[data-lab-scope]').forEach((el) => delete (el as HTMLElement).dataset.labScope); };
}
