// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference types="vite-plus/client" />
// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for side-effect CSS imports.
/// <reference path="./a11y/a11y-env.d.ts" />
import { addCollection } from 'iconify-icon';
import { afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';
import { type A11yFixture, normalizeState } from './support/a11y-fixture.js';
import { emulateReducedMotion } from './support/media.js';

// Each element handles `prefers-reduced-motion` in its own stylesheet, so a new
// one can forget to. This suite mounts every accessibility fixture under the
// setting and fails on anything that still moves. The fixtures cover every
// element (`a11y.browser.test.ts` checks it), so a new element is covered here
// with nothing to add.
//
// Movement is what counts: colors and opacity may still change gradually
// (WCAG 2.3.3 leaves them out). Not seen from here, so tested with their
// element: what a press or a hover moves, and an animation a script starts
// after the fixture has settled.
import '../../src/css/preset.css';
import.meta.glob(['../../src/elements/*/[^_]*.css', '!../../src/elements/*/*.shadow.css'], {
  eager: true,
});
import.meta.glob('../../src/elements/*/index.ts', { eager: true });

const fixtures = Object.values(
  import.meta.glob<{ default: A11yFixture }>('./a11y/fixtures/[!_]*.ts', { eager: true }),
).map((module) => module.default);

const MOVEMENT =
  /^(all|translate|scale|rotate|transform|offset-.+|(background|mask|object)-(position|size)(-[xy])?|inset.*|top|right|bottom|left|width|height|(min|max)-(width|height)|(min-|max-)?(block|inline)-size|grid-template-(columns|rows)|margin.*|padding.*)$/;

const PSEUDO_ELEMENTS = [
  '::before',
  '::after',
  '::backdrop',
  '::details-content',
  '::picker-icon',
  '::picker(select)',
];

const milliseconds = (time: string) => parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
const hyphenated = (property: string) => property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function describeElement(el: Element, pseudo: string | null): string {
  const className = el.getAttribute('class');
  return `${el.localName}${className ? `.${className.split(' ')[0]}` : ''}${pseudo ?? ''}`;
}

/** The transitions of `el` that would move something, as "element: property". */
function movingTransitions(el: Element, pseudo: string | null): string[] {
  const style = getComputedStyle(el, pseudo);
  if (!style.transitionProperty) return []; // A pseudo-element this browser lacks.
  const durations = style.transitionDuration.split(', ').map(milliseconds);
  return style.transitionProperty
    .split(', ')
    .filter((property, i) => MOVEMENT.test(property) && durations[i % durations.length] > 0)
    .map((property) => `${describeElement(el, pseudo)}: transition of ${property}`);
}

/** The running animations of `root` whose keyframes move something. */
function movingAnimations(root: Element | ShadowRoot): string[] {
  const animations =
    root instanceof ShadowRoot ? root.getAnimations() : root.getAnimations({ subtree: true });
  return animations.flatMap((animation) => {
    const effect = animation.effect as KeyframeEffect | null;
    if (!effect?.target || animation.playState !== 'running') return [];
    const properties = new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)));
    return [...properties]
      .map(hyphenated)
      .filter((property) => MOVEMENT.test(property))
      .map(
        (property) =>
          `${describeElement(effect.target!, effect.pseudoElement)}: animation of ${property}`,
      );
  });
}

/** Everything that moves in `root`, shadow roots included. */
function movement(root: Element | ShadowRoot): string[] {
  const found = movingAnimations(root);
  for (const el of root.querySelectorAll('*')) {
    for (const pseudo of [null, ...PSEUDO_ELEMENTS]) found.push(...movingTransitions(el, pseudo));
    if (el.shadowRoot) found.push(...movement(el.shadowRoot));
  }
  return [...new Set(found)];
}

let host: HTMLElement;

