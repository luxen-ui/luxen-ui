import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { opensElsewhere } from '../src/html/shared/link-click.js';

// The keys that open a link elsewhere differ by platform: a test browser runs
// on one of them only.

const NONE = { metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
const event = (type: 'click' | 'keydown', key: Partial<typeof NONE>) =>
  ({ type, ...NONE, ...key }) as MouseEvent;

afterEach(() => vi.unstubAllGlobals());

const PLATFORMS = [
  { platform: 'MacIntel', opens: 'metaKey', inert: 'ctrlKey' },
  { platform: 'Win32', opens: 'ctrlKey', inert: 'metaKey' },
] as const;

for (const { platform, opens, inert } of PLATFORMS) {
  describe(`opensElsewhere on ${platform}`, () => {
    it('is true for the keys that open a tab, a window or a download', () => {
      vi.stubGlobal('navigator', { platform });
      for (const type of ['click', 'keydown'] as const) {
        expect(opensElsewhere(event(type, {}))).toBe(false);
        for (const key of [opens, 'shiftKey', 'altKey'])
          expect(opensElsewhere(event(type, { [key]: true }))).toBe(true);
      }
    });

    it(`is false for Enter with ${inert}, which follows the link in the page`, () => {
      vi.stubGlobal('navigator', { platform });
      expect(opensElsewhere(event('keydown', { [inert]: true }))).toBe(false);
    });
  });
}

describe('opensElsewhere', () => {
  it('is true for a Ctrl click on a Mac, which opens the context menu', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    expect(opensElsewhere(event('click', { ctrlKey: true }))).toBe(true);
  });
});
