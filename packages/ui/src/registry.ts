/** Every component base name the library ships. */
// #region generated from elements.json by packages/ui/scripts/generate-element-lists.mjs
export type ElementBaseName =
  | 'alert'
  | 'alert-dialog'
  | 'avatar'
  | 'badge'
  | 'button-group'
  | 'calendar'
  | 'carousel'
  | 'carousel-item'
  | 'combobox'
  | 'command'
  | 'command-group'
  | 'command-item'
  | 'data-table'
  | 'dialog'
  | 'divider'
  | 'drawer'
  | 'dropdown'
  | 'dropdown-group'
  | 'dropdown-item'
  | 'file-input'
  | 'form-field'
  | 'icon'
  | 'input-group'
  | 'kbd'
  | 'number-input'
  | 'otp-input'
  | 'period-picker'
  | 'popover'
  | 'prose-editor'
  | 'qr-code'
  | 'rating'
  | 'segmented-control'
  | 'select'
  | 'skeleton'
  | 'slider'
  | 'spinner'
  | 'sticky-bar'
  | 'stories'
  | 'stories-viewer'
  | 'story'
  | 'tab-nav'
  | 'tabs'
  | 'tag'
  | 'color-scheme-icon'
  | 'toast'
  | 'toast-item'
  | 'tooltip'
  | 'tree'
  | 'tree-item'
  | 'tree-select';
// #endregion generated

let _elementPrefix = 'l';
let _cssPrefix = 'l';
const _registered = new Set<ElementBaseName>();

/** Set the global prefix. Must be called before defining elements. */
export function setPrefix(prefix: { element: string; css: string }): void {
  _elementPrefix = prefix.element;
  _cssPrefix = prefix.css;
}

/** Get the current prefixes. */
export function getPrefix(): { element: string; css: string } {
  return { element: _elementPrefix, css: _cssPrefix };
}

/** Derive the full tag name from element prefix + base name. */
export function tagName(baseName: ElementBaseName): string {
  return `${_elementPrefix}-${baseName}`;
}

/** Prefix a CSS class name. `cls('toast-icon')` → `'l-toast-icon'` */
export function cls(name: string): string {
  return `${_cssPrefix}-${name}`;
}

/** Generate a globally unique prefixed ID. `uniqueId('toast')` → `'l:toast:1'` */
let _uid = 0;
export function uniqueId(base: string): string {
  return `${_cssPrefix}:${base}:${++_uid}`;
}

/** Check if a base name is already registered. */
export function isRegistered(baseName: ElementBaseName): boolean {
  return _registered.has(baseName);
}

/** Mark a base name as registered. Called internally by define(). */
export function markRegistered(baseName: ElementBaseName): void {
  _registered.add(baseName);
}
