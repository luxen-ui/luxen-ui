import { defineA11yFixture } from '../../support/a11y-fixture.js';

// Native CSS-only element (.l-checkbox on <input type="checkbox">). A checkbox
// needs an associated label for its accessible name — pair each with a <label>.
export default defineA11yFixture({
  name: 'checkbox',
  states: {
    unchecked: `<label><input type="checkbox" class="l-checkbox"> Subscribe to updates</label>`,
    checked: `<label><input type="checkbox" class="l-checkbox" checked> Subscribe to updates</label>`,
    disabled: `<label><input type="checkbox" class="l-checkbox" disabled> Subscribe to updates</label>`,
    required: `<label><input type="checkbox" class="l-checkbox" required> Accept the terms</label>`,
    invalid: `
      <label>
        <input type="checkbox" class="l-checkbox" required aria-invalid="true" aria-describedby="terms-error">
        Accept the terms
      </label>
      <p id="terms-error">Accept the terms to continue.</p>`,
    group: {
      html: `
        <fieldset>
          <legend>Notifications</legend>
          <label><input type="checkbox" class="l-checkbox" id="all-notifications"> All</label>
          <label><input type="checkbox" class="l-checkbox" checked> Email</label>
          <label><input type="checkbox" class="l-checkbox"> Text message</label>
        </fieldset>`,
      setup: (root) => {
        root.querySelector<HTMLInputElement>('#all-notifications')!.indeterminate = true;
      },
    },
  },
});
