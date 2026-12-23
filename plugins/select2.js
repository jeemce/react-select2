import $ from 'jquery';
import select2Installer from 'select2';
import defaultPlugin from './default.json';

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export const isPlainObject = (value) =>
	Object.prototype.toString.call(value) === '[object Object]';

/**
 * @template T
 * @param {T} value
 * @returns {T}
 */
export const cloneValue = (value) => {
	if (Array.isArray(value)) {
		return value.map((item) => cloneValue(item));
	}

	if (isPlainObject(value)) {
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [key, cloneValue(item)]),
		);
	}

	return value;
};

/**
 * @param {unknown} baseValue
 * @param {unknown} overrideValue
 * @returns {unknown}
 */
export const mergeObject = (baseValue, overrideValue) => {
	if (!isPlainObject(baseValue)) {
		return cloneValue(overrideValue);
	}

	const mergedValue = cloneValue(baseValue);

	if (!isPlainObject(overrideValue)) {
		return mergedValue;
	}

	for (const [key, nextValue] of Object.entries(overrideValue)) {
		const currentValue = mergedValue[key];
		const shouldMerge = isPlainObject(currentValue) && isPlainObject(nextValue);

		mergedValue[key] = shouldMerge
			? mergeObject(currentValue, nextValue)
			: cloneValue(nextValue);
	}

	return mergedValue;
};

/**
 * @param {unknown} value
 * @param {boolean} multiple
 * @returns {string | number | string[] | number[] | null}
 */
export const normalizeValue = (value, multiple) => {
	if (multiple) {
		if (Array.isArray(value)) {
			return value.map((item) => String(item));
		}

		if (value == null || value === '') {
			return [];
		}

		return [String(value)];
	}

	if (Array.isArray(value)) {
		return value[0] == null ? null : String(value[0]);
	}

	return value == null || value === '' ? null : String(value);
};

/**
 * @param {unknown} leftValue
 * @param {unknown} rightValue
 * @param {boolean} [multiple=false]
 * @returns {boolean}
 */
export const isSameValue = (leftValue, rightValue, multiple = false) => {
	const left = normalizeValue(leftValue, multiple);
	const right = normalizeValue(rightValue, multiple);

	if (left === right) return true;
	if (Array.isArray(left) && Array.isArray(right)) {
		if (left.length !== right.length) return false;
		const sortedLeft = [...left].sort();
		const sortedRight = [...right].sort();
		return sortedLeft.every((val, i) => val === sortedRight[i]);
	}
	return false;
};

/**
 * @param {string} [theme='']
 * @returns {string}
 */
export const resolveThemeName = (theme = '') => {
	if (theme === 'bootstrap3') {
		return 'bootstrap';
	}

	return theme;
};

/**
 * @returns {import('jquery').JQuery}
 */
export const ensureSelect2 = () => {
	if (typeof $.fn.select2 !== 'function' && typeof select2Installer === 'function') {
		select2Installer(globalThis.window, $);
	}

	return $;
};

/**
 * @returns {Record<string, unknown>}
 */
export const getSelect2Defaults = () => {
	if (typeof $.fn.select2 !== 'function') {
		return {};
	}

	return cloneValue($.fn.select2.defaults?.defaults ?? {});
};

/**
 * @param {string} key
 * @param {unknown} value
 * @returns {unknown}
 */
export const setGlobalDefault = (key, value) => {
	const resolvedValue = key === 'theme' ? resolveThemeName(value) : value;

	ensureSelect2();
	$.fn.select2.defaults.set(key, resolvedValue);

	return resolvedValue;
};

/**
 * @param {Record<string, unknown>} defaults
 * @returns {Record<string, unknown>}
 */
export const setGlobalDefaults = (defaults = {}) => {
	for (const [key, value] of Object.entries(defaults)) {
		setGlobalDefault(key, value);
	}

	return getSelect2Defaults();
};

/**
 * @returns {Record<string, unknown>}
 */
export const resetGlobalDefaults = () => {
	if (typeof $.fn.select2 !== 'function') {
		return {};
	}

	$.fn.select2.defaults?.reset?.();

	return getSelect2Defaults();
};

/**
 * @param {import('../select2.d.ts').Select2Plugin} [plugin={}]
 * @param {import('../select2.d.ts').Select2DataItem[]} [option=[]]
 * @param {string} [theme='']
 * @returns {import('../select2.d.ts').Select2Plugin}
 */
export const buildPluginConfig = (plugin = {}, option = [], theme = '') => {
	const mergedPlugin = mergeObject(
		mergeObject(defaultPlugin, getSelect2Defaults()),
		plugin,
	);
	const resolvedTheme = resolveThemeName(theme || mergedPlugin.theme || '');

	if (resolvedTheme) {
		mergedPlugin.theme = resolvedTheme;
	}

	if (option.length > 0) {
		mergedPlugin.data = cloneValue(option);
	}

	return mergedPlugin;
};

/**
 * @returns {import('../select2.d.ts').Select2Plugin}
 */
export const getDefaultPlugin = () => cloneValue(defaultPlugin);