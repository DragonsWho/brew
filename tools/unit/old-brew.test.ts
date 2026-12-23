// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest';
import { forgetOldBrewKeys } from '$lib/store/editor/old-brew';

beforeEach(() => localStorage.clear());

test('keys of the old Brew go, its projects and our own records stay', () => {
    localStorage.setItem('cyoa-llm-key-openrouter', 'secret');
    localStorage.setItem('roboflow_api_key', 'secret');
    localStorage.setItem('cyoa_autosave_0', '{}');
    localStorage.setItem('cafeiccAccount', '{}');
    forgetOldBrewKeys();
    expect(Object.keys(localStorage).sort()).toEqual(['cafeiccAccount', 'cyoa_autosave_0']);
});
