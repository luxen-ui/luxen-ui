import { expect, test } from '@playwright/test';

// The component tests run on the sources: only the built files show what the
// minifier does to a stylesheet, and which imports the build keeps.
test.beforeEach(async ({ page }) => {
  await page.goto('/tests/cdn/shadow-css.html');
});

test('elements from cdn/ follow dir="rtl" on a page in English', async ({ page }) => {
  await expect(page.locator('l-rating .icon').first()).toHaveCSS(
    'background-image',
    /^linear-gradient\(to left/,
  );
  await expect(page.locator('l-carousel .button-next .arrow')).toHaveCSS('rotate', '180deg');
  await expect(page.locator('l-carousel .button-previous .arrow')).toHaveCSS('rotate', 'none');
});

test('l-avatar from cdn/ keeps the ring it draws with light-dark()', async ({ page }) => {
  const ring = await page
    .locator('l-avatar .base')
    .evaluate((base) => getComputedStyle(base, '::after').boxShadow);
  expect(ring).toContain('inset');
});

test('l-carousel from cdn/ registers the icon of its fullscreen button', async ({ page }) => {
  await expect(page.locator('l-carousel .button-fullscreen iconify-icon')).toBeAttached();
});
