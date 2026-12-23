import { expect, test } from '@playwright/test';

// For an older build target, the CSS minifier rewrites `light-dark()` in a `.css`
// file into variables the shadow root never gets: the source works, the bundle
// always draws the sun.
test('l-color-scheme-icon from cdn/ draws the scheme of the page and of a section', async ({
  page,
}) => {
  await page.goto('/tests/cdn/color-scheme-icon.html');

  await expect(page.locator('#dark .disc')).toHaveCSS('scale', '1');
  await expect(page.locator('#light .disc')).toHaveCSS('scale', '0.56');
});
