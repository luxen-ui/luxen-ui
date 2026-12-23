import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/sticky-bar/index.js';
import type { StickyBar } from '../../src/html/elements/sticky-bar/sticky-bar.js';
import { emulatePrint } from './support/media.js';
import { waitUntil } from './support/timing.js';

// Where the bar is drawn and what it looks like. Its stylesheet comes with its
// shadow root, so no CSS is imported here.

const VIEWPORT = [414, 896] as const;
const NO_ANIM = '--show-duration: 0ms; --hide-duration: 0ms';

let host: HTMLElement;

afterEach(async () => {
  await emulatePrint(false);
  window.scrollTo(0, 0);
  host?.remove();
  await page.viewport(...VIEWPORT);
});

async function mount(markup: string): Promise<StickyBar> {
  host = document.createElement('div');
  host.innerHTML = markup;
  document.body.append(host);
  const bar = host.querySelector<StickyBar>('l-sticky-bar')!;
  await bar.updateComplete;
  return bar;
}

const isOpen = (bar: StickyBar) => bar.matches(':popover-open');

describe('A bar at the edge of the screen', () => {
  it('spans the screen, `--offset` away from the edge', async () => {
    const bar = await mount(
      `<l-sticky-bar style="${NO_ANIM}; --offset: 1rem"><p style="margin: 0">Sale</p></l-sticky-bar>`,
    );
    await waitUntil(() => isOpen(bar));
    const box = bar.getBoundingClientRect();
    expect(box.left).toBe(0);
    expect(box.width).toBe(document.documentElement.clientWidth);
    expect(box.bottom).toBeCloseTo(document.documentElement.clientHeight - 16, 0);
  });

  it('takes over as soon as a header of the height of `--offset` hides the target', async () => {
    const bar = await mount(`
      <button id="buy" style="display: block; margin: 100px 0 0; height: 40px">Buy</button>
      <l-sticky-bar for="buy" placement="top" style="${NO_ANIM}; --offset: 4rem">Buy</l-sticky-bar>
      <div style="height: 3000px"></div>`);
    const target = host.querySelector('#buy')!;
    // Its bottom edge 40px from the top of the screen: under a 64px header.
    window.scrollTo(0, window.scrollY + target.getBoundingClientRect().bottom - 40);
    await waitUntil(() => isOpen(bar));
    expect(target.getBoundingClientRect().bottom).toBeCloseTo(40, 0);
    expect(isOpen(bar)).toBe(true);
    expect(bar.getBoundingClientRect().top).toBeCloseTo(64, 0);
  });
});

describe('A bar docked in a scroll container with `root`', () => {
  const PANE = (placement: string) => `
    <div style="height: 100px"></div>
    <div id="pane" style="box-sizing: border-box; margin-left: 50px; width: 300px; height: 200px; overflow: auto; border: 3px solid">
      <button id="buy" style="display: block; height: 40px">Buy</button>
      <l-sticky-bar for="buy" root="pane" placement="${placement}" style="${NO_ANIM}">
        <p style="margin: 0">Buy</p>
      </l-sticky-bar>
      <div style="height: 1000px"></div>
    </div>
    <div style="height: 3000px"></div>`;

  for (const placement of ['bottom', 'top'] as const) {
    it(`sits inside the ${placement} border of the container and follows it`, async () => {
      const bar = await mount(PANE(placement));
      const pane = host.querySelector('#pane')!;
      pane.scrollTop = 500;
      await waitUntil(() => isOpen(bar));

      const check = () => {
        const [box, frame] = [bar.getBoundingClientRect(), pane.getBoundingClientRect()];
        expect(box.left).toBeCloseTo(frame.left + 3, 0);
        expect(box.width).toBeCloseTo(pane.clientWidth, 0);
        const gap = placement === 'top' ? box.top - frame.top : frame.bottom - box.bottom;
        expect(gap).toBeCloseTo(3, 0);
      };
      check();
      window.scrollTo(0, 40);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      check();
    });
  }
});

