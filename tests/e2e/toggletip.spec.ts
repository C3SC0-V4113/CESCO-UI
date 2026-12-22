import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

// Opt in to a controllable page clock so hover timing is deterministic instead of slept.
async function open(page: Page, base: string, example: string, controlTime = false) {
  if (controlTime) await page.clock.install();
  await page.goto(`/components/${base}/toggletip`, { waitUntil: 'domcontentloaded' });
  const region =
    example === 'preview'
      ? page.getByRole('region', { name: 'Preview' })
      : page.locator(`#${example}`);
  await expect(region.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  if (controlTime) await page.clock.pauseAt(new Date(Date.now() + 60_000));
  return region;
}

const panelOf = (page: Page) => page.locator('[data-slot="toggletip-content"]');

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  return { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };
}

for (const base of bases) {
  test.describe(`toggletip on ${base.label}`, () => {
    test('exposes a named button and no popup semantics', async ({ page }) => {
      const region = await open(page, base.id, 'preview');
      const trigger = region.getByRole('button', { name: 'More information' });
      await expect(trigger).toHaveAttribute('type', 'button');
      for (const attribute of [
        'aria-expanded',
        'aria-haspopup',
        'aria-controls',
        'aria-describedby',
      ])
        await expect(trigger).not.toHaveAttribute(attribute);
      await expect(region.getByRole('status')).toBeEmpty();
      const box = await trigger.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(24);
      expect(box!.height).toBeGreaterThanOrEqual(24);
    });

    test('opens with Enter and Space, announces, keeps focus and closes with Escape', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'preview');
      const trigger = region.getByRole('button', { name: 'More information' });
      const panel = panelOf(page);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(panel).toBeVisible();
      await expect(trigger).toBeFocused();
      await expect(region.getByRole('status')).toHaveText(/statement/);
      await expect(panel).not.toHaveAttribute('role', /.+/);
      await expect(panel.getByRole('button')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(region.getByRole('status')).toBeEmpty();

      await page.keyboard.press('Space');
      await expect(panel).toBeVisible();
      await expect(region.getByRole('status')).toHaveText(/statement/);
      await page.keyboard.press('Space');
      await expect(panel).toHaveCount(0);
    });

    test('stays pinned while Tab moves focus away and Escape works from there', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'example-with-field');
      const trigger = region.getByRole('button', { name: 'About the tax ID' });
      const input = region.getByLabel('Tax ID', { exact: true });
      const panel = panelOf(page);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(panel).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(input).toBeFocused();
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
      await expect(input).toBeFocused();
    });

    test('an outside press closes it and keeps the focus of its target', async ({ page }) => {
      const region = await open(page, base.id, 'example-with-field');
      const trigger = region.getByRole('button', { name: 'About the tax ID' });
      const input = region.getByLabel('Tax ID', { exact: true });
      await trigger.click();
      await expect(panelOf(page)).toBeVisible();
      await input.click();
      await expect(panelOf(page)).toHaveCount(0);
      await expect(input).toBeFocused();
    });

    test('opens on mouse hover, stays open while crossing to the panel and closes after leaving', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'preview', true);
      const trigger = region.getByRole('button', { name: 'More information' });
      const panel = panelOf(page);
      await page.mouse.move(0, 0);
      await trigger.hover();
      await expect(panel).toHaveCount(0);
      await page.clock.runFor(250);
      await expect(panel).toBeVisible();
      await expect(region.getByRole('status')).toBeEmpty();

      // A slow diagonal path from the button into the panel keeps it open.
      const from = await center(trigger);
      const to = await center(panel);
      for (let step = 1; step <= 12; step++) {
        await page.mouse.move(
          from.x + ((to.x - from.x) * step) / 12 + 6,
          from.y + ((to.y - from.y) * step) / 12
        );
        await page.clock.runFor(100);
      }
      await page.clock.runFor(1000);
      await expect(panel).toBeVisible();

      await page.mouse.move(5, 400, { steps: 5 });
      await page.clock.runFor(400);
      await page.clock.runFor(400);
      await expect(panel).toHaveCount(0);
    });

    test('a click after a long hover pins it and it persists when the pointer leaves', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'preview', true);
      const trigger = region.getByRole('button', { name: 'More information' });
      const panel = panelOf(page);
      await trigger.hover();
      await page.clock.runFor(250);
      await expect(panel).toBeVisible();
      await page.clock.runFor(2000);
      await trigger.click();
      await page.clock.runFor(100);
      await expect(region.getByRole('status')).toHaveText(/statement/);
      await page.mouse.move(5, 400, { steps: 5 });
      await page.clock.runFor(1000);
      await expect(panel).toBeVisible();
      await trigger.click();
      await page.clock.runFor(400);
      await expect(panel).toHaveCount(0);
    });

    test('Escape closes a hover-opened panel with the mouse still and focus elsewhere', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'example-with-field', true);
      const trigger = region.getByRole('button', { name: 'About the tax ID' });
      const input = region.getByLabel('Tax ID', { exact: true });
      const panel = panelOf(page);
      await input.focus();
      await trigger.hover();
      await page.clock.runFor(250);
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await page.clock.runFor(400);
      await expect(panel).toHaveCount(0);
      await expect(input).toBeFocused();
      await page.clock.runFor(2000);
      await expect(panel).toHaveCount(0);
      // A real re-entry opens it again.
      await page.mouse.move(5, 400, { steps: 4 });
      await trigger.hover();
      await page.clock.runFor(250);
      await expect(panel).toBeVisible();
    });

    test('Escape closes only the top layer when a dialog is opened above a pinned panel', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'preview');
      const trigger = region.getByRole('button', { name: 'More information' });
      const panel = panelOf(page);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(panel).toBeVisible();
      await page.keyboard.press('Control+k');
      const dialog = page.getByRole('dialog', { name: 'Search' });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(':focus')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
    });

    test('inside a dialog Escape closes the toggletip first and the dialog next', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'example-in-dialog');
      await region.getByRole('button', { name: 'Billing details' }).click();
      const dialog = page.getByRole('dialog', { name: 'Billing details' });
      await expect(dialog).toBeVisible();
      const trigger = dialog.getByRole('button', { name: 'About the VAT number' });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(panelOf(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panelOf(page)).toHaveCount(0);
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
    });

    test('keeps the panel inside a 320px viewport', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const region = await open(page, base.id, 'example-with-field');
      await region.getByRole('button', { name: 'About the tax ID' }).click();
      const box = await panelOf(page).boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    });

    test.describe('touch', () => {
      test.use({ hasTouch: true });

      test('tap opens, a second tap closes and an outside tap closes, then a mouse still hovers', async ({
        page,
      }) => {
        const region = await open(page, base.id, 'preview');
        const trigger = region.getByRole('button', { name: 'More information' });
        const panel = panelOf(page);
        await trigger.tap();
        await expect(panel).toBeVisible();
        await expect(region.getByRole('status')).toHaveText(/statement/);
        await trigger.tap();
        await expect(panel).toHaveCount(0);

        await trigger.tap();
        await expect(panel).toBeVisible();
        await page.getByRole('heading', { level: 1 }).tap();
        await expect(panel).toHaveCount(0);

        // Hybrid device: a mouse still opens it on hover.
        await page.mouse.move(5, 400);
        await trigger.hover();
        await expect(panel).toBeVisible();
      });
    });
  });
}

test('the default announcement can be overridden for rich content', async ({ page }) => {
  const region = await open(page, 'radix', 'example-rich-content');
  await region.getByRole('button', { name: 'About the retention period' }).click();
  await expect(region.getByRole('status')).toHaveText(
    'Backups are kept for 30 days, then deleted.'
  );
});
