import type { ReactNode } from 'react';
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

export interface Select2Payload {
	element: HTMLElement | null;
	event: JQuery.TriggeredEvent | null;
	instance: JQuery<HTMLElement> | null;
	option: unknown;
	plugin: Select2Plugin;
	value: string | number | string[] | number[] | null;
	selected: Select2DataItem[];
}

export interface Select2WidgetProps {
	value?: string | number | string[] | number[] | null;
	onChange?: (value: string | number | string[] | number[] | null) => void;
	plugin?: Select2Plugin;
	theme?: string;
	option?: Select2DataItem[];
	disabled?: boolean;
	className?: string;
	id?: string;
	name?: string;
	children?: ReactNode;
	onReady?: (payload: Select2Payload) => void;
	onOpen?: (payload: Select2Payload) => void;
	onClose?: (payload: Select2Payload) => void;
	onSelect?: (payload: Select2Payload) => void;
	onUnselect?: (payload: Select2Payload) => void;
	onClear?: (payload: Select2Payload) => void;
	[attr: string]: unknown;
}

export interface Select2WidgetHandle {
	get instance(): JQuery<HTMLElement> | null;
	get select2(): unknown | null;
	get element(): HTMLElement | null;
	destroy(): void;
	rebuild(): void;
	getValue(): string | number | string[] | number[] | null;
	setValue(val: string | number | string[] | number[]): void;
	open(): void;
	close(): void;
}

export const Select2Widget: React.ForwardRefExoticComponent<Select2WidgetProps & React.RefAttributes<Select2WidgetHandle>>;

declare const _default: React.ForwardRefExoticComponent<Select2WidgetProps & React.RefAttributes<Select2WidgetHandle>>;
export default _default;

// ── Plugin function types ────────────────────────────────────────────────

export type IsPlainObject = (value: unknown) => boolean;

export type CloneValue = <T>(value: T) => T;

export type MergeObject = (baseValue: unknown, overrideValue: unknown) => unknown;

export type NormalizeValue = (value: unknown, multiple: boolean) => string | number | string[] | number[] | null;

export type IsSameValue = (leftValue: unknown, rightValue: unknown, multiple?: boolean) => boolean;

export type ResolveThemeName = (theme?: string) => string;

export type EnsureSelect2 = () => JQuery;

export type GetSelect2Defaults = () => Record<string, unknown>;

export type SetGlobalDefault = (key: string, value: unknown) => unknown;

export type SetGlobalDefaults = (defaults: Record<string, unknown>) => Record<string, unknown>;

export type ResetGlobalDefaults = () => Record<string, unknown>;

export type BuildPluginConfig = (plugin?: Select2Plugin, option?: Select2DataItem[], theme?: string) => Select2Plugin;

export type GetDefaultPlugin = () => Select2Plugin;