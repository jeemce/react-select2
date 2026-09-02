# react-select2

React component wrapper for Select2 with JSON/JS-based configuration and importable default settings.

## Install

```bash
npm install react-select2
npm install react react-dom jquery select2
```

Peer dependencies: `react`, `react-dom`, `jquery`, `select2`.

## Package Layout

```text
./package.json
./widgets/select2.tsx
./plugins/default.json
./plugins/select2.js
./tests/
./docs/
```

## Basic Usage

```tsx
import { useState } from 'react';
import Select2Widget from 'react-select2';
import defaultPlugin from 'react-select2/plugins/default.json';

const options = [
	{ id: '1', text: 'One' },
	{ id: '2', text: 'Two' },
];

function App() {
	const [value, setValue] = useState(null);

	return (
		<Select2Widget
			value={value}
			onChange={setValue}
			plugin={{
				...defaultPlugin,
				allowClear: true,
				placeholder: 'Choose one',
			}}
			option={options}
		/>
	);
}
```

## Multiple Select

```tsx
<Select2Widget
	value={selectedValues}
	onChange={setSelectedValues}
	plugin={{ ...defaultPlugin, multiple: true }}
	option={options}
/>
```

## Global Defaults

Global defaults apply to all Select2Widget instances:

```js
$.fn.select2.defaults.set('theme', 'classic');
```

Or use the package helpers:

```js
import { setGlobalDefault, setGlobalDefaults } from 'react-select2/plugins/select2.js';

setGlobalDefault('theme', 'classic');
setGlobalDefaults({ allowClear: true, placeholder: 'Choose one' });
```

## Theme Usage

Themes can be set via the `theme` prop or `plugin.theme`, with the `theme` prop taking precedence.

```tsx
<Select2Widget
	value={value}
	onChange={setValue}
	plugin={defaultPlugin}
	theme="bootstrap5"
/>
```

## Props

| Prop | Type | Description |
|------|------|-------------|
| `value` | `string \| number \| string[] \| null` | Selected value (single or array for multiple) |
| `onChange` | `(value) => void` | Callback when selection changes |
| `plugin` | `Object` | Select2 configuration object (JSON or JS) |
| `theme` | `string` | Explicit Select2 theme name, overrides `plugin.theme` |
| `option` | `Array` | Select2 data array (JSON or API source) |
| `disabled` | `boolean` | Forces the widget into disabled state |
| `className` | `string` | CSS class on the underlying `<select>` |
| `id` | `string` | HTML id on the underlying `<select>` |
| `name` | `string` | HTML name on the underlying `<select>` |

## Ref Methods

Use `ref` to access the underlying Select2 instance:

```tsx
const ref = useRef(null);

// ref.current.instance   — jQuery element
// ref.current.select2    — Select2 instance
// ref.current.element    — native <select> element
// ref.current.destroy()  — tear down Select2
// ref.current.rebuild()  — re-initialize Select2
// ref.current.getValue() — read current value
// ref.current.setValue(v)— set value programmatically
// ref.current.open()     — open dropdown
// ref.current.close()    — close dropdown
```

## Event Callback Props

These callbacks receive a payload object `{ element, event, instance, option, plugin, value, selected }`:

| Prop | Fires when |
|------|------------|
| `onReady` | Widget is mounted |
| `onOpen` | Dropdown opens |
| `onClose` | Dropdown closes |
| `onSelect` | An option is selected |
| `onUnselect` | An option is unselected |
| `onClear` | Selection is cleared |

## Notes

- `plugins/default.json` provides package defaults.
- `plugins/select2.js` exports helpers for config merging, value normalization, and global defaults.
- Always use ES modules (`import`/`export`).
- The component is a controlled component — pass `value` and `onChange` to drive it.