describe('A bar whose scroll container leaves the screen', () => {
  it('leaves with it, on either side', async () => {
    const bar = await mount(`
      <div style="height: 1500px"></div>
      <div id="pane" style="height: 200px; overflow: auto">
        <button id="buy" style="display: block; height: 40px">Buy</button>
        <l-sticky-bar for="buy" root="pane" style="${NO_ANIM}">Buy</l-sticky-bar>
        <div style="height: 1000px"></div>
      </div>
      <div style="height: 3000px"></div>`);
    const pane = host.querySelector('#pane')!;
    pane.scrollIntoView({ block: 'center' });
    pane.scrollTop = 500;
    await waitUntil(() => isOpen(bar));

    // `position-visibility` may drop the box instead: no box is out of the screen too.
    const onScreen = () => {
      const { top, bottom, height } = bar.getBoundingClientRect();
      return height > 0 && bottom > 0 && top < document.documentElement.clientHeight;
    };
    await waitUntil(onScreen);
    expect(onScreen()).toBe(true);
    window.scrollTo(0, 0);
    await waitUntil(() => !onScreen());
    expect(onScreen()).toBe(false);
    window.scrollTo(0, 3000);
    await waitUntil(() => !onScreen());
    expect(onScreen()).toBe(false);
  });
});

describe('A bar in an iframe', () => {
  it('watches the frame, not the screen around it', async () => {
    host = document.createElement('div');
    host.innerHTML = `<div style="height: 3000px"></div><iframe title="Shop" style="width: 300px; height: 300px"></iframe>`;
    document.body.append(host);
    const frame = host.querySelector('iframe')!;
    // The frame defines the tag itself: a shadow root cannot move between documents.
    const src = new URL('../../src/html/elements/sticky-bar/index.ts', import.meta.url).href;
    frame.srcdoc = `<button id="buy">Buy</button><l-sticky-bar for="buy">Buy</l-sticky-bar>
      <div style="height: 2000px"></div><script type="module" src="${src}"></script>`;
    const find = () => frame.contentDocument?.querySelector<StickyBar>('l-sticky-bar[popover]');
    await waitUntil(() => !!find());
    const bar = find()!;
    const doc = frame.contentDocument!;
    // The frame is far below the screen, its button in view inside it.
    await new Promise((r) => setTimeout(r, 200));
    expect(isOpen(bar)).toBe(false);

    doc.defaultView!.scrollTo(0, 1000);
    await waitUntil(() => isOpen(bar));
    expect(isOpen(bar)).toBe(true);
  });
});

describe('The content of the bar', () => {
  it('takes the text color of the page', async () => {
    const bar = await mount(
      `<div style="color: rgb(1, 2, 3)"><l-sticky-bar style="${NO_ANIM}">Sale</l-sticky-bar></div>`,
    );
    expect(getComputedStyle(bar).color).toBe('rgb(1, 2, 3)');
  });

  it('is not cut where its shadow leaves the bar', async () => {
    const bar = await mount(`<l-sticky-bar style="${NO_ANIM}">Sale</l-sticky-bar>`);
    await waitUntil(() => isOpen(bar));
    expect(getComputedStyle(bar).overflow).toBe('visible');
  });
});

describe('Accessibility', () => {
  describe('Display', () => {
    it('leaves half of a window zoomed to 400% to the page (WCAG 1.4.10 / RGAA 10.11)', async () => {
      const bar = await mount(
        `<l-sticky-bar style="${NO_ANIM}"><div style="height: 600px">Privacy</div></l-sticky-bar>`,
      );
      // Once the bar is in the page: WebKit does not see the change otherwise.
      await page.viewport(320, 256);
      await waitUntil(() => isOpen(bar));
      expect(bar.getBoundingClientRect().height).toBeCloseTo(128, 0);
      expect(bar.scrollHeight).toBeGreaterThan(bar.clientHeight);
      expect(getComputedStyle(bar).overflowY).toBe('auto');
    });
  });
});

describe('A printed page', () => {
  it('leaves the bar out', async () => {
    const bar = await mount(`<l-sticky-bar style="${NO_ANIM}">Sale</l-sticky-bar>`);
    await waitUntil(() => isOpen(bar));
    await emulatePrint(true);
    expect(getComputedStyle(bar).display).toBe('none');
  });
});
