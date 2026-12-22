import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-carousel wraps embla; slides are l-carousel-item (role="group"). Always
// visible — no open state. Images carry alt text.
export default defineA11yFixture({
  name: 'carousel',
  covers: ['carousel-item'],
  states: {
    default: `
      <l-carousel aria-label="Product photos">
        <l-carousel-item>
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Front view" width="300" height="200" />
        </l-carousel-item>
        <l-carousel-item>
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Side view" width="300" height="200" />
        </l-carousel-item>
      </l-carousel>`,
    // Dots are plain buttons (the current one `aria-current`), 24px targets.
    'with-dots': `
      <l-carousel with-dots with-fullscreen aria-label="Product photos">
        <l-carousel-item aria-label="1 of 2">
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Front view" width="300" height="200" />
        </l-carousel-item>
        <l-carousel-item aria-label="2 of 2">
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Side view" width="300" height="200" />
        </l-carousel-item>
      </l-carousel>`,
    'circle-dots-outside-buttons': `
      <l-carousel with-dots dot-appearance="circle" scroll-buttons-position="outside" aria-label="Product photos">
        <l-carousel-item>
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Front view" width="300" height="200" />
        </l-carousel-item>
        <l-carousel-item>
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Side view" width="300" height="200" />
        </l-carousel-item>
      </l-carousel>`,
    // The rotation button, and slides that take their default names.
    autoplay: `
      <l-carousel autoplay="10000" aria-label="Customer reviews">
        <l-carousel-item><p>Fast delivery.</p></l-carousel-item>
        <l-carousel-item><p>Great quality.</p></l-carousel-item>
      </l-carousel>`,
    vertical: `
      <l-carousel orientation="vertical" aria-label="Customer reviews" style="--slide-height: 200px">
        <l-carousel-item><p>Fast delivery.</p></l-carousel-item>
        <l-carousel-item><p>Great quality.</p></l-carousel-item>
      </l-carousel>`,
    // The slides hold a link each: a scrolling area must be reachable by keyboard.
    scrollbar: `
      <l-carousel with-scrollbar scroll-buttons-position="outside" aria-label="Bags">
        <l-carousel-item><a href="#tote">Leather tote</a></l-carousel-item>
        <l-carousel-item><a href="#backpack">Canvas backpack</a></l-carousel-item>
      </l-carousel>`,
  },
});
