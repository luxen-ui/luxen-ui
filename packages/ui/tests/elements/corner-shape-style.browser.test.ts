import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/elements/badge/badge.css';
import '../../src/elements/avatar/avatar.css';
import '../../src/elements/avatar/index.js';
import '../../src/elements/tooltip/index.js';
import '../../src/elements/stories/stories.css';
import '../../src/elements/story/story.css';
import '../../src/elements/stories/index.js';
import '../../src/elements/story/index.js';

// Squircle corners are an enhancement: a browser without `corner-shape` keeps the
// smaller radius of a plain arc. Each case holds in both kinds of browser.

const SQUIRCLE = CSS.supports('corner-shape: squircle');

const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'/%3E";

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount<T extends HTMLElement>(html: string): Promise<T> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const el = host.firstElementChild as T;
  for (const node of [el, ...el.querySelectorAll('*')]) {
    await (node as { updateComplete?: Promise<unknown> }).updateComplete;
  }
  return el;
}

const shape = (el: Element, pseudo?: string) =>
  getComputedStyle(el, pseudo).getPropertyValue('corner-top-left-shape');
const radius = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo).borderTopLeftRadius;

/** How this browser writes a corner shape: an empty string when it has none. */
function written(value: string): string {
  const probe = document.createElement('div');
  probe.style.setProperty('corner-shape', value);
  document.body.append(probe);
  const result = shape(probe);
  probe.remove();
  return result;
}

const squircle = written('squircle');
const round = written('round');

describe('A badge', () => {
  it('has a squircle corner, with a larger radius than the arc it replaces', async () => {
    const badge = await mount('<l-badge>Lyon</l-badge>');
    expect(shape(badge)).toBe(squircle);
    expect(radius(badge)).toBe(SQUIRCLE ? '10px' : '6px');
  });

  it('stays a true pill with the pill attribute', async () => {
    expect(shape(await mount('<l-badge pill>Lyon</l-badge>'))).toBe(round);
  });
});

describe('An avatar', () => {
  const parts = (el: Element) => {
    const base = el.shadowRoot!.querySelector('.base')!;
    const picture = el.shadowRoot!.querySelector('img')!;
    return [
      [shape(base), radius(base)],
      [shape(picture), radius(picture)],
      [shape(base, '::after'), radius(base, '::after')],
    ];
  };

  it('gives its box, its picture and its ring the same squircle corner', async () => {
    const el = await mount(
      `<l-avatar name="Mary Cole" src="${PICTURE}" style="--size: 100px"></l-avatar>`,
    );
    const corner = [squircle, SQUIRCLE ? '33px' : '15px'];
    expect(parts(el)).toEqual([corner, corner, corner]);
  });

  it('stays a true circle with the circle appearance', async () => {
    const el = await mount(
      `<l-avatar name="Mary Cole" src="${PICTURE}" style="--appearance: circle"></l-avatar>`,
    );
    const corner = [round, '50%'];
    expect(parts(el)).toEqual([corner, corner, corner]);
  });
});

describe('A tooltip', () => {
  it('has a squircle corner, whose radius the page can set', async () => {
    const el = await mount('<l-tooltip>Save</l-tooltip>');
    const body = el.shadowRoot!.querySelector('[role=tooltip]')!;
    expect(shape(body)).toBe(squircle);
    expect(radius(body)).toBe(SQUIRCLE ? '8px' : '4px');
    el.style.setProperty('--border-radius', '2px');
    expect(radius(body)).toBe('2px');
  });
});

describe('A row of stories', () => {
  const corners = async (appearance: string) => {
    const row = await mount(
      `<l-stories ${appearance}><l-story label="Etna" poster="${PICTURE}" pulse></l-story></l-stories>`,
    );
    const thumb = row.querySelector('.l-story-thumb')!;
    const layers = [
      [shape(thumb), radius(thumb)],
      [shape(thumb.querySelector('img')!), radius(thumb.querySelector('img')!)],
    ];
    // The halo is not drawn under reduced motion.
    const trigger = row.querySelector('.l-story-trigger')!;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      layers.push([shape(trigger, '::before'), radius(trigger, '::before')]);
    }
    return layers;
  };

  for (const [appearance, larger, plain] of [
    ['squared', '24px', '12px'],
    ['landscape', '24px', '12px'],
    ['portrait', '32px', '16px'],
  ]) {
    it(`gives a ${appearance} thumbnail, its picture and its halo the same squircle corner`, async () => {
      for (const layer of await corners(`appearance="${appearance}"`)) {
        expect(layer).toEqual([squircle, SQUIRCLE ? larger : plain]);
      }
    });
  }

  it('keeps its round thumbnails round', async () => {
    for (const [layerShape] of await corners('')) expect(layerShape).toBe(round);
  });
});
