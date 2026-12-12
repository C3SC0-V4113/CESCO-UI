import { expect, test } from '@playwright/test';

import type { Locator, Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function waitForHydration(page: Page) {
  await expect(page.locator('[data-e2e-hydrated="true"]')).toBeVisible();
}

async function selectByKeyboard(page: Page, input: Locator, query: string, optionName: string) {
  await input.focus();
  await input.press('Control+A');
  await input.pressSequentially(query);
  const option = page.getByRole('option', { name: optionName });
  await expect(option).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Enter');
}

async function selectByClick(page: Page, input: Locator, query: string, optionName: string) {
  await input.fill(query);
  await input.press('ArrowDown');
  await page.getByRole('option', { name: optionName }).click();
  await input.fill('');
}

async function selectForResponsiveCheck(
  page: Page,
  input: Locator,
  baseId: string,
  query: string,
  optionName: string
) {
  if (baseId !== 'base') {
    await selectByClick(page, input, query, optionName);
  } else {
    await selectByKeyboard(page, input, query, optionName);
  }
}

async function waitForExample(page: Page, id: string) {
  const example = page.locator(`#${id}`);
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return example;
}

function borderColor(locator: Locator) {
  return locator.evaluate((element) => getComputedStyle(element).borderTopColor);
}

for (const base of bases) {
  test.describe(`Multi Select on ${base.label}`, () => {
    for (const presentation of ['chips', 'trigger'] as const) {
      test(`click opens the full list in ${presentation} presentation`, async ({ page }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(
          page,
          presentation === 'chips' ? 'preview' : 'example-trigger'
        );
        const control = example.locator(
          presentation === 'chips'
            ? '[data-slot="multi-select-input"]'
            : '[data-slot="multi-select-trigger"]'
        );
        await control.click();
        const list = page.getByRole('listbox');
        await expect(list.getByRole('option')).toHaveText([
          'Design',
          'Engineering',
          'Support',
          'Research',
        ]);
      });
    }

    test('opens from the chips area and supports keyboard dismissal', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'preview');
      const input = example.locator('[data-slot="multi-select-input"]');
      const chips = example.locator('[data-slot="multi-select-chips"]');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      const box = await chips.boundingBox();
      await chips.click({ position: { x: 3, y: box!.height / 2 } });
      await expect(page.getByRole('listbox')).toBeVisible();
      await expect(input).toBeFocused();
      await input.press('Escape');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await expect(input).toBeFocused();
      await input.press('ArrowDown');
      await expect(page.getByRole('listbox')).toBeVisible();
      await input.press('Tab');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await expect(input).not.toBeFocused();
    });

    test('shows the destructive border when invalid in trigger and chips modes', async ({
      page,
    }) => {
      await page.goto(`/components/${base.id}/multi-select`, { waitUntil: 'domcontentloaded' });
      const validTrigger = (await waitForExample(page, 'example-trigger')).locator(
        '[data-slot="multi-select-trigger"]'
      );
      const invalidTrigger = (await waitForExample(page, 'example-invalid-trigger')).locator(
        '[data-slot="multi-select-trigger"]'
      );
      const validChips = (await waitForExample(page, 'preview')).locator(
        '[data-slot="multi-select-chips"]'
      );
      const invalidChips = (await waitForExample(page, 'example-invalid')).locator(
        '[data-slot="multi-select-chips"]'
      );
      const destructive = await page.evaluate(() => {
        const probe = document.createElement('div');
        probe.style.borderTop = '1px solid var(--destructive)';
        document.body.appendChild(probe);
        const color = getComputedStyle(probe).borderTopColor;
        probe.remove();
        return color;
      });

      await expect.poll(() => borderColor(invalidTrigger)).toBe(destructive);
      await expect.poll(() => borderColor(invalidChips)).toBe(destructive);
      expect(await borderColor(validTrigger)).not.toBe(destructive);
      expect(await borderColor(validChips)).not.toBe(destructive);
    });

    test('shows the icons example in the documentation', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = page.locator('#example-with-icons');
      await expect(example.getByRole('heading', { name: 'With icons' })).toBeVisible();
      await expect(example.getByRole('button', { name: 'Remove Design' })).toBeVisible();
      await expect(
        example.locator('[data-slot="multi-select-chip-list"] span svg[aria-hidden="true"]')
      ).toBeVisible();
    });

    test('supports keyboard selection, Backspace removal, and native form submission', async ({
      page,
    }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const form = fixture.getByRole('form', { name: `${base.label} teams form` });
      const input = fixture.getByRole('combobox', { name: 'Teams', exact: true });
      const values = form.locator('select[name="teams"] option:checked');

      await selectByKeyboard(page, input, 'Design Systems', 'Design Systems and Product Strategy');
      await expect(values).toHaveText(['']);
      await expect(values).toHaveAttribute('value', 'design');
      await form.evaluate((element) => (element as HTMLFormElement).requestSubmit());
      await expect(fixture.getByLabel(`${base.label} submitted teams`)).toHaveText(
        JSON.stringify(['design'])
      );

      await input.fill('');
      await input.press('Backspace');
      await expect(values).toHaveCount(0);
    });

    test('restores defaultValue in form data when reset and submit run in the same tick', async ({
      page,
    }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const form = fixture.getByRole('form', { name: `${base.label} reset form` });
      const input = fixture.getByRole('combobox', { name: 'Squads', exact: true });
      await waitForHydration(page);

      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Engineering',
        'Engineering Productivity and Developer Tools'
      );
      const chips = form.locator('[data-slot="combobox-chip"]');
      await expect(chips).toHaveCount(2);
      await form.evaluate((element) => {
        const target = element as HTMLFormElement;
        target.reset();
        target.requestSubmit();
      });
      await expect(fixture.getByLabel(`${base.label} submitted squads`)).toHaveText(
        JSON.stringify(['support'])
      );
      await expect(chips).toHaveCount(1);
      await expect(chips).toContainText(['Customer Support']);
    });

    test('restores defaultValue in form data from a native reset button', async ({ page }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const form = fixture.getByRole('form', { name: `${base.label} reset form` });
      const input = fixture.getByRole('combobox', { name: 'Squads', exact: true });
      await waitForHydration(page);

      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Engineering',
        'Engineering Productivity and Developer Tools'
      );
      await input.press('Escape');
      await form.getByRole('button', { name: 'Reset squads' }).click();
      await form.getByRole('button', { name: 'Submit squads' }).click();
      await expect(fixture.getByLabel(`${base.label} submitted squads`)).toHaveText(
        JSON.stringify(['support'])
      );
      await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(1);
    });

    test('keeps a custom summary within the mobile viewport', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const container = page.getByTestId(`${base.id}-custom-container`);
      const trigger = container.locator('[data-slot="multi-select-trigger"]');
      const [containerBox, triggerBox] = await Promise.all([
        container.boundingBox(),
        trigger.boundingBox(),
      ]);
      expect(containerBox).not.toBeNull();
      expect(triggerBox).not.toBeNull();
      expect(triggerBox!.width).toBeLessThanOrEqual(containerBox!.width);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
        )
      ).toBe(true);
    });

    test('returns focus to its summary trigger when the popup closes', async ({ page }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const trigger = fixture.getByRole(base.id === 'aria' ? 'button' : 'combobox', {
        name: `${base.label} summary`,
      });

      await trigger.focus();
      await trigger.press('Enter');
      const search = page.getByRole(base.id === 'aria' ? 'searchbox' : 'combobox', {
        name: `${base.label} search`,
      });
      await expect(search).toBeFocused();
      await search.press('Escape');
      await expect(trigger).toBeFocused();
    });

    test('wraps chips and truncates long labels at a narrow viewport', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const input = fixture.getByRole('combobox', { name: 'Teams', exact: true });
      await waitForHydration(page);

      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Design Systems',
        'Design Systems and Product Strategy'
      );
      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Engineering Productivity',
        'Engineering Productivity and Developer Tools'
      );
      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Customer Support',
        'Customer Support and Success Operations'
      );

      const teamsForm = fixture.getByRole('form', { name: `${base.label} teams form` });
      const chips = teamsForm.locator('[data-slot="combobox-chip"]');
      const control = teamsForm.locator('[data-slot="multi-select-chips"]');
      await expect(chips).toHaveCount(3);
      const controlBounds = await control.boundingBox();
      expect(controlBounds).not.toBeNull();
      const chipBounds = await Promise.all((await chips.all()).map((chip) => chip.boundingBox()));
      for (const bounds of chipBounds) {
        expect(bounds).not.toBeNull();
        expect(bounds!.width).toBeLessThanOrEqual(controlBounds!.width);
      }
      const positions = await chips.evaluateAll((items) =>
        items.map((item) => {
          const bounds = item.getBoundingClientRect();
          return { top: bounds.top, width: bounds.width };
        })
      );
      expect(positions.some((item) => item.top > positions[0]!.top)).toBe(true);
      expect(positions.some((item) => item.width > 0)).toBe(true);
      await expect(chips.last().locator('span.truncate')).toHaveCSS('text-overflow', 'ellipsis');
    });

    test('keeps the selection behavior free of browser console errors', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const values = fixture.locator('select[name="teams"] option:checked');
      const input = fixture.getByRole('combobox', { name: 'Teams', exact: true });
      await selectByKeyboard(
        page,
        input,
        'Engineering',
        'Engineering Productivity and Developer Tools'
      );
      await expect(values).toHaveAttribute('value', 'engineering');
      expect(errors).toEqual([]);
    });
  });
}

