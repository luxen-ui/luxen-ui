// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { tabInto, userEvent } from './support/user-event.js';

// The joined look is pure CSS on the `l-button-group` tag, so no element
// import. Segments overlap by one border: the focused one has to come on top,
// or its neighbour would paint over its ring.
import '../../src/css/tokens.css';
import '../../src/elements/button/button.css';
import '../../src/elements/button-group/button-group.css';
import '../../src/elements/radio-group/radio-group.css';
import '../../src/elements/dropdown/index.js';
import '../../src/elements/popover/index.js';
import '../../src/elements/tooltip/index.js';

let host: HTMLElement;

afterEach(() => host?.remove());

describe('A button group shows where the keyboard is (WCAG 2.4.7 / RGAA 10.7)', () => {
  it('raises the focused button above its neighbours, pressed ones included', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <l-button-group>
        <button type="button" class="l-button">Bold</button>
        <button type="button" class="l-button" aria-pressed="true">Italic</button>
      </l-button-group>`;
    document.body.append(host);

    await tabInto(host);

    const bold = page.getByRole('button', { name: 'Bold' }).element();
    const italic = page.getByRole('button', { name: 'Italic' }).element();
    expect(document.activeElement).toBe(bold);
    expect(getComputedStyle(bold).outlineStyle).toBe('solid');
    expect(Number(getComputedStyle(bold).zIndex)).toBeGreaterThan(
      Number(getComputedStyle(italic).zIndex),
    );
  });
});

// The outer edge is the form-control border, so the group lines up with the
// field beside it; the seams inside are lighter, or every segment would weigh
// as much as the whole group. radio-group.css repeats the seam rules by hand:
// both are checked here so they stay in sync.
describe('A button group divides its segments with lighter seams', () => {
  const mount = (html: string) => {
    host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    return [...host.querySelectorAll<HTMLElement>('.l-button')];
  };
  const style = (el: Element) => getComputedStyle(el);

  it.each([
    [
      'l-button-group',
      '<l-button-group><button class="l-button">Left</button><button class="l-button">Center</button><button class="l-button">Right</button></l-button-group>',
    ],
    [
      '.l-radio-group',
      '<div class="l-radio-group" data-appearance="button" role="radiogroup" aria-label="View"><label class="l-button"><input type="radio" name="v">List</label><label class="l-button"><input type="radio" name="v">Board</label><label class="l-button"><input type="radio" name="v">Calendar</label></div>',
    ],
  ])('draws the seams lighter than the outer edge — %s', (_: string, html: string) => {
    const [, middle] = mount(html);
    expect(style(middle).borderInlineStartColor).not.toBe(style(middle).borderTopColor);
    expect(style(middle).borderInlineEndColor).not.toBe(style(middle).borderTopColor);
  });

  it.each([
    [
      'l-button-group',
      '<l-button-group><button class="l-button">Bold</button><button class="l-button" aria-pressed="true">Italic</button><button class="l-button">Underline</button></l-button-group>',
    ],
    [
      '.l-radio-group',
      '<div class="l-radio-group" data-appearance="button" role="radiogroup" aria-label="View"><label class="l-button"><input type="radio" name="w">List</label><label class="l-button"><input type="radio" name="w" checked>Board</label><label class="l-button"><input type="radio" name="w">Calendar</label></div>',
    ],
  ])('keeps the full border on the pressed or checked segment — %s', (_: string, html: string) => {
    const [, on] = mount(html);
    expect(style(on).borderInlineStartColor).toBe(style(on).borderTopColor);
    expect(style(on).borderInlineEndColor).toBe(style(on).borderTopColor);
  });
});

const btn = (label: string, attrs = '') =>
  `<button type="button" class="l-button" ${attrs}>${label}</button>`;
const menu = (attrs = '') =>
  `<l-dropdown><button type="button" slot="trigger" class="l-button" data-icon-only data-with-caret aria-label="More" ${attrs}></button></l-dropdown>`;

/** Lets the shadow elements render, and the 150ms color transitions of the buttons end. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 250));

async function mountGroup(content: string, attrs = '') {
  host = document.createElement('div');
  host.innerHTML = `<l-button-group ${attrs}>${content}</l-button-group>`;
  document.body.append(host);
  await settle();
  return [...host.querySelectorAll<HTMLElement>('.l-button')];
}

/** Which corners are round: `[start-start, start-end, end-end, end-start]`. */
const roundCorners = (el: Element) => {
  const s = getComputedStyle(el);
  return [
    s.borderStartStartRadius,
    s.borderStartEndRadius,
    s.borderEndEndRadius,
    s.borderEndStartRadius,
  ].map((radius) => radius !== '0px');
};
const FIRST = [true, false, false, true];
const LAST = [false, true, true, false];
const ALL = [true, true, true, true];

describe('A button group rounds its two ends, whatever sits beside the buttons', () => {
  it.each([
    ['a tooltip comes last', `${btn('Edit')}${btn('Archive')}<l-tooltip>Tip</l-tooltip>`],
    ['a tooltip comes first', `<l-tooltip>Tip</l-tooltip>${btn('Edit')}${btn('Archive')}`],
    ['a template comes last', `${btn('Edit')}${btn('Archive')}<template></template>`],
    ['the last button is hidden', `${btn('Edit')}${btn('Archive')}${btn('Delete', 'hidden')}`],
    ['the first button is hidden', `${btn('Undo', 'hidden')}${btn('Edit')}${btn('Archive')}`],
    ['a menu button ends it', `${btn('Save')}${menu()}`],
    ['a menu button starts it', `${menu()}${btn('Save')}`],
  ])('when %s', async (_: string, content: string) => {
    const visible = (await mountGroup(content)).filter((el) => el.offsetWidth > 0);
    expect(visible.map(roundCorners)).toEqual([FIRST, LAST]);
  });

  it('keeps a button left alone fully round', async () => {
    const [only] = await mountGroup(`${btn('Edit')}${btn('Archive', 'hidden')}`);
    expect(roundCorners(only)).toEqual(ALL);
  });

  it('rounds the top and the bottom of a vertical group', async () => {
    const [top, bottom] = await mountGroup(
      `${btn('Edit')}${btn('Archive')}<l-tooltip>Tip</l-tooltip>`,
      'orientation="vertical"',
    );
    expect(roundCorners(top)).toEqual([true, true, false, false]);
    expect(roundCorners(bottom)).toEqual([false, false, true, true]);
  });
});

describe('A button group styles its own buttons only', () => {
  it('leaves the buttons of a popover in the group alone', async () => {
    const [, , cancel, ok] = await mountGroup(
      `${btn('Save')}${btn('Delete', 'id="bg-delete"')}<l-popover for="bg-delete">${btn('Cancel')}${btn('OK')}</l-popover>`,
    );
    expect(roundCorners(cancel)).toEqual(ALL);
    expect(roundCorners(ok)).toEqual(ALL);
  });

  it('keeps its stacking inside: a pressed button stays under a sticky header', async () => {
    const [bold] = await mountGroup(btn('Bold', 'aria-pressed="true"'));
    const header = document.createElement('div');
    header.style.cssText = 'position: sticky; top: 0; z-index: 1; height: 60px; background: white';
    host.style.marginTop = '-60px';
    host.before(header);
    const { left, top } = bold.getBoundingClientRect();
    const onTop = document.elementFromPoint(left + 5, top + 5);
    header.remove();
    expect(onTop).toBe(header);
  });
});

describe('A button group follows its layout and its state', () => {
  it('fills the column with a menu button when vertical', async () => {
    const widths = (
      await mountGroup(`${btn('Save changes')}${menu()}${btn('Archive')}`, 'orientation="vertical"')
    ).map((el) => el.offsetWidth);
    expect(new Set(widths).size).toBe(1);
  });

  it('keeps a menu button level with its neighbour under a tall line height', async () => {
    const [save, more] = await mountGroup(
      `${btn('Save')}${menu()}`,
      'style="font-size: 20px; line-height: 2.5"',
    );
    expect(more.getBoundingClientRect().top).toBe(save.getBoundingClientRect().top);
  });

  it('lets a group inside it keep its own direction', async () => {
    const [, left, right] = await mountGroup(
      `${btn('Up')}<l-button-group>${btn('Left')}${btn('Right')}</l-button-group>`,
      'orientation="vertical"',
    );
    expect(right.getBoundingClientRect().top).toBe(left.getBoundingClientRect().top);
  });

  it.each([
    [
      'a row closes a column',
      `${btn('Up')}<l-button-group>${btn('Left')}${btn('Right')}</l-button-group>`,
      'orientation="vertical"',
      [
        [true, true, false, false],
        [false, false, false, true],
        [false, false, true, false],
      ],
    ],
    [
      'a row sits inside a column',
      `${btn('Up')}<l-button-group>${btn('Left')}${btn('Right')}</l-button-group>${btn('Down')}`,
      'orientation="vertical"',
      [
        [true, true, false, false],
        [false, false, false, false],
        [false, false, false, false],
        [false, false, true, true],
      ],
    ],
    [
      'a column closes a row',
      `${btn('Go')}<l-button-group orientation="vertical">${btn('Up')}${btn('Down')}</l-button-group>`,
      '',
      [FIRST, [false, true, false, false], [false, false, true, false]],
    ],
    [
      'a row closes a row',
      `${btn('Go')}<l-button-group>${btn('Left')}${btn('Right')}</l-button-group>`,
      '',
      [FIRST, [false, false, false, false], LAST],
    ],
  ])(
    'rounds only the outer corners when %s',
    async (_: string, content: string, attrs: string, corners: boolean[][]) => {
      expect((await mountGroup(content, attrs)).map(roundCorners)).toEqual(corners);
    },
  );

  it('raises a focused button of a group inside it above the next segment', async () => {
    const [left, , down] = await mountGroup(
      `<l-button-group>${btn('Left')}${btn('Right')}</l-button-group>${btn('Down')}`,
      'orientation="vertical"',
    );
    await tabInto(host);
    const { left: x, width } = left.getBoundingClientRect();
    const onTop = document.elementFromPoint(x + width / 2, down.getBoundingClientRect().top + 0.5);
    expect(onTop).toBe(left);
  });

  it('disappears with `hidden`', async () => {
    const [edit] = await mountGroup(btn('Edit'), 'hidden');
    expect(edit.offsetWidth).toBe(0);
  });

  it.each(['disabled', 'aria-disabled="true"'])(
    'does not react to the pointer on a button with %s',
    async (attrs: string) => {
      const [edit] = await mountGroup(`${btn('Edit', attrs)}${btn('Archive')}`);
      const atRest = getComputedStyle(edit).borderInlineEndColor;
      await userEvent.hover(edit, { force: true });
      await settle();
      expect(edit.matches(':hover')).toBe(true);
      expect(getComputedStyle(edit).borderInlineEndColor).toBe(atRest);
      expect(getComputedStyle(edit).zIndex).toBe('auto');
    },
  );
});

describe('A button group divides two filled buttons with a line', () => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  /** Paints the colors on top of each other, as the browser paints a border over its button's fill. */
  const paint = (...colors: string[]) => {
    ctx.clearRect(0, 0, 1, 1);
    for (const color of colors) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    }
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  /** Whether the edge can be told from the fill: one step of rounding apart is the same color. */
  const showsLine = (el: Element, side: 'borderInlineStartColor' | 'borderInlineEndColor') => {
    const s = getComputedStyle(el);
    const fill = paint(s.backgroundColor);
    return paint(s.backgroundColor, s[side]).some((v, i) => Math.abs(v - fill[i]) > 2);
  };

  it.each(['primary', 'destructive'])(
    'on a %s split button, at rest and under the pointer',
    async (variant: string) => {
      const filled = `data-variant="${variant}"`;
      const [save, more] = await mountGroup(`${btn('Save', filled)}${menu(filled)}`);
      expect(showsLine(more, 'borderInlineStartColor')).toBe(true);
      expect(showsLine(save, 'borderInlineStartColor')).toBe(false);

      // The line is on the second button: the hovered one must not cover it.
      await userEvent.hover(save);
      await settle();
      expect(getComputedStyle(save).zIndex).toBe('auto');
    },
  );

  const PRIMARY = 'data-variant="primary"';

  it.each([
    ['a tooltip', '<l-tooltip>Tip</l-tooltip>'],
    ['a hidden button', btn('Undo', 'hidden')],
    ['a tooltip and a popover', '<l-tooltip>Tip</l-tooltip><l-popover>Sure?</l-popover>'],
  ])('across %s', async (_: string, between: string) => {
    const buttons = await mountGroup(`${btn('Save', PRIMARY)}${between}${btn('Publish', PRIMARY)}`);
    const [save, publish] = buttons.filter((el) => el.offsetWidth > 0);
    expect(showsLine(save, 'borderInlineStartColor')).toBe(false);
    expect(showsLine(publish, 'borderInlineStartColor')).toBe(true);
  });

  it('next to a pressed button', async () => {
    const pressed = `${PRIMARY} aria-pressed="true"`;
    const [bold, italic] = await mountGroup(`${btn('Bold', pressed)}${btn('Italic', pressed)}`);
    expect(getComputedStyle(bold).zIndex).toBe('auto');
    expect(showsLine(italic, 'borderInlineStartColor')).toBe(true);
    expect(showsLine(bold, 'borderInlineStartColor')).toBe(false);
  });

  it.each([
    ['a hidden button', btn('Undo', `${PRIMARY} hidden`)],
    ['the button of a popover', `<l-popover>${btn('Confirm', PRIMARY)}</l-popover>`],
  ])('draws none on an outer end beside %s', async (_: string, beside: string) => {
    const [, save] = await mountGroup(`${beside}${btn('Save', PRIMARY)}${beside}`);
    expect(showsLine(save, 'borderInlineStartColor')).toBe(false);
    expect(showsLine(save, 'borderInlineEndColor')).toBe(false);
  });

  it('draws none between a filled button and a secondary one', async () => {
    const [, , save] = await mountGroup(
      `${btn('Publish', PRIMARY)}${btn('Cancel')}${btn('Save', PRIMARY)}`,
    );
    expect(showsLine(save, 'borderInlineStartColor')).toBe(false);
  });
});
