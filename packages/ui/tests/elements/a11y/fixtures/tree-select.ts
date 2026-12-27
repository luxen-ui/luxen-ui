import { defineA11yFixture } from '../../support/a11y-fixture.js';

const field = (attributes = '') => `
  <l-tree-select label="Location" placeholder="Choose a location" ${attributes}>
    <l-tree>
      <l-tree-item value="lyon">Lyon
        <l-tree-item value="lyon-a">Building A</l-tree-item>
      </l-tree-item>
      <l-tree-item value="nantes">Nantes</l-tree-item>
    </l-tree>
  </l-tree-select>`;

const openWith = (query: string) => async (host: HTMLElement) => {
  const el = host.querySelector<HTMLElement & { show(): void; updateComplete: Promise<unknown> }>(
    'l-tree-select',
  )!;
  el.show();
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  if (query) {
    const search = el.shadowRoot!.querySelector<HTMLInputElement>('.search')!;
    search.value = query;
    search.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await new Promise((r) => setTimeout(r, 50));
  }
  // The panel fades in: let axe measure it opaque, not halfway through.
  const panel = el.shadowRoot!.querySelector('.panel')!;
  await Promise.all(panel.getAnimations().map((a) => a.finished));
};

export default defineA11yFixture({
  name: 'tree-select',
  states: {
    empty: field(),
    // The path is written smaller and lighter than the picked item.
    picked: field('value="lyon-a" with-clear'),
    // Here the path comes first, at the size of the picked item; then cut in a narrow field.
    pathStart: field('value="lyon-a" path-position="start"'),
    pathStartCut: `<div style="width: 9rem">${field('value="lyon-a" path-position="start"')}</div>`,
    disabled: field('value="lyon-a" with-clear disabled'),
    open: { html: field('value="lyon-a"'), setup: openWith('') },
    searched: { html: field('searchable'), setup: openWith('building') },
    noResults: { html: field('searchable'), setup: openWith('zzz') },
  },
});
