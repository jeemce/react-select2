import React, {
	forwardRef,
	useCallback,
	useEffect,
	useImperativeHandle,
	useMemo,
	useRef,
} from 'react';

// Import runtime functions
import {
	buildPluginConfig,
	cloneValue,
	ensureSelect2,
	isSameValue,
	normalizeValue,
} from '../plugins/select2.js';

const $ = ensureSelect2();

// ── Types ────────────────────────────────────────────────────────────────

interface Select2Plugin {
	multiple?: boolean;
	theme?: string;
	data?: Array<{ id: string | number; text: string }>;
	width?: string | ((element: HTMLElement) => string);
	placeholder?: string;
	allowClear?: boolean;
	[key: string]: unknown;
}

interface Select2DataItem {
	id: string | number;
	text: string;
	disabled?: boolean;
	selected?: boolean;
	element?: HTMLElement;
	[attr: string]: unknown;
}

interface Select2Payload {
	element: HTMLSelectElement | null;
	event: unknown;
	instance: unknown;
	option: unknown;
	plugin: Select2Plugin;
	value: string | number | string[] | number[] | null;
	selected: Select2DataItem[];
}

// Props that are specific to Select2Widget (not passed to native <select>)
interface Select2WidgetInternalProps {
	onReady?: (payload: Select2Payload) => void;
	onOpen?: (payload: Select2Payload) => void;
	onClose?: (payload: Select2Payload) => void;
	onSelect?: (payload: Select2Payload) => void;
	onUnselect?: (payload: Select2Payload) => void;
	onClear?: (payload: Select2Payload) => void;
}

// Props that are passed to the native <select> element
type Select2WidgetHTMLProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'multiple' | 'disabled'> & {
	multiple?: boolean;
	disabled?: boolean;
};

// Full props type combining internal and HTML props
type Select2WidgetProps = Select2WidgetInternalProps & Select2WidgetHTMLProps & {
	value?: string | number | string[] | number[] | null;
	onChange?: (value: string | number | string[] | number[] | null) => void;
	plugin?: Select2Plugin;
	theme?: string;
	option?: Select2DataItem[];
	children?: React.ReactNode;
};

interface Select2WidgetHandle {
	get instance(): unknown;
	get select2(): unknown;
	get element(): HTMLSelectElement | null;
	destroy(): void;
	rebuild(): void;
	getValue(): string | number | string[] | number[] | null;
	setValue(val: string | number | string[] | number[]): void;
	open(): void;
	close(): void;
}

// Internal type for jQuery instance with Select2 methods
type Select2JQuery = {
	val(): string | string[] | number | number[] | null;
	val(value: string | string[] | number | number[] | null): Select2JQuery;
	prop(propertyName: string): unknown;
	prop(propertyName: string, value: unknown): Select2JQuery;
	data(key: string): unknown;
	data(key: string, value: unknown): Select2JQuery;
	on(events: string, handler: (event: unknown, ...args: unknown[]) => void): Select2JQuery;
	off(events: string): Select2JQuery;
	select2(method: 'destroy'): Select2JQuery;
	select2(method: 'open'): Select2JQuery;
	select2(method: 'close'): Select2JQuery;
	select2(method: 'data'): Select2DataItem[];
	select2(options: Record<string, unknown>): Select2JQuery;
	trigger(eventType: string): Select2JQuery;
};

// Type assertions for imported functions (since TypeScript doesn't pick up .d.ts for .js imports)
const normalizeValueTyped = normalizeValue as (
	value: unknown,
	multiple: boolean
) => string | number | string[] | number[] | null;

const isSameValueTyped = isSameValue as (
	leftValue: unknown,
	rightValue: unknown,
	multiple?: boolean
) => boolean;

const buildPluginConfigTyped = buildPluginConfig as (
	plugin?: Select2Plugin,
	option?: Select2DataItem[],
	theme?: string
) => Select2Plugin;

const cloneValueTyped = cloneValue as <T>(value: T) => T;

// ── Component ────────────────────────────────────────────────────────────

/**
 * Select2Widget — React wrapper for Select2.
 *
 * Renders a bare `<select>` element that gets enhanced with Select2 on mount.
 * Configuration is driven by JSON/JS objects with sensible defaults.
 */
