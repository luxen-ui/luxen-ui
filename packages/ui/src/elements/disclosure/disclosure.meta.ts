/*
 * Metadata sidecar for the native disclosure (CSS-only, styled via `.l-disclosure`
 * on a native `<details>`/`<summary>`). JSDoc-only — read by the `native-meta`
 * CEM plugin and emitted into dist/metadata/disclosure.json. Keep in sync with
 * src/elements/disclosure/disclosure.css.
 */

/**
 * @summary Shows and hides a section of content.
 *
 * A disclosure built on native `<details>`/`<summary>`: the content goes in one
 * element after the `<summary>`, and the panel opens and closes with an animation.
 *
 * @nativeElement details
 * @selector .l-disclosure
 *
 * @attribute open - Native attribute — starts the disclosure expanded.
 * @attribute name - Native attribute — groups disclosures into an exclusive accordion.
 * @attribute data-marker - arrow | plus | none — Marker icon: `arrow` (the `--l-icon-chevron-down` token), or your `--marker-icon`, rotates 180° when open; `plus` rotates 45° into a cross; `none` hides it. Default `arrow`.
 * @attribute data-marker-placement - start | end — Marker side. Defaults to `end`.
 * @attribute data-variant - bordered — Draws a border and a background around the disclosure.
 *
 * @event toggle - Fires when the disclosure opens or closes (`e.newState` is `"open"` or `"closed"`).
 *
 * @cssClass .l-disclosure - Base style: layout, animation and marker, with no frame.
 *
 * @cssproperty [--marker-size=1.25rem] - Marker icon size.
 * @cssproperty [--marker-color=var(--l-color-text-tertiary)] - Marker icon color.
 * @cssproperty [--marker-icon=var(--l-icon-chevron-down)] - Glyph of the `arrow` marker, as a mask image URL. Draw it pointing down: it turns 180° when open. Re-skin `--l-icon-chevron-down` on `:root` to change it for every element at once.
 * @cssproperty [--show-duration=200ms] - Opening duration, after a click or a key press on the summary. A link to an id inside, a search in the page or a script opens the panel at once.
 * @cssproperty [--hide-duration=200ms] - Closing duration.
 * @cssproperty [--border-radius=var(--l-radius-md)] - Corner radius of the `bordered` variant: one length with its unit (`0px`, not `0`).
 * @cssproperty [--border-color=var(--l-color-border)] - Border color of the `bordered` variant.
 *
 * @example Bordered
 * <details class="l-disclosure" data-variant="bordered">
 *   <summary>Details</summary>
 *   <div>Content</div>
 * </details>
 */
// oxlint-disable-next-line typescript/no-extraneous-class -- JSDoc-only metadata carrier.
export class DisclosureMeta {}
