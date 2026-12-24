import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-tab-nav wraps a native nav of links styled as tabs and inserts the
// indicator span. The a11y-critical surfaces are the landmark name, the list of
// links, `aria-current` on the current link, the contrast of the links
// (current and not), the 24px targets, and that the indicator span stays out of
// the accessibility tree. Each state is a distinct shape: the underline, the
// pill on its tinted rail, in-page links with no current one yet, and a row too
// wide for its box (the nav scrolls).
export default defineA11yFixture({
  name: 'tab-nav',
  states: {
    line: `
      <l-tab-nav>
        <nav aria-label="Account">
          <ul>
            <li><a href="/account" aria-current="page">Profile</a></li>
            <li><a href="/account/security">Security</a></li>
            <li><a href="/account/billing">Billing</a></li>
          </ul>
        </nav>
      </l-tab-nav>`,
    enclosed: `
      <l-tab-nav variant="enclosed">
        <nav aria-label="Report period">
          <ul>
            <li><a href="?period=day">Day</a></li>
            <li><a href="?period=week" aria-current="page">Week</a></li>
            <li><a href="?period=month">Month</a></li>
          </ul>
        </nav>
      </l-tab-nav>`,
    'in-page, none current': `
      <l-tab-nav>
        <nav aria-label="Page sections">
          <ul>
            <li><a href="#examples">Examples</a></li>
            <li><a href="#accessibility">Accessibility</a></li>
            <li><a href="#api">API reference</a></li>
          </ul>
        </nav>
      </l-tab-nav>`,
    overflowing: {
      html: `
      <l-tab-nav style="width: 16rem">
        <nav aria-label="Project">
          <ul>
            <li><a href="/project">Overview</a></li>
            <li><a href="/project/activity">Activity</a></li>
            <li><a href="/project/members">Members</a></li>
            <li><a href="/project/integrations">Integrations</a></li>
            <li><a href="/project/webhooks" aria-current="page">Webhooks</a></li>
            <li><a href="/project/settings">Settings</a></li>
          </ul>
        </nav>
      </l-tab-nav>`,
      undecided: [
        {
          id: 'color-contrast',
          cause: 'elmPartiallyObscured',
          reason:
            'A link scrolled out of the nav; the ones in view have the same colors and are measured.',
        },
      ],
    },
  },
});
