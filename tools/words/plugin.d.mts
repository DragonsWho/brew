import type { Plugin } from 'vite';
export function isMine(id: string): boolean;
export function translate(code: string, found?: (text: string) => void, many?: (one: string, other: string) => void): { code: string; map: import('magic-string').SourceMap } | undefined;
export function words(): Plugin;
