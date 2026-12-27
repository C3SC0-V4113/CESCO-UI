import { expect, test, type Page } from '@playwright/test';

import { auditAccessibility } from './helpers/axe';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function waitForExample(page: Page, id: string) {
  const example = page.locator(`#${id}`);
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return example;
}

for (const base of bases) {
  test.describe(`label picker on ${base.label}`, () => {
    test('selects with the keyboard and passes axe with the popup open', async ({ page }) => {
      await page.goto(`/components/${base.id}/label-picker`);
      const preview = await waitForExample(page, 'preview');
      const input = preview.getByRole('combobox', { name: 'Labels' });
      await expect(preview.getByRole('button', { name: 'Remove Bug' })).toBeVisible();
      await input.focus();
      await input.pressSequentially('Doc');
      const option = page.getByRole('option', { name: /^Documentation/ });
      await expect(option).toBeVisible();
      expect(
        await auditAccessibility(page, {
          // The open field and its portaled popup. Every base hides the docs shell and the other
          // examples while the popup is open, so the audit is scoped to this example's parts.
          include: [
            '#preview [data-slot="multi-select-chips"]',
            '[data-slot="multi-select-content"]',
            '[role="listbox"]',
          ],
        })
      ).toEqual([]);
      await input.press('ArrowDown');
      await input.press('Enter');
      await input.press('Escape');
      await expect(preview.getByRole('button', { name: 'Remove Documentation' })).toBeVisible();
      await expect(preview.getByRole('button', { name: 'Remove Bug' })).toBeVisible();
      await expect(
        preview.locator('[data-slot="label-picker-chip"] [data-slot="label-picker-swatch"]')
      ).toHaveCount(2);
      expect(
        await auditAccessibility(page, {
          include: ['#preview'],
          exclude: ['[data-slot="example-code-disclosure"]'],
        })
      ).toEqual([]);
    });

    test('creates a label from the search text with the keyboard', async ({ page }) => {
      await page.goto(`/components/${base.id}/label-picker`);
      const example = await waitForExample(page, 'example-creatable');
      const input = example.getByRole('combobox', { name: 'Labels' });
      await input.focus();
      await input.pressSequentially('Perf');
      await expect(page.getByRole('option', { name: /Create label/ })).toBeVisible();
      expect(
        await auditAccessibility(page, {
          include: [
            '#example-creatable [data-slot="multi-select-chips"]',
            '[data-slot="multi-select-content"]',
            '[role="listbox"]',
          ],
        })
      ).toEqual([]);
      await input.press('ArrowDown');
      await input.press('Enter');
      await expect(page.getByRole('option', { name: 'Perf' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await input.press('Escape');
      await expect(example.getByRole('button', { name: 'Remove Perf' })).toBeVisible();
      await input.focus();
      await input.pressSequentially('Perf');
      await expect(page.getByRole('option', { name: 'Perf', exact: true })).toBeVisible();
      await expect(page.getByRole('option', { name: /Create label/ })).toHaveCount(0);
    });
  });
}
