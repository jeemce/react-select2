import React, {
	forwardRef,
	useCallback,
	useEffect,
	useImperativeHandle,
	useMemo,
	useRef,
} from 'react';

import {
	buildPluginConfig,
	cloneValue,
	ensureSelect2,
	isSameValue,
	normalizeValue,
} from '../plugins/select2.js';

const $ = ensureSelect2();

/**
 * @typedef {Object} Select2Payload
 * @property {HTMLElement} element
 * @property {JQuery.Event|null} event
 * @property {JQuery<HTMLElement>|null} instance
 * @property {Object} option
 * @property {Object} plugin
 * @value {*} value
 * @property {Array} selected
 */

/**
 * @typedef {Object} Select2WidgetProps
 * @property {*} [value] - Selected value (single string/number, or array for multiple).
 * @property {(value: *) => void} [onChange] - Callback when selection changes.
 * @property {Object} [plugin] - Select2 configuration object (JSON or JS).
 * @property {string} [theme] - Explicit Select2 theme name, overrides plugin.theme.
 * @property {Array} [option] - Select2 data array (JSON or API source).
 * @property {boolean} [disabled] - Forces the widget into disabled state.
 * @property {string} [className] - CSS class name applied to the underlying select.
 * @property {string} [id] - HTML id applied to the underlying select.
 * @property {string} [name] - HTML name applied to the underlying select.
 */

/**
 * Select2Widget — React wrapper for Select2.
 *
 * Renders a bare `<select>` element that gets enhanced with Select2 on mount.
 * Configuration is driven by JSON/JS objects with sensible defaults.
 *
 * @type {React.ForwardRefExoticComponent<Select2WidgetProps & React.RefAttributes<Select2WidgetHandle>>}
 */
const Select2Widget = forwardRef(function Select2Widget(props, ref) {
	const {
		value = null,
		onChange,
		plugin = {},
		theme = '',
		option = [],
		disabled,
		className,
		id,
		name,
		children,
		...restProps
	} = props;

	const selectRef = useRef(null);
	const instanceRef = useRef(null);
	const isSyncingRef = useRef(false);

	// Callback refs — hold the latest versions so event handlers never
	// read stale closures.
	const onChangeRef = useRef(onChange);
	const restPropsRef = useRef(restProps);
	const createPayloadRef = useRef(null);
	const isMultipleRef = useRef(isMultiple);

	// Keep refs in sync on every render.
	onChangeRef.current = onChange;
	restPropsRef.current = restProps;
	isMultipleRef.current = isMultiple;

	const mergedPlugin = useMemo(
		() => buildPluginConfig(plugin, option, theme),
		[plugin, option, theme],
	);

	const isMultiple = useMemo(() => {
		return restProps.multiple === true || mergedPlugin.multiple === true;
	}, [restProps.multiple, mergedPlugin.multiple]);

	const isDisabled = useMemo(() => {
		if (typeof disabled === 'boolean') return disabled;
		return restProps.disabled === true;
	}, [disabled, restProps.disabled]);

	// ── Payload builder ──────────────────────────────────────────────────
	const createPayload = useCallback(
		(event, val) => {
			const currentValue =
				val !== undefined ? val : readValue();
			return {
				element: selectRef.current,
				event: event ?? null,
				instance: instanceRef.current,
				option: cloneValue(option),
				plugin: cloneValue(mergedPlugin),
				value: currentValue,
				selected: instanceRef.current
					? instanceRef.current.select2('data')
					: [],
			};
		},
		[option, mergedPlugin],
	);
	createPayloadRef.current = createPayload;

	// ── Value helpers ────────────────────────────────────────────────────
	const readValue = useCallback(() => {
		if (!instanceRef.current) {
			return normalizeValue(value, isMultiple);
		}
		return normalizeValue(instanceRef.current.val(), isMultiple);
	}, [value, isMultiple]);

	const syncValue = useCallback(() => {
		if (!instanceRef.current || isSyncingRef.current) {
			return;
		}

		const nextValue = normalizeValue(value, isMultiple);
		const currentValue = readValue();

		if (isSameValue(currentValue, nextValue)) {
			return;
		}

		isSyncingRef.current = true;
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

		$el.on('change.react-select2', (event) => {
			if (isSyncingRef.current) return;
			const val = normalizeValue($el.val(), isMultipleRef.current);
			onChangeRef.current?.(val);
		});

		$el.on('select2:open.react-select2', (event) => {
			restPropsRef.current.onOpen?.(createPayloadRef.current(event));
		});

		$el.on('select2:close.react-select2', (event) => {
			restPropsRef.current.onClose?.(createPayloadRef.current(event));
		});

		$el.on('select2:select.react-select2', (event) => {
			restPropsRef.current.onSelect?.(createPayloadRef.current(event));
		});

		$el.on('select2:unselect.react-select2', (event) => {
			restPropsRef.current.onUnselect?.(createPayloadRef.current(event));
		});

		$el.on('select2:clear.react-select2', (event) => {
			restPropsRef.current.onClear?.(createPayloadRef.current(event));
		});
	}, []);

	// ── Mount / unmount ──────────────────────────────────────────────────
	const mountWidget = useCallback(() => {
		if (!selectRef.current) return;

		const instance = $(selectRef.current);
		instanceRef.current = instance;
		instance.select2(mergedPlugin);
		bindEvents();
		syncDisabled();
		syncValue();

		restProps.onReady?.(createPayload(null));
	}, [mergedPlugin, bindEvents, syncDisabled, syncValue, createPayload, restProps]);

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
			return instanceRef.current;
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
		setValue: (val) => {
			if (instanceRef.current) {
				instanceRef.current.val(val).trigger('change');
			}
		},
		open: () => instanceRef.current?.select2('open'),
		close: () => instanceRef.current?.select2('close'),
	}));

	return (
		<select
			ref={selectRef}
			className={className}
			id={id}
			name={name}
			disabled={isDisabled}
			multiple={isMultiple || undefined}
			{...restProps}
		>
			{children}
		</select>
	);
});

Select2Widget.displayName = 'Select2Widget';

export default Select2Widget;
