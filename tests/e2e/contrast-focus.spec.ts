import { expect, test, type Locator } from '@playwright/test';

async function contrast(locator: Locator, foreground: 'color' | 'outlineColor') {
  return locator.evaluate((element, property) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    function color(value: string): number[] {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data, (channel) => channel / 255);
    }
    function composite(foreground: number[], background: number[]): number[] {
      return [0, 1, 2].map(
        (index) => foreground[index]! * foreground[3]! + background[index]! * (1 - foreground[3]!)
      );
    }
    const ancestors: Element[] = [];
    for (
      let current: Element | null = property === 'outlineColor' ? element.parentElement : element;
      current;
      current = current.parentElement
    ) {
      ancestors.push(current);
    }
    let background = [1, 1, 1];
    for (const ancestor of ancestors.reverse()) {
      background = composite(color(getComputedStyle(ancestor).backgroundColor), background);
    }
    const foregroundColor = composite(color(getComputedStyle(element)[property]), background);
    function luminance(rgb: number[]) {
      const linear = rgb.map((channel) =>
        channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      );
      return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
    }
    const first = luminance(foregroundColor);
    const second = luminance(background);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  }, foreground);
}

for (const theme of ['light', 'dark'] as const) {
  test(`muted text and keyboard focus meet contrast requirements in ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/components/base/phone-input');
    const base = page
      .getByRole('navigation', { name: 'Component base' })
      .getByRole('link', { name: 'Radix' });
    const tab = page.getByRole('tab', { name: 'pnpm' });
    const search = page.getByRole('button', { name: 'Search documentation' });
    const shortcut = search.locator('kbd');
    const description = page
      .getByText(
        'A country-aware phone input that formats numbers as you type and emits E.164 values.',
        { exact: true }
      )
      .first();
    await expect(search).toBeEnabled();
    for (const element of [base, tab, shortcut, description]) {
      await expect(element).toBeVisible();
      expect(await contrast(element, 'color')).toBeGreaterThanOrEqual(4.5);
    }
    await search.focus();
    await expect(search).toHaveCSS('outline-style', 'solid');
    await expect(search).toHaveCSS('outline-width', '2px');
    await expect.poll(() => contrast(search, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await base.focus();
    await expect(base).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(base, 'outlineColor')).toBeGreaterThanOrEqual(3);
    const sidebar = page
      .getByRole('navigation', { name: 'Registry components' })
      .getByRole('link', { name: 'Phone Input' });
    await sidebar.focus();
    await expect(sidebar).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(sidebar, 'outlineColor')).toBeGreaterThanOrEqual(3);

    for (const [path, text] of [
      ['/', 'Components designed to work across Base UI, Radix, and React Aria.'],
      ['/components', 'Explore components for Base UI, Radix, and React Aria.'],
      ['/forms', 'Enter a valid phone number.'],
    ] as const) {
      await page.goto(path);
      const caption = page.getByText(text, { exact: true }).first();
      await expect(caption).toBeVisible();
      expect(await contrast(caption, 'color')).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('keyboard focus remains visible in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const search = page.getByRole('button', { name: 'Search documentation' });
  await expect(search).toBeEnabled();
  await search.focus();
  await expect(search).toHaveCSS('outline-style', 'solid');
  await expect(search).toHaveCSS('outline-width', '2px');
  await expect.poll(() => contrast(search, 'outlineColor')).toBeGreaterThanOrEqual(3);
});
