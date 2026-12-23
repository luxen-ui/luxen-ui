import { defineA11yFixture } from '../../support/a11y-fixture.js';
import { waitUntil } from '../../support/timing.js';

// l-sticky-bar paints in the top layer (popover="manual") and shows itself:
// scanned once open, so its content is in the a11y tree.
const shown = async (host: HTMLElement) => {
  const bar = host.querySelector('l-sticky-bar')!;
  await waitUntil(() => bar.matches(':popover-open'));
};

export default defineA11yFixture({
  name: 'sticky-bar',
  states: {
    open: {
      html: `
        <l-sticky-bar style="--show-duration: 0ms; --hide-duration: 0ms">
          <button class="l-button" data-variant="primary">Add to cart</button>
        </l-sticky-bar>`,
      setup: shown,
    },
    'named region': {
      html: `
        <l-sticky-bar id="consent" role="region" aria-label="Cookies" style="--show-duration: 0ms; --hide-duration: 0ms">
          We count visits with cookies.
          <button class="l-button" popovertarget="consent" popovertargetaction="hide">Refuse</button>
        </l-sticky-bar>`,
      setup: shown,
    },
  },
});
