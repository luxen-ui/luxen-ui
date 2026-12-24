import { defineA11yFixture, type UndecidedResult } from '../../support/a11y-fixture.js';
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

// axe cannot measure text over a video.
const VIEWER_UNDECIDED: UndecidedResult[] = [
  {
    id: 'color-contrast',
    cause: 'pseudoContent',
    reason:
      'White text over the video, on a black layer of its own: over a white video, 5.6:1 for the label and 10:1 for the error. The link has the colors of the page.',
  },
  {
    id: 'video-caption',
    reason:
      'The test video is silent. The docs ask authors to draw captions in videos with speech.',
  },
];

export default defineA11yFixture({
  name: 'stories',
  covers: ['story', 'stories-viewer'],
  states: {
    thumbnails: MARKUP,
    'viewer-open': {
      html: MARKUP,
      setup: (host) => openViewer(host, 0),
      undecided: VIEWER_UNDECIDED,
    },
    // The last story, whose video cannot be played.
    'viewer-error': {
      html: MARKUP.replace(`"${LONG_VIDEO}" label="Chapter 2"`, '"data:," label="Chapter 2"'),
      setup: (host) => openViewer(host, 1),
      undecided: VIEWER_UNDECIDED,
    },
  },
});
