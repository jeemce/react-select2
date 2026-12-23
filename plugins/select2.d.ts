import type { JQuery } from 'jquery';
import type { Select2Options } from 'select2';

export interface Select2Plugin extends Partial<Select2Options> {
	multiple?: boolean;
	theme?: string;
	data?: Array<{ id: string | number; text: string }>;
	width?: string | ((element: HTMLElement) => string);
	placeholder?: string;
	allowClear?: boolean;
	[key: string]: unknown;
}

export interface Select2DataItem {
	id: string | number;
	text: string;
	disabled?: boolean;
	selected?: boolean;
	element?: HTMLElement;
	[attr: string]: unknown;
}

export const isPlainObject: (value: unknown) => boolean;
export const cloneValue: <T>(value: T) => T;
export const mergeObject: (baseValue: unknown, overrideValue: unknown) => unknown;
export const normalizeValue: (value: unknown, multiple: boolean) => string | number | string[] | number[] | null;
export const isSameValue: (leftValue: unknown, rightValue: unknown, multiple?: boolean) => boolean;
export const resolveThemeName: (theme?: string) => string;
export const ensureSelect2: () => JQuery;
export const getSelect2Defaults: () => Record<string, unknown>;
export const setGlobalDefault: (key: string, value: unknown) => unknown;
export const setGlobalDefaults: (defaults: Record<string, unknown>) => Record<string, unknown>;
export const resetGlobalDefaults: () => Record<string, unknown>;
export const buildPluginConfig: (plugin?: Select2Plugin, option?: Select2DataItem[], theme?: string) => Select2Plugin;
export const getDefaultPlugin: () => Select2Plugin;

declare const defaultPlugin: Select2Plugin;
export default defaultPlugin;