import { afterEach, describe, expect, it } from 'vite-plus/test';
// The carousel is defined up front; `l-carousel-item` only once the carousel
// has set itself up, as when the page loads the two from separate module
// scripts. Each browser test file runs in its own iframe, so the item is still
// undefined when this file's one test mounts the carousel.
import '../../src/html/elements/carousel/index.js';
import type { Carousel } from '../../src/html/elements/carousel/carousel.js';
import { waitUntil } from './support/timing.js';

let host: HTMLElement;

afterEach(() => host?.remove());

describe('A carousel whose slides are defined after it', () => {
  it('gives the slides their custom states once they are defined', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <l-carousel snap-align="center" loop style="width: 300px; --slide-size: 60%">
        ${[1, 2, 3, 4, 5]
          .map(
            (n) =>
              `<l-carousel-item aria-label="${n} of 5" style="height: 120px"></l-carousel-item>`,
          )
          .join('')}
      </l-carousel>`;
    document.body.append(host);
    const el = host.querySelector<Carousel>('l-carousel')!;
    await el.updateComplete;
    await waitUntil(() => el.embla.slideNodes().length === 5);
    expect(customElements.get('l-carousel-item')).toBeUndefined();

    await import('../../src/html/elements/carousel-item/index.js');
    const slides = [...el.querySelectorAll('l-carousel-item')];
    await waitUntil(() => slides[0].matches(':state(fully-visible)'));

    expect(slides.map((slide) => slide.matches(':state(selected)'))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(slides.map((slide) => slide.matches(':state(fully-visible)'))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
  });
});
