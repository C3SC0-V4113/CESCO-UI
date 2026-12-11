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
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await expect(dialog).toBeVisible();
  const searchInput = dialog.getByRole('combobox', { name: 'Search documentation' });
  await expect(searchInput).toBeFocused();
  await page.keyboard.press('ControlOrMeta+k');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('ControlOrMeta+k');
  await expect(dialog).toBeVisible();
  await searchInput.fill('phone');
  await dialog.getByRole('combobox', { name: 'Search documentation' }).press('Enter');
  await expect(page).toHaveURL('/components/radix/phone-input');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('/');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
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

test('mobile header retains sidebar and search controls', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Toggle Sidebar' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Search documentation' })).toBeVisible();
});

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
