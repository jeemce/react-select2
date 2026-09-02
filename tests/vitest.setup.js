import jQuery from 'jquery';
import select2 from 'select2';

// Select2 needs a window and jQuery to initialize.
if (typeof globalThis.window !== 'undefined') {
	select2(globalThis.window, jQuery);
	globalThis.$ = jQuery;
	globalThis.jQuery = jQuery;
}
