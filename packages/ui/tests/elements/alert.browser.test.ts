import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/alert/index.js';
import { addCollection, setCustomIconLoader } from '../../src/html/elements/icon/index.js';
import '../../src/html/translations/fr.js';
import type { Alert } from '../../src/html/elements/alert/alert.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';

// These tests drive l-alert the way a real user (and their screen reader)
// observes it: the variant-driven icon that gets injected, the close button's
// accessible name, and the cancelable hide → hidden flow on dismiss.

let host: HTMLElement;

const PREFIX = 'luxen-alert-set';

// Glyphs of our own, so that nothing is fetched from the Iconify servers.
beforeAll(() => {
  // Any other name of the set is missing.
  setCustomIconLoader(() => null, PREFIX);
  addCollection({
    prefix: PREFIX,
    icons: { bell: { body: '<path fill="currentColor" d="M4 4h16v16H4z"/>' } },
    width: 24,
    height: 24,
  });
});

afterEach(() => {
  host?.remove();
  document.documentElement.removeAttribute('lang');
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-alert');
  await settle();
  return host;
}

async function settle() {
  const el = host?.querySelector<Alert & { updateComplete: Promise<unknown> }>('l-alert');
  if (el) await el.updateComplete;
  // One macrotask flushes the MutationObserver (a microtask).
  await new Promise((r) => setTimeout(r, 0));
  if (el) await el.updateComplete;
}

const alert = () => host.querySelector<Alert>('l-alert')!;
const icon = () => host.querySelector('l-alert > .l-alert-icon');

/** The name of the icon the alert asks for. */
const iconName = () => icon()?.getAttribute('name');

/** The glyph on the page, or `null` when the icon draws nothing. */
const glyph = () =>
  icon()?.shadowRoot?.querySelector('iconify-icon')?.shadowRoot?.querySelector('svg') ?? null;

/** Waits for the glyph: it is painted on a timer of its own. */
const painted = () => vi.waitFor(() => expect(glyph()).not.toBeNull());

/** Longer than that timer, and than an intersection observer's report. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 100));

// Transitions are disabled inline so the dismissal is synchronous.
const NO_ANIM = 'transition-duration: 0s';

describe('The leading icon reflects the variant', () => {
  it('adds the variant default icon, hidden from assistive tech, after the content', async () => {
    await mount(`<l-alert variant="success">Saved</l-alert>`);
    expect(icon()).not.toBeNull();
    expect(iconName()).toBe('lucide:circle-check');
    expect(icon()!.getAttribute('aria-hidden')).toBe('true');
    expect(alert().lastElementChild).toBe(icon());
  });

  it('lets `icon` override the variant default', async () => {
    await mount(`<l-alert variant="info" icon="lucide:bell">Ping</l-alert>`);
    expect(iconName()).toBe('lucide:bell');
  });

  it('renders no icon when `without-icon` is set', async () => {
    await mount(`<l-alert variant="warning" without-icon>Careful</l-alert>`);
    expect(icon()).toBeNull();
  });

  it('reacts to a variant change after mount', async () => {
    await mount(`<l-alert variant="info">Hi</l-alert>`);
    alert().variant = 'danger';
    await settle();
    expect(iconName()).toBe('lucide:octagon-alert');
  });
});

describe('The icon follows its name, and stays drawn', () => {
  it('never runs the markup of a name that comes from user data', async () => {
    const ran = vi.fn();
    Object.assign(window, { luxenAlertProbe: ran });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mount(`<l-alert>Ping</l-alert>`);
    alert().icon = JSON.stringify({
      body: '<image href="luxen-none:" onerror="window.luxenAlertProbe()"/>',
      width: 24,
      height: 24,
    });
    await pause();
    warn.mockRestore();
    Reflect.deleteProperty(window, 'luxenAlertProbe');

    expect(ran).not.toHaveBeenCalled();
    expect(glyph()).toBeNull();
  });

  it('keeps its glyph and its size out of view, so the alert prints whole', async () => {
    await mount(
      `<div style="height: 300vh"></div><l-alert icon="${PREFIX}:bell" style="font-size: 20px">Ping</l-alert>`,
    );
    await painted();
    await pause();

    const { top, height } = icon()!.getBoundingClientRect();
    expect(top).toBeGreaterThan(window.innerHeight);
    expect(height).toBe(20);
    expect(glyph()).not.toBeNull();
  });

  it('leaves no trace of the old icon when the new name is unknown', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mount(`<l-alert icon="${PREFIX}:bell">Ping</l-alert>`);
    await painted();
    alert().icon = `${PREFIX}:unknown`;
    await pause();
    warn.mockRestore();

    expect(glyph()).toBeNull();
  });
});

describe('An alert that is not one of the four variants is neutral', () => {
  it.each([
    ['no variant', '<l-alert>Hi</l-alert>'],
    ['the neutral variant', '<l-alert variant="neutral">Hi</l-alert>'],
    ['an unknown variant', '<l-alert variant="error">Hi</l-alert>'],
    ['an empty variant', '<l-alert variant="">Hi</l-alert>'],
  ])('shows the info icon with %s', async (_: string, html: string) => {
    await mount(html);
    expect(iconName()).toBe('lucide:info');
  });
});

describe('A user can dismiss a dismissible alert', () => {
  it('shows a close button with an accessible name', async () => {
    await mount(`<l-alert variant="info" dismissible>Note</l-alert>`);
    expect(page.getByRole('button', { name: 'Close' }).elements().length).toBe(1);
  });

  it('hides the alert after clicking close, and leaves it in the page', async () => {
    await mount(`<l-alert variant="info" dismissible style="${NO_ANIM}">Note</l-alert>`);
    const closed = waitForEvent(alert(), 'after-hide');
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await closed;
    expect(alert().hidden).toBe(true);
  });

  it('runs the real animated dismiss path (transition → after-hide)', async () => {
    // No NO_ANIM here: exercises the transitionend listener / fallback timer.
    await mount(`<l-alert variant="info" dismissible>Note</l-alert>`);
    const closed = waitForEvent(alert(), 'after-hide');
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await closed;
    expect(alert().hidden).toBe(true);
  });

  it('ignores a second close activation once closed without animation', async () => {
    await mount(`<l-alert variant="info" dismissible style="${NO_ANIM}">Note</l-alert>`);
    let hide = 0;
    alert().addEventListener('hide', () => hide++);
    // Two activations in the same task: the browser takes the focus off the
    // hidden button only later, so a fast second press still reaches it.
    const close = page.getByRole('button', { name: 'Close' }).element() as HTMLButtonElement;
    close.click();
    close.click();
    expect(hide).toBe(1);
    expect(alert().hidden).toBe(true);
  });

  it('ignores a second close activation while already dismissing', async () => {
    // This suite loads no CSS: without a duration there is no animation.
    await mount(
      `<l-alert variant="info" dismissible style="transition-duration: 200ms">Note</l-alert>`,
    );
    const el = alert();
    let hide = 0;
    let afterHide = 0;
    el.addEventListener('hide', () => hide++);
    el.addEventListener('after-hide', () => afterHide++);
    // Drive both activations from the focused close button so the second one
    // lands mid-animation (a locator click would wait for actionability and
    // never fire while the alert is fading out).
    await userEvent.tab();
    await userEvent.keyboard('{Enter}'); // first dismiss — starts the animation
    await userEvent.keyboard('{Enter}'); // second — must be ignored
    await new Promise((r) => setTimeout(r, 400));
    expect(hide).toBe(1);
    expect(afterHide).toBe(1);
    expect(alert().hidden).toBe(true);
  });

  it('keeps the alert when the cancelable hide event is prevented', async () => {
    await mount(`<l-alert variant="info" dismissible style="${NO_ANIM}">Note</l-alert>`);
    alert().addEventListener('hide', (e) => e.preventDefault());
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await settle();
    expect(alert().hidden).toBe(false);
  });

  it('is already hidden when `after-hide` fires', async () => {
    await mount(`<l-alert variant="info" dismissible style="${NO_ANIM}">Note</l-alert>`);
    let hidden: Alert['hidden'] | undefined;
    alert().addEventListener('after-hide', () => (hidden = alert().hidden));
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    expect(hidden).toBe(true);
  });

  it('can be shown and dismissed again', async () => {
    await mount(`<l-alert variant="info" dismissible>Note</l-alert>`);
    for (let i = 0; i < 2; i++) {
      const closed = waitForEvent(alert(), 'after-hide');
      await userEvent.click(page.getByRole('button', { name: 'Close' }));
      await closed;
      alert().hidden = false;
      expect(alert().hasAttribute('data-dismissing')).toBe(false);
    }
    expect(page.getByRole('button', { name: 'Close' }).elements()).toHaveLength(1);
  });

  it('ends the dismissal of an alert moved while it fades out', async () => {
    await mount(
      `<l-alert variant="info" dismissible style="transition: opacity 5s">Note</l-alert>`,
    );
    const el = alert();
    let afterHide = 0;
    el.addEventListener('after-hide', () => afterHide++);
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    host.append(el);
    expect(afterHide).toBe(1);
    expect(el.hidden).toBe(true);
    expect(el.hasAttribute('data-dismissing')).toBe(false);
  });

  it('closes a cloned alert, and only that one', async () => {
    await mount(`<l-alert variant="info" dismissible style="${NO_ANIM}">Note</l-alert>`);
    const clone = alert().cloneNode(true) as Alert;
    host.append(clone);
    await clone.updateComplete;
    const buttons = page.getByRole('button', { name: 'Close' });
    expect(buttons.elements()).toHaveLength(2);
    await userEvent.click(buttons.last());
    expect(clone.hidden).toBe(true);
    expect(alert().hidden).toBe(false);
  });

  it('closes a nested alert without its parent', async () => {
    await mount(
      `<l-alert dismissible style="${NO_ANIM}"><l-alert id="inner" dismissible style="${NO_ANIM}">Note</l-alert></l-alert>`,
    );
    const inner = host.querySelector<Alert>('#inner')!;
    await userEvent.click(inner.querySelector('button')!);
    expect(inner.hidden).toBe(true);
    expect(alert().hidden).toBe(false);
  });

  it('drops the close button when `dismissible` is removed', async () => {
    await mount(`<l-alert variant="info" dismissible>Note</l-alert>`);
    alert().dismissible = false;
    await settle();
    expect(page.getByRole('button', { name: 'Close' }).elements().length).toBe(0);
  });
});

describe('The content stays the page’s own', () => {
  it('leaves the authored nodes where they are, and in the same order', async () => {
    host = document.createElement('div');
    const el = document.createElement('l-alert') as Alert;
    el.dismissible = true;
    const text = document.createTextNode('Read the ');
    const link = document.createElement('a');
    const end = document.createTextNode('.');
    el.append(text, link, end);
    host.append(el);
    document.body.append(host);
    await settle();
    expect([...el.childNodes].slice(0, 3)).toEqual([text, link, end]);
  });

  it('lets a framework insert, replace and remove its own nodes', async () => {
    await mount(`<l-alert variant="info" dismissible><p>Body</p></l-alert>`);
    const el = alert();
    const body = el.querySelector('p')!;
    const title = document.createElement('strong');
    el.insertBefore(title, body);
    await settle();
    expect(title.nextSibling).toBe(body);
    el.removeChild(body);
    await settle();
    expect(el.querySelector('p')).toBeNull();
  });

  it('puts the icon and the close button back when the text is rewritten', async () => {
    await mount(`<l-alert variant="info" dismissible>Saving</l-alert>`);
    alert().textContent = 'Saved';
    await settle();
    expect(icon()).not.toBeNull();
    expect(page.getByRole('button', { name: 'Close' }).elements()).toHaveLength(1);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('sets no role on an alert, so one in the markup is read in its place (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount(`<l-alert variant="info">Info</l-alert>`);
      expect(alert().hasAttribute('role')).toBe(false);
      expect(alert().hasAttribute('aria-live')).toBe(false);
    });

    it('keeps the role the page gives an alert it inserts (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount(`<l-alert variant="danger" role="alert">Payment failed</l-alert>`);
      expect(page.getByRole('alert').element()).toBe(alert());
    });

    it('names the close button in the page’s language (WCAG 3.1.2 / RGAA 8.7)', async () => {
      document.documentElement.lang = 'fr';
      await mount(`<l-alert variant="info" dismissible>Note</l-alert>`);
      expect(page.getByRole('button', { name: 'Fermer' }).elements()).toHaveLength(1);
    });

    it('exposes the close button as a focusable button named "Close" (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(`<l-alert variant="danger" dismissible>Error</l-alert>`);
      const btn = page.getByRole('button', { name: 'Close' }).element() as HTMLButtonElement;
      expect(btn.type).toBe('button');
    });

    it('gives each variant an icon of its own (WCAG 1.4.1 / RGAA 3.1)', async () => {
      const variants = ['info', 'success', 'warning', 'danger'];
      await mount(variants.map((v) => `<l-alert variant="${v}">Note</l-alert>`).join(''));
      const icons = [...host.querySelectorAll('.l-alert-icon')].map((el) =>
        el.getAttribute('name'),
      );
      expect(new Set(icons).size).toBe(variants.length);
    });

    it('hides the decorative icon from assistive tech (WCAG 1.1.1 / RGAA 1.2)', async () => {
      await mount(`<l-alert variant="info">Info</l-alert>`);
      expect(icon()!.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('Keyboard interaction', () => {
    it('dismisses via the keyboard-focused close button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-alert variant="info" dismissible style="${NO_ANIM}">Note</l-alert>`);
      const closed = waitForEvent(alert(), 'after-hide');
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await closed;
      expect(alert().hidden).toBe(true);
    });
  });
});
