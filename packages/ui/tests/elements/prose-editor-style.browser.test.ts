import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/elements/prose-editor/prose-editor.css';
import '../../src/elements/prose-editor/index.js';
import type { ProseEditor } from '../../src/elements/prose-editor/prose-editor.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

let host: HTMLElement;

afterEach(() => host?.remove());

async function settleEl(el: ProseEditor) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

async function mount(html: string): Promise<ProseEditor> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const el = host.querySelector('l-prose-editor') as ProseEditor;
  await settleEl(el);
  return el;
}

const button = (el: ProseEditor, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[data-command="${name}"]`)!;

describe('Focus and error on the frame', () => {
  // The frame ring is CSS-only and axe can't see it (2.4.7 is not automatable),
  // so it is asserted here on the computed border color of the shadow parts.
  const RING = 'rgb(217, 70, 31)';
  const IDLE = 'rgb(200, 200, 200)';

  // The frame fades border-color / box-shadow over 150ms, like l-textarea, so
  // every read below has to let the transition finish — otherwise it catches
  // an interpolated colour rather than the state under test.
  const settleTransition = () => new Promise((r) => setTimeout(r, 200));

  async function mountThemed(markup: string): Promise<ProseEditor> {
    const el = await mount(markup);
    // Pin the two colors the assertions compare against (the tokens
    // stylesheet is loaded above; these override its values).
    host.style.setProperty('--l-focus-ring-color', RING);
    host.style.setProperty('--l-form-control-border-color', IDLE);
    await settleTransition();
    return el;
  }

  // borderLeftColor, not the shorthand: the collapsed edge between toolbar and
  // editor is a `border-top: 0` / `border-bottom: 0` shorthand, which resets
  // that side's color to currentColor.
  const frameColor = (el: ProseEditor, part: string) =>
    getComputedStyle(el.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`)!)
      .borderLeftColor;

  // The wrapper keeps an invisible shadow at rest, from which the halo grows.
  const hasHalo = (el: ProseEditor) =>
    getComputedStyle(
      el.shadowRoot!.querySelector<HTMLElement>('[part="wrapper"]')!,
    ).boxShadow.includes(' 0px 0px 0px 3px');

  it('the editor frame shows a visible focus ring when the editable area is focused (WCAG 2.4.7 / RGAA 10.7)', async () => {
    const el = await mountThemed(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    expect(frameColor(el, 'editor')).toBe(IDLE);
    expect(hasHalo(el)).toBe(false);

    await userEvent.click(page.getByRole('textbox'));
    await settleEl(el);
    await settleTransition();

    // Both halves flip together, so the shared collapsed edge stays one color.
    expect(frameColor(el, 'editor')).toBe(RING);
    expect(frameColor(el, 'toolbar')).toBe(RING);
    // Second layer, matching l-input / l-textarea: a soft halo around the
    // whole frame. On the wrapper, so the two halves cast one shadow, not two.
    expect(hasHalo(el)).toBe(true);
  });

  it('the editor frame stays neutral when a toolbar button holds focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
    // Regression guard for the `:focus-within` trap: a focused toolbar button
    // shows its own ring, not the whole field's.
    const el = await mountThemed(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    await userEvent.tab();
    await settleEl(el);
    await settleTransition();
    expect(el.shadowRoot?.activeElement?.getAttribute('aria-label')).toBe('Bold');

    expect(frameColor(el, 'editor')).toBe(IDLE);
    expect(frameColor(el, 'toolbar')).toBe(IDLE);
    expect(hasHalo(el)).toBe(false);
  });

  it('turns the frame to the danger color once the required content is missing', async () => {
    const el = await mountThemed(
      `<l-prose-editor required toolbar-preset="minimal"></l-prose-editor>`,
    );
    host.style.setProperty('--l-form-control-border-color-invalid', 'rgb(180, 0, 0)');
    expect(frameColor(el, 'editor')).toBe(IDLE);
    await userEvent.click(page.getByRole('textbox'));
    await userEvent.tab();
    await settleEl(el);
    await settleTransition();
    expect(frameColor(el, 'editor')).toBe('rgb(180, 0, 0)');
    // The error color wins over the focus color, as on a textarea.
    await userEvent.click(page.getByRole('textbox'));
    await settleTransition();
    expect(frameColor(el, 'editor')).toBe('rgb(180, 0, 0)');
  });
});

describe('Toolbar buttons', () => {
  it('draw a ring on keyboard focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
    const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    expect(getComputedStyle(button(el, 'bold')).outlineStyle).toBe('none');
    await userEvent.tab();
    expect(getComputedStyle(button(el, 'bold')).outlineStyle).toBe('solid');
  });

  it('look unavailable in a read-only editor', async () => {
    const el = await mount(`<l-prose-editor readonly toolbar-preset="minimal"></l-prose-editor>`);
    const { opacity, cursor } = getComputedStyle(button(el, 'bold'));
    expect([opacity, cursor]).toEqual(['0.4', 'not-allowed']);
  });

  it('fade once, with the whole editor, in a disabled fieldset', async () => {
    const el = await mount(
      `<fieldset disabled><l-prose-editor readonly toolbar-preset="minimal"></l-prose-editor></fieldset>`,
    );
    expect(getComputedStyle(el).opacity).toBe('0.5');
    expect(getComputedStyle(button(el, 'bold')).opacity).toBe('1');
  });

  it('are at least 24px wide and high (WCAG 2.5.8)', async () => {
    const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    const { width, height } = button(el, 'bold').getBoundingClientRect();
    expect([width, height]).toEqual([32, 32]);
  });

  it('fade their colors, and move nothing, under reduced motion (WCAG 2.3.3)', async () => {
    const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    const frame = el.shadowRoot!.querySelector('[part="editor"]')!;
    await emulateReducedMotion(true);
    try {
      expect(getComputedStyle(button(el, 'bold')).transitionProperty).toBe(
        'background-color, color',
      );
      expect(getComputedStyle(frame).transitionProperty).toBe('border-color');
    } finally {
      await emulateReducedMotion(false);
    }
  });

  it('keep the active format visible in forced colors (WCAG 1.4.11 / RGAA 3.3)', async () => {
    const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    await emulateForcedColors(true);
    try {
      await userEvent.click(button(el, 'bold'));
      await userEvent.unhover(button(el, 'bold'));
      await settleEl(el);
      await new Promise((r) => setTimeout(r, 200));
      const probe = document.createElement('i');
      probe.style.cssText = 'forced-color-adjust:none;background:Highlight;color:HighlightText';
      host.append(probe);
      const colors = (node: Element) => {
        const { backgroundColor, color } = getComputedStyle(node);
        return [backgroundColor, color];
      };
      expect(colors(button(el, 'bold'))).toEqual(colors(probe));
      expect(colors(button(el, 'italic'))).not.toEqual(colors(probe));
    } finally {
      await emulateForcedColors(false);
    }
  });
});
