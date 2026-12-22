/** Gives the player or the author a file to download. */
export function saveFile(content: Blob | string, filename: string, type = 'application/json') {
    const url = URL.createObjectURL(typeof content === 'string' ? new Blob([content], { type }) : content);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
