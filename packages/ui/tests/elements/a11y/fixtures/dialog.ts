import { defineA11yFixture } from '../../support/a11y-fixture.js';
import { openOverlay } from './_open.js';
import { waitUntil } from '../../support/timing.js';

// l-dialog is a modal <dialog> in shadow DOM; `title` becomes the accessible
// name. The open state is where the content + footer actions enter the a11y
// tree, so that is what axe should scan.
export default defineA11yFixture({
  name: 'dialog',
  states: {
    open: {
      html: `
        <l-dialog title="Confirm action" style="--show-duration: 0ms; --hide-duration: 0ms">
          <p>Are you sure you want to delete this item?</p>
          <button slot="footer" class="l-button">Cancel</button>
          <button slot="footer" class="l-button" data-variant="destructive">Delete</button>
        </l-dialog>`,
      setup: (host) => openOverlay(host.querySelector('l-dialog')!),
    },
    // Overflowing text with no control: the body becomes a focusable region,
    // which axe checks for a name and for keyboard access to the scroller.
    'scrolling body': {
      html: `
        <l-dialog title="Terms of service" style="--show-duration: 0ms; --hide-duration: 0ms">
          ${Array.from({ length: 30 }, (_, i) => `<p>Clause ${i + 1}. You are responsible for your password.</p>`).join('')}
          <button slot="footer" class="l-button">Accept</button>
        </l-dialog>`,
      setup: async (host) => {
        const el = host.querySelector<HTMLElement>('l-dialog')!;
        await openOverlay(el);
        // The body is measured by a ResizeObserver, one rendering update later:
        // wait for the region itself, and fail if it never comes, or axe would
        // audit a dialog with no region and pass.
        const body = el.shadowRoot!.querySelector('[part="body"]')!;
        await waitUntil(() => body.getAttribute('role') === 'region');
        if (body.getAttribute('role') !== 'region')
          throw new Error('the dialog body did not become a scrolling region');
      },
      undecided: [
        {
          id: 'color-contrast',
          cause: 'elmPartiallyObscured',
          reason:
            'The clauses at the edge of the scrolling body; the ones in view have the same colors and are measured.',
        },
      ],
    },
  },
});
