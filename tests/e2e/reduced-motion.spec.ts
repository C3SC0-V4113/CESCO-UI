import { expect, test, type Locator, type Page } from '@playwright/test';

async function expectNoMovement(locator: Locator) {
  await expect(locator).toHaveCount(1);
  await expect(locator).toHaveCSS('animation-name', 'none');
  await expect(locator).toHaveCSS('transition-property', 'none');
  const movement = await locator.evaluate((element) =>
    element.getAnimations().flatMap((animation) => {
      const effect = animation.effect;
      if (!(effect instanceof KeyframeEffect)) return [];
      return effect
        .getKeyframes()
        .flatMap((frame) =>
          Object.keys(frame).filter((property) =>
            [
              'transform',
              'translate',
              'scale',
              'width',
              'height',
              'left',
              'right',
              'top',
              'bottom',
            ].includes(property)
          )
        );
    })
  );
  expect(movement).toEqual([]);
}

async function openSearch(page: Page, method: 'keyboard' | 'click', search: Locator) {
  if (method === 'keyboard') await page.keyboard.press('Control+k');
  else await search.click();
}

for (const [method, reducedMotion] of [
  ['keyboard', 'reduce'],
  ['click', 'reduce'],
  ['keyboard', 'no-preference'],
  ['click', 'no-preference'],
] as const) {
  test(`search opens instantly by ${method} with ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/');
    const search = page.getByRole('button', { name: 'Search documentation' });
    await expect(search).toBeEnabled();
    await openSearch(page, method, search);
    const dialog = page.getByRole('dialog', { name: 'Search' });
    const overlay = page.locator('[data-slot="dialog-overlay"]');
    await expect(dialog).toBeVisible();
    await expect(overlay).toHaveCount(1);
    for (const surface of [dialog, overlay]) {
      await expect(surface).toHaveCSS('animation-name', 'none');
      await expect(surface).toHaveCSS('transition-property', 'none');
      expect(await surface.evaluate((element) => element.getAnimations().length)).toBe(0);
    }
    const box = await dialog.boundingBox();
    expect(Math.abs(box!.x + box!.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(2);
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('theme dropdown and desktop sidebar do not move', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    const menu = page.locator('[data-slot="dropdown-menu-content"]');
    await expect(menu).toBeVisible();
    await expectNoMovement(menu);
    await page.keyboard.press('Escape');
    const sidebar = page.locator('[data-slot="sidebar"][data-state]');
    await expect(sidebar).toHaveAttribute('data-state', 'expanded');
    await page.keyboard.press('Control+b');
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
    await expectNoMovement(page.locator('[data-slot="sidebar-gap"]'));
    await expectNoMovement(page.locator('[data-slot="sidebar-container"]'));
  });

  test('mobile sidebar does not slide', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    const sidebar = page.locator('[data-slot="sidebar"][data-mobile="true"]');
    await expect(sidebar).toBeVisible();
    await expectNoMovement(sidebar);
    await expect(sidebar).toHaveCSS('translate', 'none');
    await expectNoMovement(page.locator('[data-slot="sheet-overlay"]'));
  });

  for (const [base, popupSlot] of [
    ['base', 'combobox-content'],
    ['radix', 'combobox-content'],
    ['aria', 'select-content'],
  ] as const) {
    test(`${base} multi-select and country picker popups do not move`, async ({ page }) => {
      await page.goto(`/components/${base}/multi-select`);
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await preview.getByRole('combobox', { name: 'Teams' }).click();
      const multiPopup = page.locator('[data-slot="multi-select-content"]');
      await expect(multiPopup).toBeVisible();
      await expectNoMovement(multiPopup);
      await page.keyboard.press('Escape');
      await page.goto(`/components/${base}/phone-input`);
      const phone = page.locator('#preview');
      await expect(phone.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await phone.locator('[data-slot="phone-country-trigger"]').click();
      const popup = page.locator(`[data-slot="${popupSlot}"]`);
      await expect(popup).toBeVisible();
      await expectNoMovement(popup);
    });
  }
});

test('other dropdowns retain their normal entrance when motion is allowed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  const menu = page.locator('[data-slot="dropdown-menu-content"]');
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveCSS('animation-name', 'none');
});