async function mount(html: string): Promise<void> {
  host = document.createElement('div');
  // Some fixtures open at once to spare axe the wait. A page that sets a
  // duration must not bring the movement back.
  host.innerHTML = html.replace(/--(show|hide)-duration: 0ms/g, '--$1-duration: 40ms');
  document.body.append(host);
  await Promise.all(
    [...host.querySelectorAll('*')].map(
      (el) => (el as { updateComplete?: Promise<unknown> }).updateComplete,
    ),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeAll(() => {
  // No network: the fixtures name these two icons.
  const body = '<path fill="currentColor" d="M4 4h16v16H4z"/>';
  addCollection({
    prefix: 'test',
    width: 24,
    height: 24,
    icons: { check: { body }, close: { body } },
  });
});

afterEach(async () => {
  // While the element is still in the page: see `support/media.ts`.
  await emulateReducedMotion(false);
  host?.remove();
});

/**
 * Ends the transitions already running in `root`: an element that opens as it is
 * mounted started them before the setting was on.
 */
function finishTransitions(root: Element | ShadowRoot): void {
  const animations =
    root instanceof ShadowRoot ? root.getAnimations() : root.getAnimations({ subtree: true });
  for (const animation of animations) if (animation instanceof CSSTransition) animation.finish();
  for (const el of root.querySelectorAll('*')) if (el.shadowRoot) finishTransitions(el.shadowRoot);
}

describe('Nothing moves under reduced motion (WCAG 2.3.3)', () => {
  // Without this, a scan that finds nothing anywhere would pass.
  it('sees the movement of the same elements without the setting', async () => {
    await mount(`
      <l-spinner></l-spinner>
      <l-tabs><div><button name="a">A</button></div><div name="a">Panel</div></l-tabs>
      <details class="l-disclosure"><summary>Details</summary>Content</details>`);

    const found = movement(host).join('\n');
    expect(found).toContain('path.spinner: animation of transform');
    expect(found).toContain('summary::after: transition of rotate');
    expect(found).toMatch(/: transition of inset|: transition of (top|left)/);
  });

  for (const fixture of fixtures) {
    describe(fixture.name, () => {
      for (const [name, rawState] of Object.entries(fixture.states)) {
        it(name, async () => {
          const state = normalizeState(rawState);
          await mount(state.html);
          await emulateReducedMotion(true);
          finishTransitions(host);
          await state.setup?.(host);

          // The whole page: a toast or a panel may be outside the fixture.
          expect(movement(document.body)).toEqual([]);
        });
      }
    });
  }
});

describe('A halo appears at once under reduced motion (WCAG 2.3.3)', () => {
  // A halo starts from no shadow: faded in, it would grow out of the control.
  const HALOS: Record<string, [html: string, part: string]> = {
    checkbox: ['<input type="checkbox" class="l-checkbox" aria-label="News">', 'input'],
    radio: ['<input type="radio" class="l-radio" aria-label="Free">', 'input'],
    switch: ['<input type="checkbox" role="switch" class="l-switch" aria-label="Wi-Fi">', 'input'],
    'text field': ['<input class="l-input" aria-label="Name">', 'input'],
    'input group': ['<l-input-group><input aria-label="Price"></l-input-group>', 'l-input-group'],
    'text area': ['<textarea class="l-textarea" aria-label="Notes"></textarea>', 'textarea'],
    'native select': ['<select class="l-select" aria-label="Country"></select>', 'select'],
    'one-time code': [
      '<l-otp-input><input aria-label="Code" maxlength="6"></l-otp-input>',
      '.l-otp-input-cell',
    ],
    'selectable tag': ['<l-tag selectable control="checkbox">Red</l-tag>', '.checkbox'],
    'prose editor': ['<l-prose-editor aria-label="Notes"></l-prose-editor>', '.editor'],
  };

  for (const [name, [html, part]] of Object.entries(HALOS)) {
    it(name, async () => {
      await mount(html);
      const root = host.firstElementChild!;
      const animated = () => {
        const el = host.querySelector(part) ?? root.shadowRoot!.querySelector(part)!;
        return getComputedStyle(el).transitionProperty.split(', ');
      };
      expect(animated()).toContain('box-shadow');

      await emulateReducedMotion(true);
      expect(animated()).not.toContain('box-shadow');
      // The colors still fade.
      expect(animated().join()).toMatch(/color/);
    });
  }
});
