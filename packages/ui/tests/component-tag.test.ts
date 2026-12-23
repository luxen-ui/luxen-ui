// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';
import { componentTag } from '../scripts/component-tag.mjs';

const attributes = (content: string) =>
  [...content.matchAll(componentTag('ApiTable'))].map((match) => match[1].trim());

describe('A docs component is found with its attributes', () => {
  it('reads each tag of a page on its own', () => {
    expect(
      attributes(
        '<ApiTable element="toast" section="events" />\n\n<ApiTable element="toast" section="slots" />',
      ),
    ).toEqual(['element="toast" section="events"', 'element="toast" section="slots"']);
  });

  it('keeps a row that names a tag', () => {
    const data = `:data="[
  { Property: 'text', Description: 'Shown in \`<l-toast>\`' },
  { Property: 'html', Description: 'Holds a \`<br />\`, not the element\\'s \`text\`' },
]"`;

    expect(attributes(`<ApiTable ${data} />\n\n<ApiTable element="toast" />`)).toEqual([
      data,
      'element="toast"',
    ]);
  });

  it('ignores a paired tag and other components', () => {
    expect(attributes('<ApiTable element="toast"></ApiTable>\n<ApiTables a="b" />')).toEqual([]);
  });
});
