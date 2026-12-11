import { expect, test } from '@playwright/test';

for (const base of ['base', 'radix', 'aria']) {
  test(`use-hydrated docs render for ${base} without the base switcher`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/components/${base}/use-hydrated`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Use Hydrated', level: 1 })).toBeVisible();
    await expect(page).toHaveURL(`/components/${base}/use-hydrated`);
    await expect(page.getByRole('navigation', { name: 'Component base' })).toHaveCount(0);
    await expect(
      page.locator(
        '#installation [data-slot="code-block-content"][aria-label="npm install command"]'
      )
    ).toContainText('npx shadcn@latest add @cesco/use-hydrated');
    await expect(page.getByText('hooks/use-hydrated.ts').first()).toBeVisible();

    const toc = page.getByRole('navigation', { name: 'On this page' });
    for (const link of await toc.getByRole('link').all()) {
      const target = await link.getAttribute('href');
      expect(target).toMatch(/^#/);
      await expect(page.locator(target!)).toHaveCount(1);
    }
    const ids = await page
      .locator('[id]')
      .evaluateAll((elements) => elements.map((element) => element.id));
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });
}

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
