import { defineA11yFixture } from '../../support/a11y-fixture.js';

// Native CSS-only element (.l-switch on <input type="checkbox" role="switch">).
// `role="switch"` exposes the on/off semantic; the control still needs an
// associated label for its accessible name — pair each with a <label>.
export default defineA11yFixture({
  name: 'switch',
  states: {
    off: `<label><input type="checkbox" role="switch" class="l-switch"> Email notifications</label>`,
    on: `<label><input type="checkbox" role="switch" class="l-switch" checked> Email notifications</label>`,
    disabled: `<label><input type="checkbox" role="switch" class="l-switch" disabled> Email notifications</label>`,
    disabledOn: `<label><input type="checkbox" role="switch" class="l-switch" checked disabled> Email notifications</label>`,
    marks: `<label><input type="checkbox" role="switch" class="l-switch" data-on-off-marks checked> Email notifications</label>`,
    invalid: `<label><input type="checkbox" role="switch" class="l-switch" aria-invalid="true" aria-describedby="switch-error"> Email notifications</label><p id="switch-error">The setting was not saved.</p>`,
    field: `<l-form-field><label>Email notifications</label><input type="checkbox" role="switch"><p class="l-hint">Account activity only.</p></l-form-field>`,
  },
});
