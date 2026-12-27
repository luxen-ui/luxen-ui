import { afterEach, describe, expect, it } from 'vite-plus/test';

// The room around the content of the body, with the tokens loaded.
import '../../src/css/tokens.css';
import '../../src/elements/dialog/index.js';
import '../../src/elements/drawer/index.js';
import '../../src/elements/alert-dialog/index.js';
import type { Dialog } from '../../src/elements/dialog/dialog.js';

let host: HTMLElement;

afterEach(() => {
  const el = host?.querySelector<Dialog>('l-dialog, l-drawer, l-alert-dialog');
  if (el?.open) el.open = false;
  host?.remove();
});

const FIELD = '<input aria-label="Name" style="display: block; block-size: 40px" />';

async function mount(tag: string, content: string, attributes = '') {
  host = document.createElement('div');
  host.innerHTML = `
    <${tag} title="New deal" ${attributes} style="--show-duration: 0ms; --hide-duration: 0ms">
      ${content}
      <button slot="footer">Create</button>
    </${tag}>`;
  document.body.append(host);
  const el = host.querySelector<Dialog>(tag)!;
  el.open = true;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  const part = (name: string) =>
    el.shadowRoot!.querySelector(`[part='${name}']`)!.getBoundingClientRect();
  return { part, controls: [...el.querySelectorAll('input')] };
}

/** A focus ring: 2px wide, 2px away from the control. */
const RING = 4;

describe('The body leaves room for the focus ring of its content', () => {
  for (const tag of ['l-dialog', 'l-drawer']) {
    it(`above the first control and below the last one of an ${tag} (WCAG 2.4.7 / RGAA 10.7)`, async () => {
      const { part, controls } = await mount(tag, FIELD + FIELD);
      const first = controls[0].getBoundingClientRect();
      const last = controls[1].getBoundingClientRect();
      expect(first.top - part('body').top).toBeGreaterThanOrEqual(RING);
      expect(part('body').bottom - last.bottom).toBeGreaterThanOrEqual(RING);
    });
  }

  it('without moving the content: it stays --padding away from the edge of the panel', async () => {
    const { part, controls } = await mount('l-dialog', FIELD);
    const { top, bottom } = controls[0].getBoundingClientRect();
    const title = part('title');
    expect(top - title.bottom).toBeCloseTo(24, 0);
    const create = host.querySelector('button')!.getBoundingClientRect();
    expect(create.top - bottom).toBeCloseTo(24, 0);
  });

  it('but none when --padding is 0, for a content that goes to the edges', async () => {
    const { part, controls } = await mount('l-dialog', FIELD);
    host.querySelector<HTMLElement>('l-dialog')!.style.setProperty('--padding', '0');
    expect(controls[0].getBoundingClientRect().top).toBe(part('body').top);
    expect(part('header').height).toBe(part('title').height);
  });
});

describe('Each part takes its own padding', () => {
  const paddingOf = (tag: string, name: string) =>
    getComputedStyle(
      host.querySelector(tag)!.shadowRoot!.querySelector<HTMLElement>(`[part='${name}']`)!,
    ).padding;

  it.each(['l-dialog', 'l-drawer', 'l-alert-dialog'])(
    'on an %s, the others keeping theirs',
    async (tag: string) => {
      for (const name of ['header', 'body', 'footer']) {
        await mount(tag, FIELD);
        const others = ['header', 'body', 'footer'].filter((other) => other !== name);
        const before = others.map((other) => paddingOf(tag, other));
        host.querySelector<HTMLElement>(tag)!.style.setProperty(`--${name}-padding`, '3px 5px');
        expect(paddingOf(tag, name), name).toBe('3px 5px');
        expect(others.map((other) => paddingOf(tag, other))).toEqual(before);
        host.remove();
      }
    },
  );

  it('and the body keeps 0 with no header nor footer, where it makes up for theirs', async () => {
    await mount('l-dialog', FIELD, 'without-header');
    const dialog = host.querySelector<Dialog>('l-dialog')!;
    dialog.querySelector('button')!.remove();
    await new Promise((r) => setTimeout(r, 0));
    await dialog.updateComplete;
    expect(paddingOf('l-dialog', 'body')).toBe('24px');
    dialog.style.setProperty('--body-padding', '0');
    expect(paddingOf('l-dialog', 'body')).toBe('0px');
  });

  it('and a dialog inside another does not take the padding of its body', async () => {
    await mount('l-dialog', '<l-dialog title="Discard?">Sure?</l-dialog>');
    const [outer, inner] = host.querySelectorAll<HTMLElement>('l-dialog');
    outer.style.setProperty('--body-padding', '0');
    const body = inner.shadowRoot!.querySelector<HTMLElement>("[part='body']")!;
    expect(getComputedStyle(body).paddingInlineStart).toBe('24px');
  });
});
