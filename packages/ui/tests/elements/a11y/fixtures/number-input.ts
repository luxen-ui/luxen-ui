import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-number-input wraps a native <input type="number"> (role="spinbutton") with
// labelled increment/decrement buttons. Label the input for its accessible name.
export default defineA11yFixture({
  name: 'number-input',
  states: {
    default: `
      <l-form-field>
        <label>Quantity</label>
        <l-number-input><input type="number" min="0" max="10" value="3" /></l-number-input>
      </l-form-field>`,
    rounded: `
      <l-form-field>
        <label>Guests</label>
        <l-number-input appearance="rounded">
          <input type="number" min="1" max="8" value="2" />
        </l-number-input>
      </l-form-field>`,
    pill: `
      <l-form-field>
        <label>Tickets</label>
        <l-number-input appearance="pill">
          <input type="number" min="1" max="8" value="5" />
        </l-number-input>
      </l-form-field>`,
  },
});
