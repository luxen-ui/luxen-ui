import { defineA11yFixture } from '../../support/a11y-fixture.js';
import { openOverlay } from './_open.js';

type ContextMenu = HTMLElement & {
  show: (point: { x: number; y: number }) => void;
  updateComplete: Promise<unknown>;
};

// l-dropdown is a menu button; items and groups only enter the a11y tree when
// open, so both the resting trigger and the open menu are worth scanning.
export default defineA11yFixture({
  name: 'dropdown',
  covers: ['dropdown-item', 'dropdown-group'],
  states: {
    closed: `
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger" class="l-button">Menu</button>
        <l-dropdown-item>Apple</l-dropdown-item>
        <l-dropdown-item>Banana</l-dropdown-item>
        <l-dropdown-item disabled>Cherry</l-dropdown-item>
        <l-dropdown-item type="checkbox">Notifications</l-dropdown-item>
      </l-dropdown>`,
    open: {
      html: `
        <l-dropdown style="--show-duration: 0; --hide-duration: 0">
          <button slot="trigger" class="l-button">Menu</button>
          <l-dropdown-group label="Fruit">
            <l-dropdown-item shortcut="Mod+E">Apple</l-dropdown-item>
            <l-dropdown-item>Banana</l-dropdown-item>
            <l-dropdown-item disabled shortcut="Mod+Shift+D">Cherry</l-dropdown-item>
          </l-dropdown-group>
          <l-dropdown-item href="#orchard">Orchard</l-dropdown-item>
          <l-dropdown-item href="#archive" disabled>Archive</l-dropdown-item>
          <l-dropdown-item type="checkbox">Notifications</l-dropdown-item>
          <l-divider></l-divider>
          <l-dropdown-group label="Density">
            <l-dropdown-item type="radio" checked>Compact</l-dropdown-item>
            <l-dropdown-item type="radio">Comfortable</l-dropdown-item>
          </l-dropdown-group>
          <l-divider></l-divider>
          <l-dropdown-item variant="destructive">Delete</l-dropdown-item>
        </l-dropdown>`,
      setup: (host) => openOverlay(host.querySelector('l-dropdown')!),
    },
    // The area keeps its own semantics (no menu-button state); the menu opens
    // at a point, with focus on its first item.
    contextMenu: {
      html: `
        <l-dropdown trigger="contextmenu" style="--show-duration: 0; --hide-duration: 0">
          <ul slot="trigger" aria-label="Files">
            <li>Report.pdf</li>
            <li>Budget.xlsx</li>
          </ul>
          <l-dropdown-item>Open</l-dropdown-item>
          <l-dropdown-item>Rename</l-dropdown-item>
          <l-dropdown-item variant="destructive">Delete</l-dropdown-item>
        </l-dropdown>`,
      setup: async (host) => {
        const dropdown = host.querySelector<ContextMenu>('l-dropdown')!;
        await dropdown.updateComplete;
        dropdown.show({ x: 40, y: 40 });
        await dropdown.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
        await dropdown.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
      },
    },
  },
});
