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
    roller: `
      <l-form-field>
        <label>Nights</label>
        <l-number-input with-roller><input type="number" min="1" max="30" value="3" /></l-number-input>
      </l-form-field>`,
    'at the minimum': `
      <l-form-field>
        <label>Infants</label>
        <l-number-input size="xs"><input type="number" min="0" max="4" value="0" /></l-number-input>
      </l-form-field>`,
    readonly: `
      <l-form-field>
        <label>Seats</label>
        <l-number-input><input type="number" value="4" readonly /></l-number-input>
      </l-form-field>`,
    disabled: `
      <l-form-field>
        <label>Rooms</label>
        <l-number-input appearance="pill"><input type="number" value="1" disabled /></l-number-input>
      </l-form-field>`,
    invalid: `
      <l-form-field invalid>
        <label>Copies</label>
        <l-number-input><input type="number" min="1" required /></l-number-input>
        <p class="l-error">Enter how many copies to print.</p>
      </l-form-field>`,
  },
});
