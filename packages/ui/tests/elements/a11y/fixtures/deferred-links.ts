import { defineA11yFixture } from '../../support/a11y-fixture.js';

// Deferred links are native <a href> elements with one more attribute, and no
// style of their own. One state is enough, before any interaction, with the
// placeholder href a crawler sees. The links sit in a sentence, the usual
// case, which WCAG 2.5.8 exempts from the target size.
export default defineA11yFixture({
  name: 'deferred-links',
  states: {
    default: `
      <p>
        Luxen UI is on
        <a href="#" data-deferred-to="aHR0cHM6Ly9naXRodWIuY29tL2x1eGVuLXVpL2x1eGVuLXVp">GitHub</a> and
        <a href="#" data-deferred-to="aHR0cHM6Ly93d3cubnBtanMuY29tL3BhY2thZ2UvbHV4ZW4tdWk=">npm</a>.
      </p>`,
  },
});
