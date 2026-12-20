import { defineA11yFixture } from '../../support/a11y-fixture.js';

// `select` is now the Shadow-DOM custom element `<l-select>` (button/combobox
// trigger + popover listbox). The native CSS-only `<select class="l-select">`
// still ships as the "platform" tier — kept here as a state so its contrast and
// label wiring stay covered by axe.
export default defineA11yFixture({
  name: 'select',
  states: {
    single: `
      <l-select label="Country" placeholder="Select a country">
        <datalist>
          <option value="fr">France</option>
          <option value="de">Germany</option>
          <option value="es" disabled>Spain</option>
        </datalist>
      </l-select>`,
    multiple: `
      <l-select multiple label="Tags">
        <datalist>
          <option value="design" selected>Design</option>
          <option value="dev" selected>Development</option>
          <option value="qa">QA</option>
        </datalist>
      </l-select>`,
    // Open, so axe sees the busy listbox and the "Loading" row next to the
    // option already there.
    loading: {
      html: `
      <l-select loading label="Country" placeholder="Select a country">
        <datalist>
          <option value="fr">France</option>
        </datalist>
      </l-select>`,
      setup: async (host) => {
        const select = host.querySelector<
          HTMLElement & { show(): void; updateComplete: Promise<unknown> }
        >('l-select')!;
        select.show();
        await select.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
        // The panel fades in: let axe measure it opaque, not halfway through.
        const panel = select.shadowRoot!.querySelector('.panel')!;
        await Promise.all(panel.getAnimations().map((a) => a.finished));
      },
    },
    native: `
      <l-form-field>
        <label>Country</label>
        <select class="l-select">
          <option>France</option>
          <option>Germany</option>
          <option disabled>Spain</option>
        </select>
      </l-form-field>`,
  },
});
