import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-qr-code is an image: with `label` the host is role="img" and carries the
// name; without it the code is hidden and the link beside it is the way in.
// The logo is decorative in both cases. The icon comes from the suite's local
// `test:` collection (no network).
export default defineA11yFixture({
  name: 'qr-code',
  states: {
    labelled: `<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`,
    'unlabelled-with-link': `<p>
        <l-qr-code value="https://example.com"></l-qr-code>
        <a href="https://example.com">Open the Acme website</a>
      </p>`,
    'with-logo': `<l-qr-code value="https://example.com" label="Acme website">
        <l-icon name="test:check"></l-icon>
      </l-qr-code>`,
    'custom-colors': `<l-qr-code
        value="https://example.com"
        label="Acme website"
        style="--color: #1e3a8a; --background-color: #fef9c3"
      ></l-qr-code>`,
  },
});
