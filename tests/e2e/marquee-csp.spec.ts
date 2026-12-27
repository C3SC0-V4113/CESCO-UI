import { expect, test } from '@playwright/test';

// The route is served with `style-src 'self'`: a style attribute in the HTML is blocked, a style set
// through the CSSOM is not. The server markup carries none and the marquee still moves; once it
// runs, the tile count is a CSSOM write, which the browser serializes to a client-side style attribute.
test.describe('marquee under a strict Content Security Policy', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/e2e/marquee-csp');
    expect(response?.headers()['content-security-policy']).toBe("style-src 'self'");
    await expect(page.locator('[data-slot="e2e-hydrated"][data-hydrated="true"]')).toBeAttached();
  });

  test('the server markup has no style attribute', async ({ request }) => {
    const html = await (await request.get('/e2e/marquee-csp')).text();
    // The app shell sets its own style attributes, so look at each fixture, root and descendants.
    const fixtures = html.match(
      /<section[^>]*data-testid="(?:horizontal|vertical)"[\s\S]*?<\/section>/g
    );
    expect(fixtures).toHaveLength(2);
    for (const fixture of fixtures!) {
      expect(fixture).toContain('data-slot="marquee-content"');
      expect(fixture).not.toMatch(/\sstyle=/);
    }
  });

  for (const [id, name, moving, still] of [
    ['horizontal', 'cesco-marquee-x', 'x', 'y'],
    ['vertical', 'cesco-marquee-y', 'y', 'x'],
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
      // The keyframes really translate the track, on the right axis: the divisor comes from the CSSOM.
      const at = (time: number) =>
        content.evaluate((element, currentTime) => {
          const animation = element.getAnimations()[0]!;
          animation.pause();
          animation.currentTime = currentTime;
          const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
          return { x: matrix.m41, y: matrix.m42 };
        }, time);
      const early = await at(5000);
      const late = await at(10000);
      expect(late[moving]).not.toBeCloseTo(early[moving], 0);
      expect(early[still]).toBeCloseTo(0, 5);
      expect(late[still]).toBeCloseTo(0, 5);
    });
  }
});