test('React Aria stays closed on programmatic focus and reopens on input click', async ({
  page,
}) => {
  await page.goto('/components/aria/multi-select');
  const example = await waitForExample(page, 'preview');
  const input = example.locator('[data-slot="multi-select-input"]');
  await input.focus();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await input.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await input.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(input).toBeFocused();
  await input.click();
  await expect(page.getByRole('listbox')).toBeVisible();
});

test('React Aria ignores disabled inputs and other interactive descendants', async ({ page }) => {
  await page.goto('/components/aria/multi-select');
  const example = await waitForExample(page, 'preview');
  const chips = example.locator('[data-slot="multi-select-chips"]');
  const input = example.locator('[data-slot="multi-select-input"]');
  await input.evaluate((element: HTMLInputElement) => {
    element.disabled = true;
  });
  const box = await chips.boundingBox();
  await chips.click({ position: { x: 3, y: box!.height / 2 } });
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.evaluate((element: HTMLInputElement) => {
    element.disabled = false;
  });
  await chips.evaluate((element) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Other action';
    element.append(button);
  });
  const button = example.getByRole('button', { name: 'Other action' });
  await button.click();
  await expect(button).toBeFocused();
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test('React Aria removes a chip without opening the list', async ({ page }) => {
  await page.goto('/components/aria/multi-select');
  const example = await waitForExample(page, 'example-with-icons');
  await example.getByRole('button', { name: 'Remove Design' }).click();
  await expect(example.getByRole('button', { name: 'Remove Design' })).toHaveCount(0);
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test.describe('React Aria touch', () => {
  test.use({ hasTouch: true });

  test('opens on a tap but not a cancelled touch', async ({ page }) => {
    await page.goto('/components/aria/multi-select');
    const example = await waitForExample(page, 'preview');
    const chips = example.locator('[data-slot="multi-select-chips"]');
    await chips.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 1, button: 0 });
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await chips.dispatchEvent('pointercancel', { pointerType: 'touch', pointerId: 1 });
    await expect(page.getByRole('listbox')).toHaveCount(0);
    const box = await chips.boundingBox();
    await chips.tap({ position: { x: 3, y: box!.height / 2 } });
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(example.locator('[data-slot="multi-select-input"]')).toBeFocused();
  });
});
