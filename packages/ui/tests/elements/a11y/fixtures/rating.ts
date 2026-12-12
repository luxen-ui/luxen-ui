import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-rating: display mode renders a masked visual; edit mode renders a radio
// group (visually-hidden inputs). The element sets no role and no name on
// itself, so the fixtures carry what its docs ask of the integrator: an image
// with a text alternative when read-only, a named radio group in edit mode.
export default defineA11yFixture({
  name: 'rating',
  states: {
    display: `<l-rating value="3" role="img" aria-label="3 out of 5 stars"></l-rating>`,
    'edit-mode': `<l-rating value="3" edit-mode role="radiogroup" aria-label="Rate this product"></l-rating>`,
  },
});
