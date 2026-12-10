/**
 * Engine features some skins enhance with. A test of that enhancement runs only
 * where the feature exists; elsewhere the browser keeps its own control, which
 * is the documented fallback and not ours to test.
 */

/** Customizable select: `appearance: base-select`, `::picker-icon`, `<selectedcontent>`. */
export const HAS_BASE_SELECT = CSS.supports('appearance: base-select');

/** The date input's native picker button, re-skinned by `input.css`. */
export const HAS_CALENDAR_PICKER_INDICATOR = CSS.supports(
  'selector(::-webkit-calendar-picker-indicator)',
);

/** The search input's native clear button, re-skinned by `input.css`. */
export const HAS_SEARCH_CANCEL_BUTTON = CSS.supports('selector(::-webkit-search-cancel-button)');
