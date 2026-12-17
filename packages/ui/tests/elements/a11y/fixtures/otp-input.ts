import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-otp-input wraps a real <input> (kept in the a11y tree) behind a decorative
// cell layer. Label it so the input has an accessible name.
export default defineA11yFixture({
  name: 'otp-input',
  states: {
    default: `
      <l-form-field>
        <label>One-time code</label>
        <l-otp-input><input /></l-otp-input>
      </l-form-field>`,
  },
});
