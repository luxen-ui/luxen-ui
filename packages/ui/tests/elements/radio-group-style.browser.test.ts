// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { emulateForcedColors } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What the group paints: the mark of the selected segment, the error, the
// disabled look, and how the options fit a narrow screen. No CSS reset here, so
// the group is checked as a page without one shows it.
import '../../src/css/tokens.css';
import '../../src/elements/button/button.css';
import '../../src/elements/radio/radio.css';
import '../../src/elements/radio-group/radio-group.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

function mount(html: string, width?: number): HTMLElement {
  host = document.createElement('div');
  host.innerHTML = html;
  if (width) host.style.width = `${width}px`;
  document.body.append(host);
  // Read the end of the color transitions, not their first frame.
  for (const label of host.querySelectorAll<HTMLElement>('label')) label.style.transition = 'none';
  return host;
}

const option = (name: string) =>
  page.getByRole('radio', { name, exact: true }).element().closest('label')!;
const style = (el: Element) => getComputedStyle(el);
const group = () => host.querySelector('fieldset')!;

/** What a CSS value resolves to in the group: colors compare as the browser prints them. */
function resolved(color: string, context: Element = group()): string {
  const probe = document.createElement('span');
  probe.style.color = color;
  context.append(probe);
  const value = style(probe).color;
  probe.remove();
  return value;
}

const segments = (options: string[], attributes = '') => `
  <fieldset class="l-radio-group" data-appearance="button" ${attributes}>
    <legend>Delivery</legend>
    ${options.map((o) => `<label class="l-button"><input type="radio" name="delivery" ${o.split('|')[1] ?? ''}> ${o.split('|')[0]}</label>`).join('')}
  </fieldset>`;

const dots = (options: string[], attributes = '') => `
  <fieldset class="l-radio-group" ${attributes}>
    <legend>Delivery</legend>
    ${options.map((o) => `<label><input type="radio" class="l-radio" name="delivery" ${o.split('|')[1] ?? ''}> ${o.split('|')[0]}</label>`).join('')}
  </fieldset>`;

describe('The selected segment is marked by more than its fill', () => {
  /** sRGB channels of any opaque CSS color. */
  function rgb(color: string): number[] {
    const context = document.createElement('canvas').getContext('2d')!;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }

  function contrast(a: string, b: string): number {
    const luminances = [a, b].map((color) => {
      const [r, g, b2] = rgb(color).map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
    });
    return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
  }

  it.each(
    ['light', 'dark'].flatMap((scheme) =>
      ['secondary', 'primary', 'destructive'].map((variant) => [scheme, variant]),
    ),
  )(
    'by a ring at 3:1 or more on its fill: %s, %s (WCAG 1.4.11)',
    (scheme: string, variant: string) => {
      mount(
        segments(['Standard', 'Express|checked'])
          .split('<label')
          .join(`<label data-variant="${variant}"`),
      );
      host.style.colorScheme = scheme;

      const selected = style(option('Express'));
      expect(selected.boxShadow).toMatch(/inset$/);
      const ring = selected.boxShadow.replace(/ 0px 0px 0px \dpx inset$/, '');
      expect(contrast(ring, selected.backgroundColor)).toBeGreaterThanOrEqual(3);
      expect(style(option('Standard')).boxShadow).toBe('none');
    },
  );

  it('leaves the ring to the system selection colors in forced-colors mode', async () => {
    await emulateForcedColors(true);
    mount(segments(['Standard', 'Express|checked']));

    const selected = style(option('Express'));
    expect(selected.backgroundColor).toBe(resolved('Highlight'));
    expect(selected.boxShadow).toBe('none');
  });
});

describe('An error shows on every segment', () => {
  const invalidColor = 'var(--l-form-control-border-color-invalid)';

  it('when a required choice is missing on submit', async () => {
    mount(
      `<form>${segments(['Standard|required', 'Express|required'])}<button>Order</button></form>`,
    );
    expect(style(option('Standard')).borderTopColor).not.toBe(resolved(invalidColor));

    await userEvent.click(page.getByRole('button', { name: 'Order' }).element());

    expect(style(option('Standard')).borderTopColor).toBe(resolved(invalidColor));
    expect(style(option('Express')).borderTopColor).toBe(resolved(invalidColor));
  });

  it('when the page sets aria-invalid on the group', () => {
    mount(segments(['Standard', 'Express'], 'aria-invalid="true"'));

    expect(style(option('Standard')).borderTopColor).toBe(resolved(invalidColor));
    expect(style(option('Express')).borderTopColor).toBe(resolved(invalidColor));
  });

  it('but never on a disabled one', () => {
    mount(segments(['Standard', 'Express|disabled'], 'aria-invalid="true"'));

    expect(style(option('Express')).borderTopColor).not.toBe(resolved(invalidColor));
  });
});

