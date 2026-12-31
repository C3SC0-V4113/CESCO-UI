import { expect, test } from '@playwright/test';

const transparent = 'rgba(0, 0, 0, 0)';
const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

// The route is served with `style-src 'self'`: a style attribute in the HTML is blocked, a style set
// through the CSSOM is not. Label colors must survive that.
test.describe('label colors under a strict Content Security Policy', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/e2e/label-picker-csp');
    expect(response?.headers()['content-security-policy']).toBe("style-src 'self'");
    await expect(page.locator('[data-e2e-hydrated="true"]')).toBeAttached();
  });

  test('server rendered palette badges are colored by a class, not a style attribute', async ({
    page,
  }) => {
    const swatches = page.getByTestId('server-badges').locator('[data-slot="label-picker-swatch"]');
    await expect(swatches).toHaveCount(3);
    for (const swatch of await swatches.all()) {
      await expect(swatch).not.toHaveCSS('background-color', transparent);
      expect(await swatch.getAttribute('style')).toBeNull();
    }
  });

  for (const base of bases) {
    test(`colors the ${base.label} swatches and a custom hex`, async ({ page }) => {
      const section = page.getByTestId(`${base.id}-csp`);
      const options = section.locator('[data-slot="label-picker-color-option"]');
      await expect(options).toHaveCount(7);
      for (const option of await options.all()) {
        await expect(option).not.toHaveCSS('background-color', transparent);
        expect(await option.getAttribute('style')).toBeNull();
      }
      // A hex color has no class: it is applied from JavaScript after hydration.
      await expect(
        page.getByTestId(`${base.id}-hex-swatch`).locator('[data-slot="label-picker-swatch"]')
      ).toHaveCSS('background-color', 'rgb(59, 130, 246)');
      await section.getByRole('textbox', { name: 'Custom color' }).fill('0a0');
      await expect(
        section.locator('[data-slot="label-picker-color-custom"] [data-slot="label-picker-swatch"]')
      ).toHaveCSS('background-color', 'rgb(0, 170, 0)');
    });
  }
});
