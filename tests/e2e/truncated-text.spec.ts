import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function open(page: Page, base: string, example: string) {
  await page.goto(`/components/${base}/truncated-text`, { waitUntil: 'domcontentloaded' });
  const region =
    example === 'preview'
      ? page.getByRole('region', { name: 'Preview' })
      : page.locator(`#${example}`);
  await expect(region.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return region;
}

for (const base of bases) {
  test.describe(`truncated text on ${base.label}`, () => {
    test('detects a long string and a short string in a real layout', async ({ page }) => {
      const region = await open(page, base.id, 'example-detect');
      const texts = region.locator('[data-slot="truncated-text"]');
      await expect(texts).toHaveCount(3);
      await expect(region.getByText('Truncated: yes')).toHaveCount(2);
      await expect(region.getByText('Truncated: no')).toHaveCount(1);
      await expect(texts.nth(0)).toHaveAttribute('data-truncated', '');
      await expect(texts.nth(1)).not.toHaveAttribute('data-truncated');
      await expect(texts.nth(2)).toHaveAttribute('data-truncated', '');
      for (const attribute of ['title', 'tabindex', 'role', 'aria-label']) {
        await expect(texts.nth(0)).not.toHaveAttribute(attribute);
      }
      const longText = texts.nth(0);
      const overflow = await longText.evaluate((element) => ({
        scroll: element.scrollWidth,
        client: element.clientWidth,
      }));
      expect(overflow.scroll).toBeGreaterThan(overflow.client);
      await expect(longText).toHaveCSS('text-overflow', 'ellipsis');
      await expect(longText).toHaveCSS('white-space', 'nowrap');
    });

    test('measures again when the container is resized', async ({ page }) => {
      const region = await open(page, base.id, 'example-detect');
      const shortText = region.locator('[data-slot="truncated-text"]').nth(1);
      await expect(shortText).not.toHaveAttribute('data-truncated');
      await shortText.evaluate((element) => {
        element.parentElement!.style.width = '40px';
      });
      await expect(shortText).toHaveAttribute('data-truncated', '');
      await expect(region.getByText('Truncated: yes')).toHaveCount(3);
      await shortText.evaluate((element) => {
        element.parentElement!.style.width = '';
      });
      await expect(shortText).not.toHaveAttribute('data-truncated');
    });

    test('shows the full text when printing', async ({ page }) => {
      const region = await open(page, base.id, 'example-detect');
      const texts = region.locator('[data-slot="truncated-text"]');
      await expect(texts.nth(0)).toHaveAttribute('data-truncated', '');
      await page.emulateMedia({ media: 'print' });
      for (const index of [0, 2]) {
        const text = texts.nth(index);
        await expect(text).toHaveCSS('white-space', 'normal');
        await expect(text).toHaveCSS('overflow', 'visible');
        const overflow = await text.evaluate((element) => ({
          x: element.scrollWidth > element.clientWidth,
          y: element.scrollHeight > element.clientHeight,
        }));
        expect(overflow).toEqual({ x: false, y: false });
      }
      await page.emulateMedia({ media: 'screen' });
      await expect(texts.nth(0)).toHaveCSS('white-space', 'nowrap');
    });

    test('hides the show more button in print', async ({ page }) => {
      const region = await open(page, base.id, 'example-show-more');
      const button = region.getByRole('button', { name: 'Full description for Billing' });
      await expect(button).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      await expect(button).toBeHidden();
    });

    test('hides the table cell button in print', async ({ page }) => {
      const region = await open(page, base.id, 'example-table-cell');
      const button = region.getByRole('button', { name: 'Full note for Ana Torres' });
      await expect(button).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      await expect(button).toBeHidden();
    });

    test('keeps the table cell button and panel when the overflow disappears', async ({ page }) => {
      const region = await open(page, base.id, 'example-table-cell');
      const button = region.getByRole('button', { name: 'Full note for Ana Torres' });
      const panel = page.locator('[data-slot="toggletip-content"]');
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(panel).toBeVisible();

      // Widening the table removes the overflow while the button is focused and open.
      await region.getByRole('table').evaluate((element) => {
        element.style.width = '6000px';
      });
      await expect(region.locator('[data-slot="truncated-text"]').first()).not.toHaveAttribute(
        'data-truncated'
      );
      await expect(button).toBeVisible();
      await expect(button).toBeFocused();
      await expect(panel).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(button).toBeFocused();
      await button.evaluate((element) => element.blur());
      await expect(region.getByRole('table').getByRole('button')).toHaveCount(0);
    });

    test('expands and collapses with the keyboard and keeps focus', async ({ page }) => {
      const region = await open(page, base.id, 'example-show-more');
      const text = region.locator('[data-slot="truncated-text"]');
      const button = region.getByRole('button', { name: 'Full description for Billing' });
      await expect(button).toHaveAttribute('type', 'button');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(button).toHaveAttribute('aria-controls', (await text.getAttribute('id'))!);
      await expect(text).toHaveAttribute('data-truncated', '');
      const collapsedHeight = (await text.boundingBox())!.height;
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(24);

      await button.focus();
      await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await expect(button).toBeFocused();
      await expect(text).not.toHaveAttribute('data-truncated');
      expect((await text.boundingBox())!.height).toBeGreaterThan(collapsedHeight);
      await expect(text).toHaveCSS('animation-name', 'none');
      await expect(text).toHaveCSS('transition-duration', '0s');

      await page.keyboard.press('Space');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(button).toBeFocused();
      await expect(text).toHaveAttribute('data-truncated', '');
      expect((await text.boundingBox())!.height).toBeCloseTo(collapsedHeight, 0);
    });

    test('keeps the focused button when the overflow disappears and hides it after blur', async ({
      page,
    }) => {
      const region = await open(page, base.id, 'example-show-more');
      const text = region.locator('[data-slot="truncated-text"]');
      const button = region.getByRole('button', { name: 'Full description for Billing' });
      await button.focus();
      await expect(button).toBeFocused();

      // A resize removes the overflow.
      const wrapper = region.locator('[data-slot="show-more-text"]');
      await wrapper.evaluate((element) => {
        element.style.maxWidth = 'none';
        element.style.width = '6000px';
      });
      await expect(text).not.toHaveAttribute('data-truncated');
      await expect(button).toBeVisible();
      await expect(button).toBeFocused();

      // Replacing the text removes it too, and the overflow returns with a long text.
      await wrapper.evaluate((element) => {
        element.style.width = '';
        element.style.maxWidth = '';
      });
      await expect(text).toHaveAttribute('data-truncated', '');
      await text.evaluate((element) => {
        element.textContent = 'Short.';
      });
      await expect(text).not.toHaveAttribute('data-truncated');
      await expect(button).toBeVisible();
      await expect(button).toBeFocused();

      await button.evaluate((element) => element.blur());
      await expect(button).toHaveCount(0);

      await text.evaluate((element) => {
        element.textContent = 'A much longer text. '.repeat(30);
      });
      await expect(
        region.getByRole('button', { name: 'Full description for Billing' })
      ).toBeVisible();
    });

    test('opens the full text of a table cell from a named button', async ({ page }) => {
      const region = await open(page, base.id, 'example-table-cell');
      const button = region.getByRole('button', { name: 'Full note for Ana Torres' });
      await expect(button).toBeVisible();
      await expect(region.getByRole('button', { name: 'Full note for Marta Ruiz' })).toBeVisible();
      await expect(region.getByRole('button', { name: /Luis Vega/ })).toHaveCount(0);
      await expect(region.getByRole('table').getByRole('button')).toHaveCount(2);

      await button.focus();
      await page.keyboard.press('Enter');
      const panel = page.locator('[data-slot="toggletip-content"]');
      await expect(panel).toBeVisible();
      await expect(panel).toContainText('Asked to move the renewal to the first of the month');
      await expect(button).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(button).toBeFocused();
    });

    test('adds a tooltip that describes the destination to a link', async ({ page }) => {
      const region = await open(page, base.id, 'example-link-tooltip');
      const link = region.getByRole('link', { name: 'Ana Torres, Team plan, renewal pending' });
      await expect(link).toBeVisible();
      const linkText = link.locator('[data-slot="truncated-text"]');
      expect(await linkText.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
        true
      );
      await expect(linkText).not.toHaveAttribute('data-truncated');
      await expect(linkText).not.toHaveAttribute('tabindex');

      // A key press first, so the focus counts as keyboard focus (focus-visible).
      await page.keyboard.press('Shift');
      await link.focus();
      const tooltip = page.locator('[data-slot="tooltip-content"]');
      await expect(tooltip).toContainText('Open the customer record');
      await expect(tooltip).not.toContainText('Ana Torres');
      await page.keyboard.press('Escape');
      await expect(tooltip).toBeHidden();
    });
  });
}

for (const base of bases) {
  test.describe(`truncated text without JavaScript on ${base.label}`, () => {
    test.use({ javaScriptEnabled: false });

    test('is clamped from the server HTML and has no controls', async ({ page }) => {
      await page.goto('/e2e/truncated-text', { waitUntil: 'domcontentloaded' });
      const fixture = page.locator(`#fixture-${base.id}`);
      const texts = fixture.locator('[data-slot="truncated-text"]');
      expect(await texts.count()).toBeGreaterThanOrEqual(9);
      for (const text of await texts.all()) {
        await expect(text).not.toHaveAttribute('data-truncated');
        await expect(text).toHaveCSS('overflow', 'hidden');
      }

      // The simple path: a single line and a three line paragraph, with no root and no hook.
      const [oneLine, paragraph] = await texts.all();
      await expect(oneLine!).toHaveCSS('white-space', 'nowrap');
      await expect(oneLine!).toHaveCSS('text-overflow', 'ellipsis');
      expect(await oneLine!.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
        true
      );
      const paragraphBox = await paragraph!.evaluate((element) => ({
        scroll: element.scrollHeight,
        client: element.clientHeight,
        lineHeight: parseFloat(getComputedStyle(element).lineHeight),
      }));
      expect(paragraphBox.scroll).toBeGreaterThan(paragraphBox.client);
      expect(paragraphBox.client).toBeLessThanOrEqual(paragraphBox.lineHeight * 3 + 1);
      await expect(fixture.getByRole('button')).toHaveCount(0);
    });
  });

  test(`truncated text keeps its size from the server HTML to the hydrated page on ${base.label}`, async ({
    browser,
    baseURL,
  }) => {
    const measure = async (javaScriptEnabled: boolean) => {
      const context = await browser.newContext({ javaScriptEnabled, baseURL });
      const page = await context.newPage();
      // `load` waits for the stylesheets too, so the sizes are read with the final CSS.
      await page.goto('/e2e/truncated-text', { waitUntil: 'load' });
      return { context, page, fixture: page.locator(`#fixture-${base.id}`) };
    };
    const read = async (fixture: Locator) => {
      const texts = await fixture.locator('[data-slot="truncated-text"]').evaluateAll((elements) =>
        elements.map((element) => {
          const { width, height } = element.getBoundingClientRect();
          // A table column can get a little narrower once the cell button is there; its text
          // starts at the same place, so only the height of those texts is compared.
          const inTable = element.closest('td') !== null;
          return { width: inTable ? null : Math.round(width), height: Math.round(height) };
        })
      );
      const blocks = await fixture
        .locator('[data-slot="show-more-text"], table')
        .evaluateAll((elements) =>
          elements.map((element) => Math.round(element.getBoundingClientRect().height))
        );
      const classes = await fixture
        .locator('[data-slot="truncated-text"]')
        .evaluateAll((elements) => elements.map((element) => element.className));
      return { texts, blocks, classes };
    };

    const withoutScript = await measure(false);
    const server = await read(withoutScript.fixture);
    await withoutScript.context.close();

    const withScript = await measure(true);
    // The measured examples report the overflow once the page has hydrated.
    await expect(withScript.fixture.locator('[data-truncated]').first()).toBeAttached();
    await withScript.page.evaluate(() => document.fonts.ready);
    const hydrated = await read(withScript.fixture);
    await withScript.context.close();

    // Every text, the Show more block and the table keep their height once the buttons appear.
    expect(server.texts.length).toBeGreaterThanOrEqual(9);
    expect(server.blocks).toHaveLength(2);
    expect(hydrated).toEqual(server);
  });

  test(`truncated text hydrates without warnings on ${base.label}`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(error.message));
    const region = await open(page, base.id, 'example-detect');
    await expect(region.locator('[data-slot="truncated-text"]').first()).toHaveAttribute(
      'data-truncated',
      ''
    );
    await expect(page.locator('#example-table-cell').getByRole('table')).toBeVisible();
    expect(problems.filter((text) => /hydrat|did not match|mismatch/i.test(text))).toEqual([]);
  });
}
