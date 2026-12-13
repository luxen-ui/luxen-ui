import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/css/elements/stories.css';
import '../../src/css/elements/story.css';
import '../../src/html/elements/stories-viewer/index.js';
import '../../src/html/elements/stories/index.js';
import '../../src/html/elements/story/index.js';
import type { LuxenStoriesViewer } from '../../src/html/elements/stories-viewer/stories-viewer.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { tabInto, userEvent } from './support/user-event.js';

// The focus rings of the stories row and of its viewer depend on the design
// tokens and on the light-DOM skin: this suite loads both, which the component
// suite does not.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  vi.restoreAllMocks();
});

// Safari on macOS leaves buttons out of the Tab order unless the system's
// keyboard navigation setting is on, and so does Playwright's WebKit there:
// no key press can give a thumbnail keyboard focus.
const tabSkipsButtons = server.browser === 'webkit' && navigator.platform.startsWith('Mac');

describe('A keyboard user sees where focus is', () => {
  it.skipIf(tabSkipsButtons)(
    'on a thumbnail, then on the Close button of the viewer it opens (WCAG 2.4.7 / RGAA 10.7)',
    async () => {
      host = document.createElement('div');
      host.innerHTML = `
        <p>Before the stories</p>
        <l-stories for="viewer">
          <l-story label="Story A"></l-story>
          <l-story label="Story B"></l-story>
        </l-stories>
        <l-stories-viewer id="viewer" style="--show-duration: 0ms; --hide-duration: 0ms"></l-stories-viewer>`;
      document.body.append(host);
      await customElements.whenDefined('l-stories-viewer');
      await customElements.whenDefined('l-story');
      const viewer = host.querySelector<LuxenStoriesViewer>('l-stories-viewer')!;
      await (viewer as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
      vi.spyOn(viewer.shadowRoot!.querySelector('video')!, 'play').mockResolvedValue(undefined);

      const ring = (el: Element) => {
        const style = getComputedStyle(el);
        return [style.outlineStyle, style.outlineWidth, style.outlineOffset];
      };

      await tabInto(host);
      const trigger = host.querySelector('[data-story-trigger]')!;
      expect(deepActiveElement()).toBe(trigger);
      // The ring hugs the picture, not the caption under it.
      expect(ring(trigger.querySelector('.l-story-thumb')!)).toEqual(['solid', '2px', '2px']);

      const shown = waitForEvent(viewer, 'after-show');
      await userEvent.keyboard('{Enter}');
      await shown;
      const close = viewer.shadowRoot!.querySelector('[part~="button-close"]')!;
      expect(deepActiveElement()).toBe(close);
      expect(ring(close)).toEqual(['solid', '2px', '2px']);
    },
  );
});
