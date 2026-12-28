/*
 * Metadata sidecar for the native <input type="checkbox" role="switch"> element
 * (CSS-only, styled via `.l-switch`). The JSDoc below is the single source of
 * truth for the switch's reference docs and the generated skill, read by the
 * `native-meta` CEM plugin and emitted into dist/metadata/switch.json.
 *
 * Keep this in sync with src/elements/switch/switch.css.
 */

/**
 * @summary Toggles a setting on or off, with immediate effect.
 *
 * @nativeElement input
 * @selector .l-switch
 *
 * @cssClass .l-switch - Base switch style, applied to `<input type="checkbox" role="switch">`. The `role="switch"` is required so assistive tech announces "on/off" (not "checked") and `l-form-field` lays it out inline. Inside `l-form-field` a bare switch is auto-styled, so the class is optional there.
 *
 * @attribute role - Must be `switch`. Promotes the native checkbox to a switch for assistive tech and triggers the switch skin / inline field layout.
 * @attribute checked - Whether the switch is on.
 * @attribute disabled - Disables the switch.
 * @attribute data-on-off-marks - Shows an I on the track when the switch is on and an O when it is off. They always show for readers who ask for more contrast, and in forced-colors mode.
 * @attribute required - Marks the switch as required for form submission.
 * @attribute aria-invalid - Set to `true` to force the invalid style (otherwise applied via `:user-invalid`). `l-form-field` manages this automatically.
 *
 * @cssproperty [--size=round(1.25em, 1px)] - Track height; the whole control scales from it. Defaults to `--l-form-control-toggle-size`.
 * @cssproperty [--accent-color=var(--l-form-control-activated-color)] - Track fill when on.
 * @cssproperty [--border-radius=999px] - Corner radius of the track. The thumb follows, smaller by `--thumb-gap`.
 * @cssproperty [--thumb-width] - Width of the thumb. A percentage is a share of the track. Defaults to its height.
 * @cssproperty [--thumb-gap] - Space between the thumb and the edge of the track, as a length with a unit (`0px`, not `0`). Defaults to an eighth of `--size`.
 *
 * @example Default
 * <input type="checkbox" role="switch" class="l-switch" checked />
 *
 * @example In a field (no class needed)
 * <l-form-field>
 *   <label>Email notifications</label>
 *   <input type="checkbox" role="switch" />
 *   <p class="l-hint">We'll only email you about account activity.</p>
 * </l-form-field>
 */
// JSDoc-only metadata carrier — the CEM analyzer reads the doc comment above; the
// class body is intentionally empty.
// oxlint-disable-next-line typescript/no-extraneous-class
export class SwitchMeta {}
