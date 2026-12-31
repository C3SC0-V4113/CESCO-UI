import { expect, test, type Locator, type Page } from '@playwright/test';

import { auditAccessibility } from './helpers/axe';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

// A transparent outline is repainted by the system, so its computed color is not the proof.
async function expectPaintedOutline(
  page: Page,
  swatch: Locator,
  focused: Locator,
  browserName: string
) {
  if (browserName === 'webkit') {
    // WebKit does not repaint transparent outlines in forced colors (Safari has no such mode).
    test.info().annotations.push({ type: 'webkit', description: 'painted outline not checked' });
    return;
  }
  // A transparent outline is repainted by the system, so its computed color is not the proof:
  // the pixels painted in the margin around the swatch are. Compare focused against blurred.
  const box = (await swatch.boundingBox())!;
  const pad = 6;
  const clip = {
    x: box.x - pad,
    y: box.y - pad,
    width: box.width + pad * 2,
    height: box.height + pad * 2,
  };
  const focusedShot = await page.screenshot({ clip });
  await focused.evaluate((element) => (element as HTMLElement).blur());
  await expect(focused).not.toBeFocused();
  const blurredShot = await page.screenshot({ clip });
  const marginDiff = await page.evaluate(
    async ({ a, b, pad, width, height }) => {
      const read = async (data: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, canvas.width, canvas.height);
      };
      const [first, second] = [await read(a), await read(b)];
      const scale = first.width / (width + pad * 2);
      let count = 0;
      for (let y = 0; y < first.height; y++) {
        for (let x = 0; x < first.width; x++) {
          const inside =
            x >= pad * scale &&
            x < (pad + width) * scale &&
            y >= pad * scale &&
            y < (pad + height) * scale;
          if (inside) continue;
          const at = (y * first.width + x) * 4;
          if (first.data[at] !== second.data[at] || first.data[at + 3] !== second.data[at + 3])
            count++;
        }
      }
      return count;
    },
    {
      a: focusedShot.toString('base64'),
      b: blurredShot.toString('base64'),
      pad,
      width: box.width,
      height: box.height,
    }
  );
  expect(marginDiff).toBeGreaterThan(20);
}

async function waitForExample(page: Page, id: string) {
  const example = page.locator(`#${id}`);
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return example;
}

