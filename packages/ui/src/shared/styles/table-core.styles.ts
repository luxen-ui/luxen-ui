import { unsafeCSS } from 'lit';
import raw from './table-core.css?inline';

/**
 * Wrapper module for the shared `.l-table` look. `unsafeCSS()` is called once
 * here so every shadow-DOM element that renders a `.l-table` shares one
 * `CSSResult` (one constructed `CSSStyleSheet`, not one per importer).
 */
export default unsafeCSS(raw);
