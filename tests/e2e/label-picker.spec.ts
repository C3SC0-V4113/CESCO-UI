import { readFileSync } from 'node:fs';

import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

async function waitForExample(page: Page, id: string) {
  const example = page.locator(`#${id}`);
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return example;
}

async function expectNoAxeViolations(page: Page, include: string[]) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async (selectors) => {
    const axe = (
      window as unknown as {
        axe: {
          run: (
            context: unknown,
            options: unknown
          ) => Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }>;
        };
      }
    ).axe;
    const result = await axe.run(
      { include: selectors.map((selector) => [selector]) },
      { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }
    );
    return result.violations.map((violation) => ({
      id: violation.id,
      targets: violation.nodes.map((node) => node.target),
    }));
  }, include);
  expect(violations).toEqual([]);
}

async function chooseByKeyboard(page: Page, input: Locator, query: string) {
  await input.focus();
  await input.press('Control+A');
  await input.pressSequentially(query);
  await expect(page.getByRole('option').first()).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Enter');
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
      // While the popup is open the library hides the chips from assistive technology, so only
      // the input and the list are checked then.
      await expectNoAxeViolations(page, ['[data-slot="multi-select-input"]', '[role="listbox"]']);
      await input.press('ArrowDown');
      await input.press('Enter');
      await input.press('Escape');
      await expect(preview.getByRole('button', { name: 'Remove Documentation' })).toBeVisible();
      await expect(preview.getByRole('button', { name: 'Remove Bug' })).toBeVisible();
      await expect(
        preview.locator('[data-slot="label-picker-chip"] [data-slot="label-picker-swatch"]')
      ).toHaveCount(2);
      await expectNoAxeViolations(page, ['[data-slot="multi-select-chips"]']);
    });

    test('creates a label from the search text with the keyboard', async ({ page }) => {
      await page.goto(`/components/${base.id}/label-picker`);
      const example = await waitForExample(page, 'example-creatable');
      const input = example.getByRole('combobox', { name: 'Labels' });
      await chooseByKeyboard(page, input, 'Perf');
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
