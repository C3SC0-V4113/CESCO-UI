import { expect, test } from '@playwright/test';

test('main navigation and components overview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Components' })).toHaveAttribute(
    'href',
    '/components'
  );
  await expect(nav.getByRole('link', { name: 'Components' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(nav.getByRole('link', { name: 'Components' })).toHaveAttribute('data-active', '');
  await expect(nav.getByRole('link', { name: 'Forms' })).not.toHaveAttribute('data-active');
  await expect(nav.getByRole('link', { name: 'Forms' })).toHaveAttribute('href', '/forms');
  await expect(
    page
      .getByRole('navigation', { name: 'Registry components' })
      .getByRole('link', { name: 'Overview' })
  ).toHaveAttribute('aria-current', 'page');
  const main = page.getByRole('main');
  for (const [title, name] of [
    ['Password Input', 'password-input'],
    ['Phone Input', 'phone-input'],
    ['Multi Select', 'multi-select'],
    ['Label Picker', 'label-picker'],
    ['Number Field', 'number-field'],
    ['Money Field', 'money-field'],
    ['Confirm Dialog', 'confirm-dialog'],
  ]) {
    await expect(main.getByRole('link', { name: new RegExp(title) })).toHaveAttribute(
      'href',
      `/components/base/${name}`
    );
  }
  await main.getByRole('link', { name: /Phone Input/ }).click();
  await expect(page).toHaveURL('/components/base/phone-input');
  await nav.getByRole('link', { name: 'Forms' }).click();
  await expect(nav.getByRole('link', { name: 'Forms' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Forms' })).toHaveAttribute('data-active', '');
  await expect(nav.getByRole('link', { name: 'Components' })).not.toHaveAttribute('data-active');
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/C3SC0-V4113/CESCO-UI'
  );
});

test('search shortcuts preserve the current base', async ({ page }) => {
  await page.goto('/components/radix/password-input');
  await expect(page.getByRole('button', { name: 'Search documentation' })).toBeEnabled();
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await expect(dialog).toBeVisible();
  const searchInput = dialog.getByRole('combobox', { name: 'Search documentation' });
  await expect(searchInput).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('Control+k');
  await expect(dialog).toBeVisible();
  await searchInput.fill('phone');
  await dialog.getByRole('combobox', { name: 'Search documentation' }).press('Enter');
  await expect(page).toHaveURL('/components/radix/phone-input');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('/');
  await expect(dialog).toBeHidden();
  const searchButton = page.getByRole('button', { name: 'Search documentation' });
  await searchButton.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(searchButton).toBeFocused();
});

test('theme persists and can be changed', async ({ page }) => {
  await page.goto('/components');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await page.getByRole('menuitemradio', { name: 'Light' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

const sidebarCountByWidth: Record<number, number> = { 320: 1, 390: 1, 1440: 0 };

for (const width of [320, 390, 1440]) {
  for (const path of ['/', '/components', '/forms']) {
    test(`header controls fit and remain reachable at ${width}px on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const header = page.locator('header').filter({
        has: page.getByRole('button', { name: 'Search documentation' }),
      });
      const sidebar = header.getByRole('button', { name: 'Toggle Sidebar' });
      await expect(sidebar).toHaveCount(sidebarCountByWidth[width]!);
      const controls = [
        header.getByRole('link', { name: 'Cesco UI' }),
        header.getByRole('button', { name: 'Search documentation' }),
        header.getByRole('link', { name: 'GitHub' }),
        header.getByRole('button', { name: 'Toggle theme' }),
        ...(await sidebar.all()),
      ];
      await expect(controls[1]).toBeEnabled();
      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(documentWidth).toBeLessThanOrEqual(width);
      for (const control of controls) {
        await expect(control).toBeVisible();
        const box = await control.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeGreaterThanOrEqual(24);
        expect(box!.height).toBeGreaterThanOrEqual(24);
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      }
    });
  }
}

for (const [platform, hint] of [
  ['MacIntel', '⌘K'],
  ['Win32', 'Ctrl K'],
] as const) {
  test(`search shortcut hint reflects ${platform} after hydration`, async ({ page }) => {
    await page.addInitScript((value) => {
      Object.defineProperty(navigator, 'platform', { configurable: true, get: () => value });
    }, platform);
    await page.goto('/');
    const search = page.getByRole('button', { name: 'Search documentation' });
    await expect(search).toBeEnabled();
    await expect(search.locator('kbd')).toHaveText(hint);
  });
}

test('on this page anchors remain visible below the sticky header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components/base/phone-input');
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await toc.getByRole('link', { name: 'Usage', exact: true }).click();
  await expect(page).toHaveURL(/#usage$/);
  const heading = page.getByRole('heading', { name: 'Usage', exact: true });
  const header = page
    .locator('header')
    .filter({ has: page.getByRole('button', { name: 'Search documentation' }) });
  await expect
    .poll(async () => {
      const headingBox = await heading.boundingBox();
      const headerBox = await header.boundingBox();
      return headingBox && headerBox ? headingBox.y - (headerBox.y + headerBox.height) : -1;
    })
    .toBeGreaterThanOrEqual(0);
  const headingBox = await heading.boundingBox();
  expect(headingBox!.y).toBeLessThan(page.viewportSize()!.height);
  const tocBox = await toc.boundingBox();
  const headerBox = await header.boundingBox();
  expect(tocBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height);
});
