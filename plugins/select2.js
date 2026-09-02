import $ from 'jquery';
import select2Installer from 'select2';
import defaultPlugin from './default.json';

export const isPlainObject = (value) =>
	Object.prototype.toString.call(value) === '[object Object]';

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

export const isSameValue = (leftValue, rightValue) => {
	const left = normalizeValue(leftValue, false);
	const right = normalizeValue(rightValue, false);

	if (left === right) return true;
	if (Array.isArray(left) && Array.isArray(right)) {
		if (left.length !== right.length) return false;
		const sortedLeft = [...left].sort();
		const sortedRight = [...right].sort();
		return sortedLeft.every((val, i) => val === sortedRight[i]);
	}
	return false;
};

export const resolveThemeName = (theme = '') => {
	if (theme === 'bootstrap3') {
		return 'bootstrap';
	}

	return theme;
};

export const ensureSelect2 = () => {
	if (typeof $.fn.select2 !== 'function' && typeof select2Installer === 'function') {
		select2Installer(globalThis.window, $);
	}

	return $;
};

export const getSelect2Defaults = () => {
	if (typeof $.fn.select2 !== 'function') {
		return {};
	}

	return cloneValue($.fn.select2.defaults?.defaults ?? {});
};

export const setGlobalDefault = (key, value) => {
	const resolvedValue = key === 'theme' ? resolveThemeName(value) : value;

	ensureSelect2();
	$.fn.select2.defaults.set(key, resolvedValue);

	return resolvedValue;
};

export const setGlobalDefaults = (defaults = {}) => {
	for (const [key, value] of Object.entries(defaults)) {
		setGlobalDefault(key, value);
	}

	return getSelect2Defaults();
};

export const resetGlobalDefaults = () => {
	if (typeof $.fn.select2 !== 'function') {
		return {};
	}

	$.fn.select2.defaults?.reset?.();

	return getSelect2Defaults();
};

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

export const getDefaultPlugin = () => cloneValue(defaultPlugin);