const Select2Widget = forwardRef<Select2WidgetHandle, Select2WidgetProps>(
	function Select2Widget(props, ref) {
		const {
			value = null,
			onChange,
			plugin = {},
			theme = '',
			option = [],
			disabled: disabledProp,
			className,
			id,
			name,
			children,
			// Select2-specific callbacks - not passed to native select
			onReady,
			onOpen,
			onClose,
			onSelect,
			onUnselect,
			onClear,
			multiple: multipleProp,
			disabled: disabledHtmlProp,
			...htmlProps
		} = props;

		// Compute derived state early so refs can use them
		const mergedPlugin = useMemo(
			() => buildPluginConfigTyped(plugin as Select2Plugin, option as Select2DataItem[], theme),
			[plugin, option, theme],
		);

		const isMultiple = useMemo(() => {
			return multipleProp === true || mergedPlugin.multiple === true;
		}, [multipleProp, mergedPlugin.multiple]);

		const isDisabled = useMemo(() => {
			if (typeof disabledProp === 'boolean') return disabledProp;
			return disabledHtmlProp === true;
		}, [disabledProp, disabledHtmlProp]);

		const selectRef = useRef<HTMLSelectElement>(null);
		const instanceRef = useRef<Select2JQuery | null>(null);
		const isSyncingRef = useRef(false);

		// Callback refs — hold the latest versions so event handlers never
		// read stale closures.
		const onChangeRef = useRef(onChange);
		const callbacksRef = useRef({ onReady, onOpen, onClose, onSelect, onUnselect, onClear });
		const createPayloadRef = useRef<((event: unknown, val?: unknown) => Select2Payload) | null>(null);
		const isMultipleRef = useRef(isMultiple);

		// Keep refs in sync on every render.
		onChangeRef.current = onChange;
		callbacksRef.current = { onReady, onOpen, onClose, onSelect, onUnselect, onClear };
		isMultipleRef.current = isMultiple;

		// ── Payload builder ──────────────────────────────────────────────────
		const createPayload = useCallback(
			(event: unknown, val?: unknown): Select2Payload => {
				const currentValue =
					val !== undefined
						? (val as string | number | string[] | number[] | null)
						: readValue();
				return {
					element: selectRef.current,
					event: event ?? null,
					instance: instanceRef.current,
					option: cloneValueTyped(option),
					plugin: cloneValueTyped(mergedPlugin),
					value: currentValue,
					selected: instanceRef.current
						? instanceRef.current.select2('data')
						: [],
				};
			},
			// Deps are stable because we read current values from refs inside
			[],
		);
		createPayloadRef.current = createPayload;

		// ── Value helpers ────────────────────────────────────────────────────
		const readValue = useCallback((): string | number | string[] | number[] | null => {
			if (!instanceRef.current) {
				return normalizeValueTyped(value, isMultiple);
			}
			// eslint-disable-next-line @typescript-eslint/no-unsafe-return
			return normalizeValueTyped(instanceRef.current.val() as string | string[] | number | number[] | null, isMultiple);
		}, [value, isMultiple]);

		const syncValue = useCallback(() => {
			if (!instanceRef.current || isSyncingRef.current) {
				return;
			}

			const nextValue = normalizeValueTyped(value, isMultiple);
			const currentValue = readValue();

			if (isSameValueTyped(currentValue, nextValue, isMultiple)) {
				return;
			}

			isSyncingRef.current = true;
			// eslint-disable-next-line @typescript-eslint/no-unsafe-call
			instanceRef.current.val(nextValue).trigger('change');
			isSyncingRef.current = false;
		}, [value, isMultiple, readValue]);

		const syncDisabled = useCallback(() => {
			if (!instanceRef.current) return;
			instanceRef.current.prop('disabled', isDisabled);
		}, [isDisabled]);

		// ── Event binding ────────────────────────────────────────────────────
		// Bound once on mount; reads latest callbacks from refs so it never
		// goes stale.
		const bindEvents = useCallback(() => {
			const $el = instanceRef.current;
			if (!$el) return;

			$el.on('change.react-select2', (event: unknown) => {
				if (isSyncingRef.current) return;
				// eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument
				const val = normalizeValueTyped($el.val() as string | string[] | number | number[] | null, isMultipleRef.current);
				onChangeRef.current?.(val);
			});

			$el.on('select2:open.react-select2', (event: unknown) => {
				const payload = createPayloadRef.current?.(event);
				if (payload) callbacksRef.current.onOpen?.(payload);
			});

			$el.on('select2:close.react-select2', (event: unknown) => {
				const payload = createPayloadRef.current?.(event);
				if (payload) callbacksRef.current.onClose?.(payload);
			});

			$el.on('select2:select.react-select2', (event: unknown) => {
				const payload = createPayloadRef.current?.(event);
				if (payload) callbacksRef.current.onSelect?.(payload);
			});

			$el.on('select2:unselect.react-select2', (event: unknown) => {
				const payload = createPayloadRef.current?.(event);
				if (payload) callbacksRef.current.onUnselect?.(payload);
			});

			$el.on('select2:clear.react-select2', (event: unknown) => {
				const payload = createPayloadRef.current?.(event);
				if (payload) callbacksRef.current.onClear?.(payload);
			});
		}, []);

		// ── Mount / unmount ──────────────────────────────────────────────────
		const mountWidget = useCallback(() => {
			if (!selectRef.current) return;

			try {
				const instance = $(selectRef.current) as Select2JQuery;
				instanceRef.current = instance;
				instance.select2(mergedPlugin as Record<string, unknown>);
				bindEvents();
				syncDisabled();
				syncValue();

				const payload = createPayload(null);
				callbacksRef.current.onReady?.(payload);
			} catch (error) {
				console.error('[react-select2] Failed to initialize Select2:', error);
			}
		}, [mergedPlugin, bindEvents, syncDisabled, syncValue, createPayload]);

		const unmountWidget = useCallback(() => {
			const $el = instanceRef.current;
			if (!$el) return;

			$el.off('.react-select2');

			if ($el.data('select2')) {
				$el.select2('destroy');
			}

			instanceRef.current = null;
		}, []);

		const rebuildWidget = useCallback(() => {
			if (!instanceRef.current) return;
			unmountWidget();
			mountWidget();
		}, [unmountWidget, mountWidget]);

		// ── Effects ──────────────────────────────────────────────────────────

		// Initial mount
		useEffect(() => {
			mountWidget();
			return () => unmountWidget();
		}, []); // eslint-disable-line react-hooks/exhaustive-deps

		// Rebuild when plugin / option / theme / multiple change
		useEffect(() => {
			rebuildWidget();
		}, [mergedPlugin, theme, option, isMultiple]); // eslint-disable-line react-hooks/exhaustive-deps

		// Sync controlled value from parent
		useEffect(() => {
			syncValue();
		}, [value]); // eslint-disable-line react-hooks/exhaustive-deps

		// Sync disabled state
		useEffect(() => {
			syncDisabled();
		}, [isDisabled]); // eslint-disable-line react-hooks/exhaustive-deps

		// ── Imperative handle ────────────────────────────────────────────────
		useImperativeHandle(ref, () => ({
			get instance() {
				return instanceRef.current as unknown;
			},
			get select2() {
				return instanceRef.current?.data('select2') ?? null;
			},
			get element() {
				return selectRef.current;
			},
			destroy: unmountWidget,
			rebuild: rebuildWidget,
			getValue: readValue,
			setValue: (val: string | number | string[] | number[]) => {
				if (instanceRef.current) {
					// eslint-disable-next-line @typescript-eslint/no-unsafe-call
					instanceRef.current.val(val).trigger('change');
				}
			},
			open: () => {
				instanceRef.current?.select2('open');
			},
			close: () => {
				instanceRef.current?.select2('close');
			},
		}));

		return (
			<select
				ref={selectRef}
				className={className}
				id={id}
				name={name}
				disabled={isDisabled}
				multiple={isMultiple || undefined}
				{...htmlProps}
			>
				{children}
			</select>
		);
	}
);

Select2Widget.displayName = 'Select2Widget';

export default Select2Widget;