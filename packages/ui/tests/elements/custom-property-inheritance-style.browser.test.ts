// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference types="vite-plus/client" />
// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for side-effect CSS imports.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/preset.css';
import registry from '../../elements.json';
import { type A11yFixture, normalizeState } from './support/a11y-fixture.js';

// A public custom property is inherited like any other, through a shadow root
// too. Two elements that give the same name to two different things (`--width` of
// a dialog, `--width` of a skeleton) must each declare it, or the one inside takes
// the value of the one around it.
// See `.claude/rules/css-custom-properties.md`.

import.meta.glob(['../../src/elements/*/[^_]*.css', '!../../src/elements/*/*.shadow.css'], {
  eager: true,
});
import.meta.glob('../../src/elements/*/index.ts', { eager: true });

const sources = import.meta.glob<string>('../../src/elements/*/*.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const fixtures = Object.values(
  import.meta.glob<{ default: A11yFixture }>('./a11y/fixtures/[!_]*.ts', { eager: true }),
).map((module) => module.default);

/** Inherited, and not a leak. */
const EXCEPTIONS: Record<string, string[]> = {
  // Set once on a parent, for all the buttons inside.
  button: ['--caret-icon'],
  // Set once on the carousel, for all its slides.
  'carousel-item': ['--aspect-ratio'],
  // Only the `ring` appearance reads them, and it declares them.
  'close-button': ['--ring-color', '--ring-thickness'],
  // Set once on a parent, for all the fields inside, native selects included.
  combobox: ['--description-color', '--description-font-size'],
  select: ['--description-color', '--description-font-size'],
};

/** The native elements whose class is not named after them. */
const CLASS_NAMES: Record<string, string> = { 'close-button': 'close' };

/** The documented (`@cssproperty`) properties of each element. */
const documented = new Map<string, Set<string>>();
for (const [path, source] of Object.entries(sources)) {
  const name = path.split('/').slice(-2)[0];
  const names = documented.get(name) ?? new Set<string>();
  for (const [, property] of source.matchAll(/@cssproperty\s+\[?(--[\w-]+)/g)) {
    if (!property.startsWith('--l-')) names.add(property);
  }
  documented.set(name, names);
}

/** The names more than one element uses. */
const all = [...documented.values()].flatMap((names) => [...names]);
const shared = new Set(all.filter((name, index) => all.indexOf(name) !== index));

const FROM_ANCESTOR = 'from-ancestor';

let host: HTMLElement;

afterEach(() => host?.remove());

/** The markup of the axe fixtures, inside an ancestor that sets every shared name. */
async function mountInside(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  for (const name of shared) host.style.setProperty(name, FROM_ANCESTOR);
  host.innerHTML = html;
  document.body.append(host);
  await Promise.all(
    [...host.querySelectorAll('*')].map((el) =>
      Promise.resolve((el as { updateComplete?: Promise<unknown> }).updateComplete),
    ),
  );
  return host;
}

describe('An element inside another keeps its own custom properties', () => {
  for (const { name, type } of registry.elements) {
    const properties = [...(documented.get(name) ?? [])].filter(
      (property) => shared.has(property) && !EXCEPTIONS[name]?.includes(property),
    );
    if (properties.length === 0) continue;

    it(name, async () => {
      const selector = type === 'native' ? `.l-${CLASS_NAMES[name] ?? name}` : `l-${name}`;
      const markup = fixtures
        .flatMap((fixture) => Object.values(fixture.states))
        .map((state) => normalizeState(state).html)
        .filter((html) => html.includes(selector.replace('.', '')));
      const leaks = new Set<string>();
      let checked = 0;

      for (const html of markup) {
        const page = await mountInside(html);
        for (const el of page.querySelectorAll(selector)) {
          checked++;
          const style = getComputedStyle(el);
          for (const property of properties) {
            if (style.getPropertyValue(property) === FROM_ANCESTOR) leaks.add(property);
          }
        }
        page.remove();
      }

      expect(checked).toBeGreaterThan(0);
      expect([...leaks]).toEqual([]);
    });
  }
});
