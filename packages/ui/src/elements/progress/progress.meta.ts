/*
 * Metadata sidecar for the native <progress> element (CSS-only, styled via
 * `.l-progress`). JSDoc-only — read by the `native-meta` CEM plugin and emitted
 * into dist/metadata/progress.json. Keep in sync with
 * src/elements/progress/progress.css.
 */

/**
 * @summary Shows how far a task has progressed.
 *
 * A progress bar built on the native `<progress>` element.
 *
 * @nativeElement progress
 * @selector .l-progress
 *
 * @attribute value - Amount done, from `0` to `max`. Leave it out when the amount is unknown: the bar is then indeterminate.
 * @attribute max - Amount that means done, above `0`. Defaults to `1`.
 * @attribute data-orientation - vertical — Fills from the bottom up. The bar is as tall as its parent or its flex row. Firefox needs a height on the row, or the bar stays short.
 *
 * @cssClass .l-progress - Base progress bar style.
 *
 * @cssproperty [--thickness=0.25rem] - Bar thickness.
 * @cssproperty [--track-color=light-dark(color-mix(in oklab, var(--indicator-color) 20%, transparent), color-mix(in oklab, var(--indicator-color) 12%, transparent))] - Track color. Defaults to a tint of `--indicator-color`, fainter in dark mode.
 * @cssproperty [--indicator-color=var(--l-form-control-activated-color)] - Color of the filled part.
 *
 * @example Determinate
 * <progress class="l-progress" value="60" max="100"></progress>
 */
// oxlint-disable-next-line typescript/no-extraneous-class -- JSDoc-only metadata carrier.
export class ProgressMeta {}
