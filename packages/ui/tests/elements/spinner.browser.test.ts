import { afterEach, describe, expect, it } from 'vite-plus/test';
import { cdp, page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/spinner/index.js';
import type { Spinner } from '../../src/html/elements/spinner/spinner.js';

// l-spinner has no behavior: what is under test is what a screen reader gets
// (a named progress bar with no value) and what its shadow stylesheet paints.
// What depends on the media features or on text is in `spinner-style`.
// The translated name is covered by `localize.browser.test.ts`.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Spinner> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-spinner');
  const el = host.querySelector<Spinner>('l-spinner')!;
  await settle(el);
  return el;
}

async function settle(el: Spinner) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

/**
 * The names Chromium computes for a role. Playwright's `getByRole` computes its
 * own, and does not see a label leaking out of a hidden shadow root.
 */
async function axNames(role: string): Promise<string[]> {
  type Frame = { frame: { id: string }; childFrames?: Frame[] };
  type AXNode = { ignored: boolean; role?: { value: string }; name?: { value: string } };
  const session = cdp() as unknown as {
    send(method: string, params?: object): Promise<unknown>;
  };
  const { frameTree } = (await session.send('Page.getFrameTree')) as { frameTree: Frame };
  const flat = (f: Frame): string[] => [f.frame.id, ...(f.childFrames ?? []).flatMap(flat)];
  const names: string[] = [];
  for (const frameId of flat(frameTree)) {
    const { nodes } = (await session.send('Accessibility.getFullAXTree', { frameId })) as {
      nodes: AXNode[];
    };
    names.push(
      ...nodes
        .filter((n) => !n.ignored && n.role?.value === role)
        .map((n) => (n.name?.value ?? '').trim()),
    );
  }
  return names;
}

const itInChromium = it.skipIf(server.browser !== 'chromium');

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('is a progress bar named "Loading" (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-spinner></l-spinner>`);
      expect(
        page.getByRole('progressbar', { name: 'Loading', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('takes the name given by `label`, to say what is loading (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-spinner label="Loading results"></l-spinner>`);
      expect(
        page.getByRole('progressbar', { name: 'Loading results', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('carries no value, so it reads as indeterminate (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-spinner></l-spinner>`);
      const bar = page.getByRole('progressbar').element();
      expect(bar.hasAttribute('aria-valuenow')).toBe(false);
      expect(bar.hasAttribute('aria-valuetext')).toBe(false);
    });

    it('leaves the accessibility tree when the page hides it next to text (WCAG 1.1.1 / RGAA 1.2)', async () => {
      await mount(
        `<button type="button"><l-spinner aria-hidden="true"></l-spinner> Saving…</button>`,
      );
      expect(page.getByRole('progressbar').elements()).toHaveLength(0);
      expect(page.getByRole('button', { name: 'Saving…', exact: true }).elements()).toHaveLength(1);
    });

    itInChromium('adds nothing to the name of its button once hidden (WCAG 4.1.2)', async () => {
      await mount(
        `<button type="button"><l-spinner aria-hidden="true"></l-spinner> Saving…</button>`,
      );
      const names = await axNames('button');
      expect(names).toContain('Saving…');
      expect(names).not.toContain('Loading Saving…');
    });

    itInChromium('is exposed once, under the `aria-label` the page wrote', async () => {
      await mount(`<l-spinner aria-label="Loading invoices" label="Ignored"></l-spinner>`);
      expect(await axNames('progressbar')).toEqual(['Loading invoices']);
      expect(await axNames('generic')).not.toContain('Loading invoices');
    });

    it('follows `label`, and takes it back once the page drops its `aria-label`', async () => {
      const el = await mount(`<l-spinner label="Loading results"></l-spinner>`);
      el.label = 'Loading invoices';
      await settle(el);
      expect(el.getAttribute('aria-label')).toBe('Loading invoices');

      el.setAttribute('aria-label', 'From the page');
      await settle(el);
      el.label = 'Loading contracts';
      await settle(el);
      expect(el.getAttribute('aria-label')).toBe('From the page');

      el.removeAttribute('aria-label');
      await settle(el);
      expect(el.getAttribute('aria-label')).toBe('Loading contracts');
    });

    it('still follows `label` on a copy of a rendered spinner', async () => {
      const el = await mount(`<l-spinner label="Loading results"></l-spinner>`);
      const copy = el.cloneNode(true) as Spinner;
      el.after(copy);
      await settle(copy);
      copy.label = 'Loading invoices';
      await settle(copy);
      expect(copy.getAttribute('aria-label')).toBe('Loading invoices');
    });

    it('follows a `label` set on the copy before it is in the page', async () => {
      for (const markup of ['<l-spinner></l-spinner>', '<l-spinner label="Old"></l-spinner>']) {
        const el = await mount(markup);
        const copy = el.cloneNode(true) as Spinner;
        copy.label = 'Loading invoices';
        el.after(copy);
        await settle(copy);
        expect(copy.getAttribute('aria-label')).toBe('Loading invoices');
        host.remove();
      }
    });

    it('follows a `label` set on the copy of a spinner named by property', async () => {
      const el = await mount(`<l-spinner></l-spinner>`);
      el.label = 'Loading results';
      await settle(el);
      const copy = el.cloneNode(true) as Spinner;
      copy.label = 'Loading invoices';
      el.after(copy);
      await settle(copy);
      expect(copy.getAttribute('aria-label')).toBe('Loading invoices');
    });

    it('keeps the `aria-label` the page wrote on a copy', async () => {
      const el = await mount(`<l-spinner aria-label="From the page"></l-spinner>`);
      const copy = el.cloneNode(true) as Spinner;
      copy.label = 'Loading invoices';
      el.after(copy);
      await settle(copy);
      expect(copy.getAttribute('aria-label')).toBe('From the page');
    });

    it('drops its name once the page sets `role="none"`, and takes role and name back after', async () => {
      const el = await mount(`<l-spinner></l-spinner>`);
      el.setAttribute('role', 'none');
      await settle(el);
      expect(el.hasAttribute('aria-label')).toBe(false);

      el.removeAttribute('role');
      await settle(el);
      expect(el.getAttribute('role')).toBe('progressbar');
      expect(el.getAttribute('aria-label')).toBe('Loading');
    });

    it('gives no name to a spinner the page made decorative with `role="none"`', async () => {
      const el = await mount(`<l-spinner role="none"></l-spinner>`);
      expect(el.getAttribute('role')).toBe('none');
      expect(el.hasAttribute('aria-label')).toBe(false);
    });
  });

  describe('Display', () => {
    it('paints the indicator in the surrounding text color (WCAG 1.4.11 / RGAA 3.3)', async () => {
      const el = await mount(`<p style="color: rgb(10, 20, 30)"><l-spinner></l-spinner></p>`);
      const arc = el.shadowRoot!.querySelector('.spinner')!;
      expect(getComputedStyle(arc).fill).toBe('rgb(10, 20, 30)');
    });
  });
});
