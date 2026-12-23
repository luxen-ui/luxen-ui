import { afterEach, describe, expect, it } from 'vite-plus/test';
import type { LitElement } from 'lit';
import '../../src/html/elements/skeleton/index.js';

afterEach(() => document.body.replaceChildren());

describe('A framework can hydrate a page that holds skeletons', () => {
  it.each(['', '<span>Jane Cooper</span>'])(
    'leaves the markup as the server wrote it: "%s"',
    async (content: string) => {
      document.body.innerHTML = `<l-skeleton>${content}</l-skeleton>`;
      const el = document.querySelector<LitElement>('l-skeleton')!;
      await el.updateComplete;
      expect(el.innerHTML).toBe(content);
    },
  );
});
