import { defineA11yFixture } from '../../support/a11y-fixture.js';
import { openOverlay } from './_open.js';

// .l-breadcrumb is a CSS-only nav trail. The a11y-critical surfaces are the
// landmark name, the ordered-list structure, `aria-current="page"` on the
// current crumb, link contrast, and that the decorative separators stay out of
// the accessibility tree. Each state exercises a distinct shape (plain trail,
// icon crumb, middle crumbs folded into a popover).
export default defineA11yFixture({
  name: 'breadcrumb',
  states: {
    default: `
      <nav class="l-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li><a href="/products">Products</a></li>
          <li><a href="/products/bags" aria-current="page">Bags</a></li>
        </ol>
      </nav>`,
    withIcon: `
      <nav class="l-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><a href="/"><l-icon name="lucide:house" label="Home"></l-icon></a></li>
          <li><a href="/account">Account</a></li>
          <li><a href="/account/settings" aria-current="page">Settings</a></li>
        </ol>
      </nav>`,
    'middle crumbs folded into a popover': {
      html: `
      <nav class="l-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li>
            <button id="more" type="button" style="width: 24px; height: 24px" aria-label="Show 2 more breadcrumbs">…</button>
            <l-popover for="more" style="--show-duration: 0; --hide-duration: 0">
              <ul>
                <li style="padding: 4px"><a href="/products">Products</a></li>
                <li style="padding: 4px"><a href="/products/bags">Bags</a></li>
              </ul>
            </l-popover>
          </li>
          <li><a href="/products/bags/tote" aria-current="page">Weekend tote</a></li>
        </ol>
      </nav>`,
      setup: (host) => openOverlay(host.querySelector('l-popover')!),
      undecided: [
        {
          id: 'label-content-name-mismatch',
          reason:
            'The "…" is a symbol, not a label someone would say to their voice control (WCAG 2.5.3).',
        },
      ],
    },
  },
});
