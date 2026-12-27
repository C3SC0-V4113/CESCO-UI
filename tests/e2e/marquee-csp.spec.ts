import { expect, test } from '@playwright/test';

// The route is served with `style-src 'self'`: a style attribute in the HTML is blocked, a style set
// through the CSSOM is not. The marquee must still move.
test.describe('marquee under a strict Content Security Policy', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/e2e/marquee-csp');
    expect(response?.headers()['content-security-policy']).toBe("style-src 'self'");
    await expect(page.locator('[data-slot="e2e-hydrated"][data-hydrated="true"]')).toBeAttached();
  });

  test('the server markup has no style attribute', async ({ page, request }) => {
    const html = await (await request.get('/e2e/marquee-csp')).text();
    // The app shell sets its own style attributes, so look at the marquee parts only.
    const parts = html.match(/<[^<>]*\sdata-slot="marquee[^"]*"[^<>]*>/g) ?? [];
    expect(parts.length).toBeGreaterThan(6);
    for (const part of parts) expect(part).not.toMatch(/\sstyle=/);
    // Hydration and the measuring step add no style attribute either: the property is set by CSSOM
    // and lives in the CSSOM, which `style-src 'self'` allows.
    await expect(page.locator('[data-slot="marquee-list"]').first()).not.toHaveAttribute(
      'style',
      /.+/
    );
  });

  for (const [id, name] of [
    ['horizontal', 'cesco-marquee-x'],
    ['vertical', 'cesco-marquee-y'],
  ] as const) {
    test(`animates the ${id} marquee and adds the clone tiles`, async ({ page }) => {
      const section = page.getByTestId(id);
      const content = section.locator('[data-slot="marquee-content"]');
      await expect(content).toHaveAttribute('data-enhanced', '');
      await expect(content).toHaveCSS('animation-name', name);
      await expect(section.locator('[data-slot="marquee-clone"]').first()).toBeAttached();
      const tiles = await content.evaluate((element) =>
        element.style.getPropertyValue('--cesco-marquee-tiles')
      );
      expect(Number(tiles)).toBe(
        (await section.locator('[data-slot="marquee-clone"]').count()) + 1
      );
      expect(await content.evaluate((element) => element.getAnimations().length)).toBe(1);
    });
  }
});
