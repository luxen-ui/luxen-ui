import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/button-group/index.js';
import type { ButtonGroup } from '../../src/html/elements/button-group/button-group.js';
import { tabInto, userEvent } from './support/user-event.js';

// l-button-group only adds group semantics around native buttons: the joined
// look is CSS (see button-group-style) and the buttons keep their own behavior.
// So the suite reads the accessibility tree, and checks the group leaves the
// keyboard alone.

let host: HTMLElement;

afterEach(() => host?.remove());

const GROUP = `
  <l-button-group label="Record actions">
    <button type="button" class="l-button">Edit</button>
    <button type="button" class="l-button">Duplicate</button>
    <button type="button" class="l-button">Archive</button>
  </l-button-group>`;

async function mount(html: string): Promise<ButtonGroup> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-button-group');
  const el = host.querySelector<ButtonGroup>('l-button-group')!;
  await settle(el);
  return el;
}

async function settle(el: ButtonGroup) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const button = (name: string) => page.getByRole('button', { name, exact: true }).element();

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the buttons as a group named from `label` (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(GROUP);
      const group = page.getByRole('group', { name: 'Record actions', exact: true });
      expect(group.elements()).toHaveLength(1);
      expect(group.getByRole('button').elements()).toHaveLength(3);
    });

    it('follows a `label` that changes, and drops the name with it (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(GROUP);
      el.label = 'Row actions';
      await settle(el);
      expect(page.getByRole('group', { name: 'Row actions', exact: true }).elements()).toHaveLength(
        1,
      );

      el.label = undefined;
      await settle(el);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('keeps the role of an author who handles the arrow keys (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(GROUP.replace('label=', 'role="toolbar" label='));
      expect(page.getByRole('toolbar', { name: 'Record actions' }).elements()).toHaveLength(1);
    });

    it('sets no orientation: `role="group"` does not support one (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(GROUP.replace('label=', 'orientation="vertical" label='));
      expect(el.hasAttribute('aria-orientation')).toBe(false);
    });

    it('leaves the pressed state of toggle buttons to the page (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-button-group label="Text formatting">
          <button type="button" class="l-button" aria-pressed="true">Bold</button>
          <button type="button" class="l-button" aria-pressed="false">Italic</button>
        </l-button-group>`);
      await userEvent.click(page.getByRole('button', { name: 'Italic', exact: true }));
      expect(page.getByRole('button', { pressed: true }).elements()).toEqual([button('Bold')]);
    });
  });

  describe('Keyboard interaction', () => {
    it('leaves the arrow keys alone: focus stays on the button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(GROUP);
      await tabInto(host);
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(button('Edit'));
    });
  });

  describe('Focus management', () => {
    it('keeps every button a Tab stop, in DOM order (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(GROUP);
      await tabInto(host);
      expect(document.activeElement).toBe(button('Edit'));
      await userEvent.tab();
      expect(document.activeElement).toBe(button('Duplicate'));
      await userEvent.tab();
      expect(document.activeElement).toBe(button('Archive'));
    });
  });
});
