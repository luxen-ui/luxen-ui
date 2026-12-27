import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-combobox is a Shadow-DOM, form-associated element. The input exposes
// role="combobox"; `label` provides its accessible name. Options are authored
// as a native <datalist> of <option>.
/** Opens the list, and waits until axe can measure it. */
const open = async (host: HTMLElement) => {
  const combobox = host.querySelector<
    HTMLElement & { show(): void; updateComplete: Promise<unknown> }
  >('l-combobox')!;
  combobox.show();
  await combobox.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  // The panel fades in: let axe measure it opaque, not halfway through.
  const panel = combobox.shadowRoot!.querySelector('.panel')!;
  await Promise.all(panel.getAnimations().map((a) => a.finished));
};

export default defineA11yFixture({
  name: 'combobox',
  states: {
    default: `
      <l-combobox label="Country" placeholder="Search a country">
        <datalist>
          <option value="us">United States</option>
          <option value="fr">France</option>
          <option value="de">Germany</option>
        </datalist>
      </l-combobox>`,
    // Open on two titled groups, one of them disabled.
    groups: {
      html: `
      <l-combobox label="Customer">
        <datalist>
          <optgroup label="Recent">
            <option value="harbor">Harbor Café</option>
            <option value="north">Northlight Studio</option>
          </optgroup>
          <optgroup label="Archived" disabled>
            <option value="bluebird">Bluebird Books</option>
          </optgroup>
          <option value="orchard">Orchard Street School</option>
        </datalist>
      </l-combobox>`,
      setup: open,
    },
    // Open on the page's own message, in place of the options.
    empty: {
      html: `
      <l-combobox label="Address" no-filter>
        <datalist></datalist>
        <span slot="empty">Type a number, then a street</span>
      </l-combobox>`,
      setup: open,
      undecided: [
        {
          id: 'aria-required-children',
          reason:
            'The list holds no option on purpose. The message beside it says so, and the live region announces it: see "The page can say why the list is empty" in combobox.browser.test.ts.',
        },
      ],
    },
  },
});
