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

for (const base of bases) {
  test.describe(`label picker create dialog on ${base.label}`, () => {
    async function openFixture(page: Page) {
      await page.goto('/e2e/label-picker');
      await expect(page.locator('[data-e2e-hydrated="true"]')).toBeVisible();
      return page.getByTestId(`${base.id}-fixture`);
    }
    const dialogOf = (page: Page) => page.getByRole('dialog', { name: 'Create label' });

    test('creates a label with the keyboard only and returns focus to the field', async ({
      page,
    }) => {
      const fixture = await openFixture(page);
      const input = fixture.getByRole('combobox', { name: `${base.label} labels` });
      await input.focus();
      await input.pressSequentially('Perf');
      await expect(page.getByRole('option', { name: /Create label/ })).toBeVisible();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      const dialog = dialogOf(page);
      const name = dialog.getByRole('textbox', { name: 'Name' });
      await expect(name).toBeFocused();
      await expect(name).toHaveValue('Perf');
      // Tab goes to the checked swatch (one tab stop) and the arrows pick another color.
      await page.keyboard.press('Tab');
      const colorName = dialog.locator('[data-slot="label-picker-color-name"]');
      // Bug and Feature use Color 1 and Color 2, so the dialog starts on Color 3.
      await expect(colorName).toHaveText('Color 3');
      await expect(dialog.getByRole('radio', { name: 'Color 3' })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(colorName).toHaveText('Color 4');
      await expect(dialog.getByRole('radio', { name: 'Color 4' })).toBeChecked();
      await expect(dialog.getByRole('radio', { name: 'Color 4' })).toBeFocused();
      // Wait for each step: Radix moves focus in a timeout, so keys sent in one tick collapse.
      for (const name of ['Color 3', 'Color 2', 'Color 1']) {
        await page.keyboard.press('ArrowLeft');
        await expect(dialog.getByRole('radio', { name })).toBeFocused();
      }
      await expect(colorName).toHaveText('Color 1');
      await page.keyboard.press('ArrowLeft');
      // Wraps from the first swatch to the last.
      await expect(colorName).toHaveText('Color 7');
      await expect(dialog.getByRole('radio', { name: 'Color 7' })).toBeFocused();
      // Tab leaves the swatches for the custom color, Cancel and then Create, which Enter activates.
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('textbox', { name: 'Custom color' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('button', { name: 'Create', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(fixture.getByRole('button', { name: 'Remove Perf' })).toBeVisible();
      await expect(input).toBeFocused();
      await expect(page.getByLabel(`${base.label} drafts`)).toHaveText(
        '[{"name":"Perf","color":{"token":"destructive"}}]'
      );
      // Creating from the dialog is not a submit of the form around the picker.
      await expect(page.getByLabel(`${base.label} submits`)).toHaveText('0');
    });

    test('opens from a button, closes with Escape and returns focus to the button', async ({
      page,
    }) => {
      const fixture = await openFixture(page);
      const trigger = fixture.getByRole('button', { name: `New ${base.label} label` });
      await trigger.focus();
      await page.keyboard.press('Enter');
      const dialog = dialogOf(page);
      await expect(dialog.getByRole('textbox', { name: 'Name' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(page.getByLabel(`${base.label} drafts`)).toHaveText('[]');
    });

    test('validates the name and keeps the dialog open when onCreate rejects', async ({ page }) => {
      const fixture = await openFixture(page);
      await fixture.getByRole('button', { name: `New ${base.label} label` }).click();
      const dialog = dialogOf(page);
      const name = dialog.getByRole('textbox', { name: 'Name' });
      await page.keyboard.press('Enter');
      await expect(dialog.getByRole('alert')).toHaveText('Enter a name for the label');
      await expect(name).toBeFocused();
      await name.fill('feature');
      await page.keyboard.press('Enter');
      await expect(dialog.getByRole('alert')).toHaveText('A label named "feature" already exists');
      await name.fill('Fail');
      await page.keyboard.press('Enter');
      await expect(dialog.getByRole('button', { name: 'Creating label' })).toBeVisible();
      await expect(dialog.getByRole('alert')).toHaveText(
        'Could not create label "Fail". Try again.'
      );
      await expect(dialog).toBeVisible();
      await expect(name).toHaveValue('Fail');
      await expect(page.getByLabel(`${base.label} drafts`)).toHaveText('[]');
      await name.fill('Retry');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(fixture.getByRole('button', { name: 'Remove Retry' })).toBeVisible();
      await expect(page.getByLabel(`${base.label} submits`)).toHaveText('0');
    });

    test('has no accessibility violations with the dialog open', async ({ page }) => {
      await page.goto(`/components/${base.id}/label-picker`);
      const example = page.locator('#example-createDialog');
      await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await example.getByRole('button', { name: 'New label' }).click();
      const dialog = dialogOf(page);
      await expect(dialog).toBeVisible();
      await dialog.getByRole('textbox', { name: 'Custom color' }).fill('#zz');
      await dialog.getByRole('textbox', { name: 'Name' }).click();
      await expect(
        dialog.getByText('Enter three or six hex digits, for example 3b82f6')
      ).toBeVisible();
      expect(await auditAccessibility(page, { include: ['[role="dialog"]'] })).toEqual([]);
    });

    test('animates the check of a swatch and drops the animation under reduced motion', async ({
      page,
    }) => {
      const check = (reduce: 'reduce' | 'no-preference') => async () => {
        await page.emulateMedia({ reducedMotion: reduce });
        await page.goto(`/components/${base.id}/label-picker`);
        const example = page.locator('#example-colorPicker');
        await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
          'data-preview-hydrated',
          'true'
        );
        const option = example.locator('[data-slot="label-picker-color-option"]').nth(3);
        await option.click();
        return option.locator('[data-slot="label-picker-color-check"]').evaluate((element) => {
          const style = getComputedStyle(element);
          return { animation: style.animationName, opacity: style.opacity };
        });
      };
      const normal = await check('no-preference')();
      expect(normal.animation).not.toBe('none');
      const reduced = await check('reduce')();
      expect(reduced.animation).toBe('none');
      expect(reduced.opacity).toBe('1');
    });

    test('shows the color picker swatches with names and a visible checked state', async ({
      page,
    }) => {
      await page.goto(`/components/${base.id}/label-picker`);
      const example = page.locator('#example-colorPicker');
      await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const group = example.getByRole('radiogroup', { name: 'Color' });
      await expect(group.getByRole('radio')).toHaveCount(7);
      await expect(group.getByRole('radio', { name: 'Color 2' })).toBeChecked();
      // The checked swatch has a thicker border than the others, so it reads without its color.
      const widths = await group
        .locator('[data-slot="label-picker-color-option"]')
        .evaluateAll((items) => items.map((item) => getComputedStyle(item).borderTopWidth));
      expect(widths.filter((width) => width === '2px')).toHaveLength(1);
      expect(widths.filter((width) => width === '1px')).toHaveLength(6);
      expect(
        await auditAccessibility(page, {
          include: ['#example-colorPicker'],
          exclude: ['[data-slot="example-code-disclosure"]'],
        })
      ).toEqual([]);
    });
  });
}
