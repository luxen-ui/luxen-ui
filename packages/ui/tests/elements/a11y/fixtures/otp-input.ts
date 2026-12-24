import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-otp-input lays a real <input> (kept in the a11y tree) over decorative cells.
// Label it so the input has an accessible name.
const field = (input: string) => `
  <l-form-field>
    <label>One-time code</label>
    <l-otp-input separator-after="3">${input}</l-otp-input>
    <p class="l-error">Enter the 6 digits of the code.</p>
  </l-form-field>`;

export default defineA11yFixture({
  name: 'otp-input',
  states: {
    default: field('<input />'),
    filled: field('<input value="384291" />'),
    invalid: field('<input value="384" aria-invalid="true" />'),
    disabled: {
      html: field('<input value="384291" disabled />'),
      disabledRules: [
        {
          id: 'color-contrast',
          reason:
            'The digits of a disabled input are greyed on purpose; WCAG 1.4.3 exempts the text of an inactive component, which axe cannot tie to the input over the cells.',
        },
      ],
    },
  },
});
