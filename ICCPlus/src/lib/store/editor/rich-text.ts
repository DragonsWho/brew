// Texts of the project and the rich text editor.

function removeNewlinesInsideList(html: string): string {
    let tempInserted = false;

    if (html.startsWith('\n')) {
        html = '__TEMP_NEWLINE__' + html;
        tempInserted = true;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    for (const li of doc.querySelectorAll('li')) {
        for (const node of li.childNodes) {
            if (node.nodeType === Node.TEXT_NODE && node.textContent) {
                node.textContent = node.textContent.replace(/\n/g, '__KEEP_NEWLINE__');
            }
        }
    }

    for (const list of doc.querySelectorAll('ul, ol')) {
        list.innerHTML = list.innerHTML.replace(/\n/g, '');

        const next = list.nextSibling;
        const parent = list.parentNode;

        if (next && parent && parent.lastChild === next) {
            if (next.nodeType === Node.TEXT_NODE && /^\s*$/.test(next.textContent || '')) {
                next.remove();
            }

            if (next.nodeType === Node.ELEMENT_NODE) {
                const el = next as HTMLElement;
                if (el.tagName === 'P' && el.innerHTML.trim() === '') {
                    el.remove();
                }
            }
        }
    }

    let result = doc.body.innerHTML;

    if (tempInserted) {
        result = result.replace('__TEMP_NEWLINE__\n', '');
    }

    return result;
}

/** A text of the project as the HTML the text editor reads: line breaks as <br>, empty lines as <p></p>. */
export function convertNewlinesToBr(str?: string) {
    if (!str) return '';
    let result = str;

    result = removeNewlinesInsideList(result);
    result = result.replace(/\n/g, '<br>');
    result = result.replace(/<p([^>]*)><br><\/p>/gi, '<p></p>');
    result = result.replace(/<\/p><br><p([^>]*)>/gi, '</p><p></p><p$1>');
    result = result.replace(/<\/p>(\s*<br\s*\/?>\s*)+(?=<p[^>]*>)/gi, (match) => {
        const count = (match.match(/<br\s*\/?>/gi) || []).length;
        return '</p>' + '<p></p>'.repeat(count);
    });
    result = result.replace(/ {2,}/g, spaces => spaces.split('').map(() => '&nbsp;').join(''));
    result = result.replace(/__KEEP_NEWLINE__/g, '<br>');

    return result;
}

/** And back. */
export function convertBrToNewlines(str?: string) {
    if (!str) return '';
    let result = str;

    result = result.replace(/<p[^>]*><\/p>/gi, '<br>');
    result = result.replace(/<br\s?>/gi, '\n');
    result = result.replace(/&nbsp;/g, ' ');

    return result;
}
