/*
 * Metadata sidecar for the native <input type="checkbox"> element (CSS-only,
 * styled via `.l-checkbox`). The JSDoc below is the single source of truth for
 * the checkbox's reference docs and the generated skill, read by the
 * `native-meta` CEM plugin and emitted into dist/metadata/checkbox.json.
 *
 * Keep this in sync with src/elements/checkbox/checkbox.css.
 */

/**
 * @summary Checkboxes let users select one or more options, or toggle a single setting on or off.
 *
 * @nativeElement input
 * @selector .l-checkbox
 *
 * @cssClass .l-checkbox - Base checkbox style, applied to `<input type="checkbox">`. Inside `l-form-field` a bare checkbox is auto-styled, so the class is optional there.
 *
 * @attribute name - Name submitted with the form. Checkboxes of one group share it: each checked one is sent.
 * @attribute value - Value submitted when the checkbox is checked. Defaults to `on`.
 * @attribute checked - Whether the checkbox is checked.
 * @attribute disabled - Disables the checkbox.
 * @attribute required - Marks the checkbox as required for form submission.
 * @attribute aria-invalid - Set to `true` to force the invalid style (otherwise applied via `:user-invalid`). `l-form-field` manages this automatically.
 *
 * @cssproperty [--size=round(1.25em, 1px)] - Box size. Defaults to `--l-form-control-toggle-size`.
 * @cssproperty [--accent-color=var(--l-form-control-activated-color)] - Checked/indeterminate fill color.
 * @cssproperty [--checkmark-icon=var(--l-form-control-checkmark-icon)] - Shape of the checkmark, as a `url()`. It fills the box: leave a margin around the shape. Only its shape counts, not its colors: the mark takes `--l-form-control-activated-content-color`. For no checkmark, set `linear-gradient(transparent, transparent)`: `none` fills the box instead.
 *
 * @example Default
 * <input type="checkbox" class="l-checkbox" checked />
 *
 * @example In a field (no class needed)
 * <l-form-field>
 *   <label>Subscribe to the newsletter</label>
 *   <input type="checkbox" />
 *   <p class="l-hint">One email a month.</p>
 * </l-form-field>
 */
// JSDoc-only metadata carrier — the CEM analyzer reads the doc comment above; the
// class body is intentionally empty.
// oxlint-disable-next-line typescript/no-extraneous-class
export class CheckboxMeta {}
