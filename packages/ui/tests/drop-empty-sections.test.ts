// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';
import { dropEmptySections } from '../scripts/drop-empty-sections.mjs';

const page = (...lines: string[]) => lines.join('\n');

describe('A skill template drops the headings a stripped figure left empty', () => {
  it('drops a heading followed directly by a sibling heading', () => {
    expect(dropEmptySections(page('## Anatomy', '', '## Options', '', 'Text.'))).toBe(
      page('## Options', '', 'Text.'),
    );
  });

  it('drops a heading left empty at the end of the page', () => {
    expect(dropEmptySections(page('## Options', '', 'Text.', '', '## Anatomy', ''))).toBe(
      page('## Options', '', 'Text.', ''),
    );
  });

  it('keeps a heading whose content is a subsection', () => {
    const content = page('## Options', '', '### Size', '', 'Text.');

    expect(dropEmptySections(content)).toBe(content);
  });

  it('drops a section whose only subsections are empty', () => {
    expect(dropEmptySections(page('## Anatomy', '', '### Parts', '', '## Options', 'Text.'))).toBe(
      page('## Options', 'Text.'),
    );
  });

  it('ignores heading-like lines inside a code block', () => {
    const content = page('## Install', '', '```bash', '# build', '```', '', '## Use', 'Text.');

    expect(dropEmptySections(content)).toBe(content);
  });

  it('turns a link to a dropped heading into plain text', () => {
    expect(
      dropEmptySections(
        page('## Anatomy', '', '## Size', '', 'Draws the [quiet zone](#anatomy) inside it.'),
      ),
    ).toBe(page('## Size', '', 'Draws the quiet zone inside it.'));
  });

  it('keeps links to the headings that stay', () => {
    const content = page('## Anatomy', '', 'Text.', '', '## Size', 'See [the parts](#anatomy).');

    expect(dropEmptySections(content)).toBe(content);
  });
});
