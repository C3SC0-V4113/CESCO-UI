import { expect, test } from '@playwright/test';

for (const base of ['base', 'radix', 'aria']) {
  test(`use-media-query docs render for ${base} without the base switcher`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/components/${base}/use-media-query`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Use Media Query', level: 1 })).toBeVisible();
    await expect(page).toHaveURL(`/components/${base}/use-media-query`);
    await expect(page.getByRole('navigation', { name: 'Component base' })).toHaveCount(0);
    await expect(
      page.locator(
        '#installation [data-slot="code-block-content"][aria-label="npm install command"]'
      )
    ).toContainText('npx shadcn@latest add @cesco/use-media-query');
    await expect(page.getByText('hooks/use-media-query.ts').first()).toBeVisible();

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

test('use-media-query reflects viewport and reduced motion changes', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/components/base/use-media-query');

  const preview = page.locator('#preview');
  await expect(preview.locator('[data-preview-hydrated="true"]')).toBeVisible();
  await expect(preview.getByTestId('breakpoint')).toHaveText('true');
  await expect(preview.getByTestId('reduced-motion')).toHaveText('false');

  await page.setViewportSize({ width: 600, height: 800 });
  await expect(preview.getByTestId('breakpoint')).toHaveText('false');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(preview.getByTestId('reduced-motion')).toHaveText('true');
});

test('use-media-query is listed under Hooks in the overview, sidebar and search', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components');

  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: /Use Media Query/ })).toHaveAttribute(
    'href',
    '/components/base/use-media-query'
  );
  await expect(
    page.getByRole('navigation', { name: 'Registry hooks' }).getByRole('link', {
      name: 'Use Media Query',
    })
  ).toHaveAttribute('href', '/components/base/use-media-query');

  await expect(page.getByRole('button', { name: 'Search documentation' })).toBeEnabled();
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await expect(dialog.getByRole('group', { name: 'Hooks' })).toBeVisible();
  await dialog.getByRole('option', { name: 'Use Media Query' }).click();
  await expect(page).toHaveURL('/components/base/use-media-query');
});
