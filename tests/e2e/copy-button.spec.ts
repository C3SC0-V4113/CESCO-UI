import { expect, test, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function stubClipboard(page: Page, mode: 'ok' | 'fail' = 'ok') {
  await page.addInitScript((behavior) => {
    const copied: string[] = [];
    Object.defineProperty(window, '__copied', { value: copied });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          if (behavior === 'fail') return Promise.reject(new Error('denied'));
          copied.push(text);
          return Promise.resolve();
        },
      },
    });
  }, mode);
}

async function hydrated(page: Page, selector: string) {
  const showcase = page.locator(selector);
  await expect(showcase.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return showcase;
}

for (const base of bases) {
  test.describe(`copy button on ${base.label}`, () => {
    test('copies the value and announces it in the live region', async ({ page }) => {
      await stubClipboard(page);
      await page.goto(`/components/${base.id}/copy-button`, { waitUntil: 'domcontentloaded' });
      const preview = await hydrated(page, '#preview');
      const button = preview.locator('[data-slot="copy-button"]');
      const status = preview.locator('[data-slot="copy-button-status"]');

      await expect(status).toHaveAttribute('aria-live', 'polite');
      await expect(status).toHaveText('');
      await button.click();

      await expect(status).toHaveText('Copied');
      await expect(button).toHaveAttribute('data-state', 'copied');
      await expect(button).toBeEnabled();
      await expect(button).toBeFocused();
      expect(
        await page.evaluate(() => (window as never as { __copied: string[] }).__copied)
      ).toEqual(['npx shadcn@latest add @cesco/copy-button']);
      await expect(button).toHaveAttribute('data-state', 'idle', { timeout: 5000 });
      await expect(status).toHaveText('');
    });

    test('keeps native button props and runs the consumer handler with a toast', async ({
      page,
    }) => {
      await stubClipboard(page);
      await page.goto(`/components/${base.id}/copy-button`, { waitUntil: 'domcontentloaded' });
      const example = await hydrated(page, '#example-native-props');

      await example.getByRole('button', { name: 'Copy with toast' }).click();

      await expect(page.getByText('Copy button pressed', { exact: true })).toBeVisible();
      await expect(example.getByRole('status')).toHaveText(['Copied', '']);
      await expect(page.locator('[data-slot="toast-title"]')).toHaveText(['Copy button pressed']);
      expect(
        await page.evaluate(() => (window as never as { __copied: string[] }).__copied)
      ).toEqual(['npx shadcn@latest add @cesco/copy-button']);
      const disabled = example.getByRole('button', { name: 'Disabled' });
      await expect(disabled).toBeDisabled();
      await expect(disabled).toHaveAttribute('type', 'button');
      await expect(disabled).toHaveAttribute('aria-describedby', 'native-props-hint');
    });

    test('announces a rejected copy once, in the button status, not in a toast', async ({
      page,
    }) => {
      await stubClipboard(page, 'fail');
      await page.goto(`/components/${base.id}/copy-button`, { waitUntil: 'domcontentloaded' });
      const example = await hydrated(page, '#example-native-props');

      await example.getByRole('button', { name: 'Copy with toast' }).click();

      await expect(page.getByText('Copy button pressed', { exact: true })).toBeVisible();
      await expect(example.getByRole('status')).toHaveText(['Copy failed', '']);
      await expect(page.locator('[data-slot="toast-title"]')).toHaveText(['Copy button pressed']);
    });

    test('announces failure and shows custom Spanish labels', async ({ page }) => {
      await stubClipboard(page, 'fail');
      await page.goto(`/components/${base.id}/copy-button`, { waitUntil: 'domcontentloaded' });
      const example = await hydrated(page, '#example-custom-labels');
      const button = example.getByRole('button', { name: 'Copiar enlace', exact: true });

      await button.click();

      await expect(example.locator('[data-slot="copy-button-status"]')).toHaveText(
        'No se pudo copiar'
      );
      await expect(button).toHaveAttribute('data-state', 'failed');
    });

    for (const reducedMotion of ['reduce', 'no-preference'] as const) {
      test(`icon swap transitions follow animation prop with ${reducedMotion} motion`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion });
        await page.goto(`/components/${base.id}/copy-button`, { waitUntil: 'domcontentloaded' });
        const example = await hydrated(page, '#example-animation');
        const property = async (name: string) =>
          example
            .getByRole('button', { name, exact: true })
            .locator('[data-slot="copy-button-icon"]')
            .first()
            .evaluate((element) => getComputedStyle(element).transitionProperty);

        expect(await property('Copy (none)')).toBe('none');
        expect(await property('Copy (always)')).toContain('opacity');
        expect((await property('Copy (auto)')) === 'none').toBe(reducedMotion === 'reduce');
      });
    }
  });
}
