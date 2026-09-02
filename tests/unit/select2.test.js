import { describe, expect, it } from 'vitest';
import {
	buildPluginConfig,
	cloneValue,
	getDefaultPlugin,
	isPlainObject,
	isSameValue,
	mergeObject,
	normalizeValue,
	resolveThemeName,
} from '../../plugins/select2.js';

describe('isPlainObject', () => {
	it('returns true for plain objects', () => {
		expect(isPlainObject({})).toBe(true);
		expect(isPlainObject({ a: 1 })).toBe(true);
	});

	it('returns false for non-plain objects', () => {
		expect(isPlainObject(null)).toBe(false);
		expect(isPlainObject(undefined)).toBe(false);
		expect(isPlainObject([])).toBe(false);
		expect(isPlainObject('string')).toBe(false);
		expect(isPlainObject(42)).toBe(false);
	});
});

describe('cloneValue', () => {
	it('clones nested objects', () => {
		const original = { a: { b: 1 }, c: [2, 3] };
		const cloned = cloneValue(original);

		expect(cloned).toEqual(original);
		expect(cloned).not.toBe(original);
		expect(cloned.a).not.toBe(original.a);
		expect(cloned.c).not.toBe(original.c);
	});

	it('returns primitives as-is', () => {
		expect(cloneValue(42)).toBe(42);
		expect(cloneValue('hello')).toBe('hello');
		expect(cloneValue(null)).toBe(null);
	});
});

describe('mergeObject', () => {
	it('deep-merges nested plain objects', () => {
		const base = { a: { b: 1, c: 2 }, d: 3 };
		const override = { a: { c: 99 }, e: 5 };
		const result = mergeObject(base, override);

		expect(result).toEqual({ a: { b: 1, c: 99 }, d: 3, e: 5 });
	});

	it('replaces non-object values', () => {
		const result = mergeObject({ a: 1 }, { a: 2 });
		expect(result).toEqual({ a: 2 });
	});

	it('clones result so originals are not mutated', () => {
		const base = { a: 1 };
		const override = { b: 2 };
		const result = mergeObject(base, override);

		expect(result).toEqual({ a: 1, b: 2 });
		expect(result).not.toBe(base);
	});
});

describe('normalizeValue', () => {
	it('normalizes single values to string', () => {
		expect(normalizeValue(1, false)).toBe('1');
		expect(normalizeValue('abc', false)).toBe('abc');
	});

	it('returns null for empty single values', () => {
		expect(normalizeValue(null, false)).toBe(null);
		expect(normalizeValue('', false)).toBe(null);
	});

	it('normalizes multiple values to string array', () => {
		expect(normalizeValue([1, 2], true)).toEqual(['1', '2']);
		expect(normalizeValue('abc', true)).toEqual(['abc']);
	});

	it('returns empty array for empty multiple values', () => {
		expect(normalizeValue(null, true)).toEqual([]);
		expect(normalizeValue('', true)).toEqual([]);
	});

	it('extracts first element from array for single mode', () => {
		expect(normalizeValue(['1', '2'], false)).toBe('1');
	});
});

describe('isSameValue', () => {
	it('returns true for identical single values', () => {
		expect(isSameValue('a', 'a')).toBe(true);
		expect(isSameValue(1, 1)).toBe(true);
	});

	it('returns true for null/empty comparisons', () => {
		expect(isSameValue(null, null)).toBe(true);
		expect(isSameValue('', '')).toBe(true);
	});

	it('returns false for different single values', () => {
		expect(isSameValue('a', 'b')).toBe(false);
		expect(isSameValue('1', '2')).toBe(false);
	});
});

describe('resolveThemeName', () => {
	it('maps bootstrap3 to bootstrap', () => {
		expect(resolveThemeName('bootstrap3')).toBe('bootstrap');
	});

	it('returns other themes unchanged', () => {
		expect(resolveThemeName('default')).toBe('default');
		expect(resolveThemeName('bootstrap5')).toBe('bootstrap5');
	});
});

describe('getDefaultPlugin', () => {
	it('returns a clone of default config', () => {
		const a = getDefaultPlugin();
		const b = getDefaultPlugin();

		expect(a).toEqual(b);
		expect(a).not.toBe(b);
	});
});

describe('buildPluginConfig', () => {
	it('merges defaults with custom plugin', () => {
		const result = buildPluginConfig({ allowClear: true }, [], '');
		expect(result.allowClear).toBe(true);
		expect(result.theme).toBe('default');
	});

	it('injects option data when provided', () => {
		const option = [{ id: '1', text: 'One' }];
		const result = buildPluginConfig({}, option, '');
		expect(result.data).toEqual(option);
	});

	it('resolves theme prop override', () => {
		const result = buildPluginConfig({ theme: 'default' }, [], 'bootstrap5');
		expect(result.theme).toBe('bootstrap5');
	});
});
