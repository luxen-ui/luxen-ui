import { expect, test } from '@playwright/test';

// The CSS minifier rewrites `light-dark()` in a `.css` file into variables the
// shadow root never gets: the source works, but a selected tag from the bundle
// lost its fill, its border color and its text color.
test('l-tag from cdn/ paints a selected tag in the scheme of its section', async ({ page }) => {
  await page.goto('/tests/cdn/tag.html');

  const colors = await Promise.all(
    ['#light', '#dark'].map((id) =>
      page.locator(`${id} .base`).evaluate((el) => {
        const { backgroundColor, color } = getComputedStyle(el);
        return { backgroundColor, color };
      }),
    ),
  );

  for (const { backgroundColor } of colors) expect(backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(colors[0].color).not.toBe(colors[1].color);
});
