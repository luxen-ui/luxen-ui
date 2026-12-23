import { defineA11yFixture } from '../../support/a11y-fixture.js';
import { waitForEvent } from '../../support/events.js';
import { LONG_VIDEO } from '../../support/video.js';

// l-stories is a role="list" of l-story thumbnail buttons; l-stories-viewer is
// the modal that plays them. The thumbnail row is static; the viewer is opened
// imperatively via openAt(storyEls, index).
type Viewer = HTMLElement & {
  openAt: (stories: Element[], index: number) => void;
  updateComplete?: Promise<unknown>;
};

const POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const MARKUP = `
  <l-stories for="a11y-viewer" appearance="rounded">
    <l-story src="${LONG_VIDEO}" poster="${POSTER}" label="Chapter 1">
      <a slot="cta" href="#bag" style="background: black; color: white">See the bag</a>
    </l-story>
    <l-story src="${LONG_VIDEO}" label="Chapter 2" seen></l-story>
  </l-stories>
  <l-stories-viewer id="a11y-viewer" style="--show-duration: 0ms; --hide-duration: 0ms"></l-stories-viewer>`;

async function openViewer(host: HTMLElement, index: number) {
  const viewer = host.querySelector<Viewer>('l-stories-viewer')!;
  const shown = waitForEvent(viewer, 'after-show');
  viewer.openAt([...host.querySelectorAll('l-story')], index);
  await shown;
  await viewer.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

export default defineA11yFixture({
  name: 'stories',
  covers: ['story', 'stories-viewer'],
  states: {
    thumbnails: MARKUP,
    'viewer-open': { html: MARKUP, setup: (host) => openViewer(host, 0) },
    // The last story, whose video cannot be played.
    'viewer-error': {
      html: MARKUP.replace(`"${LONG_VIDEO}" label="Chapter 2"`, '"data:," label="Chapter 2"'),
      setup: (host) => openViewer(host, 1),
    },
  },
});