describe('A disabled option is greyed once', () => {
  const disabledColor = 'var(--l-form-control-text-color-disabled)';

  it('greys the label and leaves the fade to the radio', () => {
    mount(dots(['Standard|checked disabled', 'Express']));

    expect(style(option('Standard')).opacity).toBe('1');
    expect(style(option('Standard')).color).toBe(resolved(disabledColor));
    expect(style(option('Express')).color).not.toBe(resolved(disabledColor));
  });

  it('greys the legend only when the whole group is disabled', () => {
    mount(dots(['Standard'], 'disabled') + dots(['Express|disabled']));

    const [all, one] = host.querySelectorAll('legend');
    expect(style(all).color).toBe(resolved(disabledColor));
    expect(style(one).color).not.toBe(resolved(disabledColor));
  });

  it('greys the text in the system color in forced-colors mode', async () => {
    await emulateForcedColors(true);
    mount(dots(['Standard'], 'disabled'));

    expect(style(option('Standard')).color).toBe(resolved('GrayText'));
    expect(style(host.querySelector('legend')!).color).toBe(resolved('GrayText'));
  });
});

describe('A group fits a 320px-wide screen (WCAG 1.4.10)', () => {
  const LONG = ['Standard, 3 to 5 days', 'Express, next day', 'Pickup at the nearest store'];

  it.each([
    [
      'radios side by side',
      dots(['Every new message', 'Mentions', 'Direct messages', 'Nothing at all']),
    ],
    ['stacked radios', dots(LONG, 'data-orientation="vertical"')],
    ['segments side by side', segments(LONG)],
    [
      'stacked segments',
      segments(
        ['Deliver to the nearest pickup point that is open tonight', 'Home'],
        'data-orientation="vertical"',
      ),
    ],
  ])('keeps %s inside', (_: string, html: string) => {
    mount(html, 288);

    const edge = host.getBoundingClientRect().right;
    for (const label of host.querySelectorAll('label')) {
      expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(edge + 0.5);
      expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
      expect(label.scrollHeight).toBeLessThanOrEqual(label.clientHeight);
    }
  });

  it.each([
    ['sm', 32],
    ['md', 36],
    ['lg', 40],
    ['xl', 44],
  ])('keeps the height of a one-line %s segment, in loose text too', (size: string, px: number) => {
    mount(segments(['Standard']).replace('<label', `<label data-size="${size}"`));
    host.style.lineHeight = '28px';

    expect(option('Standard').getBoundingClientRect().height).toBe(px);
  });

  it('centers the radio on the first line of a label that wraps', () => {
    mount(dots(['Send a message to every member of the workspace|checked', 'Nobody']), 200);
    host.style.lineHeight = '24px';

    const label = option('Send a message to every member of the workspace');
    const box = label.querySelector('input')!.getBoundingClientRect();
    const top = label.getBoundingClientRect().top;
    expect(label.getBoundingClientRect().height).toBeGreaterThan(24);
    expect(Math.abs(box.top + box.height / 2 - (top + 12))).toBeLessThanOrEqual(0.5);
  });
});

describe('A hidden option leaves no trace', () => {
  it('takes no room, and the group can be hidden too', () => {
    mount(dots(['Standard', 'Express']) + dots(['Pickup']));
    const [first, second] = host.querySelectorAll('fieldset');
    const express = first.querySelectorAll('label')[1];
    express.hidden = true;
    second.hidden = true;

    expect(express.getBoundingClientRect().width).toBe(0);
    expect(second.getBoundingClientRect().height).toBe(0);
  });

  it.each([
    ['', 'borderTopLeftRadius', 'borderTopRightRadius'],
    ['data-orientation="vertical"', 'borderTopLeftRadius', 'borderBottomLeftRadius'],
  ] as const)(
    'rounds the first and last segments shown %s',
    (
      attributes: string,
      start: 'borderTopLeftRadius',
      end: 'borderTopRightRadius' | 'borderBottomLeftRadius',
    ) => {
      mount(segments(['Hidden first', 'Standard', 'Express', 'Hidden last'], attributes));
      const [first, standard, express, last] = host.querySelectorAll('label');
      first.hidden = true;
      last.hidden = true;

      expect(style(standard)[start]).not.toBe('0px');
      expect(style(standard)[end]).toBe('0px');
      expect(style(express)[start]).toBe('0px');
      expect(style(express)[end]).not.toBe('0px');
      expect(style(standard).marginInlineStart).toBe('0px');
      expect(style(express).borderInlineEndColor).toBe(
        attributes ? style(express).borderInlineStartColor : style(express).borderTopColor,
      );
    },
  );
});

describe('A selected segment stays inside the group', () => {
  it('does not cover what the page puts above the group', () => {
    mount(segments(['Standard|checked']));

    expect(style(group()).isolation).toBe('isolate');
  });
});
