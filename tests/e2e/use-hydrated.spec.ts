import { expect, test } from '@playwright/test';

test('use-hydrated docs render without the base switcher', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components/base/use-hydrated', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: 'Use Hydrated', level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Component base' })).toHaveCount(0);
  await expect(page.getByText('npx shadcn@latest add @cesco/use-hydrated')).toBeVisible();
  await expect(page.getByText('hooks/use-hydrated.ts').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'API reference' })).toBeVisible();
});

test('use-hydrated is listed under Hooks in the overview, sidebar and search', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components');

  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Hooks', level: 2 })).toBeVisible();
  await expect(main.getByRole('link', { name: /Use Hydrated/ })).toHaveAttribute(
    'href',
    '/components/base/use-hydrated'
  );
  await expect(
    page
      .getByRole('navigation', { name: 'Registry components' })
      .getByRole('link', { name: 'Use Hydrated' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('navigation', { name: 'Registry hooks' }).getByRole('link', {
      name: 'Use Hydrated',
    })
  ).toHaveAttribute('href', '/components/base/use-hydrated');

  await expect(page.getByRole('button', { name: 'Search documentation' })).toBeEnabled();
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await expect(dialog.getByRole('group', { name: 'Hooks' })).toBeVisible();
  await dialog.getByRole('option', { name: 'Use Hydrated' }).click();
  await expect(page).toHaveURL('/components/base/use-hydrated');
});
