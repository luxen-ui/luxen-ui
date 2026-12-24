// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors } from './support/media.js';

// What the stylesheet draws, read from the boxes a visitor sees. No element
// import: `l-divider` is styled by a type selector, before its script loads.
import '../../src/css/tokens.css';
import '../../src/elements/divider/divider.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

function mount(html: string): HTMLElement {
  host = document.createElement('div');
  host.style.width = '300px';
  host.innerHTML = html;
  document.body.append(host);
  return host.querySelector('l-divider')!;
}

const box = (el: Element) => el.getBoundingClientRect();
const line = (el: Element, side: '::before' | '::after' = '::before') => getComputedStyle(el, side);

describe('A vertical divider is as tall as its row', () => {
  it.each([
    ['a row that centers its items', 'display: flex; align-items: center'],
    ['a row that stretches them', 'display: flex'],
    ['a row with a minimum height', 'display: flex; min-height: 60px'],
    ['a grid', 'display: grid; grid-auto-flow: column; justify-content: start'],
  ])('in %s, with no height set', (_name: string, style: string) => {
    const el = mount(
      `<div style="${style}"><span style="line-height: 40px">Move</span><l-divider orientation="vertical"></l-divider>Reset</div>`,
    );

    expect(box(el).height).toBe(box(el.parentElement!).height);
    expect(box(el).height).toBeGreaterThanOrEqual(40);
  });

  it('stays visible in the middle of a text', () => {
    const el = mount(`<div>Paid<l-divider orientation="vertical"></l-divider>June 12</div>`);

    expect(box(el).height).toBeGreaterThan(10);
    expect(box(el).width).toBe(1);
  });
});

describe('--spacing and --thickness measure what they say', () => {
  it('leaves the spacing alone between a vertical divider and its neighbors', () => {
    const el = mount(
      `<div style="display: flex"><span>Left</span><l-divider orientation="vertical" style="--spacing: 0px"></l-divider><span>Right</span></div>`,
    );

    expect(box(el.nextElementSibling!).left - box(el.previousElementSibling!).right).toBe(1);
  });

  it('adds a thick line to the space above and below it', () => {
    const el = mount(
      `<p style="margin: 0">Above</p><l-divider style="--spacing: 16px; --thickness: 8px"></l-divider><p style="margin: 0">Below</p>`,
    );

    expect(box(el.nextElementSibling!).top - box(el.previousElementSibling!).bottom).toBe(40);
  });

  it.runIf(CSS.supports('width', 'stretch'))('stays in its container with a side margin', () => {
    const el = mount(`<l-divider style="margin-inline: 32px"></l-divider>`);

    expect(box(el).width).toBe(300 - 64);
  });
});

describe('Text in a divider', () => {
  it('is drawn between two halves of the line, with nothing painted behind it', () => {
    const el = mount(`<l-divider>OR</l-divider>`);
    const text = document.createRange();
    text.selectNodeContents(el);
    const half = parseFloat(line(el).width);

    expect(half).toBeGreaterThan(100);
    expect(box(el).left + half).toBeLessThan(text.getBoundingClientRect().left);
    expect(line(el, '::after').width).toBe(line(el).width);
    expect(getComputedStyle(el).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('wraps in a narrow column and keeps a piece of line on each side', () => {
    const el = mount(`<l-divider style="width: 140px">Zusammenfassungsübersicht</l-divider>`);

    expect(el.scrollWidth).toBe(140);
    expect(parseFloat(line(el).width)).toBeGreaterThanOrEqual(16);
    expect(parseFloat(line(el, '::after').width)).toBeGreaterThanOrEqual(16);
  });
});

describe('The line is a border, which print and forced colors keep', () => {
  // The browser prints no background by default, and repaints them in forced colors.
  it('is not a background', () => {
    const el = mount(`<l-divider></l-divider>`);

    expect(line(el).borderBlockStartWidth).toBe('1px');
    expect(line(el).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('stands out from the page in forced colors', async () => {
    const el = mount(`<l-divider></l-divider><i style="color: Canvas"></i>`);
    await emulateForcedColors(true);

    expect(line(el).borderBlockStartColor).not.toBe(getComputedStyle(el.nextElementSibling!).color);
  });
});

describe('A divider in the page', () => {
  it('passes under a sticky header', () => {
    const el = mount(
      `<div style="height: 100px; overflow: auto"><div id="header" style="position: sticky; top: 0; z-index: 1; height: 60px; background: white"></div><l-divider>OR</l-divider><div style="height: 400px"></div></div>`,
    );
    host.firstElementChild!.scrollTop = 40;
    const { x, y, width, height } = box(el);

    expect(document.elementFromPoint(x + width / 2, y + height / 2)?.id).toBe('header');
  });

  it('is not shown when `hidden`', () => {
    for (const orientation of ['horizontal', 'vertical']) {
      const el = mount(`<l-divider orientation="${orientation}" hidden></l-divider>`);
      expect(el.checkVisibility()).toBe(false);
      host.remove();
    }
  });
});