// Shift+Tab from the last swatch goes back to the name and Tab returns to the swatch. Radix on
// Firefox is the exception: its RovingFocusGroup keeps Shift+Tab on the checked swatch, also in a
// plain vendored RadioGroup outside any dialog, so there Tab forward is the only way out.
async function shiftTabBackToName(
  page: Page,
  dialog: Locator,
  name: Locator,
  baseId: string,
  browserName: string
) {
  if (baseId === 'radix' && browserName === 'firefox') {
    test.info().annotations.push({
      type: 'upstream',
      description:
        'Firefox + Radix RadioGroup: Shift+Tab does not leave the group. Reproduced with a plain vendored RadioGroup, no upstream issue found (radix-ui/primitives#4313 is a different RovingFocusGroup Shift+Tab bug). Write-up: cesco-ui-wt/_notes/label-picker-pr2.md, item 14.',
    });
    return;
  }
  await page.keyboard.press('Shift+Tab');
  await expect(name).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('radio', { name: 'Color 7' })).toBeFocused();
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
      browserName,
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
      await expect(dialog).toHaveAccessibleDescription('Give the label a name and a color.');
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
      await shiftTabBackToName(page, dialog, name, base.id, browserName);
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

    test('goes back to a swatch when the custom hex is cleared', async ({ page }) => {
      const fixture = await openFixture(page);
      await fixture.getByRole('button', { name: `New ${base.label} label` }).click();
      const dialog = dialogOf(page);
      const custom = dialog.getByRole('textbox', { name: 'Custom color' });
      const colorName = dialog.locator('[data-slot="label-picker-color-name"]');
      await expect(colorName).toHaveText('Color 3');
      await custom.fill('3b82f6');
      await expect(colorName).toHaveText('#3b82f6');
      await custom.fill('');
      await expect(colorName).toHaveText('Color 3');
      await dialog.getByRole('textbox', { name: 'Name' }).fill('Cleared');
      await dialog.getByRole('button', { name: 'Create', exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByLabel(`${base.label} drafts`)).toHaveText(
        '[{"name":"Cleared","color":{"token":"chart-3"}}]'
      );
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

    // One test per mode: a second goto in the same Firefox context never settled (the page stayed
    // in a pending navigation), so every mode gets a fresh context.
    for (const { reduce, animates } of [
      { reduce: 'no-preference', animates: true },
      { reduce: 'reduce', animates: false },
    ] as const) {
      test(`the check of a swatch ${animates ? 'animates' : 'does not animate'} with ${reduce} motion`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: reduce });
        await page.goto(`/components/${base.id}/label-picker`);
        const example = page.locator('#example-colorPicker');
        await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
          'data-preview-hydrated',
          'true'
        );
        const option = example.locator('[data-slot="label-picker-color-option"]').nth(3);
        await option.click();
        const check = option.locator('[data-slot="label-picker-color-check"]');
        await expect(check).toHaveCSS('opacity', '1');
        const name = await check.evaluate((element) => getComputedStyle(element).animationName);
        expect(name === 'none').toBe(!animates);
      });
    }

    test('keeps a solid system outline on the visible swatch in forced colors', async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await page.goto(`/components/${base.id}/label-picker`);
      const example = page.locator('#example-colorPicker');
      await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      // Shift+Tab from the field after the group lands on the already checked swatch.
      await example.getByRole('textbox', { name: 'Custom color' }).focus();
      await page.keyboard.press('Shift+Tab');
      const checked = example.getByRole('radio', { name: 'Color 2' });
      await expect(checked).toBeChecked();
      await expect(checked).toBeFocused();
      // The visible element: the swatch itself, or the label that wraps its hidden input.
      const swatch = example.locator(
        '[data-slot="label-picker-color-option"]:has(:focus-visible), [data-slot="label-picker-color-option"]:focus-visible'
      );
      await expect(swatch).toHaveCount(1);
      await expect(swatch).toHaveCSS('outline-style', 'solid');
      await expect(swatch).toHaveCSS('outline-width', '2px');
      await expectPaintedOutline(page, swatch, checked, browserName);
    });

    test('discards an invalid hex draft when the checked swatch is clicked again', async ({
      page,
    }) => {
      await page.goto(`/components/${base.id}/label-picker`);
      const example = page.locator('#example-colorPicker');
      await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const field = example.getByRole('textbox', { name: 'Custom color' });
      await field.fill('zz');
      await field.blur();
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await example.locator('[data-slot="label-picker-color-option"]').nth(1).click();
      await expect(example.getByRole('radio', { name: 'Color 2' })).toBeChecked();
      await expect(field).toHaveValue('');
      await expect(field).not.toHaveAttribute('aria-invalid', 'true');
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

for (const base of bases) {
  test.describe(`label picker inside a dialog on ${base.label}`, () => {
    test('moves focus into the Create dialog and gives it back to the opener promptly', async ({
      page,
    }) => {
      await page.goto('/e2e/label-picker-dialog');
      await expect(page.locator('[data-e2e-hydrated="true"]')).toBeVisible();
      await page.getByRole('button', { name: `Open ${base.label} dialog` }).click();
      const outer = page.getByRole('dialog', { name: `${base.label} outer dialog` });
      // From the Create row: the field that had focus is made inert while the dialog is open, so
      // nothing but the picker itself can give focus back to it.
      const field = outer.getByRole('combobox', { name: `${base.label} labels` });
      await field.focus();
      await field.pressSequentially('Perf');
      await expect(page.getByRole('option', { name: /Create label/ })).toBeVisible();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Create label' });
      // WCAG 2.4.3: focus moves into the dialog that opened on top of the other one.
      await expect(dialog.getByRole('textbox', { name: 'Name' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(outer).toBeVisible();
      // The other dialog's overlay is still in the document: focus must not wait for it to leave.
      await expect(field).toBeFocused({ timeout: 600 });
    });
  });
}
