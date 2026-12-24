/*
 * Metadata sidecar for the radio group (CSS-only, styled
 * via `.l-radio-group`). The JSDoc below is the single source of truth for its
 * reference docs and the generated skill, read by the `native-meta` CEM plugin
 * and emitted into dist/metadata/radio-group.json.
 *
 * Keep this in sync with src/elements/radio-group/radio-group.css.
 */

/**
 * @summary Picks one option from a set of radios, submitted with a form.
 *
 * A set of native radios, shown as the classic dot or as joined buttons — the form counterpart of a segmented control.
 *
 * @nativeElement fieldset
 * @selector .l-radio-group
 *
 * @cssClass .l-radio-group - Applied to the `<fieldset>` grouping the radios. Its first child is the `<legend>` naming them; each item is a `<label>` wrapping one `<input type="radio">`.
 *
 * @attribute aria-label - Names the group when it has no visible `<legend>`, because the page already shows the question. Prefer a `<legend>`: it is the technique WCAG H71 and RGAA 11.6 ask for.
 * @attribute aria-invalid - Set to `true` to give the segments of the button appearance the invalid style (otherwise applied via `:user-invalid`). `l-form-field` manages this automatically.
 * @attribute data-appearance - button — Renders the items as joined buttons: put `.l-button` on each label. Omit it for the radio primitive: put `.l-radio` on each input.
 * @attribute disabled - Disables every option and greys the legend. Put it on one `<input>` to disable that option alone.
 * @attribute data-orientation - horizontal | vertical — Stacks the items. Default `horizontal`.
 *
 * @example Default appearance
 * <fieldset class="l-radio-group" data-orientation="vertical">
 *   <legend>Notifications</legend>
 *   <label>
 *     <input type="radio" class="l-radio" name="notifications" value="all" checked />
 *     All new messages
 *   </label>
 *   <label>
 *     <input type="radio" class="l-radio" name="notifications" value="none" />
 *     Nothing
 *   </label>
 * </fieldset>
 *
 * @example Button appearance
 * <fieldset class="l-radio-group" data-appearance="button">
 *   <legend>Billing period</legend>
 *   <label class="l-button">
 *     <input type="radio" name="billing" value="monthly" checked />
 *     Monthly
 *   </label>
 *   <label class="l-button">
 *     <input type="radio" name="billing" value="yearly" />
 *     Yearly
 *   </label>
 * </fieldset>
 */
// JSDoc-only metadata carrier — the CEM analyzer reads the doc comment above; the
// class body is intentionally empty.
// oxlint-disable-next-line typescript/no-extraneous-class
export class RadioGroupMeta {}
